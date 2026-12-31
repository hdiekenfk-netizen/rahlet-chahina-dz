import React, { useState } from 'react';
import { Trip, ExpenseItem } from '../types';
import { WILAYAS, CARGO_TYPES, COMMON_EXPENSES } from '../data/wilayas';
import { MapPin, Fuel, DollarSign, Calculator, Plus, Trash2, Copy, Check, Save, Sparkles, Navigation, Globe } from 'lucide-react';
import { MapModal } from './MapModal';

interface NewTripTabProps {
  onSaveTrip: (trip: Trip) => void;
  onTripSavedSuccessfully?: () => void;
}

export const NewTripTab: React.FC<NewTripTabProps> = ({ onSaveTrip }) => {
  const [fromState, setFromState] = useState<string>('الجزائر');
  const [fromDaira, setFromDaira] = useState<string>('');
  const [fromCommune, setFromCommune] = useState<string>('');
  const [fromRegion, setFromRegion] = useState<string>('');

  const [toState, setToState] = useState<string>('وهران');
  const [toDaira, setToDaira] = useState<string>('');
  const [toCommune, setToCommune] = useState<string>('');
  const [toRegion, setToRegion] = useState<string>('');

  const [distanceKm, setDistanceKm] = useState<string>('');
  const [freightAmount, setFreightAmount] = useState<string>('');
  const [fuelAmount, setFuelAmount] = useState<string>('');
  const [cargoType, setCargoType] = useState<string>(CARGO_TYPES[0]);
  const [truckNumber, setTruckNumber] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  
  const [expenses, setExpenses] = useState<ExpenseItem[]>([
    { id: 'exp_1', label: 'ميزان / رسوم', amount: 500 }
  ]);

  const [copied, setCopied] = useState<boolean>(false);
  const [savedSuccess, setSavedSuccess] = useState<boolean>(false);
  const [showMapModal, setShowMapModal] = useState<boolean>(false);
  const [autoCalcLoading, setAutoCalcLoading] = useState<boolean>(false);
  const [autoCalcNotice, setAutoCalcNotice] = useState<string>('');

  // Quick diesel increments
  const addFuel = (amount: number) => {
    const current = Number(fuelAmount) || 0;
    setFuelAmount((current + amount).toString());
  };

  // Add expense row
  const addExpenseRow = (label = '', amount = '') => {
    setExpenses([
      ...expenses,
      { id: 'exp_' + Date.now() + Math.random(), label, amount: amount ? Number(amount) : 0 }
    ]);
  };

  const updateExpense = (id: string, field: 'label' | 'amount', value: string) => {
    setExpenses(
      expenses.map(exp => {
        if (exp.id === id) {
          return {
            ...exp,
            [field]: field === 'amount' ? (value === '' ? 0 : Number(value)) : value
          };
        }
        return exp;
      })
    );
  };

  const removeExpense = (id: string) => {
    setExpenses(expenses.filter(exp => exp.id !== id));
  };

  // Calculations
  const freightNum = Number(freightAmount) || 0;
  const fuelNum = Number(fuelAmount) || 0;
  const distanceNum = Number(distanceKm) || 0;
  
  const extraExpensesSum = expenses.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);
  const totalExpenses = fuelNum + extraExpensesSum;
  const netProfit = freightNum - totalExpenses;
  const profitPerKm = distanceNum > 0 ? Math.round(netProfit / distanceNum) : 0;
  const fuelRatio = freightNum > 0 ? Math.round((fuelNum / freightNum) * 100) : 0;

  const buildTripObject = (): Trip => ({
    id: 'trip_' + Date.now(),
    date: new Date().toISOString().split('T')[0],
    fromState,
    fromDaira,
    fromCommune,
    fromRegion,
    toState,
    toDaira,
    toCommune,
    toRegion,
    distanceKm: distanceNum,
    freight: freightNum,
    fuel: fuelNum,
    cargoType,
    truckNumber,
    extraExpenses: expenses,
    totalExpenses,
    netProfit,
    notes
  });

  // Automatic distance calculation from text queries using Nominatim + OSRM
  const handleAutoCalculateDistance = async () => {
    setAutoCalcLoading(true);
    setAutoCalcNotice('');
    try {
      const queryFrom = [fromRegion, fromCommune, fromDaira, fromState, 'الجزائر'].filter(Boolean).join(', ');
      const queryTo = [toRegion, toCommune, toDaira, toState, 'الجزائر'].filter(Boolean).join(', ');

      const [resFrom, resTo] = await Promise.all([
        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(queryFrom)}&countrycodes=dz&limit=1`),
        fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(queryTo)}&countrycodes=dz&limit=1`)
      ]);

      const dataFrom = await resFrom.json();
      const dataTo = await resTo.json();

      if (dataFrom && dataFrom[0] && dataTo && dataTo[0]) {
        const lat1 = parseFloat(dataFrom[0].lat);
        const lon1 = parseFloat(dataFrom[0].lon);
        const lat2 = parseFloat(dataTo[0].lat);
        const lon2 = parseFloat(dataTo[0].lon);

        // Try OSRM route API
        try {
          const osrmRes = await fetch(`https://router.project-osrm.org/route/v1/driving/${lon1},${lat1};${lon2},${lat2}?overview=false`);
          const osrmData = await osrmRes.json();
          if (osrmData.routes && osrmData.routes[0]) {
            const km = Math.round(osrmData.routes[0].distance / 1000);
            setDistanceKm(km.toString());
            setAutoCalcNotice('✓ تم حساب المسافة بدقة عبر مسار الطرق (OSRM).');
            setAutoCalcLoading(false);
            return;
          }
        } catch {
          // fallback to haversine
        }

        // Haversine fallback
        const R = 6371;
        const dLat = (lat2 - lat1) * Math.PI / 180;
        const dLon = (lon2 - lon1) * Math.PI / 180;
        const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
        const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
        const est = Math.round(R * c * 1.25);
        setDistanceKm(est.toString());
        setAutoCalcNotice('✓ تم حساب المسافة تقديرياً (اتصال ضعيف أو بديل).');
      } else {
        alert('لم نتمكن من تحديد إحداثيات المواقع بدقة. حاول إدخال اسم البلدية أو المنطقة بوضوح أو استخدم الخريطة.');
      }
    } catch {
      alert('تعذر الاتصال بخدمة الخرائط. يجدر بك إدخال المسافة يدوياً أو استخدام زر الخريطة.');
    } finally {
      setAutoCalcLoading(false);
    }
  };

  const handleMapConfirm = (data: {
    fromState: string;
    fromDaira: string;
    fromCommune: string;
    fromRegion: string;
    toState: string;
    toDaira: string;
    toCommune: string;
    toRegion: string;
    distance: number;
  }) => {
    setFromState(data.fromState);
    if (data.fromDaira) setFromDaira(data.fromDaira);
    if (data.fromCommune) setFromCommune(data.fromCommune);
    if (data.fromRegion) setFromRegion(data.fromRegion);

    setToState(data.toState);
    if (data.toDaira) setToDaira(data.toDaira);
    if (data.toCommune) setToCommune(data.toCommune);
    if (data.toRegion) setToRegion(data.toRegion);

    setDistanceKm(data.distance.toString());
    setAutoCalcNotice('✓ تم جلب المواقع والمسافة بنجاح من الخريطة التفاعلية.');
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (freightNum <= 0) {
      alert('الرجاء إدخال مبلغ الأجرة بشكل صحيح.');
      return;
    }
    const newTrip = buildTripObject();
    onSaveTrip(newTrip);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 3000);

    setFreightAmount('');
    setFuelAmount('');
    setDistanceKm('');
    setNotes('');
  };

  const getWhatsAppSummary = () => {
    const t = buildTripObject();
    const expText = t.extraExpenses.length > 0 
      ? t.extraExpenses.map(e => `- ${e.label}: ${e.amount.toLocaleString()} دج`).join('\n')
      : 'لا توجد مصاريف إضافية';

    const fromDetails = [t.fromState, t.fromDaira, t.fromCommune, t.fromRegion].filter(Boolean).join(' - ');
    const toDetails = [t.toState, t.toDaira, t.toCommune, t.toRegion].filter(Boolean).join(' - ');

    return `🚛 *ملخص رحلة شاحنة*
📍 من: ${fromDetails}
🏁 إلى: ${toDetails}
🛣️ المسافة: ${t.distanceKm ? t.distanceKm.toLocaleString() + ' كم' : 'غير محددة'}
📦 نوع البضاعة: ${t.cargoType}
${t.truckNumber ? '🚚 رقم الشاحنة: ' + t.truckNumber : ''}

💰 *الماليات:*
- الأجرة: ${t.freight.toLocaleString()} دج
- المازوت: ${t.fuel.toLocaleString()} دج
- المصاريف الإضافية:
${expText}

📉 *إجمالي المصاريف:* ${t.totalExpenses.toLocaleString()} دج
📈 *صافي الربح:* ${t.netProfit.toLocaleString()} دج
${t.distanceKm ? '⚡ الربح لكل كم: ' + profitPerKm.toLocaleString() + ' دج/كم' : ''}
`;
  };

  const copySummary = () => {
    const text = getWhatsAppSummary();
    navigator.clipboard?.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <form onSubmit={handleSave} className="bg-slate-900 border border-slate-800 rounded-2xl p-6 shadow-xl space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between border-b border-slate-800 pb-4 gap-3">
          <h2 className="text-xl font-bold text-white flex items-center gap-2">
            <Navigation className="w-5 h-5 text-amber-400" />
            <span>حساب رحلة جديدة</span>
          </h2>
          <button
            type="button"
            onClick={() => setShowMapModal(true)}
            className="w-full md:w-auto bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-3 rounded-xl text-sm font-extrabold flex items-center justify-center gap-2 transition shadow-lg shadow-amber-500/20"
          >
            <Globe className="w-5 h-5 text-slate-950" />
            <span>افتح خريطة الجزائر (إقلاع ← تفريغ)</span>
          </button>
        </div>

        {/* Departure Section */}
        <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
          <label className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wide">
            <MapPin className="w-4 h-4" /> نقطة الانطلاق (البداية)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">الولاية *</span>
              <select
                value={fromState}
                onChange={(e) => setFromState(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                {WILAYAS.map(w => (
                  <option key={w.code} value={w.name}>{w.code} - {w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">الدائرة (اختياري)</span>
              <input
                type="text"
                value={fromDaira}
                onChange={(e) => setFromDaira(e.target.value)}
                placeholder="مثال: قصر البخاري"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">البلدية (اختياري)</span>
              <input
                type="text"
                value={fromCommune}
                onChange={(e) => setFromCommune(e.target.value)}
                placeholder="مثال: بوغزول"
                style={{ backgroundColor: '#004bff' }}
                className="w-full border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">المنطقة / القرية</span>
              <input
                type="text"
                value={fromRegion}
                onChange={(e) => setFromRegion(e.target.value)}
                placeholder="مثال: الزدارة"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Arrival Section */}
        <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
          <label className="text-xs font-bold text-rose-400 flex items-center gap-1.5 uppercase tracking-wide">
            <MapPin className="w-4 h-4" /> نقطة الوصول (التفريغ)
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">الولاية *</span>
              <select
                value={toState}
                onChange={(e) => setToState(e.target.value)}
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              >
                {WILAYAS.map(w => (
                  <option key={w.code} value={w.name}>{w.code} - {w.name}</option>
                ))}
              </select>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">الدائرة (اختياري)</span>
              <input
                type="text"
                value={toDaira}
                onChange={(e) => setToDaira(e.target.value)}
                placeholder="مثال: سيدي عيسى"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">البلدية (اختياري)</span>
              <input
                type="text"
                value={toCommune}
                onChange={(e) => setToCommune(e.target.value)}
                placeholder="مثال: مجبر"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block mb-1">المنطقة / القرية</span>
              <input
                type="text"
                value={toRegion}
                onChange={(e) => setToRegion(e.target.value)}
                placeholder="مثال: المنطقة الصناعية"
                className="w-full bg-slate-900 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>
        </div>

        {/* Distance Field with Auto-Calculate Button */}
        <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800/80 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <label className="text-xs font-bold text-amber-400 flex items-center gap-1.5 uppercase tracking-wide">
              <Navigation className="w-4 h-4" /> المسافة المقدرة (كم)
            </label>
            <button
              type="button"
              onClick={handleAutoCalculateDistance}
              disabled={autoCalcLoading}
              className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-slate-950 px-3.5 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition shadow"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{autoCalcLoading ? 'جاري الحساب...' : 'احسب المسافة تلقائياً'}</span>
            </button>
          </div>
          <input
            type="number"
            min="0"
            value={distanceKm}
            onChange={(e) => setDistanceKm(e.target.value)}
            placeholder="مثال: 450 كم (أو اضغط احسب تلقائياً)"
            className="w-full bg-slate-900 border border-slate-800 rounded-xl px-4 py-3 text-base font-bold text-amber-400 focus:outline-none focus:border-amber-500"
          />
          {autoCalcNotice && (
            <p className="text-xs text-emerald-400 font-medium">{autoCalcNotice}</p>
          )}
        </div>

        {/* Cargo & Truck Info */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              نوع البضاعة / الحمولة
            </label>
            <select
              value={cargoType}
              onChange={(e) => setCargoType(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            >
              {CARGO_TYPES.map(c => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-1.5">
              رقم الشاحنة أو المقطورة (اختياري)
            </label>
            <input
              type="text"
              value={truckNumber}
              onChange={(e) => setTruckNumber(e.target.value)}
              placeholder="مثال: 00123-116-16"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none focus:border-amber-500"
            />
          </div>
        </div>

        {/* Freight & Fuel */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl space-y-3">
            <label className="block text-xs font-bold text-emerald-400 uppercase tracking-wide flex items-center gap-1.5">
              <DollarSign className="w-4 h-4" /> أجرة الرحلة (الإيراد بالدج)
            </label>
            <input
              type="number"
              min="0"
              value={freightAmount}
              onChange={(e) => setFreightAmount(e.target.value)}
              placeholder="مثال: 85000"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-lg font-bold text-emerald-400 focus:outline-none focus:border-emerald-500"
            />
            <div className="flex gap-2 flex-wrap">
              {[30000, 50000, 80000, 120000].map(amt => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setFreightAmount(amt.toString())}
                  className="bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs px-2.5 py-1 rounded-lg border border-slate-700 transition"
                >
                  +{amt.toLocaleString()}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-slate-950/60 border border-slate-800/80 p-4 rounded-xl space-y-3">
            <label className="block text-xs font-bold text-amber-400 uppercase tracking-wide flex items-center gap-1.5">
              <Fuel className="w-4 h-4" /> تكلفة المازوت (دج)
            </label>
            <input
              type="number"
              min="0"
              value={fuelAmount}
              onChange={(e) => setFuelAmount(e.target.value)}
              placeholder="مثال: 18000"
              className="w-full bg-slate-900 border border-slate-700 rounded-xl px-4 py-3 text-lg font-bold text-amber-400 focus:outline-none focus:border-amber-500"
            />
            <div className="flex gap-2 flex-wrap">
              {[2000, 5000, 10000, 20000].map(amt => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => addFuel(amt)}
                  className="bg-slate-800 hover:bg-slate-700 text-amber-300 text-xs px-2.5 py-1 rounded-lg border border-slate-700 transition"
                >
                  +{amt.toLocaleString()}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Extra Expenses */}
        <div className="border-t border-slate-800 pt-4 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-white">المصاريف الإضافية</h3>
              <p className="text-xs text-slate-400">ميزان، بنشر، أكل، رسوم الطرق السريعة، غسيل...</p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => addExpenseRow('', '')}
                className="bg-slate-800 hover:bg-slate-700 text-amber-400 text-xs font-medium px-3 py-1.5 rounded-lg border border-slate-700 flex items-center gap-1 transition"
              >
                <Plus className="w-3.5 h-3.5" /> إضافة مصروف
              </button>
            </div>
          </div>

          <div className="flex gap-2 flex-wrap pt-1">
            <span className="text-xs text-slate-500 self-center">إضافة سريعة:</span>
            {COMMON_EXPENSES.slice(0, 5).map(expName => (
              <button
                key={expName}
                type="button"
                onClick={() => addExpenseRow(expName, '500')}
                className="bg-slate-950 hover:bg-slate-800 text-slate-300 text-xs px-2.5 py-1 rounded-md border border-slate-800 transition"
              >
                + {expName}
              </button>
            ))}
          </div>

          <div className="space-y-2.5 mt-3">
            {expenses.map((exp) => (
              <div key={exp.id} className="grid grid-cols-1 md:grid-cols-12 gap-2 items-center bg-slate-950/40 p-2.5 rounded-xl border border-slate-800/80">
                <div className="md:col-span-7">
                  <input
                    type="text"
                    value={exp.label}
                    onChange={(e) => updateExpense(exp.id, 'label', e.target.value)}
                    placeholder="سبب المصروف (مثل: ميزان، بنشر...)"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="md:col-span-4">
                  <input
                    type="number"
                    min="0"
                    value={exp.amount || ''}
                    onChange={(e) => updateExpense(exp.id, 'amount', e.target.value)}
                    placeholder="المبلغ (دج)"
                    className="w-full bg-slate-900 border border-slate-800 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
                  />
                </div>
                <div className="md:col-span-1 flex justify-end">
                  <button
                    type="button"
                    onClick={() => removeExpense(exp.id)}
                    className="text-slate-500 hover:text-rose-400 p-1.5 transition"
                    title="حذف البند"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
            {expenses.length === 0 && (
              <p className="text-xs text-slate-500 text-center py-2">لا توجد مصاريف إضافية مضافة.</p>
            )}
          </div>
        </div>

        {/* Live Summary KPI Cards */}
        <div className="border-t border-slate-800 pt-6">
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">النتيجة المالية المباشرة للرحلة</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl">
              <span className="text-xs text-slate-400 block">إجمالي المصاريف</span>
              <span className="text-lg font-bold text-rose-400 mt-1 block">
                {totalExpenses.toLocaleString()} دج
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">مازوت + مصاريف</span>
            </div>

            <div className={`border p-3.5 rounded-xl ${netProfit >= 0 ? 'bg-emerald-950/30 border-emerald-800/60' : 'bg-rose-950/30 border-rose-800/60'}`}>
              <span className="text-xs text-slate-400 block">صافي الربح</span>
              <span className={`text-xl font-extrabold mt-1 block ${netProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                {netProfit.toLocaleString()} دج
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                {fuelRatio > 0 ? `نسبة المازوت ${fuelRatio}% من الأجرة` : 'الأجرة - المصاريف'}
              </span>
            </div>

            <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl">
              <span className="text-xs text-slate-400 block">الربح لكل كيلومتر</span>
              <span className={`text-lg font-bold mt-1 block ${profitPerKm >= 0 ? 'text-cyan-400' : 'text-rose-400'}`}>
                {distanceNum > 0 ? `${profitPerKm.toLocaleString()} دج/كم` : '—'}
              </span>
              <span className="text-[10px] text-slate-500 mt-0.5 block">
                {distanceNum > 0 ? `المسافة ${distanceNum} كم` : 'أدخل المسافة لحساب الربح/كم'}
              </span>
            </div>

            <div className="bg-slate-950 border border-slate-800 p-3.5 rounded-xl flex flex-col justify-between">
              <div>
                <span className="text-xs text-slate-400 block">مؤشر الكفاءة</span>
                <span className="text-sm font-bold text-amber-400 mt-1 block">
                  {fuelRatio <= 25 ? 'ممتاز (استهلاك منخفض)' : fuelRatio <= 40 ? 'جيد جداً' : 'متوسط / مرتفع الاستهلاك'}
                </span>
              </div>
              <div className="text-[10px] text-slate-500">حسب نسبة المازوت من الأجرة</div>
            </div>
          </div>
        </div>

        {/* Notes */}
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">ملاحظات إضافية حول الرحلة</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            placeholder="مثال: الطريق كان مزدحم في المدخل، الزبون دفع نقداً..."
            className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
          />
        </div>

        {/* Action Buttons */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
          <button
            type="submit"
            className="bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold py-3.5 px-4 rounded-xl shadow-lg shadow-amber-500/20 flex items-center justify-center gap-2 transition"
          >
            <Save className="w-5 h-5" />
            <span>حفظ الرحلة في السجل</span>
          </button>

          <button
            type="button"
            onClick={copySummary}
            className="bg-slate-800 hover:bg-slate-700 text-emerald-400 font-bold py-3.5 px-4 rounded-xl border border-slate-700 flex items-center justify-center gap-2 transition"
          >
            {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
            <span>{copied ? 'تم النسخ بنجاح!' : 'نسخ ملخص للواتساب'}</span>
          </button>
        </div>

        {savedSuccess && (
          <div className="bg-emerald-950/80 border border-emerald-500/50 text-emerald-300 px-4 py-3 rounded-xl text-center text-sm font-bold animate-pulse">
            ✅ تم حفظ الرحلة بنجاح في السجل المحلي! يمكنك مراجعتها في تبويب سجل الرحلات.
          </div>
        )}
      </form>

      {showMapModal && (
        <MapModal
          onConfirm={handleMapConfirm}
          onClose={() => setShowMapModal(false)}
        />
      )}
    </div>
  );
};
