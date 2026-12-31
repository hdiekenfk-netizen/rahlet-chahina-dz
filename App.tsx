/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Trip } from './types';
import { Header } from './components/Header';
import { NewTripTab } from './components/NewTripTab';
import { TripsListTab } from './components/TripsListTab';
import { AnalyticsTab } from './components/AnalyticsTab';
import { ToolsTab } from './components/ToolsTab';
import { StationsTab } from './components/StationsTab';
import { TripModal } from './components/TripModal';

const STORAGE_KEY = 'smart_truck_trips_dz_v1';

const INITIAL_SAMPLE_TRIPS: Trip[] = [
  {
    id: 'trip_1710000001',
    date: '2026-03-25',
    fromState: 'الجزائر',
    toState: 'وهران',
    distanceKm: 420,
    freight: 75000,
    fuel: 14500,
    cargoType: 'بضائع عامة / عامة',
    truckNumber: '00123-116-16',
    extraExpenses: [
      { id: 'e1', label: 'ميزان', amount: 500 },
      { id: 'e2', label: 'رسوم الطريق السيار', amount: 600 }
    ],
    totalExpenses: 15600,
    netProfit: 59400,
    notes: 'طريق سريع جيد، التسليم كان في الموعد.'
  },
  {
    id: 'trip_1710000002',
    date: '2026-03-28',
    fromState: 'سطيف',
    toState: 'عنابة',
    distanceKm: 310,
    freight: 60000,
    fuel: 11000,
    cargoType: 'حديد وصلب',
    truckNumber: '00123-116-16',
    extraExpenses: [
      { id: 'e3', label: 'بنشر إطار', amount: 2500 },
      { id: 'e4', label: 'أكل وضيافة', amount: 1200 }
    ],
    totalExpenses: 14700,
    netProfit: 45300,
    notes: 'تأخر طفيف بسبب أعمال الطرق.'
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState<string>('new');
  const [trips, setTrips] = useState<Trip[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) return parsed;
      } catch {
        // fallback
      }
    }
    return INITIAL_SAMPLE_TRIPS;
  });

  const [selectedTrip, setSelectedTrip] = useState<Trip | null>(null);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(trips));
  }, [trips]);

  const handleSaveTrip = (newTrip: Trip) => {
    const updated = [newTrip, ...trips];
    setTrips(updated);
    setActiveTab('history');
  };

  const handleDeleteTrip = (id: string) => {
    const updated = trips.filter(t => t.id !== id);
    setTrips(updated);
  };

  const handleClearAll = () => {
    if (window.confirm('هل أنت متأكد من حذف جميع الرحلات المحفوظة؟')) {
      setTrips([]);
    }
  };

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(trips, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `smart_truck_trips_backup_${new Date().toISOString().split('T')[0]}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileReader = new FileReader();
    if (e.target.files && e.target.files[0]) {
      fileReader.readAsText(e.target.files[0], "UTF-8");
      fileReader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string);
          if (Array.isArray(parsed)) {
            setTrips(parsed);
            alert('تم استيراد سجل الرحلات بنجاح!');
          } else {
            alert('ملف غير صالح.');
          }
        } catch {
          alert('حدث خطأ أثناء قراءة الملف.');
        }
      };
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans" dir="rtl">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onExport={handleExport}
        onImport={handleImport}
        onClearAll={handleClearAll}
        tripCount={trips.length}
      />

      <main className="flex-1 max-w-6xl w-full mx-auto p-4 md:p-6 pb-16">
        {activeTab === 'new' && (
          <NewTripTab onSaveTrip={handleSaveTrip} />
        )}

        {activeTab === 'history' && (
          <TripsListTab
            trips={trips}
            onDeleteTrip={handleDeleteTrip}
            onSelectTrip={(t) => setSelectedTrip(t)}
          />
        )}

        {activeTab === 'analytics' && (
          <AnalyticsTab trips={trips} />
        )}

        {activeTab === 'tools' && (
          <ToolsTab />
        )}

        {activeTab === 'stations' && (
          <StationsTab />
        )}
      </main>

      {selectedTrip && (
        <TripModal
          trip={selectedTrip}
          onClose={() => setSelectedTrip(null)}
        />
      )}

      <footer className="bg-slate-900 border-t border-slate-800 text-center py-4 text-xs text-slate-500">
        رحلة الشاحنة الذكية (Smart Truck Manager DZ) &copy; 2026 - جميع الحقوق محفوظة لسائقي الشاحنات الأحرار
      </footer>
    </div>
  );
}
