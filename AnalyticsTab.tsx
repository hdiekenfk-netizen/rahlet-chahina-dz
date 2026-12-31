import React from 'react';
import { Trip } from '../types';
import { BarChart3, TrendingUp, Fuel, DollarSign, Award, Compass, MapPin, Truck } from 'lucide-react';

interface AnalyticsTabProps {
  trips: Trip[];
}

export const AnalyticsTab: React.FC<AnalyticsTabProps> = ({ trips }) => {
  if (trips.length === 0) {
    return (
      <div className="max-w-4xl mx-auto text-center py-16 bg-slate-900 border border-slate-800 rounded-2xl p-8 space-y-4">
        <BarChart3 className="w-12 h-12 text-slate-600 mx-auto" />
        <h3 className="text-lg font-bold text-white">لا توجد بيانات كافية للتحليل</h3>
        <p className="text-sm text-slate-400">أضف بعض الرحلات لتظهر لك الإحصائيات الشاملة وأرباحك الشهرية.</p>
      </div>
    );
  }

  const totalTrips = trips.length;
  const totalRevenue = trips.reduce((acc, t) => acc + t.freight, 0);
  const totalFuel = trips.reduce((acc, t) => acc + t.fuel, 0);
  const totalExpenses = trips.reduce((acc, t) => acc + t.totalExpenses, 0);
  const netProfit = trips.reduce((acc, t) => acc + t.netProfit, 0);
  const totalDistance = trips.reduce((acc, t) => acc + (t.distanceKm || 0), 0);
  const avgProfitPerTrip = Math.round(netProfit / totalTrips);
  const overallProfitPerKm = totalDistance > 0 ? Math.round(netProfit / totalDistance) : 0;
  const fuelPercentage = totalRevenue > 0 ? Math.round((totalFuel / totalRevenue) * 100) : 0;

  // Top routes count
  const routeCounts: { [key: string]: { count: number; profit: number } } = {};
  trips.forEach(t => {
    const routeKey = `${t.fromState} ⬅️ ${t.toState}`;
    if (!routeCounts[routeKey]) {
      routeCounts[routeKey] = { count: 0, profit: 0 };
    }
    routeCounts[routeKey].count += 1;
    routeCounts[routeKey].profit += t.netProfit;
  });

  const sortedRoutes = Object.entries(routeCounts)
    .sort((a, b) => b[1].profit - a[1].profit)
    .slice(0, 5);

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Top summary grid */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs">إجمالي الإيرادات (الأجرة)</span>
            <DollarSign className="w-5 h-5 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {totalRevenue.toLocaleString()} <span className="text-xs font-normal text-slate-400">دج</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">{totalTrips} رحلة مسجلة</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs">إجمالي مصاريف المازوت</span>
            <Fuel className="w-5 h-5 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400">
            {totalFuel.toLocaleString()} <span className="text-xs font-normal text-slate-400">دج</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">نسبة {fuelPercentage}% من الدخل</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs">صافي الأرباح الكلي</span>
            <TrendingUp className="w-5 h-5 text-cyan-400" />
          </div>
          <div className={`text-2xl font-extrabold ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
            {netProfit.toLocaleString()} <span className="text-xs font-normal text-slate-400">دج</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">متوسط {avgProfitPerTrip.toLocaleString()} دج/رحلة</div>
        </div>

        <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl shadow-lg">
          <div className="flex items-center justify-between text-slate-400 mb-2">
            <span className="text-xs">المسافة والربح للكم</span>
            <Compass className="w-5 h-5 text-indigo-400" />
          </div>
          <div className="text-2xl font-bold text-white">
            {overallProfitPerKm > 0 ? `${overallProfitPerKm.toLocaleString()}` : '—'} <span className="text-xs font-normal text-slate-400">دج/كم</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">إجمالي {totalDistance.toLocaleString()} كم</div>
        </div>
      </div>

      {/* Analytics breakdown cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Top Routes */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <Award className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">أفضل الخطوط ربحية</h3>
          </div>
          <div className="space-y-3">
            {sortedRoutes.map(([route, data], idx) => (
              <div key={route} className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-7 h-7 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs">
                    #{idx + 1}
                  </div>
                  <div>
                    <div className="text-sm font-bold text-white">{route}</div>
                    <div className="text-xs text-slate-400">{data.count} رحلات منجزة</div>
                  </div>
                </div>
                <div className="text-left">
                  <span className="text-xs text-slate-400 block">إجمالي الربح</span>
                  <span className="text-sm font-bold text-emerald-400">{data.profit.toLocaleString()} دج</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Financial Health & Stats */}
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 shadow-lg space-y-4">
          <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
            <BarChart3 className="w-5 h-5 text-emerald-400" />
            <h3 className="text-base font-bold text-white">مؤشرات الأداء المالي</h3>
          </div>

          <div className="space-y-4 pt-1">
            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>استهلاك المازوت من الإيرادات</span>
                <span className="font-bold text-amber-400">{fuelPercentage}%</span>
              </div>
              <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800">
                <div 
                  className="bg-amber-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${Math.min(fuelPercentage, 100)}%` }}
                ></div>
              </div>
            </div>

            <div>
              <div className="flex justify-between text-xs text-slate-300 mb-1">
                <span>نسبة صافي الربح من الإيرادات</span>
                <span className="font-bold text-emerald-400">{totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0}%</span>
              </div>
              <div className="w-full bg-slate-950 h-3 rounded-full overflow-hidden border border-slate-800">
                <div 
                  className="bg-emerald-500 h-full rounded-full transition-all duration-500" 
                  style={{ width: `${Math.max(0, Math.min(totalRevenue > 0 ? Math.round((netProfit / totalRevenue) * 100) : 0, 100))}%` }}
                ></div>
              </div>
            </div>

            <div className="bg-slate-950 p-4 rounded-xl border border-slate-800 space-y-2 mt-4">
              <div className="text-xs text-slate-400">💡 نصيحة ذكية لسائق الشاحنة:</div>
              <p className="text-xs text-slate-300 leading-relaxed">
                {fuelPercentage > 45 
                  ? 'نسبة استهلاك المازوت مرتفعة نسبياً مقارنة بالأجرة. حاول مراجعة تفاوض أسعار النقل أو فحص ضغط الإطارات والمحرك.'
                  : 'أداء مالي ممتاز! نسبة المصاريف والمازوت تحت السيطرة وتحقق هوامش ربح جيدة.'}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
