import React from 'react';
import { Truck, PlusCircle, ClipboardList, BarChart3, Wrench, Download, Upload, Trash2, Fuel } from 'lucide-react';

interface HeaderProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  onExport: () => void;
  onImport: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onClearAll: () => void;
  tripCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  onExport,
  onImport,
  onClearAll,
  tripCount
}) => {
  const tabs = [
    { id: 'new', label: 'رحلة جديدة', icon: PlusCircle },
    { id: 'history', label: `سجل الرحلات (${tripCount})`, icon: ClipboardList },
    { id: 'analytics', label: 'التحليلات والأرباح', icon: BarChart3 },
    { id: 'tools', label: 'أدوات السائق', icon: Wrench },
    { id: 'stations', label: 'محطات ومطاعم قريبة', icon: Fuel },
  ];

  return (
    <header className="bg-slate-900 border-b border-slate-800 sticky top-0 z-30 shadow-lg">
      <div className="max-w-6xl mx-auto px-4 py-3">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 shadow-inner">
              <Truck className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-white flex items-center gap-2">
                رحلة الشاحنة الذكية <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-400 border border-amber-500/30 font-normal">الجزائر</span>
              </h1>
              <p className="text-xs text-slate-400">إدارة الرحلات، حساب الأرباح، مصاريف المازوت والميزان بدقة</p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <label className="cursor-pointer bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition">
              <Upload className="w-3.5 h-3.5 text-cyan-400" />
              <span>استيراد</span>
              <input type="file" accept=".json" onChange={onImport} className="hidden" />
            </label>
            <button
              onClick={onExport}
              className="bg-slate-800 hover:bg-slate-700 text-slate-300 px-3 py-1.5 rounded-lg text-xs font-medium border border-slate-700 flex items-center gap-1.5 transition"
              title="تصدير بيانات الرحلات كملف JSON"
            >
              <Download className="w-3.5 h-3.5 text-emerald-400" />
              <span>تصدير النسخة</span>
            </button>
            {tripCount > 0 && (
              <button
                onClick={onClearAll}
                className="bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 px-3 py-1.5 rounded-lg text-xs font-medium border border-rose-800/50 flex items-center gap-1.5 transition"
                title="حذف كافة الرحلات"
              >
                <Trash2 className="w-3.5 h-3.5 text-rose-400" />
                <span>حذف الكل</span>
              </button>
            )}
          </div>
        </div>

        <nav className="flex gap-2 mt-4 overflow-x-auto pb-1 scrollbar-none">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-medium text-sm whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-amber-500 text-slate-950 shadow-lg shadow-amber-500/20 font-bold'
                    : 'bg-slate-800/60 text-slate-300 hover:bg-slate-800 hover:text-white border border-slate-700/60'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-slate-950' : 'text-amber-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
