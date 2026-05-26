const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3001';

export async function uploadFile(file: File): Promise<{ sourceId: string; extractedTextPreview: string; charCount: number }> {
  const formData = new FormData();
  formData.append('file', file);
  const res = await fetch(`${API_BASE}/ingest`, { method: 'POST', body: formData });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Upload failed' }));
    throw new Error(err.error || `Upload failed with status ${res.status}`);
  }
  return res.json();
}

export async function generateWorksheet(params: {
  topic: string;
  subject?: string;
  yearGroup?: string;
  level?: string;
  resourceType?: string;
  learningObjectives?: string;
  subtopics?: string;
  priorKnowledge?: string;
  additionalNotes?: string;
  mode?: 'source' | 'quick';
  sourceIds?: string[];
  pastedText?: string;
}): Promise<any> {
  const res = await fetch(`${API_BASE}/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Generation failed' }));
    throw new Error(err.error || `Generation failed with status ${res.status}`);
  }
  const data = await res.json();
  return data.worksheet;
}

export async function searchSources(query: string): Promise<{ sourceId: string; title: string; snippet: string; score: number }[]> {
  const res = await fetch(`${API_BASE}/search_sources`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query }),
  });
  if (!res.ok) return [];
  const data = await res.json();
  return data.results || [];
}
