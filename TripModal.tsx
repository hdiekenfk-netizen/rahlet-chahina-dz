import React, { useState } from 'react';
import { Trip } from '../types';
import { X, Calendar, MapPin, DollarSign, Fuel, Truck, Copy, Check } from 'lucide-react';

interface TripModalProps {
  trip: Trip;
  onClose: () => void;
}

export const TripModal: React.FC<TripModalProps> = ({ trip, onClose }) => {
  const [copied, setCopied] = useState(false);

  const getWhatsAppSummary = () => {
    const expText = trip.extraExpenses && trip.extraExpenses.length > 0 
      ? trip.extraExpenses.map(e => `- ${e.label}: ${e.amount.toLocaleString()} دج`).join('\n')
      : 'لا توجد مصاريف إضافية';

    return `🚛 *ملخص رحلة شاحنة*
📍 من: ${trip.fromState} ⬅️ إلى: ${trip.toState}
🛣️ المسافة: ${trip.distanceKm ? trip.distanceKm.toLocaleString() + ' كم' : 'غير محددة'}
📦 نوع البضاعة: ${trip.cargoType}
${trip.truckNumber ? '🚚 رقم الشاحنة: ' + trip.truckNumber : ''}

💰 *الماليات:*
- الأجرة: ${trip.freight.toLocaleString()} دج
- المازوت: ${trip.fuel.toLocaleString()} دج
- المصاريف الإضافية:
${expText}

📉 *إجمالي المصاريف:* ${trip.totalExpenses.toLocaleString()} دج
📈 *صافي الربح:* ${trip.netProfit.toLocaleString()} دج
📅 التاريخ: ${trip.date}
`;
  };

  const copySummary = () => {
    navigator.clipboard?.writeText(getWhatsAppSummary());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isProfitable = trip.netProfit >= 0;
  const profitPerKm = trip.distanceKm > 0 ? Math.round(trip.netProfit / trip.distanceKm) : 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl space-y-6 p-6 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-center justify-between border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2">
            <span className="text-xs px-2.5 py-1 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 font-bold flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" /> {trip.date}
            </span>
            <span className="text-xs px-2.5 py-1 rounded-lg bg-slate-800 text-slate-300 border border-slate-700">
              📦 {trip.cargoType}
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Route Header */}
        <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 text-center space-y-1">
          <div className="text-xs text-slate-400">مسار الرحلة</div>
          <div className="text-lg font-bold text-white flex items-center justify-center gap-3">
            <span className="text-emerald-400">{trip.fromState}</span>
            <span className="text-slate-500">⬅️</span>
            <span className="text-rose-400">{trip.toState}</span>
          </div>
          {trip.distanceKm > 0 && (
            <div className="text-xs text-slate-400">المسافة: {trip.distanceKm.toLocaleString()} كم</div>
          )}
          {trip.truckNumber && (
            <div className="text-xs text-amber-400/90 pt-1">رقم الشاحنة: {trip.truckNumber}</div>
          )}
        </div>

        {/* Financial Breakdown */}
        <div className="grid grid-cols-2 gap-3">
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400 block">أجرة الرحلة (الإيراد)</span>
            <span className="text-base font-bold text-emerald-400 mt-1 block">{trip.freight.toLocaleString()} دج</span>
          </div>
          <div className="bg-slate-950 p-3.5 rounded-xl border border-slate-800">
            <span className="text-xs text-slate-400 block">تكلفة المازوت</span>
            <span className="text-base font-bold text-amber-400 mt-1 block">{trip.fuel.toLocaleString()} دج</span>
          </div>
        </div>

        {/* Extra Expenses List */}
        {trip.extraExpenses && trip.extraExpenses.length > 0 && (
          <div className="space-y-2">
            <span className="text-xs font-bold text-slate-400 block">المصاريف الإضافية المفصلة:</span>
            <div className="bg-slate-950 rounded-xl p-3 border border-slate-800 space-y-2 max-h-36 overflow-y-auto">
              {trip.extraExpenses.map((exp, idx) => (
                <div key={idx} className="flex justify-between text-xs text-slate-300 border-b border-slate-800/50 pb-1.5 last:border-0 last:pb-0">
                  <span>{exp.label}</span>
                  <span className="font-bold text-rose-400">{exp.amount.toLocaleString()} دج</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Net Profit Banner */}
        <div className={`p-4 rounded-xl border flex items-center justify-between ${isProfitable ? 'bg-emerald-950/40 border-emerald-800/80' : 'bg-rose-950/40 border-rose-800/80'}`}>
          <div>
            <span className="text-xs text-slate-300 block">صافي الربح النهائي</span>
            {trip.distanceKm > 0 && (
              <span className="text-[11px] text-slate-400 block mt-0.5">الربح لكل كم: {profitPerKm.toLocaleString()} دج/كم</span>
            )}
          </div>
          <div className={`text-xl font-extrabold ${isProfitable ? 'text-emerald-400' : 'text-rose-400'}`}>
            {trip.netProfit.toLocaleString()} دج
          </div>
        </div>

        {trip.notes && (
          <div className="bg-slate-950 p-3 rounded-xl border border-slate-800 text-xs text-slate-300">
            <strong className="text-slate-400 block mb-1">ملاحظات:</strong>
            {trip.notes}
          </div>
        )}

        {/* Action buttons */}
        <div className="flex gap-3 pt-2">
          <button
            onClick={copySummary}
            className="flex-1 bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold py-3 rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition text-sm"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'تم النسخ!' : 'نسخ للواتساب'}</span>
          </button>
          <button
            onClick={onClose}
            className="flex-1 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold py-3 rounded-xl transition text-sm"
          >
            إغلاق
          </button>
        </div>
      </div>
    </div>
  );
};
