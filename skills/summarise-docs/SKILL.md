---
name: summarise-docs
description: Use when the user asks to find, search, quote or summarise their own documents (PDF, Word/DOCX, TXT, Markdown) in the current folder, for example "summarise my Goa trip itinerary", "what does the product brief say about pricing", or "which of my notes mention BM25".
---

# Search and summarise local documents

Use the `anqar-docs` tools. They only read files in the current folder and its sub-folders.

1. Find the source. Call `search_docs` with the key words from the question. To summarise a named document, call `list_docs` and match the file name.
2. Read only what you need. Call `read_doc` with the document `id` and the page numbers from the search hits. Omit `pages` to read the whole document for a full summary. If the result says `truncated`, read `remainingPages` next.
3. Answer. Start with the direct answer or a 3 to 6 bullet summary, then cite each fact as `file name, p. N`.
4. If a document is marked `scanned`, it has no text layer. Say so and do not guess its contents.
5. If nothing matches, say which words you searched for and suggest other words.

Never claim a document says something that the returned text does not contain.
