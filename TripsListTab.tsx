import React, { useState } from 'react';
import { Trip } from '../types';
import { Search, Filter, Calendar, MapPin, DollarSign, Trash2, Eye, Edit, Copy, Check, FileText, ArrowRight } from 'lucide-react';

interface TripsListTabProps {
  trips: Trip[];
  onDeleteTrip: (id: string) => void;
  onSelectTrip: (trip: Trip) => void;
}

export const TripsListTab: React.FC<TripsListTabProps> = ({
  trips,
  onDeleteTrip,
  onSelectTrip
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCargo, setFilterCargo] = useState('all');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const filteredTrips = trips.filter(trip => {
    const matchesSearch = 
      trip.fromState.toLowerCase().includes(searchTerm.toLowerCase()) ||
      trip.toState.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (trip.truckNumber && trip.truckNumber.toLowerCase().includes(searchTerm.toLowerCase())) ||
      trip.cargoType.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCargo = filterCargo === 'all' || trip.cargoType === filterCargo;
    return matchesSearch && matchesCargo;
  });

  const copyTripSummary = (trip: Trip) => {
    const text = `🚛 *رحلة شاحنة*
📍 من: ${trip.fromState} ⬅️ إلى: ${trip.toState}
🛣️ المسافة: ${trip.distanceKm ? trip.distanceKm.toLocaleString() + ' كم' : 'غير محددة'}
📦 البضاعة: ${trip.cargoType}
💰 الأجرة: ${trip.freight.toLocaleString()} دج
📉 المصاريف: ${trip.totalExpenses.toLocaleString()} دج
📈 صافي الربح: ${trip.netProfit.toLocaleString()} دج
📅 التاريخ: ${trip.date}`;
    navigator.clipboard?.writeText(text);
    setCopiedId(trip.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  if (trips.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16 bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-4">
        <div className="w-16 h-16 bg-amber-500/10 text-amber-400 rounded-full flex items-center justify-center mx-auto border border-amber-500/30">
          <FileText className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-white">لا توجد رحلات محفوظة بعد</h3>
        <p className="text-sm text-slate-400 max-w-md mx-auto">
          ابدأ بإضافة رحلتك الأولى عبر تبويب "رحلة جديدة" لتتمكن من متابعة أرباحك، مصاريف المازوت، والتحليلات بدقة.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Search and Filters */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col md:flex-row gap-4 items-center justify-between">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3.5" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="ابحث حسب الولاية، البضاعة أو الشاحنة..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <Filter className="w-4 h-4 text-slate-400" />
          <select
            value={filterCargo}
            onChange={(e) => setFilterCargo(e.target.value)}
            className="w-full md:w-48 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-500"
          >
            <option value="all">جميع أنواع البضائع</option>
            {Array.from(new Set(trips.map(t => t.cargoType))).map(cargo => (
              <option key={cargo} value={cargo}>{cargo}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Trips list */}
      <div className="space-y-3">
        {filteredTrips.map(trip => {
          const isProfitable = trip.netProfit >= 0;
          return (
            <div
              key={trip.id}
              className="bg-slate-900 border border-slate-800 hover:border-slate-700 rounded-2xl p-4 md:p-5 transition shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-800 text-amber-400 border border-slate-700 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> {trip.date}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-slate-800 text-slate-300 border border-slate-700">
                    📦 {trip.cargoType}
                  </span>
                  {trip.truckNumber && (
                    <span className="text-xs px-2 py-0.5 rounded bg-slate-950 text-slate-400 border border-slate-800">
                      🚛 {trip.truckNumber}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 text-white font-bold text-base">
                  <span className="text-emerald-400">{trip.fromState}</span>
                  <ArrowRight className="w-4 h-4 text-slate-500" />
                  <span className="text-rose-400">{trip.toState}</span>
                  {trip.distanceKm > 0 && (
                    <span className="text-xs font-normal text-slate-400 mr-2">
                      ({trip.distanceKm.toLocaleString()} كم)
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-4 text-xs text-slate-400 flex-wrap">
                  <span>الأجرة: <strong className="text-white">{trip.freight.toLocaleString()} دج</strong></span>
                  <span>المازوت: <strong className="text-amber-400">{trip.fuel.toLocaleString()} دج</strong></span>
                  <span>المصاريف: <strong className="text-rose-400">{trip.totalExpenses.toLocaleString()} دج</strong></span>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end md:self-center w-full md:w-auto justify-between md:justify-end border-t md:border-t-0 pt-3 md:pt-0 border-slate-800">
                <div className="text-left">
                  <span className="text-[10px] text-slate-400 block">صافي الربح</span>
                  <span className={`text-lg font-extrabold ${isProfitable ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {trip.netProfit.toLocaleString()} دج
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => copyTripSummary(trip)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl border border-slate-700 transition"
                    title="نسخ ملخص الواتساب"
                  >
                    {copiedId === trip.id ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>

                  <button
                    onClick={() => onSelectTrip(trip)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 text-amber-400 rounded-xl border border-slate-700 transition flex items-center gap-1 text-xs font-medium px-3"
                  >
                    <Eye className="w-4 h-4" />
                    <span>التفاصيل</span>
                  </button>

                  <button
                    onClick={() => {
                      if (window.confirm('هل أنت متأكد من حذف هذه الرحلة نهائياً؟')) {
                        onDeleteTrip(trip.id);
                      }
                    }}
                    className="p-2 bg-rose-950/40 hover:bg-rose-900/50 text-rose-400 rounded-xl border border-rose-800/50 transition"
                    title="حذف الرحلة"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {filteredTrips.length === 0 && searchTerm && (
          <div className="text-center py-12 bg-slate-900 border border-slate-800 rounded-2xl text-slate-400">
            لا توجد نتائج مطابقة لبحثك "{searchTerm}".
          </div>
        )}
      </div>
    </div>
  );
};
