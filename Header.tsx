import { BookOpen, FolderOpen, Wand2 } from 'lucide-react';

interface Props {
  activeTab: 'generator' | 'library';
  setActiveTab: (tab: 'generator' | 'library') => void;
}

export default function Header({ activeTab, setActiveTab }: Props) {
  return (
    <header className="bg-white/80 backdrop-blur-md border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14">
          <div className="flex items-center gap-2.5">
            <div className="flex items-center justify-center w-9 h-9 rounded-xl bg-gradient-to-br from-violet-600 to-purple-700 shadow-md shadow-violet-200/50">
              <BookOpen className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h1 className="text-base font-bold text-gray-900 tracking-tight leading-none">
                Study<span className="text-violet-600">Bug</span>
              </h1>
              <p className="text-[9px] font-semibold text-gray-400 uppercase tracking-[0.15em]">
                Resource Generator
              </p>
            </div>
          </div>
          <nav className="flex items-center gap-1 bg-gray-100/80 p-1 rounded-xl">
            <button
              onClick={() => setActiveTab('generator')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'generator'
                  ? 'bg-white text-violet-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" />
              Generator
            </button>
            <button
              onClick={() => setActiveTab('library')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                activeTab === 'library'
                  ? 'bg-white text-violet-700 shadow-sm'
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              <FolderOpen className="w-3.5 h-3.5" />
              Saved Library
            </button>
          </nav>
        </div>
      </div>
    </header>
  );
}
