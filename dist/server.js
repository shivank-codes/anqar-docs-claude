// Anqar Docs MCP server (stdio). Read-only access to one local folder chosen by the user.
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { Library } from "./core.js";
export const INSTRUCTIONS = `Anqar Docs gives read-only access to the user's local documents (PDF, DOCX, TXT, Markdown) in one folder they chose. Nothing leaves their computer except the text you request.
- To answer a question or summarise, call search_docs first, then read_doc on the best hits (pass only the pages you need).
- To summarise a whole document, call list_docs to find its id, then read_doc without pages.
- Cite the file name and page for every fact. If a document is marked scanned, it has no text layer: say so instead of guessing.`;
const MAX_CHARS = 60_000;
const RO = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };
const text = (v) => ({ content: [{ type: "text", text: typeof v === "string" ? v : JSON.stringify(v, null, 1) }] });
export function createServer(folder) {
    const lib = new Library(folder);
    let pending;
    const refresh = () => (pending ??= lib.index().finally(() => (pending = undefined)));
    const server = new McpServer({ name: "anqar-docs", version: "1.0.0" }, { instructions: INSTRUCTIONS });
    server.registerTool("search_docs", {
        title: "Search documents",
        description: "Full-text search across the user's local documents. Returns matching file, page and a short snippet, best match first.",
        inputSchema: { query: z.string().min(1).max(500).describe("Words to look for"), limit: z.number().int().min(1).max(50).optional().describe("Max results, default 10") },
        annotations: { title: "Search documents", ...RO },
    }, async ({ query, limit }) => {
        await refresh();
        const hits = lib.search(query, limit ?? 10);
        return text(hits.length ? hits : `No matches for "${query}" in ${lib.list().length} documents.`);
    });
    server.registerTool("list_docs", {
        title: "List documents",
        description: "List every indexed document with its id, path, page count and whether it is scanned (no text).",
        inputSchema: {},
        annotations: { title: "List documents", ...RO },
    }, async () => {
        const r = await refresh();
        return text({ folder: lib.root, documents: lib.list(), unreadable: r?.failed ?? [] });
    });
    server.registerTool("read_doc", {
        title: "Read document",
        description: "Return the text of a document by id (from search_docs or list_docs). Pass page numbers to read only those pages.",
        inputSchema: { id: z.string().regex(/^[0-9a-f]{12}$/).describe("Document id"), pages: z.array(z.number().int().min(1)).max(200).optional().describe("1-based page numbers") },
        annotations: { title: "Read document", ...RO },
    }, async ({ id, pages }) => {
        await refresh();
        try {
            const r = lib.read(id, pages);
            let used = 0;
            const out = [];
            for (const p of r.pages) {
                if (used + p.text.length > MAX_CHARS && out.length)
                    break;
                out.push(p);
                used += p.text.length;
            }
            const more = r.pages.slice(out.length).map((p) => p.page);
            return text({ ...r, pages: out, ...(more.length ? { truncated: true, remainingPages: more } : {}) });
        }
        catch (e) {
            return { ...text(e.message), isError: true };
        }
    });
    return { server, lib, refresh };
}
