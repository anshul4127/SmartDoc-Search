# Document Search Engine

Mini search engine: upload TXT/PDF/DOCX files, autocomplete via Trie,
fast lookup via Inverted Index, ranked results, Fuse.js fuzzy fallback.

## Setup
1. npm install
2. cp .env.example .env  (fill MONGO_URI and JWT_SECRET)
3. npm run dev

## API
- POST /api/auth/register
- POST /api/auth/login
- POST /api/documents/upload  (multipart form: file, title) [Bearer token]
- GET  /api/documents          [Bearer token]
- GET  /api/documents/:id      [Bearer token]
- GET  /api/search/autocomplete?q=prefix
- GET  /api/search?q=your+query