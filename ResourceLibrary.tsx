import { useState, useEffect } from 'react';
import { Search, FileText, Trash2, Eye, Layers } from 'lucide-react';
import type { GeneratedWorksheet } from '../types';

interface Props {
  onLoadWorksheet: (ws: GeneratedWorksheet) => void;
}

export default function ResourceLibrary({ onLoadWorksheet }: Props) {
  const [savedWorksheets, setSavedWorksheets] = useState<GeneratedWorksheet[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    const data = localStorage.getItem('studybug_worksheets');
    if (data) {
      try {
        setSavedWorksheets(JSON.parse(data));
      } catch (err) {
        setSavedWorksheets([]);
      }
    }
  }, []);

  const deleteWorksheet = (index: number) => {
    const next = savedWorksheets.filter((_, i) => i !== index);
    setSavedWorksheets(next);
    localStorage.setItem('studybug_worksheets', JSON.stringify(next));
  };

  const filtered = savedWorksheets.filter((ws) => {
    const s = search.toLowerCase();
    return (
      ws.topic?.toLowerCase().includes(s) ||
      ws.title?.toLowerCase().includes(s) ||
      ws.subject?.toLowerCase().includes(s) ||
      ws.level?.toLowerCase().includes(s) ||
      ws.yearGroup?.toLowerCase().includes(s)
    );
  });

  return (
    <div className="space-y-6 animate-[fadeIn_0.2s_ease-out]">
      {/* Search and Header */}
      <div className="space-y-3">
        <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">
          Resource Bank & Shared Library
        </h2>
        <p className="text-gray-500 text-sm max-w-lg">
          Search, reuse, or manage resources created or uploaded by your school's staff.
        </p>

        <div className="relative">
          <Search className="w-5 h-5 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by topic, subject, or year group..."
            className="w-full pl-11 pr-4 py-3 bg-white rounded-xl border border-gray-200 focus:outline-none focus:ring-2 focus:ring-violet-500/20 focus:border-violet-400 transition-all text-sm shadow-sm"
          />
        </div>
      </div>

      {/* Grid List */}
      {filtered.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {filtered.map((ws, i) => (
            <div
              key={i}
              className="bg-white p-5 rounded-2xl border border-gray-200 hover:border-violet-300 hover:shadow-lg hover:shadow-violet-50/50 transition-all space-y-3 flex flex-col justify-between"
            >
              <div className="space-y-2">
                <div className="flex justify-between items-start">
                  <span className="px-2.5 py-1 rounded-lg text-[10px] font-bold bg-violet-50 text-violet-700 uppercase">
                    {ws.subject}
                  </span>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => deleteWorksheet(i)}
                      className="p-1.5 rounded-lg hover:bg-red-50 hover:text-red-600 text-gray-400 transition-all"
                      title="Delete worksheet"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="text-base font-bold text-gray-800 leading-snug line-clamp-1">
                    {ws.title}
                  </h3>
                  <p className="text-xs text-gray-400 mt-0.5 line-clamp-2">
                    Topic: {ws.topic}
                  </p>
                </div>

                {/* Details */}
                <div className="flex flex-wrap gap-x-3 gap-y-1 pt-1 text-[11px] font-medium text-gray-400 border-t border-gray-100 mt-2">
                  <span className="flex items-center gap-1">
                    <Layers className="w-3 h-3" /> {ws.yearGroup} · {ws.level}
                  </span>
                  <span className="flex items-center gap-1">
                    <FileText className="w-3 h-3" /> {ws.totalMarks} marks
                  </span>
                </div>
              </div>

              {/* View/Remix Actions */}
              <div className="flex gap-2 pt-2 border-t border-gray-50 mt-auto">
                <button
                  onClick={() => onLoadWorksheet(ws)}
                  className="flex-1 flex items-center justify-center gap-1 py-2 rounded-xl bg-violet-50 text-violet-700 font-bold text-xs hover:bg-violet-100 transition-all"
                >
                  <Eye className="w-3.5 h-3.5" /> View / Print
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-white rounded-2xl border border-gray-100 shadow-sm space-y-3">
          <FileText className="w-12 h-12 text-violet-200 mx-auto" />
          <div>
            <p className="font-bold text-gray-800 text-sm">No saved resources found</p>
            <p className="text-xs text-gray-400 max-w-xs mx-auto mt-1">
              Resources you generate or upload will be saved here so you can reuse and modify them.
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
