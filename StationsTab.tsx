/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 * 
 * NOTE FOR ANDROID (Capacitor) PACKAGING:
 * Ensure ACCESS_FINE_LOCATION and ACCESS_COARSE_LOCATION permissions are added 
 * to AndroidManifest.xml when wrapping this application into an APK so that 
 * navigator.geolocation works seamlessly for truck drivers.
 */

import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Fuel, Utensils, Navigation, Search, MapPin, Compass, RefreshCw, AlertCircle, ExternalLink, ShieldAlert } from 'lucide-react';
import { WILAYAS } from '../data/wilayas';

interface PlaceItem {
  id: number;
  name: string;
  lat: number;
  lon: number;
  type: 'fuel' | 'restaurant';
  amenity: string;
  distanceKm: number;
}

export const StationsTab: React.FC = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);

  // Driver coordinates (defaults to Algiers center before GPS loads)
  const [driverCoord, setDriverCoord] = useState<{ lat: number; lon: number } | null>(null);
  const [locationStatus, setLocationStatus] = useState<'loading' | 'success' | 'denied'>('loading');
  const [locationName, setLocationName] = useState<string>('جاري تحديد الموقع عبر GPS...');

  const [fuelPlaces, setFuelPlaces] = useState<PlaceItem[]>([]);
  const [restaurantPlaces, setRestaurantPlaces] = useState<PlaceItem[]>([]);
  const [activeTabFilter, setActiveTabFilter] = useState<'all' | 'fuel' | 'restaurant'>('all');

  const [loadingPlaces, setLoadingPlaces] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [manualQuery, setManualQuery] = useState<string>('');

  const markersLayerRef = useRef<L.LayerGroup | null>(null);

  // Initialize mini map
  useEffect(() => {
    if (!mapRef.current) return;

    if (!mapInstanceRef.current) {
      const initialLat = driverCoord ? driverCoord.lat : 36.7538;
      const initialLon = driverCoord ? driverCoord.lon : 3.0588;

      const map = L.map(mapRef.current).setView([initialLat, initialLon], 12);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18
      }).addTo(map);

      const layerGroup = L.layerGroup().addTo(map);
      markersLayerRef.current = layerGroup;

      mapInstanceRef.current = map;
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Haversine distance calculator
  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2)**2 + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)**2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Number((R * c).toFixed(1));
  };

  // Fetch Overpass places in parallel
  const fetchNearbyPlaces = async (lat: number, lon: number) => {
    setLoadingPlaces(true);
    setErrorMsg('');

    const radiusMeters = 20000; // 20km radius for best truck coverage
    const fuelQuery = `[out:json][timeout:25];(node["amenity"="fuel"](around:${radiusMeters},${lat},${lon});way["amenity"="fuel"](around:${radiusMeters},${lat},${lon}););out body;>;out skel qt;`;
    const restQuery = `[out:json][timeout:25];(node["amenity"~"restaurant|fast_food|cafe"](around:${radiusMeters},${lat},${lon});way["amenity"~"restaurant|fast_food|cafe"](around:${radiusMeters},${lat},${lon}););out body;>;out skel qt;`;

    try {
      const [resFuel, resRest] = await Promise.all([
        fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: fuelQuery, headers: { 'Content-Type': 'text/plain' } }),
        fetch('https://overpass-api.de/api/interpreter', { method: 'POST', body: restQuery, headers: { 'Content-Type': 'text/plain' } })
      ]);

      const dataFuel = await resFuel.json();
      const dataRest = await resRest.json();

      const parsedFuel: PlaceItem[] = (dataFuel.elements || [])
        .filter((el: any) => el.lat && el.lon)
        .map((el: any) => ({
          id: el.id,
          name: el.tags?.name || el.tags?.['name:ar'] || el.tags?.['name:en'] || 'محطة وقود',
          lat: el.lat,
          lon: el.lon,
          type: 'fuel',
          amenity: el.tags?.amenity || 'fuel',
          distanceKm: calculateDistance(lat, lon, el.lat, el.lon)
        }))
        .sort((a: PlaceItem, b: PlaceItem) => a.distanceKm - b.distanceKm);

      const parsedRest: PlaceItem[] = (dataRest.elements || [])
        .filter((el: any) => el.lat && el.lon)
        .map((el: any) => ({
          id: el.id,
          name: el.tags?.name || el.tags?.['name:ar'] || el.tags?.['name:en'] || 'مطعم / استراحة',
          lat: el.lat,
          lon: el.lon,
          type: 'restaurant',
          amenity: el.tags?.amenity || 'restaurant',
          distanceKm: calculateDistance(lat, lon, el.lat, el.lon)
        }))
        .sort((a: PlaceItem, b: PlaceItem) => a.distanceKm - b.distanceKm);

      setFuelPlaces(parsedFuel);
      setRestaurantPlaces(parsedRest);
    } catch {
      setErrorMsg('تعذر جلب الأماكن القريبة عبر الخريطة. تأكد من اتصال الإنترنت.');
    } finally {
      setLoadingPlaces(false);
    }
  };

  // Automatic GPS request on mount
  const requestGPS = () => {
    setLocationStatus('loading');
    setLocationName('جاري طلب إذن موقع GPS...');

    if (!navigator.geolocation) {
      setLocationStatus('denied');
      setLocationName('التموضع الجغرافي غير مدعوم في متصفحك');
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lon = pos.coords.longitude;
        setDriverCoord({ lat, lon });
        setLocationStatus('success');
        setLocationName('موقعك الحالي عبر GPS');
        fetchNearbyPlaces(lat, lon);
      },
      () => {
        setLocationStatus('denied');
        setLocationName('تم رفض إذن الموقع أو أن GPS غير مفعل');
        // Fallback to Algiers center so app still functions
        const defaultLat = 36.7538;
        const defaultLon = 3.0588;
        setDriverCoord({ lat: defaultLat, lon: defaultLon });
        fetchNearbyPlaces(defaultLat, defaultLon);
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  useEffect(() => {
    requestGPS();
  }, []);

  // Update map and markers
  useEffect(() => {
    const map = mapInstanceRef.current;
    const layerGroup = markersLayerRef.current;
    if (!map || !layerGroup || !driverCoord) return;

    map.setView([driverCoord.lat, driverCoord.lon], 13);
    layerGroup.clearLayers();

    // Driver Marker (Blue)
    const driverIcon = L.divIcon({
      className: 'driver-pin',
      html: '<div style="background:#3b82f6;width:28px;height:28px;border-radius:50%;border:2px solid white;box-shadow:0 0 12px rgba(0,0,0,0.6);display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:10px;">أنت</div>',
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
    L.marker([driverCoord.lat, driverCoord.lon], { icon: driverIcon })
      .addTo(layerGroup)
      .bindPopup(`<b>موقعك الحالي</b><br/>${locationName}`);

    // Combined places to show on map depending on filter
    const activePlaces = [
      ...(activeTabFilter === 'all' || activeTabFilter === 'fuel' ? fuelPlaces : []),
      ...(activeTabFilter === 'all' || activeTabFilter === 'restaurant' ? restaurantPlaces : [])
    ];

    activePlaces.forEach(p => {
      const isFuel = p.type === 'fuel';
      const bgCol = isFuel ? '#f59e0b' : '#10b981';
      const label = isFuel ? '⛽' : '🍽️';

      const icon = L.divIcon({
        className: 'place-pin',
        html: `<div style="background:${bgCol};width:26px;height:26px;border-radius:50%;border:2px solid white;box-shadow:0 0 10px rgba(0,0,0,0.5);display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:12px;">${label}</div>`,
        iconSize: [26, 26],
        iconAnchor: [13, 13]
      });

      const marker = L.marker([p.lat, p.lon], { icon }).addTo(layerGroup);
      marker.bindPopup(`
        <div style="text-align:right; font-family:sans-serif;">
          <b>${p.name}</b><br/>
          <span style="font-size:11px; color:#666;">المسافة: ${p.distanceKm} كم</span><br/>
          <a href="https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lon}" target="_blank" style="color:#2563eb; font-weight:bold; font-size:12px; text-decoration:underline;">التوجيه عبر خرائط جوجل</a>
        </div>
      `);
    });
  }, [driverCoord, fuelPlaces, restaurantPlaces, activeTabFilter]);

  // Manual search by Wilaya / City
  const handleManualSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualQuery.trim()) return;

    setLoadingPlaces(true);
    setErrorMsg('');
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(manualQuery + ', الجزائر')}&countrycodes=dz&limit=1`);
      const data = await res.json();
      if (data && data[0]) {
        const lat = parseFloat(data[0].lat);
        const lon = parseFloat(data[0].lon);
        setDriverCoord({ lat, lon });
        setLocationName(`البحث اليدوي: ${manualQuery}`);
        setLocationStatus('success');
        fetchNearbyPlaces(lat, lon);
      } else {
        setErrorMsg('لم يتم العثور على الموقع المطلوبة. تأكد من كتابة اسم الولاية بشكل صحيح.');
        setLoadingPlaces(false);
      }
    } catch {
      setErrorMsg('حدث خطأ أثناء البحث اليدوي.');
      setLoadingPlaces(false);
    }
  };

  const closestFuel = fuelPlaces.length > 0 ? fuelPlaces[0] : null;
  const closestRest = restaurantPlaces.length > 0 ? restaurantPlaces[0] : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* GPS Denied / Prompt Card if GPS is off */}
      {locationStatus === 'denied' && (
        <div className="bg-amber-950/50 border border-amber-500/50 rounded-2xl p-4 text-center space-y-3">
          <div className="flex items-center justify-center gap-2 text-amber-400 font-bold text-sm">
            <ShieldAlert className="w-5 h-5" />
            <span>فعّل GPS / تحديد الموقع ليحدد التطبيق أقرب محطة وقود وأقرب مطعم تلقائياً</span>
          </div>
          <p className="text-xs text-slate-300 max-w-md mx-auto">
            يبدو أن إذن الموقع مغلق أو غير مسموح به. يمكنك تفعيله لإيجاد المحطات حولك تلقائياً، أو استخدام البحث اليدوي أدناه.
          </p>
          <button
            type="button"
            onClick={requestGPS}
            className="bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold px-5 py-2.5 rounded-xl text-xs transition shadow-md"
          >
            تفعيل وإعادة الفحص
          </button>
        </div>
      )}

      {/* Top 2 Prominent Cards: Closest Fuel & Closest Restaurant */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Closest Fuel Card */}
        <div className="bg-gradient-to-br from-slate-900 to-amber-950/30 border border-amber-500/40 rounded-2xl p-5 shadow-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400 shrink-0 shadow-inner">
              <Fuel className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-amber-400 tracking-wider block">الأقرب إليك الآن</span>
              <h3 className="text-base font-bold text-white mt-0.5">{closestFuel ? closestFuel.name : (loadingPlaces ? 'جاري البحث...' : 'لا توجد محطة قريبة')}</h3>
              <p className="text-xs text-slate-300 mt-1">
                {closestFuel ? `📍 المسافة: ${closestFuel.distanceKm} كم عن موقعك` : 'يرجى الانتظار لتحديد الموقع'}
              </p>
            </div>
          </div>

          {closestFuel && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${closestFuel.lat},${closestFuel.lon}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-amber-500 hover:bg-amber-400 text-slate-950 px-4 py-2.5 rounded-xl text-xs font-bold transition shadow shrink-0 flex items-center gap-1.5"
            >
              <span>توجه الآن</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {/* Closest Restaurant Card */}
        <div className="bg-gradient-to-br from-slate-900 to-emerald-950/30 border border-emerald-500/40 rounded-2xl p-5 shadow-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 shrink-0 shadow-inner">
              <Utensils className="w-6 h-6" />
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-emerald-400 tracking-wider block">الأقرب إليك الآن</span>
              <h3 className="text-base font-bold text-white mt-0.5">{closestRest ? closestRest.name : (loadingPlaces ? 'جاري البحث...' : 'لا يوجد مطعم قريب')}</h3>
              <p className="text-xs text-slate-300 mt-1">
                {closestRest ? `📍 المسافة: ${closestRest.distanceKm} كم عن موقعك` : 'يرجى الانتظار لتحديد الموقع'}
              </p>
            </div>
          </div>

          {closestRest && (
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${closestRest.lat},${closestRest.lon}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2.5 rounded-xl text-xs font-bold transition shadow shrink-0 flex items-center gap-1.5"
            >
              <span>توجه الآن</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>
      </div>

      {/* Search Bar & Filters Card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-lg flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full md:w-auto overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setActiveTabFilter('all')}
            className={`px-4 py-2 rounded-xl font-bold text-xs transition ${activeTabFilter === 'all' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            الكل ({fuelPlaces.length + restaurantPlaces.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTabFilter('fuel')}
            className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${activeTabFilter === 'fuel' ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            <Fuel className="w-3.5 h-3.5" />
            <span>محطات الوقود ({fuelPlaces.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTabFilter('restaurant')}
            className={`px-4 py-2 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${activeTabFilter === 'restaurant' ? 'bg-emerald-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>المطاعم والاستراحات ({restaurantPlaces.length})</span>
          </button>
        </div>

        <form onSubmit={handleManualSearch} className="flex gap-2 w-full md:w-80">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-3" />
            <input
              type="text"
              value={manualQuery}
              onChange={(e) => setManualQuery(e.target.value)}
              placeholder="البحث اليدوي بولاية أخرى..."
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pr-10 pl-3 py-2 text-xs text-white focus:outline-none focus:border-amber-500"
            />
          </div>
          <button
            type="submit"
            className="bg-slate-800 hover:bg-slate-700 text-amber-400 font-bold px-3 py-2 rounded-xl text-xs border border-slate-700 transition shrink-0"
          >
            بحث
          </button>
        </form>
      </div>

      {/* Mini Map & Places List Grid */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Mini Leaflet Map */}
        <div className="md:col-span-5 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col h-[450px]">
          <h3 className="text-xs font-bold text-slate-400 mb-3 flex items-center gap-1.5 uppercase tracking-wide">
            <MapPin className="w-4 h-4 text-amber-400" /> الخريطة المباشرة لموقعك
          </h3>
          <div className="relative flex-1 rounded-xl overflow-hidden border border-slate-800 bg-slate-950">
            <div ref={mapRef} className="w-full h-full" />
            {loadingPlaces && (
              <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center gap-2 text-amber-400 text-xs font-bold z-20">
                <RefreshCw className="w-5 h-5 animate-spin" />
                <span>جاري البحث التلقائي عبر Overpass...</span>
              </div>
            )}
          </div>
        </div>

        {/* Places List */}
        <div className="md:col-span-7 bg-slate-900 border border-slate-800 rounded-2xl p-4 shadow-xl flex flex-col h-[450px]">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-3">
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wide">
              قائمة الأماكن القريبة (مترتبة تنازلياً حسب البعد)
            </h3>
            <span className="text-xs text-amber-400 font-bold">
              {activeTabFilter === 'fuel' ? fuelPlaces.length : activeTabFilter === 'restaurant' ? restaurantPlaces.length : fuelPlaces.length + restaurantPlaces.length} مكان
            </span>
          </div>

          <div className="flex-1 overflow-y-auto space-y-2.5 pr-1">
            {loadingPlaces && fuelPlaces.length === 0 && restaurantPlaces.length === 0 && (
              <div className="text-center py-20 text-slate-500 text-xs">
                جاري تحديد موقعك وجلب أقرب المحطات والمطاعم تلقائياً...
              </div>
            )}

            {(activeTabFilter === 'all' || activeTabFilter === 'fuel') && fuelPlaces.map(place => (
              <div
                key={'fuel_' + place.id}
                className="bg-slate-950 border border-slate-800 hover:border-slate-700 p-3.5 rounded-xl transition flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 bg-amber-500/20 text-amber-400 border border-amber-500/30">
                    ⛽
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{place.name}</h4>
                    <div className="text-xs text-slate-400 flex items-center gap-3 mt-1">
                      <span className="text-amber-400 font-bold">📍 على بعد {place.distanceKm} كم</span>
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-amber-300 text-[10px]">محطة وقود</span>
                    </div>
                  </div>
                </div>

                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-slate-800 hover:bg-slate-700 text-emerald-400 px-3 py-2 rounded-xl text-xs font-bold border border-slate-700 flex items-center gap-1 transition shrink-0"
                  title="التوجيه عبر خرائط جوجل"
                >
                  <span>التوجيه</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}

            {(activeTabFilter === 'all' || activeTabFilter === 'restaurant') && restaurantPlaces.map(place => (
              <div
                key={'rest_' + place.id}
                className="bg-slate-950 border border-slate-800 hover:border-slate-700 p-3.5 rounded-xl transition flex items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                    🍽️
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">{place.name}</h4>
                    <div className="text-xs text-slate-400 flex items-center gap-3 mt-1">
                      <span className="text-emerald-400 font-bold">📍 على بعد {place.distanceKm} كم</span>
                      <span className="px-2 py-0.5 rounded bg-slate-900 text-emerald-300 text-[10px]">مطعم / استراحة</span>
                    </div>
                  </div>
                </div>

                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lon}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="bg-slate-800 hover:bg-slate-700 text-emerald-400 px-3 py-2 rounded-xl text-xs font-bold border border-slate-700 flex items-center gap-1 transition shrink-0"
                  title="التوجيه عبر خرائط جوجل"
                >
                  <span>التوجيه</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            ))}

            {!loadingPlaces && fuelPlaces.length === 0 && restaurantPlaces.length === 0 && !errorMsg && (
              <div className="text-center py-20 text-slate-500 text-xs">
                لم يتم العثور على أماكن في هذا النطاق. جرب البحث اليدوي بولاية أخرى.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
