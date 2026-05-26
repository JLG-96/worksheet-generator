/**
 * Chunk + score retrieval.
 * Splits corpus into ~500–800 char chunks.
 * Scores each chunk by overlap with:
 *   - topic words
 *   - learning objectives keywords
 *   - subject words
 * Returns top 4–8 chunks as a single context string.
 */

function chunkText(text: string, targetSize: number = 700): string[] {
  const sentences = text.split(/(?<=[.!?])\s+/);
  const chunks: string[] = [];
  let current = '';

  for (const sentence of sentences) {
    if (current.length + sentence.length > targetSize && current.length > 0) {
      chunks.push(current.trim());
      current = '';
    }
    current += sentence + ' ';
  }
  if (current.trim().length > 50) {
    chunks.push(current.trim());
  }
  return chunks;
}

function tokenize(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3 && !['the', 'and', 'this', 'that', 'with', 'from', 'have', 'were', 'been', 'which', 'there', 'their', 'what', 'would', 'could', 'should'].includes(w))
  );
}

function scoreChunk(chunk: string, topicTokens: Set<string>, objTokens: Set<string>, subjectTokens: Set<string>): number {
  const chunkTokens = tokenize(chunk);

  let topicOverlap = 0;
  topicTokens.forEach((t) => {
    if (chunkTokens.has(t)) topicOverlap++;
  });

  let objOverlap = 0;
  objTokens.forEach((t) => {
    if (chunkTokens.has(t)) objOverlap++;
  });

  let subjectOverlap = 0;
  subjectTokens.forEach((t) => {
    if (chunkTokens.has(t)) subjectOverlap++;
  });

  return topicOverlap * 3 + objOverlap * 2 + subjectOverlap * 1;
}

export function retrieveContext(
  corpus: string,
  topic: string,
  learningObjectives: string,
  subject: string
): string {
  if (!corpus || corpus.trim().length < 50) {
    return '';
  }

  const topicTokens = tokenize(topic);
  const objTokens = tokenize(learningObjectives);
  const subjectTokens = tokenize(subject);

  const chunks = chunkText(corpus);

  if (chunks.length === 0) return corpus.slice(0, 3000);

  const scored = chunks.map((chunk) => ({
    chunk,
    score: scoreChunk(chunk, topicTokens, objTokens, subjectTokens),
  }));

  scored.sort((a, b) => b.score - a.score);

  // Take top 4–8 chunks (min 4, max 8)
  const topCount = Math.min(Math.max(4, Math.ceil(scored.length / 3)), 8);
  const topChunks = scored.slice(0, topCount);
  topChunks.sort((a, b) => scored.indexOf(a) - scored.indexOf(b));

  return topChunks
    .map((s) => s.chunk)
    .join('\n\n')
    .slice(0, 6000);
}
