import { useState } from 'react';
import { uploadFile } from '../utils/api';
import {
  Wand2, RotateCcw, ChevronDown, ChevronUp,
  Languages, Sparkles, Zap, BookOpen, Target, RefreshCw, FileText, Upload,
} from 'lucide-react';
import { cn } from '../utils/cn';
import type { ResourceFormData } from '../types';
import {
  RESOURCE_TYPES, SUBJECTS, YEAR_GROUPS, LEVELS,
  QUESTION_TYPE_OPTIONS, EAL_LANGUAGES, DEFAULT_FORM_DATA,
} from '../types';

interface Props {
  onGenerate: (data: ResourceFormData) => void;
}

export default function ResourceForm({ onGenerate }: Props) {
  const [formData, setFormData] = useState<ResourceFormData>({ ...DEFAULT_FORM_DATA });
  const [showOptions, setShowOptions] = useState(false);
  const [showEAL, setShowEAL] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [uploadedFileName, setUploadedFileName] = useState('');
  const [showRemix, setShowRemix] = useState(false);
  const [remixFileName, setRemixFileName] = useState('');
  const [remixDetected, setRemixDetected] = useState<{ topic: string; questionTypes: string[]; numQuestions: number } | null>(null);

  const update = <K extends keyof ResourceFormData>(key: K, value: ResourceFormData[K]) => {
    setFormData((prev) => ({ ...prev, [key]: value }));
  };

  const toggleQT = (type: string) => {
    setFormData((prev) => ({
      ...prev,
      questionTypes: prev.questionTypes.includes(type)
        ? prev.questionTypes.filter((t) => t !== type)
        : [...prev.questionTypes, type],
    }));
  };

  const toggleLang = (lang: string) => {
    setFormData((prev) => ({
      ...prev,
      ealLanguages: prev.ealLanguages.includes(lang)
        ? prev.ealLanguages.filter((l) => l !== lang)
        : [...prev.ealLanguages, lang],
    }));
  };

  // Persist extracted content to studybug_knowledge_pool immediately so future generations use it
  const cacheKnowledge = (topic: string, text: string) => {
    if (!topic || text.length < 20) return;
    try {
      const current = localStorage.getItem('studybug_knowledge_pool');
      const pool: { topic: string; content: string }[] = current ? JSON.parse(current) : [];
      // Remove any duplicate for the same topic
      const next = pool.filter((item) => item.topic.toLowerCase() !== topic.toLowerCase());
      next.push({ topic, content: text });
      localStorage.setItem('studybug_knowledge_pool', JSON.stringify(next));
    } catch (err) {
      // Ignore
    }
  };

  const analyseRemixContent = (content: string) => {
    if (content.length < 50) { setRemixDetected(null); return; }
    const lower = content.toLowerCase();
    const topicKeywords: Record<string, string[]> = {
      'Cells': ['cell membrane', 'nucleus', 'cytoplasm', 'mitochondria', 'chloroplast', 'organelle', 'ribosome'],
      'Digestion': ['digestion', 'enzyme', 'amylase', 'protease', 'lipase', 'stomach', 'intestine', 'bile', 'villi'],
      'Forces': ['force', 'newton', 'friction', 'gravity', 'resultant', 'acceleration', 'terminal velocity'],
      'Energy': ['kinetic', 'potential', 'thermal', 'efficiency', 'conservation', 'power', 'joule'],
      'Photosynthesis': ['photosynthesis', 'chlorophyll', 'glucose', 'stomata', 'carbon dioxide', 'limiting factor'],
      'Respiration': ['respiration', 'aerobic', 'anaerobic', 'atp', 'glucose', 'oxygen', 'lactic acid'],
      'Algebra': ['equation', 'variable', 'coefficient', 'simplify', 'substitute', 'expression', 'solve'],
      'Fractions': ['fraction', 'numerator', 'denominator', 'equivalent', 'simplify', 'mixed number'],
      'Macbeth': ['macbeth', 'lady macbeth', 'witches', 'duncan', 'shakespeare', 'tragedy', 'ambition'],
      'World War': ['world war', 'trench', 'alliance', 'treaty', 'armistice', 'propaganda', 'ww1', 'ww2'],
      'Tectonic Plates': ['tectonic', 'plate boundary', 'earthquake', 'volcano', 'subduction', 'mantle'],
      'Rivers': ['river', 'meander', 'tributary', 'erosion', 'deposition', 'flood', 'source'],
      'Atoms': ['atom', 'proton', 'neutron', 'electron', 'nucleus', 'element', 'compound', 'ion'],
      'Crime': ['crime', 'criminal', 'offence', 'sentence', 'reoffend', 'prison', 'rehabilitat'],
    };
    let bestTopic = ''; let bestScore = 0;
    for (const [topic, keywords] of Object.entries(topicKeywords)) {
      const score = keywords.filter((kw) => lower.includes(kw.toLowerCase())).length;
      if (score > bestScore) { bestScore = score; bestTopic = topic; }
    }
    if (!bestTopic) {
      const lines = content.split('\n').filter((l) => l.trim().length > 5 && l.trim().length < 100);
      if (lines.length > 0) {
        const firstLine = lines[0].trim().replace(/^(part|section|q|question|#|\d+[\.\)])/i, '').trim();
        if (firstLine.length > 3 && firstLine.length < 60) bestTopic = firstLine;
      }
    }

    if (bestTopic) {
      update('topic', bestTopic);
      cacheKnowledge(bestTopic, content);
    } else if (formData.topic) {
      cacheKnowledge(formData.topic, content);
    }

    const detectedTypes: string[] = [];
    if (lower.includes('multiple choice') || /\ba\)\s.*b\)\s.*c\)/s.test(lower)) detectedTypes.push('Multiple Choice');
    if (lower.includes('true') && lower.includes('false')) detectedTypes.push('True/False');
    if (lower.includes('match')) detectedTypes.push('Matching');
    if (lower.includes('fill in') || lower.includes('complete')) detectedTypes.push('Fill in the Blanks');
    if (lower.includes('calculate') || lower.includes('work out')) detectedTypes.push('Calculations');
    if (lower.includes('explain') || lower.includes('describe') || lower.includes('state')) detectedTypes.push('Short Answer');
    if (lower.includes('evaluate') || lower.includes('discuss') || /\([689] marks?\)/i.test(lower)) detectedTypes.push('Extended Response');
    if (detectedTypes.length === 0) detectedTypes.push('Short Answer', 'Multiple Choice');
    const numberMatches = content.match(/\b\d+[\.\)]\s/g);
    const qCount = numberMatches ? Math.min(numberMatches.length, 25) : 8;
    setRemixDetected({ topic: bestTopic || 'Unknown', questionTypes: detectedTypes, numQuestions: Math.max(3, qCount) });
    if (detectedTypes.length > 0) update('questionTypes', detectedTypes);
    if (qCount >= 3) update('numQuestions', Math.max(3, qCount));
  };

  const canGenerate = formData.topic.trim().length > 0;

  const handleGenerate = () => {
    if (!canGenerate) return;
    setGenerating(true);
    if (formData.uploadedContent) cacheKnowledge(formData.topic, formData.uploadedContent);
    if (formData.remixContent) cacheKnowledge(formData.topic, formData.remixContent);
    setTimeout(() => { onGenerate(formData); setGenerating(false); }, 400);
  };

  return (
    <div className="space-y-6">
      {/* ═══ HERO ═══ */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-violet-50 border border-violet-200 text-violet-700 text-xs font-semibold">
          <Sparkles className="w-3 h-3" />
          Any topic, any subject, any year group
        </div>
        <h2 className="text-3xl sm:text-4xl font-extrabold text-gray-900 tracking-tight">
          Create a worksheet in seconds
        </h2>
        <p className="text-gray-500 max-w-md mx-auto text-sm">
          Add title, options, or upload information directly to generate tailored resources instantly.
        </p>
      </div>

      {/* ═══ TOPIC/TITLE INPUT ═══ */}
      <div className="relative">
        <div className="bg-white rounded-2xl border-2 border-violet-200 shadow-lg shadow-violet-100/50 p-1 flex items-center gap-1">
          <div className="flex-1 flex items-center gap-3 px-4">
            <Target className="w-5 h-5 text-violet-400 shrink-0" />
            <input
              type="text"
              value={formData.topic}
              onChange={(e) => update('topic', e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && canGenerate && handleGenerate()}
              placeholder="Add title..."
              className="w-full py-3.5 text-base text-gray-800 placeholder:text-gray-400 bg-transparent focus:outline-none"
              autoFocus
            />
          </div>
          <button
            onClick={handleGenerate}
            disabled={!canGenerate || generating}
            className={cn(
              'shrink-0 flex items-center gap-2 px-5 py-3 rounded-xl font-semibold text-sm transition-all',
              canGenerate
                ? 'bg-violet-600 text-white shadow-md shadow-violet-200 hover:bg-violet-700 active:scale-[0.97]'
                : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            )}
          >
            {generating ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /></>
            ) : (
              <><Wand2 className="w-4 h-4" /> <span className="hidden sm:inline">Generate</span></>
            )}
          </button>
        </div>
        {!canGenerate && (
          <p className="text-center text-xs text-gray-400 mt-2">Just type a title and press Enter</p>
        )}
      </div>

      {/* ═══ QUICK PICKS (Options directly underneath) ═══ */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <QuickSelect label={formData.resourceType} options={RESOURCE_TYPES} onChange={(v) => update('resourceType', v)} />
        <span className="text-gray-300">·</span>
        <QuickSelect label={formData.subject} options={SUBJECTS} onChange={(v) => update('subject', v)} />
        <span className="text-gray-300">·</span>
        <QuickSelect label={formData.yearGroup} options={YEAR_GROUPS} onChange={(v) => update('yearGroup', v)} />
        <span className="text-gray-300">·</span>
        <QuickSelect label={formData.level} options={LEVELS} onChange={(v) => update('level', v)} />
      </div>

      {/* ═══ MORE OPTIONS TOGGLE ═══ */}
      <button onClick={() => setShowOptions(!showOptions)}
        className="w-full flex items-center justify-center gap-2 py-2 text-sm font-medium text-gray-400 hover:text-violet-600 transition-colors">
        {showOptions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
        {showOptions ? 'Hide options' : 'More options to refine'}
      </button>

      {/* ═══ EXPANDABLE OPTIONS ═══ */}
      {showOptions && (
        <div className="space-y-4 animate-[fadeIn_0.2s_ease-out]">
          {/* Question types */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            <div className="flex items-center gap-2"><Zap className="w-4 h-4 text-violet-500" /><h3 className="text-sm font-bold text-gray-800">Question Types</h3></div>
            <div className="flex flex-wrap gap-2">
              {QUESTION_TYPE_OPTIONS.map((type) => {
                const sel = formData.questionTypes.includes(type);
                return (
                  <button key={type} onClick={() => toggleQT(type)}
                    className={cn('px-3 py-1.5 rounded-lg text-xs font-medium border transition-all',
                      sel ? 'bg-violet-50 border-violet-300 text-violet-700' : 'bg-gray-50 border-gray-200 text-gray-500 hover:border-gray-300'
                    )}>{type}</button>
                );
              })}
            </div>
            
            <div className="p-3 bg-violet-50/50 rounded-xl border border-violet-100 space-y-1.5 text-xs text-gray-600">
              <p className="font-bold text-violet-800">What each question type is good for:</p>
              <ul className="space-y-1.5">
                <li><strong className="text-violet-700">Multiple Choice:</strong> Great for testing key facts and quick definitions without bias. Easy to mark.</li>
                <li><strong className="text-violet-700">Short Answer:</strong> Ideal for specific explanations and direct recall of concepts.</li>
                <li><strong className="text-violet-700">Extended Response:</strong> Best for assessing deep analysis, explanations, and long-form sentence structure.</li>
                <li><strong className="text-violet-700">Calculations:</strong> Assesses formula accuracy, numerical fluency, and conversions.</li>
                <li><strong className="text-violet-700">Fill in the Blanks & Matching:</strong> Scaffolds learning. Excellent for vocabulary, literacy, and supporting EAL students.</li>
                <li><strong className="text-violet-700">True/False:</strong> Identifies common student misconceptions quickly.</li>
              </ul>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Total Questions: {formData.numQuestions}</label>
              <input type="range" min={3} max={25} value={formData.numQuestions} onChange={(e) => update('numQuestions', parseInt(e.target.value))} className="w-full accent-violet-600" />
            </div>
          </div>

          {/* Content & Upload Info */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-4">
            <div className="flex items-center gap-2"><BookOpen className="w-4 h-4 text-violet-500" /><h3 className="text-sm font-bold text-gray-800">Knowledge & Source Upload</h3><span className="text-[10px] text-gray-400 font-medium">Auto-saves to improve future generation</span></div>
            <p className="text-xs text-gray-500 bg-violet-50 p-2 rounded-lg">💡 <strong>Tip:</strong> Paste your scheme of work or textbook notes below. All uploaded or pasted content is indexed to make future worksheets smarter.</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Subtopics</label>
                <input type="text" value={formData.subtopics} onChange={(e) => update('subtopics', e.target.value)} placeholder="e.g., Plant cells, Animal cells" className="form-input" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Prior Knowledge</label>
                <input type="text" value={formData.priorKnowledge} onChange={(e) => update('priorKnowledge', e.target.value)} placeholder="What do students already know?" className="form-input" />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Learning Objectives</label>
              <textarea value={formData.learningObjectives} onChange={(e) => update('learningObjectives', e.target.value)} placeholder="What should students know/be able to do?" rows={2} className="form-input resize-none" />
            </div>

            <div className="space-y-3">
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider">Related Documents Upload</label>
              <p className="text-xs text-gray-500">
                Upload your Word Doc, PowerPoint, PDF, Scheme of Work, or past worksheet to automatically customize this resource.
              </p>
              <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-gray-300 hover:border-violet-400 cursor-pointer transition-colors bg-gray-50 hover:bg-violet-50">
                <Upload className="w-4 h-4 text-gray-400" />
                <span className="text-sm text-gray-500 font-medium">
                  {uploadedFileName || 'Choose Word, PowerPoint, PDF, or text file'}
                </span>
                <input
                  type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.text" className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    setUploadedFileName(file.name);
                    try {
                      const result = await uploadFile(file);
                      update('sourceIds', [...(formData.sourceIds || []), result.sourceId]);
                    } catch (err: any) {
                      // Fallback: use pasted text for unsupported types
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        const text = (ev.target?.result as string) || '';
                        update('uploadedContent', text);
                      };
                      reader.readAsText(file);
                    }
                  }}
                />
              </label>

              <div>
                <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Or paste lesson notes directly</label>
                <textarea value={formData.uploadedContent} onChange={(e) => update('uploadedContent', e.target.value)}
                  placeholder="Paste content from your scheme of work, textbook, or lesson plan here — this gives the generator specific facts to build questions from..." rows={4} className="form-input resize-none text-xs" />
                {formData.uploadedContent && <p className="text-[11px] text-violet-600 font-medium mt-1">✓ {formData.uploadedContent.length} characters loaded into knowledge pool</p>}
              </div>
            </div>
          </div>

          {/* EAL */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5 space-y-3">
            <button onClick={() => { setShowEAL(!showEAL); update('ealEnabled', !showEAL); }} className="flex items-center justify-between w-full">
              <div className="flex items-center gap-2">
                <Languages className={cn('w-4 h-4', formData.ealEnabled ? 'text-violet-600' : 'text-gray-400')} />
                <div className="text-left"><h3 className="text-sm font-bold text-gray-800">EAL Support</h3><p className="text-[11px] text-gray-500">Translate key vocabulary for EAL students</p></div>
              </div>
              <div className={cn('w-10 h-6 rounded-full transition-all flex items-center px-0.5', formData.ealEnabled ? 'bg-violet-600' : 'bg-gray-300')}>
                <div className={cn('w-5 h-5 rounded-full bg-white shadow transition-all', formData.ealEnabled ? 'translate-x-4' : 'translate-x-0')} />
              </div>
            </button>
            {showEAL && (
              <div className="space-y-2 animate-[fadeIn_0.2s_ease-out]">
                <p className="text-xs font-semibold text-violet-700">Select student languages:</p>
                <div className="flex flex-wrap gap-1.5">
                  {EAL_LANGUAGES.map((lang) => {
                    const sel = formData.ealLanguages.includes(lang);
                    return (<button key={lang} onClick={() => toggleLang(lang)}
                      className={cn('px-2.5 py-1 rounded-lg text-xs font-medium border transition-all',
                        sel ? 'bg-violet-100 border-violet-300 text-violet-700' : 'bg-white border-gray-200 text-gray-500 hover:border-gray-300'
                      )}>{lang}</button>);
                  })}
                </div>
                {formData.ealLanguages.length > 0 && <p className="text-[11px] text-violet-600">✓ {formData.ealLanguages.length} language(s) selected</p>}
              </div>
            )}
          </div>

          {/* Additional notes */}
          <div className="bg-white rounded-2xl border border-gray-200 p-5">
            <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Additional Notes</label>
            <textarea value={formData.additionalNotes} onChange={(e) => update('additionalNotes', e.target.value)} placeholder="Any other instructions..." rows={2} className="form-input resize-none" />
          </div>

          {/* Generate again at bottom */}
          <button onClick={handleGenerate} disabled={!canGenerate || generating}
            className={cn('w-full flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold text-sm transition-all',
              canGenerate ? 'bg-violet-600 text-white shadow-lg shadow-violet-200/50 hover:bg-violet-700 active:scale-[0.98]' : 'bg-gray-100 text-gray-400 cursor-not-allowed'
            )}>
            {generating ? (<><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" /> Generating...</>) : (<><Wand2 className="w-4 h-4" /> Generate Resource</>)}
          </button>
        </div>
      )}

      {/* ═══ OR DIVIDER ═══ */}
      <div className="flex items-center gap-3 pt-2">
        <div className="flex-1 h-px bg-gray-200" />
        <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">or</span>
        <div className="flex-1 h-px bg-gray-200" />
      </div>

      {/* ═══ REMIX — UPLOAD EXISTING WORKSHEET ═══ */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
        <button
          onClick={() => setShowRemix(!showRemix)}
          className="w-full flex items-center justify-between px-5 py-4 hover:bg-violet-50/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-violet-100 to-purple-100 text-violet-600">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div className="text-left">
              <h3 className="text-sm font-bold text-gray-800">Remix an existing paper or worksheet</h3>
              <p className="text-[11px] text-gray-500">Upload a paper you've used before — we'll create a new one testing the same knowledge with fresh questions</p>
            </div>
          </div>
          {showRemix ? <ChevronUp className="w-4 h-4 text-gray-400" /> : <ChevronDown className="w-4 h-4 text-gray-400" />}
        </button>

        {showRemix && (
          <div className="px-5 pb-5 border-t border-gray-100 pt-4 space-y-3">
            <p className="text-xs text-gray-500">
              Paste or upload an existing worksheet, test paper, or exam questions. We'll detect the topic and structure, then generate a <strong>new worksheet with different questions testing the same knowledge</strong>.
            </p>
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-xl border-2 border-dashed border-gray-300 hover:border-violet-400 cursor-pointer transition-colors bg-gray-50 hover:bg-violet-50">
              <FileText className="w-4 h-4 text-gray-400" />
              <span className="text-sm text-gray-500 font-medium">{remixFileName || 'Choose Word, PowerPoint, PDF, or text file'}</span>
              <input type="file" accept=".pdf,.doc,.docx,.ppt,.pptx,.txt,.text" className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setRemixFileName(file.name);
                  try {
                    const result = await uploadFile(file);
                    update('sourceIds', [...(formData.sourceIds || []), result.sourceId]);
                    update('remixContent', result.extractedTextPreview);
                    analyseRemixContent(result.extractedTextPreview);
                  } catch (err: any) {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      const text = (ev.target?.result as string) || '';
                      update('remixContent', text);
                      analyseRemixContent(text);
                    };
                    reader.readAsText(file);
                  }
                }}
              />
            </label>
            <div>
              <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5">Or paste worksheet text</label>
              <textarea value={formData.remixContent} onChange={(e) => { update('remixContent', e.target.value); analyseRemixContent(e.target.value); }}
                placeholder="Paste the full text of a worksheet, test paper, or exam questions..." rows={6} className="form-input resize-none text-xs font-mono" />
            </div>
            {remixDetected && formData.remixContent.length > 50 && (
              <div className="p-4 bg-violet-50 rounded-xl border border-violet-200 space-y-3">
                <div className="flex items-center gap-2"><Sparkles className="w-4 h-4 text-violet-600" /><h4 className="text-sm font-bold text-violet-800">Detected:</h4></div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-2 bg-white rounded-lg border border-violet-100"><p className="text-[10px] font-bold text-gray-400 uppercase">Topic</p><p className="text-sm font-semibold text-violet-700">{remixDetected.topic}</p></div>
                  <div className="p-2 bg-white rounded-lg border border-violet-100"><p className="text-[10px] font-bold text-gray-400 uppercase">Types</p><p className="text-sm font-semibold text-violet-700">{remixDetected.questionTypes.join(', ')}</p></div>
                  <div className="p-2 bg-white rounded-lg border border-violet-100"><p className="text-[10px] font-bold text-gray-400 uppercase">Questions</p><p className="text-sm font-semibold text-violet-700">~{remixDetected.numQuestions}</p></div>
                </div>
              </div>
            )}
            {formData.remixContent.length > 50 && (
              <button onClick={() => { update('remixMode', true); handleGenerate(); }}
                className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold text-sm bg-gradient-to-r from-violet-600 to-purple-600 text-white shadow-lg shadow-violet-200/50 hover:shadow-xl transition-all active:scale-[0.98]">
                <RefreshCw className="w-4 h-4" /> Generate Similar with New Questions
              </button>
            )}
          </div>
        )}
      </div>

      <button onClick={() => { setFormData({ ...DEFAULT_FORM_DATA }); setShowOptions(false); setShowEAL(false); setShowRemix(false); setRemixDetected(null); }}
        className="flex items-center justify-center gap-1.5 mx-auto text-xs text-gray-400 hover:text-gray-600 transition-colors">
        <RotateCcw className="w-3 h-3" /> Reset all
      </button>
    </div>
  );
}

function QuickSelect({ label, options, onChange }: { label: string; options: string[]; onChange: (v: string) => void }) {
  return (
    <div className="relative inline-block">
      <select value={label} onChange={(e) => onChange(e.target.value)}
        className="appearance-none bg-white border border-gray-200 rounded-lg px-3 py-1.5 pr-7 text-xs font-medium text-gray-600 cursor-pointer hover:border-violet-300 focus:outline-none focus:border-violet-400 transition-all">
        {options.map((o) => <option key={o}>{o}</option>)}
      </select>
      <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-3 h-3 text-gray-400 pointer-events-none" />
    </div>
  );
}
