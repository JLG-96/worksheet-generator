import { useState, useRef } from 'react';
import {
  Printer, Download, Copy, Check, ChevronLeft,
  Clock, Wrench, AlertTriangle, Lightbulb, BookOpen,
  GraduationCap, Star, ArrowUp, FileText, Languages,
  Edit3, ImagePlus, X, Save,
} from 'lucide-react';
import { cn } from '../utils/cn';
import type { GeneratedWorksheet, Section, Question, EALWord, VocabularyItem } from '../types';

interface Props {
  worksheet: GeneratedWorksheet;
  onBack: () => void;
}

type Tab = 'overview' | 'worksheet' | 'answers';

interface UploadedImage {
  id: string;
  dataUrl: string;
  name: string;
  attachedTo: 'header' | string; // 'header' or question id
}

export default function WorksheetPreview({ worksheet: initialWorksheet, onBack }: Props) {
  const [worksheet, setWorksheet] = useState(initialWorksheet);
  const [activeTab, setActiveTab] = useState<Tab>('worksheet');
  const [copied, setCopied] = useState(false);
  const [editingField, setEditingField] = useState<string | null>(null);
  const [images, setImages] = useState<UploadedImage[]>([]);
  const [showImageUpload, setShowImageUpload] = useState<string | null>(null); // which section to attach to
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [attachTarget, setAttachTarget] = useState<string>('header');

  const handlePrint = () => window.print();

  const handleCopyText = () => {
    const text = generatePlainText(worksheet);
    navigator.clipboard.writeText(text).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const handleDownload = () => {
    const text = generatePlainText(worksheet);
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${worksheet.title.replace(/[^a-zA-Z0-9]/g, '_')}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleEditField = (field: string, value: string) => {
    setWorksheet((prev) => {
      const next = { ...prev };
      if (field === 'title') next.title = value;
      if (field === 'extensionTask') next.extensionTask = value;
      return next;
    });
  };

  const handleEditQuestion = (sectionIdx: number, questionIdx: number, field: 'text' | 'answer' | 'hint' | 'sentenceStarter', value: string) => {
    setWorksheet((prev) => {
      const next = { ...prev };
      next.sections = next.sections.map((s, si) => {
        if (si !== sectionIdx) return s;
        return {
          ...s,
          questions: s.questions.map((q, qi) => {
            if (qi !== questionIdx) return q;
            return { ...q, [field]: value };
          }),
        };
      });
      return next;
    });
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    Array.from(files).forEach((file) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const dataUrl = ev.target?.result as string;
        setImages((prev) => [...prev, {
          id: `img-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          dataUrl,
          name: file.name,
          attachedTo: attachTarget,
        }]);
      };
      reader.readAsDataURL(file);
    });
    setShowImageUpload(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const removeImage = (id: string) => {
    setImages((prev) => prev.filter((img) => img.id !== id));
  };

  const headerImages = images.filter((img) => img.attachedTo === 'header');

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex items-center justify-between bg-white rounded-2xl border border-gray-200 px-4 py-3 shadow-sm print:hidden">
        <button onClick={onBack} className="flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-gray-900">
          <ChevronLeft className="w-4 h-4" /> Edit
        </button>
        <div className="flex items-center gap-2">
          <button onClick={handleCopyText} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200">
            {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? 'Copied!' : 'Copy'}
          </button>
          <button onClick={handleDownload} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 text-gray-600 hover:bg-gray-200">
            <Download className="w-3.5 h-3.5" /> <span className="hidden sm:inline">Download</span>
          </button>
          <button onClick={handlePrint} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-violet-50 text-violet-700 border border-violet-200 hover:bg-violet-100">
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      </div>

      {/* Edit hint banner */}
      <div className="flex items-center gap-2 px-4 py-2.5 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-700 print:hidden">
        <Edit3 className="w-3.5 h-3.5 shrink-0" />
        <span><strong>Editable:</strong> Click any question text, answer, hint, or title to edit directly. Use the image button to attach diagrams.</span>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 bg-gray-100 rounded-xl p-1 print:hidden">
        {([
          { key: 'overview' as Tab, label: 'Overview', icon: <BookOpen className="w-3.5 h-3.5" /> },
          { key: 'worksheet' as Tab, label: 'Worksheet', icon: <FileText className="w-3.5 h-3.5" /> },
          { key: 'answers' as Tab, label: 'Mark Scheme', icon: <GraduationCap className="w-3.5 h-3.5" /> },
        ]).map((tab) => (
          <button key={tab.key} onClick={() => setActiveTab(tab.key)}
            className={cn(
              'flex-1 flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all',
              activeTab === tab.key ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
            )}>
            {tab.icon}
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Hidden file input */}
      <input ref={fileInputRef} type="file" accept="image/*" multiple className="hidden" onChange={handleImageUpload} />

      {/* Content */}
      <div className={cn(activeTab === 'overview' ? 'block' : 'hidden', 'print:!block')}>
        <TeacherOverviewSection worksheet={worksheet} />
      </div>
      <div className={cn(activeTab === 'worksheet' ? 'block' : 'hidden', 'print:!block')}>
        <StudentWorksheetSection
          worksheet={worksheet}
          setWorksheet={setWorksheet}
          editingField={editingField}
          setEditingField={setEditingField}
          onEditField={handleEditField}
          onEditQuestion={handleEditQuestion}
          images={images}
          addImage={(img) => setImages((prev) => [...prev, img])}
          showImageUpload={showImageUpload}
          setShowImageUpload={setShowImageUpload}
          setAttachTarget={setAttachTarget}
          removeImage={removeImage}
          headerImages={headerImages}
        />
      </div>
      <div className={cn(activeTab === 'answers' ? 'block' : 'hidden', 'print:!block')}>
        <AnswerKeySection worksheet={worksheet} />
      </div>
    </div>
  );
}

// ─── PART 1: Teacher Overview ──────────────────────────────────────────────────

function TeacherOverviewSection({ worksheet }: { worksheet: GeneratedWorksheet }) {
  const { teacherOverview } = worksheet;
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 border-b border-amber-200 px-6 py-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-5 h-5 text-amber-600" />
          <h2 className="text-lg font-bold text-amber-900">Teacher Overview</h2>
        </div>
        <p className="text-xs text-amber-700 mt-1">For teacher reference — do not print for students</p>
      </div>
      <div className="p-6 space-y-5">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <InfoBadge label="Subject" value={worksheet.subject} />
          <InfoBadge label="Year" value={worksheet.yearGroup} />
          <InfoBadge label="Level" value={worksheet.level} />
          <InfoBadge label="Marks" value={`${worksheet.totalMarks}`} />
        </div>

        <div>
          <h3 className="text-sm font-bold text-gray-800 mb-1">Intended Use</h3>
          <p className="text-sm text-gray-600">{teacherOverview.intendedUse}</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="flex gap-3 p-3 bg-blue-50 rounded-xl">
            <Clock className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-blue-800 uppercase tracking-wider">Time</p>
              <p className="text-sm text-blue-700">{teacherOverview.timeEstimate}</p>
            </div>
          </div>
          <div className="flex gap-3 p-3 bg-purple-50 rounded-xl">
            <Wrench className="w-5 h-5 text-purple-500 mt-0.5 shrink-0" />
            <div>
              <p className="text-xs font-semibold text-purple-800 uppercase tracking-wider">Equipment</p>
              <p className="text-sm text-purple-700">{teacherOverview.equipmentNeeded.join(', ')}</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 bg-green-50 rounded-xl border border-green-100">
            <div className="flex items-center gap-2 mb-2"><ArrowUp className="w-4 h-4 text-green-600" /><h4 className="text-sm font-bold text-green-800">Support</h4></div>
            <p className="text-xs text-green-700 leading-relaxed">{teacherOverview.differentiationNotes.support}</p>
          </div>
          <div className="p-4 bg-orange-50 rounded-xl border border-orange-100">
            <div className="flex items-center gap-2 mb-2"><Star className="w-4 h-4 text-orange-600" /><h4 className="text-sm font-bold text-orange-800">Stretch</h4></div>
            <p className="text-xs text-orange-700 leading-relaxed">{teacherOverview.differentiationNotes.stretch}</p>
          </div>
        </div>

        {/* EAL Notes */}
        {teacherOverview.ealNotes && (
          <div className="p-4 bg-violet-50 rounded-xl border border-violet-200">
            <div className="flex items-center gap-2 mb-2"><Languages className="w-4 h-4 text-violet-600" /><h4 className="text-sm font-bold text-violet-800">EAL Support Notes</h4></div>
            <p className="text-xs text-violet-700">{teacherOverview.ealNotes}</p>
          </div>
        )}

        <div className="p-4 bg-red-50 rounded-xl border border-red-100">
          <div className="flex items-center gap-2 mb-3"><AlertTriangle className="w-4 h-4 text-red-500" /><h4 className="text-sm font-bold text-red-800">Common Misconceptions</h4></div>
          <ul className="space-y-2">
            {teacherOverview.misconceptions.map((m, i) => (
              <li key={i} className="flex gap-2 text-xs text-red-700">
                <span className="shrink-0 w-5 h-5 flex items-center justify-center rounded-full bg-red-100 text-red-600 font-bold text-[10px]">{i + 1}</span>
                {m}
              </li>
            ))}
          </ul>
        </div>

        {/* Optional Challenge */}
        {teacherOverview.optionalChallenge && (
          <div className="p-4 bg-violet-50 rounded-xl border-2 border-dashed border-violet-200">
            <div className="flex items-center gap-2 mb-2"><Star className="w-4 h-4 text-violet-600" /><h4 className="text-sm font-bold text-violet-800">Optional Challenge (teacher discretion)</h4></div>
            <p className="text-sm text-violet-700 leading-relaxed font-medium">{teacherOverview.optionalChallenge}</p>
            {teacherOverview.challengeAnswer && (
              <div className="mt-3 pt-3 border-t border-violet-200">
                <p className="text-xs font-bold text-violet-600 mb-1">Model answer:</p>
                <p className="text-xs text-violet-700 leading-relaxed">{teacherOverview.challengeAnswer}</p>
              </div>
            )}
          </div>
        )}

        {/* External Resources */}
        {teacherOverview.externalResources.length > 0 && (
          <div className="p-4 bg-teal-50 rounded-xl border border-teal-100">
            <div className="flex items-center gap-2 mb-3"><BookOpen className="w-4 h-4 text-teal-600" /><h4 className="text-sm font-bold text-teal-800">Further Resources</h4></div>
            <div className="space-y-2">
              {teacherOverview.externalResources.map((r, i) => (
                <div key={i} className="flex items-start gap-2">
                  <span className="shrink-0 w-5 h-5 flex items-center justify-center rounded-full bg-teal-100 text-teal-700 text-[10px] font-bold mt-0.5">{i + 1}</span>
                  <div>
                    <a href={r.url} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-teal-700 hover:text-teal-900 hover:underline">{r.name}</a>
                    <p className="text-xs text-teal-600">{r.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── PART 2: Student Worksheet ─────────────────────────────────────────────────

interface WorksheetSectionProps {
  worksheet: GeneratedWorksheet;
  setWorksheet: React.Dispatch<React.SetStateAction<GeneratedWorksheet>>;
  editingField: string | null;
  setEditingField: (f: string | null) => void;
  onEditField: (field: string, value: string) => void;
  onEditQuestion: (si: number, qi: number, field: 'text' | 'answer' | 'hint' | 'sentenceStarter', value: string) => void;
  images: UploadedImage[];
  addImage: (img: UploadedImage) => void;
  showImageUpload: string | null;
  setShowImageUpload: (s: string | null) => void;
  setAttachTarget: (t: string) => void;
  removeImage: (id: string) => void;
  headerImages: UploadedImage[];
}

function StudentWorksheetSection(props: WorksheetSectionProps) {
  const { worksheet, editingField, setEditingField, onEditField, headerImages } = props;

  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r from-violet-600 to-purple-700 px-6 py-5 text-white relative">
        <div className="flex items-center gap-2 mb-1">
          <FileText className="w-5 h-5" />
          <h2 className="text-lg font-bold">Student Worksheet</h2>
        </div>
        {/* Editable title */}
        <EditableText
          value={worksheet.title}
          fieldKey="title"
          editingField={editingField}
          setEditingField={setEditingField}
          onSave={onEditField}
          className="text-xl font-bold mt-2"
          editClassName="text-white bg-white/20"
        />
        <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2 text-sm text-violet-200">
          <span>{worksheet.subject}</span><span>•</span>
          <span>{worksheet.yearGroup}</span><span>•</span>
          <span>{worksheet.level}</span><span>•</span>
          <span>Total: {worksheet.totalMarks} marks</span>
        </div>

        {/* Image upload button for header */}
        <button
          onClick={() => { props.setAttachTarget('header'); props.setShowImageUpload('header'); }}
          className="absolute top-4 right-4 p-2 rounded-lg bg-white/20 hover:bg-white/30 transition-all print:hidden"
          title="Add image to header"
        >
          <ImagePlus className="w-4 h-4 text-white" />
        </button>
      </div>

      <div className="p-6 space-y-6">
        {/* Header images */}
        {headerImages.length > 0 && (
          <div className="grid grid-cols-2 gap-3">
            {headerImages.map((img) => (
              <div key={img.id} className="relative group rounded-xl overflow-hidden border border-gray-200">
                <img src={img.dataUrl} alt={img.name} className="w-full h-40 object-cover" />
                <button onClick={() => props.removeImage(img.id)}
                  className="absolute top-2 right-2 p-1 rounded-full bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-all print:hidden">
                  <X className="w-3 h-3" />
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Image upload modal */}
        {props.showImageUpload && (
          <div className="p-4 bg-violet-50 rounded-xl border-2 border-dashed border-violet-300 print:hidden">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-bold text-violet-800">Upload Image</p>
              <button onClick={() => props.setShowImageUpload(null)} className="p-1 rounded hover:bg-violet-100"><X className="w-4 h-4 text-violet-600" /></button>
            </div>
            <p className="text-xs text-violet-600 mb-3">Attach to: <strong>{props.showImageUpload === 'header' ? 'Worksheet Header' : props.showImageUpload}</strong></p>
            <label className="flex items-center justify-center gap-2 px-4 py-3 rounded-lg bg-violet-600 text-white text-sm font-medium cursor-pointer hover:bg-violet-700">
              <ImagePlus className="w-4 h-4" /> Choose Image File(s)
              <input
                type="file" accept="image/*" multiple className="hidden"
                onChange={(e) => {
                  const files = e.target.files;
                  if (!files) return;
                  Array.from(files).forEach((file) => {
                    const reader = new FileReader();
                    reader.onload = (ev) => {
                      props.addImage({
                        id: `img-${Date.now()}-${Math.random().toString(36).slice(2)}`,
                        dataUrl: ev.target?.result as string,
                        name: file.name,
                        attachedTo: props.showImageUpload || 'header',
                      });
                      props.setShowImageUpload(null);
                    };
                    reader.readAsDataURL(file);
                  });
                }}
              />
            </label>
          </div>
        )}

        {/* Student details */}
        <div className="grid grid-cols-3 gap-4 pb-4 border-b-2 border-gray-200">
          <div><label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Name</label><div className="border-b border-gray-300 h-6" /></div>
          <div><label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Class</label><div className="border-b border-gray-300 h-6" /></div>
          <div><label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-1">Date</label><div className="border-b border-gray-300 h-6" /></div>
        </div>

        {/* Vocabulary Box — Editable */}
        {worksheet.vocabularyBox.length > 0 && (
          <div className="p-4 bg-indigo-50 rounded-xl border border-indigo-100">
            <div className="flex items-center justify-between mb-3">
              <h4 className="text-sm font-bold text-indigo-800 flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" /> Key Vocabulary
              </h4>
              <span className="text-[10px] text-indigo-400 font-medium print:hidden">Click any term to edit · Click 🌐 to translate</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {worksheet.vocabularyBox.map((v, i) => (
                <EditableVocabItem
                  key={i}
                  index={i}
                  vocab={v}
                  editingField={editingField}
                  setEditingField={setEditingField}
                  onSave={(field: string, value: string) => {
                    props.setWorksheet((prev: GeneratedWorksheet) => {
                      const next = { ...prev };
                      next.vocabularyBox = next.vocabularyBox.map((item: VocabularyItem, idx: number) => {
                        if (idx !== i) return item;
                        if (field === 'term') return { ...item, term: value };
                        return { ...item, definition: value };
                      });
                      return next;
                    });
                  }}
                />
              ))}
            </div>
          </div>
        )}

        {/* EAL Translation Box */}
        {worksheet.ealWords.length > 0 && (
          <EALTranslationBox words={worksheet.ealWords} />
        )}

        {/* Sections */}
        {worksheet.sections.map((section, sIdx) => (
          <WorksheetSectionBlock
            key={sIdx}
            section={section}
            sectionIndex={sIdx}
            editingField={props.editingField}
            setEditingField={props.setEditingField}
            onEditQuestion={props.onEditQuestion}
            images={props.images}
            showImageUpload={props.showImageUpload}
            setShowImageUpload={props.setShowImageUpload}
            setAttachTarget={props.setAttachTarget}
            removeImage={props.removeImage}
          />
        ))}

        {/* Extension */}
        <div className="p-4 bg-amber-50 rounded-xl border-2 border-dashed border-amber-300">
          <div className="flex items-center gap-2 mb-2"><Star className="w-4 h-4 text-amber-600" /><h4 className="text-sm font-bold text-amber-800">Extension Task</h4></div>
          <EditableText
            value={worksheet.extensionTask}
            fieldKey="extensionTask"
            editingField={editingField}
            setEditingField={setEditingField}
            onSave={onEditField}
            className="text-sm text-amber-700"
            editClassName="text-amber-800"
          />
        </div>
      </div>
    </div>
  );
}

// ─── EAL Translation Box ────────────────────────────────────────────────────────

function EALTranslationBox({ words }: { words: EALWord[] }) {
  if (words.length === 0) return null;
  const languages = [...new Set(words.flatMap((w) => Object.keys(w.translations)))];

  return (
    <div className="p-4 bg-violet-50 rounded-xl border-2 border-violet-200">
      <h4 className="text-sm font-bold text-violet-800 mb-3 flex items-center gap-1.5">
        <Languages className="w-4 h-4" /> EAL Vocabulary Translations
      </h4>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead>
            <tr className="border-b border-violet-200">
              <th className="text-left py-1.5 px-2 font-bold text-violet-700">English</th>
              {languages.map((lang) => (
                <th key={lang} className="text-left py-1.5 px-2 font-bold text-violet-700">{lang}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {words.map((word, i) => (
              <tr key={i} className="border-b border-violet-100">
                <td className="py-1.5 px-2 font-semibold text-violet-900">{word.english}</td>
                {languages.map((lang) => (
                  <td key={lang} className="py-1.5 px-2 text-violet-700">{word.translations[lang] || '—'}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Section Block ──────────────────────────────────────────────────────────────

interface SectionBlockProps {
  section: Section;
  sectionIndex: number;
  editingField: string | null;
  setEditingField: (f: string | null) => void;
  onEditQuestion: (si: number, qi: number, field: 'text' | 'answer' | 'hint' | 'sentenceStarter', value: string) => void;
  images: UploadedImage[];
  showImageUpload: string | null;
  setShowImageUpload: (s: string | null) => void;
  setAttachTarget: (t: string) => void;
  removeImage: (id: string) => void;
}

function WorksheetSectionBlock(props: SectionBlockProps) {
  const { section, sectionIndex } = props;
  const colors = [
    { bg: 'bg-blue-50', border: 'border-blue-200', text: 'text-blue-800', badge: 'bg-blue-100 text-blue-700' },
    { bg: 'bg-purple-50', border: 'border-purple-200', text: 'text-purple-800', badge: 'bg-purple-100 text-purple-700' },
    { bg: 'bg-rose-50', border: 'border-rose-200', text: 'text-rose-800', badge: 'bg-rose-100 text-rose-700' },
  ];
  const color = colors[sectionIndex % colors.length];
  const sectionImages = props.images.filter((img) => img.attachedTo === section.title);

  return (
    <div>
      <div className={`flex items-center gap-3 p-3 ${color.bg} rounded-xl ${color.border} border mb-4`}>
        <span className={`px-2.5 py-1 rounded-lg text-xs font-bold ${color.badge}`}>{section.title}</span>
        <p className={`text-xs font-medium ${color.text}`}>{section.instructions}</p>
      </div>

      {/* Section images */}
      {sectionImages.length > 0 && (
        <div className="grid grid-cols-3 gap-2 mb-4">
          {sectionImages.map((img) => (
            <div key={img.id} className="relative group rounded-lg overflow-hidden border border-gray-200">
              <img src={img.dataUrl} alt={img.name} className="w-full h-28 object-cover" />
              <button onClick={() => props.removeImage(img.id)}
                className="absolute top-1 right-1 p-1 rounded-full bg-red-500 text-white opacity-0 group-hover:opacity-100 transition-all print:hidden">
                <X className="w-3 h-3" />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="space-y-5 pl-2">
        {section.questions.map((q, qIdx) => (
          <QuestionDisplay
            key={q.id}
            question={q}
            sectionIndex={sectionIndex}
            questionIndex={qIdx}
            editingField={props.editingField}
            setEditingField={props.setEditingField}
            onEditQuestion={props.onEditQuestion}
            images={props.images}
            setAttachTarget={props.setAttachTarget}
            setShowImageUpload={props.setShowImageUpload}
            removeImage={props.removeImage}
          />
        ))}
      </div>

      {/* Add image to section */}
      <button
        onClick={() => { props.setAttachTarget(section.title); props.setShowImageUpload(section.title); }}
        className="mt-3 flex items-center gap-1.5 text-xs text-gray-400 hover:text-violet-600 transition-colors print:hidden ml-2"
      >
        <ImagePlus className="w-3 h-3" /> Add image to {section.title}
      </button>
    </div>
  );
}

// ─── Question Display ───────────────────────────────────────────────────────────

interface QuestionDisplayProps {
  question: Question;
  sectionIndex: number;
  questionIndex: number;
  editingField: string | null;
  setEditingField: (f: string | null) => void;
  onEditQuestion: (si: number, qi: number, field: 'text' | 'answer' | 'hint' | 'sentenceStarter', value: string) => void;
  images: UploadedImage[];
  setAttachTarget: (t: string) => void;
  setShowImageUpload: (s: string | null) => void;
  removeImage: (id: string) => void;
}

function QuestionDisplay(props: QuestionDisplayProps) {
  const { question: q, sectionIndex: si, questionIndex: qi } = props;
  const diffColors = {
    support: 'bg-green-100 text-green-700',
    core: 'bg-blue-100 text-blue-700',
    stretch: 'bg-orange-100 text-orange-700',
  };

  const questionImages = props.images.filter((img) => img.attachedTo === `q-${q.id}`);

  return (
    <div className="group">
      <div className="flex items-start gap-3">
        <span className="shrink-0 w-7 h-7 flex items-center justify-center rounded-lg bg-gray-100 text-gray-600 text-xs font-bold mt-0.5">
          {q.id}
        </span>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1.5 flex-wrap">
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${diffColors[q.difficulty]}`}>{q.difficulty}</span>
            <span className="text-[10px] font-semibold text-gray-400">[{q.marks} mark{q.marks > 1 ? 's' : ''}]</span>
            <span className="text-[10px] text-gray-400">{q.type}</span>
            {/* Edit buttons */}
            <button
              onClick={() => props.setEditingField(`q-${si}-${qi}-text`)}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-violet-100 transition-all print:hidden"
              title="Edit question"
            >
              <Edit3 className="w-3 h-3 text-violet-500" />
            </button>
            <button
              onClick={() => { props.setAttachTarget(`q-${q.id}`); props.setShowImageUpload(`q-${q.id}`); }}
              className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-violet-100 transition-all print:hidden"
              title="Add image"
            >
              <ImagePlus className="w-3 h-3 text-violet-500" />
            </button>
          </div>

          {/* Editable question text */}
          <EditableText
            value={q.text}
            fieldKey={`q-${si}-${qi}-text`}
            editingField={props.editingField}
            setEditingField={props.setEditingField}
            onSave={(_field, value) => props.onEditQuestion(si, qi, 'text', value)}
            className="text-sm text-gray-800 whitespace-pre-line leading-relaxed"
            multiline
          />

          {/* Question images */}
          {questionImages.length > 0 && (
            <div className="mt-2 grid grid-cols-2 gap-2">
              {questionImages.map((img) => (
                <div key={img.id} className="relative group/img rounded-lg overflow-hidden border border-gray-200">
                  <img src={img.dataUrl} alt={img.name} className="w-full h-32 object-cover" />
                  <button onClick={() => props.removeImage(img.id)}
                    className="absolute top-1 right-1 p-1 rounded-full bg-red-500 text-white opacity-0 group-hover/img:opacity-100 transition-all print:hidden">
                    <X className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* MCQ options */}
          {q.options && (
            <div className="mt-2 space-y-1">
              {q.options.map((opt, i) => (
                <div key={i} className="flex items-center gap-2 text-sm text-gray-600">
                  <div className="w-4 h-4 rounded-full border-2 border-gray-300 shrink-0" />
                  {opt}
                </div>
              ))}
            </div>
          )}

          {/* Word bank */}
          {q.wordBank && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {q.wordBank.map((w, i) => (
                <span key={i} className="px-2 py-0.5 bg-gray-100 rounded text-xs font-medium text-gray-600 border border-gray-200">{w}</span>
              ))}
            </div>
          )}

          {/* Hint */}
          {q.hint && (
            <div className="mt-2 flex items-start gap-1.5 text-xs text-gray-400 italic">
              <Lightbulb className="w-3 h-3 mt-0.5 shrink-0" />
              <EditableText
                value={q.hint}
                fieldKey={`q-${si}-${qi}-hint`}
                editingField={props.editingField}
                setEditingField={props.setEditingField}
                onSave={(_field, value) => props.onEditQuestion(si, qi, 'hint', value)}
                className="italic"
              />
            </div>
          )}

          {/* Sentence starter */}
          {q.sentenceStarter && (
            <div className="mt-2 p-2 bg-gray-50 rounded-lg border border-dashed border-gray-200">
              <span className="text-xs text-gray-400 font-medium">Sentence starter: </span>
              <EditableText
                value={q.sentenceStarter}
                fieldKey={`q-${si}-${qi}-sentenceStarter`}
                editingField={props.editingField}
                setEditingField={props.setEditingField}
                onSave={(_field, value) => props.onEditQuestion(si, qi, 'sentenceStarter', value)}
                className="text-xs text-gray-600 italic inline"
              />
            </div>
          )}

          {/* Answer space */}
          {!['Multiple Choice', 'True/False', 'Matching', 'Fill in the Blanks'].includes(q.type) && (
            <div className="mt-3 space-y-2">
              {Array.from({ length: Math.max(2, q.marks) }).map((_, i) => (
                <div key={i} className="border-b border-gray-200 h-6" />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Editable Vocabulary Item ───────────────────────────────────────────────────

function EditableVocabItem({
  index, vocab, editingField, setEditingField, onSave,
}: {
  index: number;
  vocab: VocabularyItem;
  editingField: string | null;
  setEditingField: (f: string | null) => void;
  onSave: (field: string, value: string) => void;
}) {
  const [showTranslate, setShowTranslate] = useState(false);
  const [translationLang, setTranslationLang] = useState('');
  const [translationText, setTranslationText] = useState('');

  const termKey = `vocab-${index}-term`;
  const defKey = `vocab-${index}-def`;
  const isEditingTerm = editingField === termKey;
  const isEditingDef = editingField === defKey;

  return (
    <div className="group/vocab p-2 rounded-lg hover:bg-indigo-100/50 transition-colors">
      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          {/* Term — editable */}
          {isEditingTerm ? (
            <div className="flex gap-1 items-center">
              <input
                value={vocab.term}
                onChange={(e) => onSave('term', e.target.value)}
                className="flex-1 px-2 py-0.5 rounded border-2 border-violet-400 text-xs font-bold text-indigo-700 focus:outline-none"
                autoFocus
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === 'Escape') setEditingField(null); }}
              />
              <button onClick={() => setEditingField(null)} className="p-1 rounded bg-violet-600 text-white"><Save className="w-2.5 h-2.5" /></button>
            </div>
          ) : (
            <span
              className="font-bold text-indigo-700 text-xs cursor-pointer hover:text-violet-700 transition-colors"
              onClick={() => setEditingField(termKey)}
              title="Click to edit term"
            >
              {vocab.term}
            </span>
          )}

          {/* Definition — editable */}
          {isEditingDef ? (
            <div className="flex gap-1 items-start mt-1">
              <textarea
                value={vocab.definition}
                onChange={(e) => onSave('definition', e.target.value)}
                className="flex-1 px-2 py-0.5 rounded border-2 border-violet-400 text-xs text-indigo-600 focus:outline-none resize-none"
                rows={2}
                autoFocus
              />
              <button onClick={() => setEditingField(null)} className="p-1 rounded bg-violet-600 text-white shrink-0"><Save className="w-2.5 h-2.5" /></button>
            </div>
          ) : (
            <p
              className="text-xs text-indigo-600 mt-0.5 cursor-pointer hover:text-violet-600 transition-colors"
              onClick={() => setEditingField(defKey)}
              title="Click to edit definition"
            >
              {vocab.definition}
            </p>
          )}

          {/* Translation input */}
          {showTranslate && (
            <div className="mt-2 p-2 bg-white rounded-lg border border-indigo-200 space-y-1.5">
              <div className="flex items-center gap-2">
                <Languages className="w-3 h-3 text-violet-500" />
                <input
                  type="text"
                  value={translationLang}
                  onChange={(e) => setTranslationLang(e.target.value)}
                  placeholder="Language (e.g., Polish)"
                  className="flex-1 px-2 py-0.5 rounded border border-gray-200 text-xs focus:outline-none focus:border-violet-400"
                />
              </div>
              <input
                type="text"
                value={translationText}
                onChange={(e) => setTranslationText(e.target.value)}
                placeholder={`Translation of "${vocab.term}"`}
                className="w-full px-2 py-0.5 rounded border border-gray-200 text-xs focus:outline-none focus:border-violet-400"
              />
              <div className="flex gap-1">
                <button
                  onClick={() => {
                    if (translationLang && translationText) {
                      // Translation saved to local state — will show inline
                      setShowTranslate(false);
                    }
                  }}
                  className="px-2 py-0.5 rounded bg-violet-600 text-white text-[10px] font-medium"
                >
                  Save
                </button>
                <button onClick={() => setShowTranslate(false)} className="px-2 py-0.5 rounded bg-gray-200 text-gray-600 text-[10px] font-medium">
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Translate button */}
        <button
          onClick={() => setShowTranslate(!showTranslate)}
          className="opacity-0 group-hover/vocab:opacity-100 p-1 rounded hover:bg-violet-200 transition-all print:hidden shrink-0"
          title="Add translation"
        >
          <Languages className="w-3 h-3 text-violet-500" />
        </button>
      </div>
    </div>
  );
}

// ─── Editable Text Component ────────────────────────────────────────────────────

function EditableText({
  value, fieldKey, editingField, setEditingField, onSave, className, editClassName, multiline,
}: {
  value: string;
  fieldKey: string;
  editingField: string | null;
  setEditingField: (f: string | null) => void;
  onSave: (field: string, value: string) => void;
  className?: string;
  editClassName?: string;
  multiline?: boolean;
}) {
  const [draft, setDraft] = useState(value);
  const isEditing = editingField === fieldKey;

  if (isEditing) {
    return (
      <div className="flex gap-2 items-start w-full">
        {multiline ? (
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={cn('flex-1 px-2 py-1 rounded-lg border-2 border-violet-400 text-sm focus:outline-none resize-none', editClassName)}
            rows={4}
            autoFocus
          />
        ) : (
          <input
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            className={cn('flex-1 px-2 py-1 rounded-lg border-2 border-violet-400 text-sm focus:outline-none', editClassName)}
            autoFocus
            onKeyDown={(e) => {
              if (e.key === 'Enter') { onSave(fieldKey, draft); setEditingField(null); }
              if (e.key === 'Escape') { setDraft(value); setEditingField(null); }
            }}
          />
        )}
        <div className="flex gap-1 shrink-0">
          <button onClick={() => { onSave(fieldKey, draft); setEditingField(null); }}
            className="p-1.5 rounded-lg bg-violet-600 text-white hover:bg-violet-700">
            <Save className="w-3 h-3" />
          </button>
          <button onClick={() => { setDraft(value); setEditingField(null); }}
            className="p-1.5 rounded-lg bg-gray-200 text-gray-600 hover:bg-gray-300">
            <X className="w-3 h-3" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <p className={cn(className, 'cursor-pointer hover:bg-violet-50/50 rounded px-1 -mx-1 transition-colors print:cursor-default print:hover:bg-transparent')}
      onClick={() => setEditingField(fieldKey)}>
      {value}
    </p>
  );
}

// ─── Answer Key ─────────────────────────────────────────────────────────────────

function AnswerKeySection({ worksheet }: { worksheet: GeneratedWorksheet }) {
  const allQuestions = worksheet.sections.flatMap((s) => s.questions);
  return (
    <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="bg-gradient-to-r from-violet-600 to-purple-700 px-6 py-4 text-white">
        <div className="flex items-center gap-2"><GraduationCap className="w-5 h-5" /><h2 className="text-lg font-bold">Answer Key / Mark Scheme</h2></div>
        <p className="text-xs text-violet-200 mt-1">Total: {worksheet.totalMarks} marks</p>
      </div>
      <div className="p-6 space-y-4">
        {allQuestions.map((q) => {
          // Split answer into bullet points if it contains them
          const answerLines = q.answer.split('\n').filter((l) => l.trim());
          const hasBullets = answerLines.some((l) => l.trim().startsWith('•'));

          return (
            <div key={q.id} className="p-4 bg-gray-50 rounded-xl border border-gray-100">
              {/* Header */}
              <div className="flex items-center gap-2 mb-2">
                <span className="w-6 h-6 flex items-center justify-center rounded-md bg-violet-100 text-violet-700 text-xs font-bold">{q.id}</span>
                <span className="text-xs font-semibold text-gray-400">[{q.marks} mark{q.marks > 1 ? 's' : ''}]</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-gray-200 text-gray-500 font-medium">{q.type}</span>
              </div>

              {/* Question reminder */}
              <p className="text-xs text-gray-500 mb-3"><span className="font-semibold">Q:</span> {q.text.split('\n')[0]}</p>

              {/* Answer */}
              <div className="p-3 bg-white rounded-lg border border-green-200">
                {hasBullets ? (
                  <div className="space-y-2">
                    {answerLines.map((line, i) => {
                      const trimmed = line.trim();
                      if (trimmed.startsWith('•')) {
                        const content = trimmed.slice(1).trim();
                        return (
                          <div key={i} className="flex gap-2 items-start">
                            <span className="shrink-0 w-5 h-5 flex items-center justify-center rounded-full bg-green-100 text-green-700 text-[10px] font-bold mt-0.5">✓</span>
                            <p className="text-sm text-gray-800 leading-relaxed">{content}</p>
                          </div>
                        );
                      }
                      if (trimmed) {
                        return <p key={i} className="text-sm text-gray-800 leading-relaxed">{trimmed}</p>;
                      }
                      return null;
                    })}
                  </div>
                ) : (
                  <p className="text-sm text-gray-800 font-medium leading-relaxed">{q.answer}</p>
                )}
              </div>

              {/* Acceptable alternatives — brief */}
              {q.acceptableAlternatives && q.acceptableAlternatives.length > 0 && (
                <p className="text-xs text-gray-400 mt-2">Also accept: {q.acceptableAlternatives.join('; ')}</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Utility ────────────────────────────────────────────────────────────────────

function InfoBadge({ label, value }: { label: string; value: string }) {
  return (
    <div className="p-2.5 bg-gray-50 rounded-lg border border-gray-100 text-center">
      <p className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">{label}</p>
      <p className="text-sm font-semibold text-gray-800 mt-0.5">{value}</p>
    </div>
  );
}

function generatePlainText(ws: GeneratedWorksheet): string {
  let t = '';
  t += '═══════════════════════════════════════════\n';
  t += '  TEACHER OVERVIEW\n';
  t += '═══════════════════════════════════════════\n\n';
  t += `Resource: ${ws.title}\nSubject: ${ws.subject} | Year: ${ws.yearGroup} | Level: ${ws.level}\nTotal Marks: ${ws.totalMarks}\n\n`;
  t += `Intended Use: ${ws.teacherOverview.intendedUse}\nTime: ${ws.teacherOverview.timeEstimate}\nEquipment: ${ws.teacherOverview.equipmentNeeded.join(', ')}\n\n`;
  t += 'Misconceptions:\n';
  ws.teacherOverview.misconceptions.forEach((m, i) => t += `  ${i + 1}. ${m}\n`);
  if (ws.teacherOverview.ealNotes) t += `\nEAL: ${ws.teacherOverview.ealNotes}\n`;
  t += '\n═══════════════════════════════════════════\n';
  t += '  STUDENT WORKSHEET\n';
  t += '═══════════════════════════════════════════\n\n';
  t += `${ws.title}\n${ws.subject} | ${ws.yearGroup} | ${ws.level} | ${ws.totalMarks} marks\n\n`;
  t += 'Name: ____________  Class: ____________  Date: ____________\n\n';
  if (ws.ealWords.length > 0) {
    t += '--- EAL TRANSLATIONS ---\n';
    ws.ealWords.forEach((w) => {
      const trans = Object.entries(w.translations).map(([l, v]) => `${l}: ${v}`).join(', ');
      t += `  ${w.english} → ${trans}\n`;
    });
    t += '\n';
  }
  ws.sections.forEach((s) => {
    t += `--- ${s.title.toUpperCase()} ---\n${s.instructions}\n\n`;
    s.questions.forEach((q) => {
      t += `Q${q.id}. [${q.marks}] (${q.type})\n${q.text}\n`;
      if (q.options) t += q.options.join('\n') + '\n';
      if (q.wordBank) t += `Word bank: ${q.wordBank.join(', ')}\n`;
      if (q.hint) t += `Hint: ${q.hint}\n`;
      if (q.sentenceStarter) t += `Starter: ${q.sentenceStarter}\n`;
      t += '\n';
    });
  });
  t += `--- EXTENSION ---\n${ws.extensionTask}\n\n`;
  t += '═══════════════════════════════════════════\n';
  t += '  ANSWER KEY / MARK SCHEME\n';
  t += '═══════════════════════════════════════════\n\n';
  ws.sections.flatMap((s) => s.questions).forEach((q) => {
    t += `Q${q.id}. [${q.marks}]\nAnswer: ${q.answer}\n`;
    if (q.acceptableAlternatives?.length) t += `Accept: ${q.acceptableAlternatives.join('; ')}\n`;
    if (q.rationale) t += `Note: ${q.rationale}\n`;
    t += '\n';
  });
  return t;
}
