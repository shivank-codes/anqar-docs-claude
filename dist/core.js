// anqar-core: local document text extraction + BM25 page search. No network, no native modules.
import { createHash } from "node:crypto";
import { lstatSync, mkdirSync, readFileSync, readdirSync, realpathSync, writeFileSync, renameSync } from "node:fs";
import { extname, join, relative, sep } from "node:path";
export const EXTENSIONS = new Set([".pdf", ".docx", ".txt", ".md", ".markdown"]);
const MAX_BYTES = 100 * 1024 * 1024;
const CHUNK = 3000; // chars per "page" for formats without pages
const INDEX_VERSION = 1;
/** Extract text, one string per page (PDF) or per ~3000-char section (other formats). */
export async function extract(file) {
    const ext = extname(file).toLowerCase();
    const buf = readFileSync(file);
    if (ext === ".pdf") {
        polyfillDom();
        const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
        const task = pdfjs.getDocument({ data: new Uint8Array(buf), verbosity: 0 });
        const doc = await task.promise;
        const pages = [];
        try {
            for (let i = 1; i <= doc.numPages; i++) {
                const tc = await (await doc.getPage(i)).getTextContent();
                pages.push(tc.items.map((it) => (it.str ?? "") + (it.hasEOL ? "\n" : " ")).join("").replace(/[ \t]+/g, " ").trim());
            }
        }
        finally {
            await task.destroy();
        }
        return pages;
    }
    if (ext === ".docx") {
        const mammoth = (await import("mammoth")).default;
        return chunk((await mammoth.extractRawText({ buffer: buf })).value);
    }
    return chunk(buf.toString("utf8"));
}
/** pdf.js references DOMMatrix at load time; rendering is never used, so a minimal stub is enough for text extraction without native canvas. */
function polyfillDom() {
    const g = globalThis;
    if (g.DOMMatrix)
        return;
    g.DOMMatrix = class DOMMatrix {
        a = 1;
        b = 0;
        c = 0;
        d = 1;
        e = 0;
        f = 0;
        constructor(m) { if (Array.isArray(m) && m.length >= 6)
            [this.a, this.b, this.c, this.d, this.e, this.f] = m; }
        multiplySelf() { return this; }
        preMultiplySelf() { return this; }
        translate() { return this; }
        scale() { return this; }
        translateSelf() { return this; }
        scaleSelf() { return this; }
        invertSelf() { return this; }
        inverse() { return this; }
        multiply() { return this; }
    };
    g.Path2D ??= class Path2D {
    };
    g.ImageData ??= class ImageData {
    };
}
function chunk(text) {
    const t = text.replace(/\r\n/g, "\n").trim();
    if (!t)
        return [""];
    const out = [];
    let cur = "";
    for (const para of t.split(/\n{2,}/)) {
        if (cur && cur.length + para.length > CHUNK) {
            out.push(cur);
            cur = "";
        }
        cur = cur ? cur + "\n\n" + para : para;
        while (cur.length > CHUNK * 2) {
            out.push(cur.slice(0, CHUNK));
            cur = cur.slice(CHUNK);
        }
    }
    if (cur)
        out.push(cur);
    return out;
}
export const tokenize = (s) => s.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];
const idOf = (rel) => createHash("sha256").update(rel).digest("hex").slice(0, 12);
export class Library {
    root;
    docs = new Map();
    stats;
    constructor(root) {
        this.root = realpathSync(root);
        try {
            const raw = JSON.parse(readFileSync(this.indexFile, "utf8"));
            if (raw.version === INDEX_VERSION)
                for (const d of raw.docs)
                    this.docs.set(d.id, d);
        }
        catch { /* no index yet */ }
    }
    get indexFile() { return join(this.root, ".anqar", "index.json"); }
    /** Files under root with supported extensions. Skips dot-folders, node_modules and symlinks (so nothing outside root is read). */
    walk() {
        const out = [];
        const visit = (dir, depth) => {
            if (depth > 12)
                return;
            let entries;
            try {
                entries = readdirSync(dir, { withFileTypes: true });
            }
            catch {
                return;
            }
            for (const e of entries) {
                if (e.name.startsWith(".") || e.name === "node_modules")
                    continue;
                const full = join(dir, e.name);
                if (e.isSymbolicLink())
                    continue;
                if (e.isDirectory())
                    visit(full, depth + 1);
                else if (e.isFile() && EXTENSIONS.has(extname(e.name).toLowerCase())) {
                    const st = lstatSync(full);
                    if (st.size <= MAX_BYTES)
                        out.push({ rel: relative(this.root, full).split(sep).join("/"), mtimeMs: st.mtimeMs, size: st.size });
                }
            }
        };
        visit(this.root, 0);
        return out;
    }
    /** Incremental: re-extracts only new or changed files, drops deleted ones. */
    async index() {
        const seen = new Set();
        let indexed = 0, removed = 0;
        const failed = [];
        for (const f of this.walk()) {
            const id = idOf(f.rel);
            seen.add(id);
            const old = this.docs.get(id);
            if (old && old.mtimeMs === f.mtimeMs && old.size === f.size)
                continue;
            try {
                const pages = await extract(join(this.root, f.rel));
                this.docs.set(id, { id, path: f.rel, mtimeMs: f.mtimeMs, size: f.size, pages, scanned: pages.every((p) => !p.trim()) });
                indexed++;
            }
            catch {
                failed.push(f.rel);
            }
        }
        for (const id of [...this.docs.keys()])
            if (!seen.has(id)) {
                this.docs.delete(id);
                removed++;
            }
        if (indexed || removed || !this.exists())
            this.save();
        this.stats = undefined;
        return { indexed, removed, failed, total: this.docs.size };
    }
    exists() { try {
        lstatSync(this.indexFile);
        return true;
    }
    catch {
        return false;
    } }
    save() {
        mkdirSync(join(this.root, ".anqar"), { recursive: true });
        const tmp = this.indexFile + ".tmp";
        writeFileSync(tmp, JSON.stringify({ version: INDEX_VERSION, docs: [...this.docs.values()] }));
        renameSync(tmp, this.indexFile);
    }
    list() {
        return [...this.docs.values()]
            .map(({ id, path, pages, scanned, size, mtimeMs }) => ({ id, path, pages: pages.length, scanned, size, modified: new Date(mtimeMs).toISOString() }))
            .sort((a, b) => a.path.localeCompare(b.path));
    }
    read(id, pages) {
        const d = this.docs.get(id);
        if (!d)
            throw new Error(`document not found: ${id}`);
        const want = pages?.length ? pages : d.pages.map((_, i) => i + 1);
        return { id, path: d.path, totalPages: d.pages.length, scanned: d.scanned, pages: want.filter((p) => p >= 1 && p <= d.pages.length).map((p) => ({ page: p, text: d.pages[p - 1] })) };
    }
    build() {
        if (this.stats)
            return this.stats;
        const df = new Map(), tf = new Map(), len = new Map();
        let n = 0, total = 0;
        for (const d of this.docs.values()) {
            const t = [], l = [];
            for (const p of d.pages) {
                const m = new Map();
                const toks = tokenize(p);
                for (const w of toks)
                    m.set(w, (m.get(w) ?? 0) + 1);
                for (const w of m.keys())
                    df.set(w, (df.get(w) ?? 0) + 1);
                t.push(m);
                l.push(toks.length);
                n++;
                total += toks.length;
            }
            tf.set(d.id, t);
            len.set(d.id, l);
        }
        return (this.stats = { df, n, avg: n ? total / n : 0, tf, len });
    }
    /** BM25 over pages, with a small boost when query words appear in the file name. */
    search(query, limit = 10) {
        const q = [...new Set(tokenize(query))];
        if (!q.length)
            return [];
        const { df, n, avg, tf, len } = this.build();
        const k1 = 1.2, b = 0.75, hits = [];
        for (const d of this.docs.values()) {
            const name = new Set(tokenize(d.path));
            tf.get(d.id).forEach((m, i) => {
                let s = 0;
                for (const w of q) {
                    const f = m.get(w);
                    const idf = Math.log(1 + (n - (df.get(w) ?? 0) + 0.5) / ((df.get(w) ?? 0) + 0.5));
                    if (f)
                        s += idf * (f * (k1 + 1)) / (f + k1 * (1 - b + (b * len.get(d.id)[i]) / (avg || 1)));
                    if (name.has(w))
                        s += idf * 0.5;
                }
                if (s > 0 && q.some((w) => m.has(w)))
                    hits.push({ id: d.id, path: d.path, page: i + 1, score: +s.toFixed(4), snippet: snippet(d.pages[i], q) });
            });
        }
        return hits.sort((a, b) => b.score - a.score).slice(0, limit);
    }
}
function snippet(text, q, width = 240) {
    const lower = text.toLowerCase();
    let at = -1;
    for (const w of q) {
        const i = lower.search(new RegExp(`(^|[^\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, "u"));
        if (i >= 0 && (at < 0 || i < at))
            at = i;
    }
    const start = Math.max(0, at - width / 3);
    return (start > 0 ? "…" : "") + text.slice(start, start + width).replace(/\s+/g, " ").trim() + (start + width < text.length ? "…" : "");
}
