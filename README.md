# Multi-Document Intelligence Workbench

A full-stack TypeScript demo for uploading multiple documents, extracting their text, comparing selected fields, and presenting traceable findings.

## Stack
- React + TypeScript + Vite frontend
- Node.js + Express + TypeScript backend
- SQLite (`better-sqlite3`) for document metadata/content and analysis history
- `pdf-parse` for text-based PDFs; native UTF-8 ingestion for TXT and CSV
- Deterministic mock analysis engine (no API key required)

## Run locally
Requirements: Node.js 20+ and npm.

```bash
npm install
npm run install:all
npm run dev
```

Open the Vite URL printed in the terminal (normally http://localhost:5173). API runs on http://localhost:4000.

Run tests:

```bash
npm test
```

Build both applications:

```bash
npm run build
```

## Example workflow
1. Upload `samples/company-application.txt` and `samples/financial-summary.csv`.
2. Keep or edit the analysis instruction.
3. Click **Analyse documents**.
4. Review the comparison table and findings. The sample intentionally includes different company-name, revenue, and email values.

## Architecture
- `client/` contains the React user interface and calls the API over HTTP.
- `server/src/index.ts` exposes health, upload, analysis, and history endpoints.
- `server/src/parser.ts` handles format-specific extraction.
- `server/src/analyzer.ts` performs deterministic demo extraction/comparison while retaining each source filename.
- `server/src/db.ts` creates SQLite tables for documents and analysis history.

## API
- `GET /api/health` — health check
- `GET /api/documents` — list uploaded documents
- `POST /api/documents` — multipart upload; field name `documents`; up to 10 files, 10 MB each
- `POST /api/analyze` — JSON `{ "prompt": "...", "documentIds": [1,2] }`
- `GET /api/analyses` — recent analysis metadata

## Assumptions and limitations
- Supported formats: text-based PDF, TXT, CSV. Scanned/image PDFs need OCR and are rejected when no text can be extracted.
- The included analyser is a deterministic mock, not a true LLM. It detects a small set of labelled fields and compares exact values. It does not understand arbitrary natural-language instructions yet; the prompt is stored and displayed as analysis context.
- The current client removes a document from the selected in-memory list only; it does not delete its database record. Restarting the client or refreshing reloads all stored documents.
- SQLite is suitable for a local assessment/demo. A concurrent production service should use managed PostgreSQL.

## Security considerations
- File size/count limits and extension allow-list are applied at upload.
- Files are stored under the server's local `uploads/` directory only during extraction and then removed.
- Do not use real customer, banking, or confidential data for this exercise.
- Before production: validate actual file signatures/MIME, malware-scan uploads, authenticate/authorize users, isolate tenant data, encrypt storage and transport, add rate limits, audit logs, retention/deletion policies, and keep secrets in a managed secret store.

## Productionisation plan
Use an authenticated React client, a Node API, object storage with signed upload URLs, a queue for large extraction jobs, OCR for scanned files, chunking and retrieval for long documents, and an LLM provider returning schema-validated JSON. Persist extracted text and per-finding page/paragraph offsets so every finding links to a precise source location. Add observability, retries, cost controls, evaluation datasets, and human review for high-impact decisions.

## Automated tests
`server/src/analyzer.test.ts` checks mismatch detection and missing-field handling, including document provenance.

## AI-tool disclosure
This starter project was generated with ChatGPT assistance. The candidate should disclose any AI tools used during their own implementation and be prepared to explain architecture, trade-offs, and code personally. Create commits as you work; a suggested sequence is `chore: scaffold app`, `feat: document upload and extraction`, `feat: comparison analysis`, `test: analyzer coverage`, `docs: setup and architecture`.
