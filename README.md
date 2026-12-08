# Anqar Docs by NeuralQ

Search and summarise your own documents with Claude: PDF, Word (DOCX), TXT and Markdown files in the folder you are working in.

![Anqar Docs](icon.png)

## Use it

Open Claude Code (or a local Cowork session) in a folder of documents and ask, for example:

- "Summarise my Goa trip itinerary"
- "What does the product brief say about pricing?"
- "Which of my notes mention BM25?"

Claude searches the folder, reads the matching pages and answers with the file name and page for each fact.

## Tools

| Tool | What it does |
| --- | --- |
| `search_docs` | Full-text search (BM25) across the folder; returns file, page and a snippet |
| `list_docs` | Lists indexed documents with page counts; flags scanned PDFs that have no text |
| `read_doc` | Returns the text of a document, or only the pages you ask for |

All three tools are read-only. The plugin cannot change, move or delete files.

## What it runs, stores and sends

- Runs a local MCP server: `node dist/cli.js serve` (source in `dist/`, readable JavaScript compiled from TypeScript). Dependencies install from `package-lock.json`: the MCP SDK, Mozilla pdf.js (PDF text), mammoth (DOCX text) and zod.
- Reads supported files under the current folder. It skips hidden folders, `node_modules`, symbolic links and files over 100 MB, so it never follows a link outside the folder.
- Stores a search index at `.anqar/index.json` inside that folder. Delete the folder to remove it.
- Sends nothing over the network. There is no telemetry, no account and no NeuralQ server. Text you ask about is returned to Claude in your conversation, as with any file Claude reads.

Privacy policy: https://neuralq.in/anqar-docs/privacy · Support: admin@neuralq.in

Made by NeuralQ Systems Private Limited, India.
