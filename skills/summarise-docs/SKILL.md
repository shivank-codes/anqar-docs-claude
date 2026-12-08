---
name: summarise-docs
description: Use when the user asks to find, search, quote or summarise their own documents (PDF, Word/DOCX, TXT, Markdown) in the current folder, for example "summarise my Goa trip itinerary", "what does the product brief say about pricing", or "which of my notes mention BM25".
---

# Search and summarise local documents

Work only with files in the current folder and its sub-folders. Do not upload or send document contents anywhere.

1. Find candidates. List the folder for `*.pdf`, `*.docx`, `*.txt` and `*.md` files. For text and Markdown files, search their contents for the key words from the question. For a named document, match the file name.
2. Read only what you need. Open PDFs and text files with the file reading tool, a page range at a time for long PDFs. For a full summary, read the whole document in page ranges.
3. Answer. Start with the direct answer or a 3 to 6 bullet summary, then cite each fact as `file name, p. N` (or `file name` for files without pages).
4. If a PDF has no text layer (a scan), say so and do not guess its contents.
5. If nothing matches, say which words you searched for and suggest other words.

Never claim a document says something that the file does not contain.

For a faster full-text index across many documents, the optional Anqar Docs connector is described in the README.
