# Anqar Docs by NeuralQ

Search and summarise your own documents with Claude: PDF, Word (DOCX), TXT and Markdown files in the folder you are working in.

![Anqar Docs](.claude-plugin/icon.png)

## Use it

Open Claude Code (or a local Cowork session) in a folder of documents and ask, for example:

- "Summarise my Goa trip itinerary"
- "What does the product brief say about pricing?"
- "Which of my notes mention BM25?"

Claude searches the folder, reads the matching pages and answers with the file name and page for each fact.

## What it reads, stores and sends

- This plugin is a skill only. It uses Claude's own file tools to read supported files under the current folder.
- It stores nothing and runs no code of its own.
- It sends nothing over the network. There is no telemetry, no account and no NeuralQ server. Text you ask about is returned to Claude in your conversation, as with any file Claude reads.

## Optional: full-text index connector

For BM25 search across large folders, install the Anqar Docs connector, a local read-only MCP server with `search_docs`, `list_docs` and `read_doc` tools. It lives on the [`mcp` branch](https://github.com/shivank-codes/anqar-docs-claude/tree/mcp) of this repository (`claude plugin install` from that branch, or the `.mcpb` bundle for Claude Desktop).

Privacy policy: https://neuralq.in/anqar-docs/privacy · Support: admin@neuralq.in

Made by NeuralQ Systems Private Limited, India.
