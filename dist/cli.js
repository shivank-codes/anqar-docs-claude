#!/usr/bin/env node
// anqar index <dir> | anqar search "<q>" [dir] | anqar serve <dir>   (dir defaults to $ANQAR_FOLDER or cwd)
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { homedir } from "node:os";
import { Library } from "./core.js";
import { createServer } from "./server.js";
const [cmd, a, b] = process.argv.slice(2);
const folder = (p) => (p ?? process.env.ANQAR_FOLDER ?? process.cwd()).replace(/^~(?=$|\/)/, homedir());
async function main() {
    if (cmd === "index") {
        const r = await new Library(folder(a)).index();
        console.log(`indexed ${r.indexed}, removed ${r.removed}, total ${r.total}${r.failed.length ? `, unreadable: ${r.failed.join(", ")}` : ""}`);
    }
    else if (cmd === "search" && a) {
        const lib = new Library(folder(b));
        await lib.index();
        for (const h of lib.search(a))
            console.log(`${h.path} p${h.page}  ${h.snippet}`);
    }
    else if (cmd === "serve" || cmd === undefined) {
        console.log = console.info = console.warn = console.error; // stdout is the MCP channel
        const { server, refresh } = createServer(folder(a));
        await server.connect(new StdioServerTransport());
        refresh();
    }
    else {
        console.error('usage: anqar index <dir> | anqar search "<query>" [dir] | anqar serve <dir>');
        process.exit(2);
    }
}
main().catch((e) => { console.error(e?.message ?? e); process.exit(1); });
