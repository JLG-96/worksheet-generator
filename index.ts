import express from 'express';
import cors from 'cors';
import multer from 'multer';
import crypto from 'crypto';
import path from 'path';
import { extractText } from './extract';
import { retrieveContext } from './retrieval';
import { generateWorksheet } from './generator';

const app = express();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 30 * 1024 * 1024 } });

app.use(cors());
app.use(express.json({ limit: '50mb' }));

// ─── In-memory source store ──────────────────────────────────────────────
const sourceStore = new Map<string, { text: string; metadata: Record<string, any>; createdAt: Date }>();

// ─── GET /health ─────────────────────────────────────────────────────────
app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

// ─── POST /ingest ────────────────────────────────────────────────────────
app.post('/ingest', upload.single('file'), async (req, res) => {
  try {
    const file = req.file;
    if (!file) {
      return res.status(400).json({ error: 'No file uploaded.' });
    }

    const metadata = req.body.metadata ? JSON.parse(req.body.metadata) : {};
    const buffer = file.buffer;
    const ext = path.extname(file.originalname).toLowerCase();

    let extractedText: string;
    try {
      extractedText = await extractText(buffer, ext);
    } catch (extractErr: any) {
      return res.status(422).json({ error: `Text extraction failed: ${extractErr.message}` });
    }

    if (!extractedText || extractedText.trim().length < 20) {
      return res.status(422).json({ error: 'Extracted text is too short or empty. Try a different file format.' });
    }

    const sourceId = crypto.randomUUID();
    sourceStore.set(sourceId, { text: extractedText, metadata, createdAt: new Date() });

    const preview = extractedText.slice(0, 300).replace(/\s+/g, ' ').trim();

    res.json({
      sourceId,
      extractedTextPreview: preview + (extractedText.length > 300 ? '...' : ''),
      charCount: extractedText.length,
    });
  } catch (err: any) {
    res.status(500).json({ error: err.message });
  }
});

// ─── POST /generate ──────────────────────────────────────────────────────
app.post('/generate', async (req, res) => {
  try {
    const {
      topic,
      subject,
      yearGroup,
      level,
      resourceType,
      learningObjectives,
      subtopics,
      priorKnowledge,
      additionalNotes,
      mode,
      sourceIds,
      pastedText,
    } = req.body;

    if (!topic || !topic.trim()) {
      return res.status(400).json({ error: 'topic is required.' });
    }

    // Assemble corpus from sources + pasted text
    let corpus = pastedText || '';
    if (sourceIds && Array.isArray(sourceIds)) {
      for (const sid of sourceIds) {
        const stored = sourceStore.get(sid);
        if (stored) {
          corpus += '\n' + stored.text;
        }
      }
    }

    const retrievedContext = corpus
      ? retrieveContext(corpus, topic, learningObjectives || '', subject || '')
      : '';

    const worksheet = await generateWorksheet({
      topic: topic.trim(),
      subject: subject || '',
      yearGroup: yearGroup || '',
      level: level || '',
      resourceType: resourceType || 'Worksheet',
      learningObjectives: learningObjectives || '',
      subtopics: subtopics || '',
      priorKnowledge: priorKnowledge || '',
      additionalNotes: additionalNotes || '',
      mode: mode || (corpus ? 'source' : 'quick'),
      pastedText: pastedText || '',
      retrievedContext,
    });

    res.json({ worksheet });
  } catch (err: any) {
    console.error('Generate error:', err);
    res.status(500).json({ error: err.message || 'Generation failed.' });
  }
});

// ─── POST /search_sources ──────────────────────────────────────────────
app.post('/search_sources', (req, res) => {
  const { query } = req.body;
  if (!query || typeof query !== 'string') {
    return res.status(400).json({ error: 'query is required.' });
  }

  const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
  const results: { sourceId: string; title: string; snippet: string; score: number }[] = [];

  for (const [sourceId, entry] of sourceStore.entries()) {
    const text = entry.text.toLowerCase();
    const score = terms.reduce((acc, term) => acc + (text.includes(term) ? 1 : 0), 0);
    if (score > 0) {
      const snippet = entry.text.slice(0, 200).replace(/\s+/g, ' ').trim();
      const title = entry.metadata?.fileName || `Source ${sourceId.slice(0, 8)}`;
      results.push({ sourceId, title, snippet: snippet + '...', score });
    }
  }

  results.sort((a, b) => b.score - a.score);
  res.json({ results: results.slice(0, 10) });
});

// ─── Start server ──────────────────────────────────────────────────────
const PORT = parseInt(process.env.PORT || '3001');
app.listen(PORT, () => {
  console.log(`StudyBug backend listening on port ${PORT}`);
});
