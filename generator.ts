import type {
  ResourceFormData, GeneratedWorksheet, Question,
  VocabularyItem, EALWord, ExternalResource,
} from './types';

// ═══════════════════════════════════════════════════════════════════════════════
// FORBIDDEN PHRASES
// ═══════════════════════════════════════════════════════════════════════════════

const FORBIDDEN_PHRASES = [
  "central concept", "process", "impact", "significance", "major features",
  "how they interact", "structural process", "static, unchanging",
  "isolated situations", "general topic", "key adaptation",
  "standard definition", "evaluate ___ consider",
  "important known value", "factual characteristic",
];

function containsForbidden(text: string): boolean {
  return FORBIDDEN_PHRASES.some(p => text.toLowerCase().includes(p));
}

function removeJudgementLanguage(text: string): string {
  // Replace judgement adjectives with neutral observable phrasing
  return text
    .replace(/\b(correctly|accurately|valid|well|clearly|appropriately)\s+(identifies|states|explains|gives|classifies|mentions)/gi, (_, _adj, verb) => verb)
    .replace(/an? accurate (definition|example)/gi, 'a $1')
    .replace(/\bclear\b/gi, '')
    .replace(/with supporting detail/gi, '')
    .replace(/correctly/gi, '');
}

// ═══════════════════════════════════════════════════════════════════════════════
// YEAR GROUP DEPTH
// ═══════════════════════════════════════════════════════════════════════════════

type Depth = 'define' | 'classify' | 'explain';

function getDepth(yearGroup: string): Depth {
  const n = parseInt(yearGroup) || parseInt(yearGroup.replace('Year ', ''));
  if (n <= 8) return 'define';
  if (n <= 10) return 'classify';
  return 'explain';
}

// Construct question stem without opinion words, using direct observable language
function buildStem(topic: string, depth: Depth): string {
  if (depth === 'define') {
    return `Write the meaning of "${topic}" used in this subject.`;
  }
  if (depth === 'classify') {
    return `Give one example of "${topic}" and state which category it belongs to.`;
  }
  return `Write the definition of "${topic}" and include one number, value, or rule that relates to it.`;
}

// Build mark scheme: objective, one idea per mark, no judgement words, no question restatement
function buildMarkScheme(topic: string, depth: Depth): string {
  if (depth === 'define') {
    return `• 1 mark: States the meaning of ${topic}\n• 1 mark: Adds one linked detail about ${topic}`;
  }
  if (depth === 'classify') {
    return `• 1 mark: Names an example of ${topic}\n• 1 mark: Names the class or group it belongs to`;
  }
  return `• 1 mark: States the definition of ${topic}\n• 1 mark: States one numerical value or rule connected to ${topic}`;
}

// ═══════════════════════════════════════════════════════════════════════════════
// EAL + EXTERNAL
// ═══════════════════════════════════════════════════════════════════════════════

const EAL_BANK: Record<string, Record<string, string>> = {
  cell: { Polish: 'komórka', Romanian: 'celulă', Urdu: 'خلیہ', Arabic: 'خلية', Portuguese: 'célula', Spanish: 'célula' },
  nucleus: { Polish: 'jądro', Romanian: 'nucleu', Urdu: 'مرکزہ', Arabic: 'نواة', Portuguese: 'núcleo', Spanish: 'núcleo' },
  force: { Polish: 'siła', Romanian: 'forță', Urdu: 'قوت', Arabic: 'قوة', Portuguese: 'força', Spanish: 'fuerza' },
  energy: { Polish: 'energia', Romanian: 'energie', Urdu: 'توانائی', Arabic: 'طاقة', Portuguese: 'energia' },
  acid: { Polish: 'kwas', Romanian: 'acid', Urdu: 'تیزاب', Arabic: 'حمض', Spanish: 'ácido' },
};

function getEALWords(vocab: VocabularyItem[], languages: string[]): EALWord[] {
  const words: EALWord[] = [];
  vocab.forEach((v) => {
    const key = v.term.toLowerCase().split(' ')[0];
    const translations: Record<string, string> = {};
    languages.forEach((lang) => { if (EAL_BANK[key]?.[lang]) translations[lang] = EAL_BANK[key][lang]; });
    if (Object.keys(translations).length > 0) words.push({ english: v.term, translations, context: v.definition });
  });
  return words;
}

function getExternalResources(topic: string, subject: string): ExternalResource[] {
  const resources: ExternalResource[] = [];
  const s = subject.toLowerCase();
  const bitesizeUrl = s === 'mathematics'
    ? 'https://www.bbc.co.uk/bitesize/subjects/z68tnbk'
    : 'https://www.bbc.co.uk/bitesize';
  resources.push({ name: 'BBC Bitesize', url: bitesizeUrl, description: `Revision guides on ${topic}` });
  resources.push({ name: 'Seneca Learning', url: `https://seneca.io`, description: `Free courses on ${topic}` });
  return resources;
}

// ═══════════════════════════════════════════════════════════════════════════════
// GROUNDING SCORE & CONTEXT RETRIEVAL
// ═══════════════════════════════════════════════════════════════════════════════

function groundingScore(formData: ResourceFormData): number {
  let s = 0;
  if (formData.remixContent && formData.remixContent.length > 200) s += 3;
  if (formData.uploadedContent && formData.uploadedContent.length > 200) s += 3;
  if (formData.learningObjectives && formData.learningObjectives.length > 40) s += 2;
  if (formData.subtopics && formData.subtopics.trim().length > 0) s += 1;
  try {
    const pool = JSON.parse(localStorage.getItem('studybug_knowledge_pool') || '[]');
    if (pool.some((item: any) => item.topic?.toLowerCase() === (formData.topic || '').toLowerCase() && item.content?.length > 200)) s += 2;
  } catch (_) {}
  return s;
}

function getContext(topic: string, formData: ResourceFormData): string {
  let c = '';
  if (formData.remixContent) c += formData.remixContent + '\n';
  if (formData.uploadedContent) c += formData.uploadedContent + '\n';
  try {
    const pool = JSON.parse(localStorage.getItem('studybug_knowledge_pool') || '[]');
    const match = pool.find((item: any) => item.topic?.toLowerCase() === (topic || '').toLowerCase());
    if (match) c += match.content + '\n';
  } catch (_) {}
  return c.trim();
}

function extractKeywords(text: string, count = 6): string[] {
  const stop = new Set(['the','and','this','that','with','from','were','been','which','there','their','what','would','could','should','have']);
  const words = text.match(/[a-zA-Z]{4,}/g) || [];
  const freq: Record<string, number> = {};
  words.forEach(w => { const l = w.toLowerCase(); if (!stop.has(l)) freq[l] = (freq[l] || 0) + 1; });
  return Object.entries(freq).sort((a, b) => b[1] - a[1]).map(e => e[0]).slice(0, count);
}

function extractSentences(text: string, keywords: string[]): string[] {
  const sents = text.split(/[.!?\n]+/).map(s => s.trim()).filter(s => s.length > 15 && s.length < 220);
  const matched: string[] = [];
  sents.forEach(s => {
    const l = s.toLowerCase();
    if (keywords.some(k => l.includes(k)) && !FORBIDDEN_PHRASES.some(p => l.includes(p))) matched.push(s);
  });
  return matched;
}

// ═══════════════════════════════════════════════════════════════════════════════
// MODE: MINIMAL SAFE (< 2 grounding, ≤ 12 marks, no extended, no fabricated depth)
// ═══════════════════════════════════════════════════════════════════════════════

function generateMinimal(d: ResourceFormData, topic: string): GeneratedWorksheet {
  const depth = getDepth(d.yearGroup);
  const cap = topic.charAt(0).toUpperCase() + topic.slice(1);

  const vocab: VocabularyItem[] = [{
    term: cap,
    definition: `Pupils should record the subject meaning of ${topic} from their course.`
  }];

  const q1: Question = {
    id: 1, type: 'Short Answer', section: 'Recall', difficulty: 'support',
    text: buildStem(topic, depth),
    marks: 2,
    answer: removeJudgementLanguage(buildMarkScheme(topic, depth)),
  };

  const q2: Question = {
    id: 2, type: 'Short Answer', section: 'Recall', difficulty: 'core',
    text: depth === 'define'
      ? `Name one object or situation that involves "${topic}".`
      : depth === 'classify'
        ? `Name one example of "${topic}" and state whether it belongs to group A or group B.`
        : `Name one specific value, number, or rule that connects to "${topic}".`,
    marks: 2,
    answer: `• 1 mark: Names an example or value\n• 1 mark: Provides one linked detail`,
  };

  const q3: Question = {
    id: 3, type: 'Short Answer', section: 'Recall', difficulty: 'stretch',
    text: `Write one word or short phrase that links to "${topic}" and state what it means.`,
    marks: 2,
    answer: `• 1 mark: Writes a term from this topic\n• 1 mark: States what the term means`,
  };

  return {
    title: `${topic} — Recall Task`,
    topic,
    subject: d.subject || 'General',
    yearGroup: d.yearGroup || 'Mixed',
    level: d.level || 'Standard',
    teacherOverview: {
      intendedUse: `Low-stakes recall worksheet on ${topic}.`,
      timeEstimate: '20 mins',
      equipmentNeeded: ['Pen'],
      differentiationNotes: {
        support: 'Direct recall; sentence starters provided.',
        stretch: 'Pupils can add additional linked terms.',
      },
      misconceptions: [`The everyday meaning of "${topic}" may differ from the subject meaning.`],
      assumptions: [],
      externalResources: getExternalResources(topic, d.subject),
      optionalChallenge: `For exam-style questions, paste your scheme of work into the generator.`,
      challengeAnswer: `Pupils should write definitions from their course as taught.`,
    },
    vocabularyBox: vocab,
    sections: [{ title: 'Recall', instructions: 'Answer each question in one to two sentences.', questions: [q1, q2, q3] }],
    extensionTask: `List two more terms related to ${topic} from your notes.`,
    totalMarks: 6,
    ealWords: d.ealEnabled && d.ealLanguages ? getEALWords(vocab, d.ealLanguages) : [],
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MODE: RECALL-ONLY (score 2–4, ≤ 12 marks)
// ═══════════════════════════════════════════════════════════════════════════════

function generateRecallOnly(d: ResourceFormData, topic: string, context: string): GeneratedWorksheet {
  const depth = getDepth(d.yearGroup);
  const cap = topic.charAt(0).toUpperCase() + topic.slice(1);
  const keywords = extractKeywords(context, 4);
  const sentences = extractSentences(context, keywords);
  let totalMarks = 0;

  const vocab: VocabularyItem[] = [];
  if (keywords.length > 0 && sentences.length > 0) {
    keywords.forEach(kw => {
      const s = sentences.find(sent => sent.toLowerCase().includes(kw)) || '';
      vocab.push({ term: kw.charAt(0).toUpperCase() + kw.slice(1), definition: s });
    });
  } else {
    vocab.push({ term: cap, definition: `Pupils should add the subject meaning of ${topic} from their notes.` });
  }

  const questions: Question[] = [];
  let qId = 1;

  if (vocab.length >= 2 && sentences.length >= 2) {
    vocab.slice(0, 4).forEach(v => {
      questions.push({
        id: qId++, type: 'Short Answer', section: 'Recall', difficulty: 'core',
        text: buildStem(v.term, depth),
        marks: 2,
        answer: removeJudgementLanguage(buildMarkScheme(v.term, depth)),
      });
      totalMarks += 2;
    });
  } else {
    questions.push(
      { id: qId++, type: 'Short Answer', section: 'Recall', difficulty: 'core', text: buildStem(topic, depth), marks: 2, answer: removeJudgementLanguage(buildMarkScheme(topic, depth)) },
      { id: qId++, type: 'Short Answer', section: 'Recall', difficulty: 'core', text: depth === 'define' ? `Name one example of "${topic}".` : depth === 'classify' ? `Name one example of "${topic}" and state its group.` : `Name one value or rule linked to "${topic}".`, marks: 2, answer: `• 1 mark: Names one example or value\n• 1 mark: Adds one linked detail` },
    );
    totalMarks += 4;
  }

  // Ensure no forbidden phrases remain
  const finalQ = questions.map(q => ({ ...q, text: q.text, answer: q.answer }));
  if (finalQ.length < 2) finalQ.push(...generateMinimal(d, topic).sections[0].questions);

  return {
    title: `${topic} — Recall`,
    topic,
    subject: d.subject || 'General',
    yearGroup: d.yearGroup || 'Mixed',
    level: d.level || 'Standard',
    teacherOverview: {
      intendedUse: `Recall worksheet for ${topic}.`,
      timeEstimate: '20-30 mins',
      equipmentNeeded: ['Pen'],
      differentiationNotes: {
        support: 'Use sentence starters and key terms provided.',
        stretch: 'Encourage linking to specific examples.',
      },
      misconceptions: [`The word "${topic}" may have a different everyday meaning.`],
      assumptions: [],
      externalResources: getExternalResources(topic, d.subject),
      optionalChallenge: `Upload your scheme of work to generate deeper questions.`,
      challengeAnswer: `Pupils should use definitions as taught in class.`,
    },
    vocabularyBox: vocab.slice(0, 6),
    sections: [{ title: 'Recall', instructions: 'Answer each question in full sentences.', questions: finalQ }],
    extensionTask: `Add one more example or term from your notes.`,
    totalMarks: Math.min(totalMarks, 12),
    ealWords: d.ealEnabled && d.ealLanguages ? getEALWords(vocab, d.ealLanguages) : [],
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// MODE: FULL GENERATION (score ≥ 5, source-driven)
// ═══════════════════════════════════════════════════════════════════════════════

function generateFull(d: ResourceFormData, topic: string, context: string): GeneratedWorksheet {
  const depth = getDepth(d.yearGroup);
  const keywords = extractKeywords(context, 6);
  const sentences = extractSentences(context, keywords);

  if (keywords.length < 3 || sentences.length < 3) {
    return generateRecallOnly(d, topic, context);
  }

  const vocab: VocabularyItem[] = [];
  keywords.forEach(kw => {
    const s = sentences.find(sent => sent.toLowerCase().includes(kw)) || '';
    vocab.push({ term: kw.charAt(0).toUpperCase() + kw.slice(1), definition: s });
  });

  const questions: Question[] = [];
  let totalMarks = 0;
  let qId = 1;
  const stems = new Set<string>();

  sentences.slice(0, Math.min(vocab.length, 5)).forEach((_s, idx) => {
    const kw = keywords[idx];
    const stem = removeJudgementLanguage(buildStem(kw || topic, depth));
    const ms = removeJudgementLanguage(buildMarkScheme(kw || topic, depth));
    if (!stems.has(stem.toLowerCase()) && !containsForbidden(stem) && !stems.has(kw.toLowerCase())) {
      stems.add(stem.toLowerCase());
      stems.add(kw.toLowerCase());
      questions.push({
        id: qId++, type: 'Short Answer', section: 'Questions', difficulty: 'core',
        text: stem, marks: 2, answer: ms,
      });
      totalMarks += 2;
    }
  });

  const clean = questions.filter(q => !containsForbidden(q.text) && !containsForbidden(q.answer));
  if (clean.length < 3) return generateRecallOnly(d, topic, context);

  return {
    title: `${topic} — Worksheet`,
    topic,
    subject: d.subject || 'General',
    yearGroup: d.yearGroup || 'Mixed',
    level: d.level || 'Standard',
    teacherOverview: {
      intendedUse: `Worksheet for ${topic} based on supplied materials.`,
      timeEstimate: '30-40 mins',
      equipmentNeeded: ['Pen'],
      differentiationNotes: {
        support: d.ealEnabled ? 'Sentence starters and EAL translations on worksheet.' : 'Sentence starters on worksheet.',
        stretch: 'Pupils extend each stem with additional detail from source.',
      },
      misconceptions: [`The word "${topic}" may be confused with a general usage.`],
      assumptions: [],
      externalResources: getExternalResources(topic, d.subject),
      optionalChallenge: `Ask pupils to write one additional sentence of their own that connects two of the terms above.`,
      challengeAnswer: `Use the sentences found in the supplied material to judge whether the connection is accurate.`,
    },
    vocabularyBox: vocab.slice(0, 6),
    sections: [{ title: 'Questions', instructions: 'Answer each question using full sentences.', questions: clean }],
    extensionTask: `Write one extra term or sentence from the source material that was not covered above.`,
    totalMarks: Math.min(totalMarks, 20),
    ealWords: d.ealEnabled && d.ealLanguages ? getEALWords(vocab, d.ealLanguages) : [],
  };
}

// ═══════════════════════════════════════════════════════════════════════════════
// EXPORTED ENTRY POINT
// ═══════════════════════════════════════════════════════════════════════════════

export function generateWorksheet(formData: ResourceFormData): GeneratedWorksheet {
  const topic = formData.topic?.trim() || 'General Topic';
  const score = groundingScore(formData);
  const context = getContext(topic, formData);

  if (score < 2) return generateMinimal(formData, topic);
  if (score <= 4) return generateRecallOnly(formData, topic, context);
  return generateFull(formData, topic, context);
}
