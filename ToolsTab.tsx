import React, { useState } from 'react';
import { WILAYAS } from '../data/wilayas';
import { Wrench, Fuel, ShieldAlert, CheckCircle2, Search, Plus, Trash2, Calendar, AlertCircle } from 'lucide-react';
import { MaintenanceItem } from '../types';

export const ToolsTab: React.FC = () => {
  // Fuel calculator state
  const [litersUsed, setLitersUsed] = useState<string>('45');
  const [kmDriven, setKmDriven] = useState<string>('300');
  const [dieselPricePerLiter, setDieselPricePerLiter] = useState<string>('45.90'); // DZD approx

  const litersNum = Number(litersUsed) || 0;
  const kmNum = Number(kmDriven) || 0;
  const priceNum = Number(dieselPricePerLiter) || 0;

  const litersPer100Km = kmNum > 0 ? ((litersNum * 100) / kmNum).toFixed(1) : '0';
  const totalCostCalc = litersNum * priceNum;
  const costPerKm = kmNum > 0 ? (totalCostCalc / kmNum).toFixed(2) : '0';

  // Maintenance items state stored in localStorage
  const [maintenanceList, setMaintenanceList] = useState<MaintenanceItem[]>(() => {
    const saved = localStorage.getItem('truck_maintenance_v1');
    if (saved) {
      try { return JSON.parse(saved); } catch { return []; }
    }
    return [
      { id: 'm1', title: 'تغيير زيت المحرك والفلتر', currentKm: 145000, targetKm: 160000, date: '2026-02-10', cost: 12000, done: false },
      { id: 'm2', title: 'المراقبة التقنية (Control Technique)', currentKm: 145000, targetKm: 150000, date: '2026-04-15', cost: 3500, done: false },
    ];
  });

  const [newMaintTitle, setNewMaintTitle] = useState('');
  const [newMaintTarget, setNewMaintTarget] = useState('');
  const [newMaintCost, setNewMaintCost] = useState('');

  const addMaintenance = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newMaintTitle) return;
    const item: MaintenanceItem = {
      id: 'm_' + Date.now(),
      title: newMaintTitle,
      currentKm: 0,
      targetKm: Number(newMaintTarget) || 0,
      date: new Date().toISOString().split('T')[0],
      cost: Number(newMaintCost) || 0,
      done: false
    };
    const updated = [item, ...maintenanceList];
    setMaintenanceList(updated);
    localStorage.setItem('truck_maintenance_v1', JSON.stringify(updated));
    setNewMaintTitle('');
    setNewMaintTarget('');
    setNewMaintCost('');
  };

  const toggleMaintenance = (id: string) => {
    const updated = maintenanceList.map(m => m.id === id ? { ...m, done: !m.done } : m);
    setMaintenanceList(updated);
    localStorage.setItem('truck_maintenance_v1', JSON.stringify(updated));
  };

  const deleteMaintenance = (id: string) => {
    const updated = maintenanceList.filter(m => m.id !== id);
    setMaintenanceList(updated);
    localStorage.setItem('truck_maintenance_v1', JSON.stringify(updated));
  };

  // Wilaya search
  const [wilayaSearch, setWilayaSearch] = useState('');
  const filteredWilayas = WILAYAS.filter(w => w.name.includes(wilayaSearch) || w.code.includes(wilayaSearch) || w.region.includes(wilayaSearch));

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* 1. Fuel Consumption Calculator */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Fuel className="w-5 h-5 text-amber-400" />
          <h3 className="text-base font-bold text-white">حاسبة استهلاك الوقود (المازوت لكل 100 كم)</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">الكمية المستهلكة (باللتر)</label>
            <input
              type="number"
              value={litersUsed}
              onChange={(e) => setLitersUsed(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">المسافة المقفوعة (كم)</label>
            <input
              type="number"
              value={kmDriven}
              onChange={(e) => setKmDriven(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">سعر اللتر (دج)</label>
            <input
              type="number"
              step="0.1"
              value={dieselPricePerLiter}
              onChange={(e) => setDieselPricePerLiter(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400 block">معدل الاستهلاك</span>
            <span className="text-xl font-bold text-amber-400 mt-1 block">{litersPer100Km} لتر / 100 كم</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400 block">التكلفة الإجمالية للوقود</span>
            <span className="text-xl font-bold text-emerald-400 mt-1 block">{totalCostCalc.toLocaleString()} دج</span>
          </div>
          <div className="bg-slate-950 p-4 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400 block">تكلفة الوقود لكل كم</span>
            <span className="text-xl font-bold text-cyan-400 mt-1 block">{costPerKm} دج / كم</span>
          </div>
        </div>
      </div>

      {/* 2. Maintenance & Reminders */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <Wrench className="w-5 h-5 text-cyan-400" />
          <h3 className="text-base font-bold text-white">تذكيرات الصيانة والمراقبة التقنية</h3>
        </div>

        <form onSubmit={addMaintenance} className="grid grid-cols-1 md:grid-cols-12 gap-3 bg-slate-950/60 p-4 rounded-xl border border-slate-800">
          <div className="md:col-span-6">
            <input
              type="text"
              value={newMaintTitle}
              onChange={(e) => setNewMaintTitle(e.target.value)}
              placeholder="عنوان الصيانة (مثل: تغيير العجلات، زيت المحرك...)"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
              required
            />
          </div>
          <div className="md:col-span-3">
            <input
              type="number"
              value={newMaintTarget}
              onChange={(e) => setNewMaintTarget(e.target.value)}
              placeholder="العدّاد المستهدف (كم)"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <div className="md:col-span-3 flex gap-2">
            <input
              type="number"
              value={newMaintCost}
              onChange={(e) => setNewMaintCost(e.target.value)}
              placeholder="التكلفة (دج)"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
            <button
              type="submit"
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 rounded-xl font-bold text-xs transition shrink-0 flex items-center justify-center"
              title="إضافة تذكير"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>
        </form>

        <div className="space-y-2.5 pt-2">
          {maintenanceList.map(item => (
            <div key={item.id} className={`p-3.5 rounded-xl border flex items-center justify-between transition ${item.done ? 'bg-slate-950/30 border-slate-800/40 opacity-60' : 'bg-slate-950 border-slate-800'}`}>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => toggleMaintenance(item.id)}
                  className={`w-6 h-6 rounded-lg flex items-center justify-center border transition ${item.done ? 'bg-emerald-500 border-emerald-400 text-slate-950' : 'border-slate-700 bg-slate-900 text-transparent'}`}
                >
                  <CheckCircle2 className="w-4 h-4" />
                </button>
                <div>
                  <h4 className={`text-sm font-bold ${item.done ? 'line-through text-slate-500' : 'text-white'}`}>{item.title}</h4>
                  <div className="text-xs text-slate-400 flex gap-3 mt-0.5">
                    {item.targetKm > 0 && <span>الهدف: {item.targetKm.toLocaleString()} كم</span>}
                    {item.cost > 0 && <span>التكلفة المتوقعة: {item.cost.toLocaleString()} دج</span>}
                    <span>تاريخ: {item.date}</span>
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => deleteMaintenance(item.id)}
                className="text-slate-500 hover:text-rose-400 p-2 transition"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* 3. Algerian Wilayas Directory */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-lg space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <h3 className="text-base font-bold text-white flex items-center gap-2">
            <span>دليل ولايات الجزائر (58 ولاية)</span>
          </h3>
          <div className="relative w-full md:w-64">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-2.5" />
            <input
              type="text"
              value={wilayaSearch}
              onChange={(e) => setWilayaSearch(e.target.value)}
              placeholder="ابحث عن ولاية أو رقم..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-9 pl-3 py-1.5 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 max-h-64 overflow-y-auto pr-1">
          {filteredWilayas.map(w => (
            <div key={w.code} className="bg-slate-950 p-2.5 rounded-xl border border-slate-800 flex items-center justify-between">
              <span className="text-xs font-bold text-amber-400">#{w.code}</span>
              <span className="text-xs text-white font-medium">{w.name}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
