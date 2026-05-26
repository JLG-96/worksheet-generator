import { useState } from 'react';
import Header from './components/Header';
import ResourceForm from './components/ResourceForm';
import WorksheetPreview from './components/WorksheetPreview';
import ResourceLibrary from './components/ResourceLibrary';
import { generateWorksheet as apiGenerate } from './utils/api';
import type { ResourceFormData, GeneratedWorksheet } from './types';
import { BookOpen, Clock, Layers, Zap } from 'lucide-react';

export default function App() {
  const [activeTab, setActiveTab] = useState<'generator' | 'library'>('generator');
  const [worksheet, setWorksheet] = useState<GeneratedWorksheet | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleGenerate = async (formData: ResourceFormData) => {
    setLoading(true);
    setError(null);
    try {
      // Build payload for the backend
      const payload: any = {
        topic: formData.topic,
        subject: formData.subject,
        yearGroup: formData.yearGroup,
        level: formData.level,
        resourceType: formData.resourceType,
        learningObjectives: formData.learningObjectives,
        subtopics: formData.subtopics,
        priorKnowledge: formData.priorKnowledge,
        additionalNotes: formData.additionalNotes,
        mode: formData.remixMode || formData.uploadedContent ? 'source' : 'quick',
        sourceIds: formData.sourceIds || [],
        pastedText: formData.uploadedContent || formData.remixContent || '',
      };

      const result = await apiGenerate(payload) as GeneratedWorksheet;
      setWorksheet(result);

      // Persist to localStorage library
      try {
        const current = localStorage.getItem('studybug_worksheets');
        const saved: GeneratedWorksheet[] = current ? JSON.parse(current) : [];
        const updated = [result, ...saved];
        localStorage.setItem('studybug_worksheets', JSON.stringify(updated));
      } catch (_) {}

      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: any) {
      setError(err.message || 'Generation failed. Please check your backend is running.');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    setWorksheet(null);
    setError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLoadSavedWorksheet = (ws: GeneratedWorksheet) => {
    setWorksheet(ws);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-gradient-to-b from-violet-50/40 via-white to-gray-50/50">
      <Header activeTab={activeTab} setActiveTab={setActiveTab} />

      <main className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
        {worksheet ? (
          <WorksheetPreview worksheet={worksheet} onBack={handleBack} />
        ) : activeTab === 'library' ? (
          <ResourceLibrary onLoadWorksheet={handleLoadSavedWorksheet} />
        ) : (
          <div className="space-y-10">
            <ResourceForm onGenerate={handleGenerate} />

            {loading && (
              <div className="text-center py-8">
                <div className="inline-flex items-center gap-3 px-6 py-4 bg-white rounded-2xl shadow-sm border border-gray-200">
                  <div className="w-5 h-5 border-2 border-violet-400 border-t-transparent rounded-full animate-spin" />
                  <span className="text-sm font-medium text-gray-600">Generating worksheet...</span>
                </div>
              </div>
            )}

            {error && (
              <div className="text-center py-4">
                <div className="inline-flex items-center gap-2 px-4 py-3 bg-red-50 rounded-xl border border-red-200 text-sm text-red-700">
                  <span>⚠️</span> {error}
                </div>
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              <Feature icon={<BookOpen className="w-4 h-4" />} title="Any Topic" desc="Fully customisable" color="violet" />
              <Feature icon={<Layers className="w-4 h-4" />} title="3-Part Output" desc="Overview + Sheet + Answers" color="purple" />
              <Feature icon={<Clock className="w-4 h-4" />} title="Instant" desc="Ready in seconds" color="blue" />
              <Feature icon={<Zap className="w-4 h-4" />} title="Editable" desc="Click to edit + add images" color="amber" />
            </div>

            <p className="text-center text-[11px] text-gray-400 pb-8">
              StudyBug Resource Generator · Add theme tokens to match your school's StudyBug UI
            </p>
          </div>
        )}
      </main>
    </div>
  );
}

function Feature({ icon, title, desc, color }: { icon: React.ReactNode; title: string; desc: string; color: string }) {
  const colors: Record<string, string> = {
    violet: 'bg-violet-50 text-violet-600',
    purple: 'bg-purple-50 text-purple-600',
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
  };
  return (
    <div className="text-center p-3 rounded-xl bg-white border border-gray-100 shadow-sm">
      <div className={`inline-flex items-center justify-center w-8 h-8 rounded-lg ${colors[color]} mb-1.5`}>{icon}</div>
      <p className="text-xs font-bold text-gray-800">{title}</p>
      <p className="text-[10px] text-gray-400 mt-0.5">{desc}</p>
    </div>
  );
}
