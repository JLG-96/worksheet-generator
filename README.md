# StudyBug Resource Generator

## Architecture

- **frontend:** React + Vite + Tailwind (in the root directory)
- **backend:** Node.js + Express + TypeScript (in the `backend/` directory)

The backend extracts text from uploaded documents, retrieves relevant chunks, and generates worksheets using OpenAI (GPT-4o-mini). The frontend calls the backend via REST API.

## How to run

### 1. Backend

```bash
cd backend
cp .env.example .env   # Add your OPENAI_API_KEY
npm install
npx tsx src/index.ts
```

### 2. Frontend

```bash
# In the root directory
npm install
npm run dev
```

The frontend will start at `http://localhost:5173` and will proxy API calls to the backend at `http://localhost:3001`.

If you need to change the backend URL, set `VITE_API_URL` in a `.env` file in the root:

```
VITE_API_URL=http://localhost:3001
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| POST | `/ingest` | Upload file (PDF, DOCX, TXT) — returns `sourceId` |
| POST | `/generate` | Generate worksheet using sources + pasted text |
| POST | `/search_sources` | Search ingested sources by keyword |

## Quality

- Forbidden placeholders are automatically stripped.
- No judgement language in the mark scheme.
- Quick mode: low-stakes recall only, ≤ 12 marks.
- Source mode: fact-driven generation from uploaded context.
