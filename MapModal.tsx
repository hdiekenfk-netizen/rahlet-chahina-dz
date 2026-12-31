import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { X, MapPin, Check, RefreshCw, AlertCircle, RotateCcw, Hand, Navigation } from 'lucide-react';

interface MapModalProps {
  onConfirm: (data: {
    fromState: string;
    fromDaira: string;
    fromCommune: string;
    fromRegion: string;
    toState: string;
    toDaira: string;
    toCommune: string;
    toRegion: string;
    distance: number;
  }) => void;
  onClose: () => void;
}

export const MapModal: React.FC<MapModalProps> = ({ onConfirm, onClose }) => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  
  // Modes: 'none' (browse), 'from' (set departure), 'to' (set arrival)
  const [pickMode, setPickMode] = useState<'none' | 'from' | 'to'>('from');
  
  const [fromCoords, setFromCoords] = useState<[number, number] | null>(null);
  const [toCoords, setToCoords] = useState<[number, number] | null>(null);
  
  const [fromLocationInfo, setFromLocationInfo] = useState({ state: '', daira: '', commune: '', region: '' });
  const [toLocationInfo, setToLocationInfo] = useState({ state: '', daira: '', commune: '', region: '' });
  
  const [calculatedDistance, setCalculatedDistance] = useState<number>(0);
  const [isApproximate, setIsApproximate] = useState<boolean>(false);
  const [loading, setLoading] = useState<boolean>(false);
  const [statusMessage, setStatusMessage] = useState<string>('الخطوة 1: اضغط على زر "تحديد الإقلاع" ثم انقر على الخريطة لتحديد نقطة البداية.');
  const [mapError, setMapError] = useState<boolean>(false);

  const markersRef = useRef<{ from?: L.Marker; to?: L.Marker; line?: L.Polyline }>({});

  useEffect(() => {
    if (!mapRef.current) return;

    try {
      // Center of Algeria
      const map = L.map(mapRef.current).setView([28.0339, 1.6596], 5);
      
      const tileLayer = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors',
        maxZoom: 18
      });

      tileLayer.on('tileerror', () => {
        setMapError(true);
      });

      tileLayer.addTo(map);

      mapInstanceRef.current = map;
    } catch {
      setMapError(true);
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Handle map click listener based on current pickMode
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    // Remove previous click listener if any by re-binding
    map.off('click');

    map.on('click', async (e: L.LeafletMouseEvent) => {
      if (pickMode === 'none') {
        return; // Browse mode: do nothing on click
      }

      const { lat, lng } = e.latlng;

      if (pickMode === 'from') {
        setFromCoords([lat, lng]);
        setStatusMessage('جلب عنوان نقطة الإقلاع...');
        const info = await reverseGeocode(lat, lng);
        setFromLocationInfo(info);
        setPickMode('none'); // Stay in browse mode after placing pin
        setStatusMessage('تم تحديد نقطة الإقلاع بنجاح. انقر الآن على "تحديد التفريغ" لتحديد نقطة الوصول.');
      } else if (pickMode === 'to') {
        setToCoords([lat, lng]);
        setStatusMessage('جلب عنوان نقطة التفريغ...');
        const info = await reverseGeocode(lat, lng);
        setToLocationInfo(info);
        setPickMode('none'); // Stay in browse mode after placing pin
        setStatusMessage('تم تحديد نقطة التفريغ بنجاح. يمكنك الآن مراجعة المسافة والضغط على "تأكيد ونقل للحساب".');
      }
    });
  }, [pickMode]);

  // Update markers & line when coords change
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (markersRef.current.from) map.removeLayer(markersRef.current.from);
    if (markersRef.current.to) map.removeLayer(markersRef.current.to);
    if (markersRef.current.line) map.removeLayer(markersRef.current.line);

    const greenIcon = L.divIcon({
      className: 'custom-pin',
      html: '<div style="background:#16a34a;width:30px;height:30px;border-radius:50%;border:2px solid white;box-shadow:0 0 12px rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:10px;">إقلاع</div>',
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    const redIcon = L.divIcon({
      className: 'custom-pin',
      html: '<div style="background:#dc2626;width:30px;height:30px;border-radius:50%;border:2px solid white;box-shadow:0 0 12px rgba(0,0,0,0.7);display:flex;align-items:center;justify-content:center;color:white;font-weight:bold;font-size:10px;">وصول</div>',
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });

    let newFromMarker: L.Marker | undefined;
    let newToMarker: L.Marker | undefined;
    let newLine: L.Polyline | undefined;

    if (fromCoords) {
      newFromMarker = L.marker(fromCoords, { icon: greenIcon }).addTo(map);
    }
    if (toCoords) {
      newToMarker = L.marker(toCoords, { icon: redIcon }).addTo(map);
    }

    if (fromCoords && toCoords) {
      newLine = L.polyline([fromCoords, toCoords], { color: '#f59e0b', weight: 4, dashArray: '6, 6' }).addTo(map);
      map.fitBounds(L.latLngBounds([fromCoords, toCoords]), { padding: [50, 50] });
      computeRouteDistance(fromCoords, toCoords);
    }

    markersRef.current = { from: newFromMarker, to: newToMarker, line: newLine };
  }, [fromCoords, toCoords]);

  const reverseGeocode = async (lat: number, lng: number) => {
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=ar`);
      const data = await res.json();
      const addr = data.address || {};
      const state = addr.state || addr.province || addr.region || '';
      const daira = addr.county || addr.district || '';
      const commune = addr.city || addr.town || addr.village || addr.municipality || '';
      const region = addr.suburb || addr.neighbourhood || addr.road || '';
      
      const fallbackName = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
      return {
        state: state || 'الجزائر',
        daira: daira || '',
        commune: commune || fallbackName,
        region: region || ''
      };
    } catch {
      const fallbackName = `${lat.toFixed(2)}, ${lng.toFixed(2)}`;
      return { state: 'الجزائر', daira: '', commune: fallbackName, region: '' };
    }
  };

  const computeRouteDistance = async (c1: [number, number], c2: [number, number]) => {
    setLoading(true);
    setIsApproximate(false);
    try {
      const res = await fetch(`https://router.project-osrm.org/route/v1/driving/${c1[1]},${c1[0]};${c2[1]},${c2[0]}?overview=false`);
      const data = await res.json();
      if (data.routes && data.routes[0]) {
        const distKm = Math.round(data.routes[0].distance / 1000);
        setCalculatedDistance(distKm);
        setIsApproximate(false);
      } else {
        fallbackHaversine(c1, c2);
      }
    } catch {
      fallbackHaversine(c1, c2);
    } finally {
      setLoading(false);
    }
  };

  const fallbackHaversine = (c1: [number, number], c2: [number, number]) => {
    const R = 6371;
    const dLat = (c2[0] - c1[0]) * Math.PI / 180;
    const dLon = (c2[1] - c1[1]) * Math.PI / 180;
    const a = Math.sin(dLat/2)**2 + Math.cos(c1[0]*Math.PI/180)*Math.cos(c2[0]*Math.PI/180)*Math.sin(dLon/2)**2;
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    const straightDist = R * c;
    const roadDist = Math.round(straightDist * 1.25);
    setCalculatedDistance(roadDist);
    setIsApproximate(true);
  };

  const handleClearPoints = () => {
    setFromCoords(null);
    setToCoords(null);
    setCalculatedDistance(0);
    setFromLocationInfo({ state: '', daira: '', commune: '', region: '' });
    setToLocationInfo({ state: '', daira: '', commune: '', region: '' });
    setPickMode('from');
    setStatusMessage('تم مسح النقاط. اضغط على "تحديد الإقلاع" ثم انقر على الخريطة.');
    if (mapInstanceRef.current) {
      mapInstanceRef.current.setView([28.0339, 1.6596], 5);
    }
  };

  const handleConfirm = () => {
    if (!fromCoords || !toCoords) return;
    onConfirm({
      fromState: fromLocationInfo.state || 'الجزائر',
      fromDaira: fromLocationInfo.daira,
      fromCommune: fromLocationInfo.commune,
      fromRegion: fromLocationInfo.region,
      toState: toLocationInfo.state || 'وهران',
      toDaira: toLocationInfo.daira,
      toCommune: toLocationInfo.commune,
      toRegion: toLocationInfo.region,
      distance: calculatedDistance || 100
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/90 backdrop-blur-md p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-4xl overflow-hidden shadow-2xl flex flex-col max-h-[92vh]">
        <div className="flex items-center justify-between p-4 border-b border-slate-800 bg-slate-950">
          <div className="flex items-center gap-2">
            <MapPin className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-white">خريطة الجزائر التفاعلية (اختيار دقيق ومستقل)</h3>
          </div>
          <button onClick={onClose} className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 transition">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Bar & Mode Action Buttons */}
        <div className="p-3 bg-slate-950 border-b border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="text-amber-300 text-xs font-medium flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400 animate-pulse"></span>
            <span>{statusMessage}</span>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setPickMode('from')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${pickMode === 'from' ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-600/30 ring-2 ring-emerald-400' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            >
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              <span>تحديد الإقلاع</span>
              {fromCoords && <span className="text-[10px] text-emerald-200">✓</span>}
            </button>

            <button
              type="button"
              onClick={() => setPickMode('to')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${pickMode === 'to' ? 'bg-rose-600 text-white shadow-lg shadow-rose-600/30 ring-2 ring-rose-400' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            >
              <span className="w-2 h-2 rounded-full bg-rose-400"></span>
              <span>تحديد التفريغ</span>
              {toCoords && <span className="text-[10px] text-rose-200">✓</span>}
            </button>

            <button
              type="button"
              onClick={() => setPickMode('none')}
              className={`px-3 py-1.5 rounded-xl font-bold text-xs transition flex items-center gap-1.5 ${pickMode === 'none' ? 'bg-slate-700 text-white border border-slate-600' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
            >
              <Hand className="w-3.5 h-3.5 text-slate-400" />
              <span>تصفح الخريطة</span>
            </button>

            <button
              type="button"
              onClick={handleClearPoints}
              className="px-3 py-1.5 rounded-xl font-bold text-xs bg-slate-800 hover:bg-slate-700 text-rose-400 border border-slate-700 transition flex items-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>مسح النقاط</span>
            </button>
          </div>
        </div>

        {/* Map Container */}
        <div className="relative flex-1 min-h-[380px] bg-slate-950">
          <div ref={mapRef} className="w-full h-full min-h-[380px]" />
          
          {mapError && (
            <div className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center p-6 text-center space-y-3 z-10">
              <AlertCircle className="w-12 h-12 text-amber-400" />
              <h4 className="text-white font-bold text-base">تعذر تحميل خريطة الإنترنت (ضعف الشبكة)</h4>
              <p className="text-xs text-slate-400 max-w-sm">
                يمكنك الاستمرار وإدخال المسافة يدوياً بكل سهولة.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="bg-amber-500 text-slate-950 font-bold px-5 py-2 rounded-xl text-xs"
              >
                العودة وإدخال يدوي
              </button>
            </div>
          )}

          {loading && (
            <div className="absolute top-3 left-3 bg-slate-900/95 text-amber-400 border border-slate-700 px-3.5 py-2 rounded-xl text-xs flex items-center gap-2 shadow-lg z-20">
              <RefreshCw className="w-4 h-4 animate-spin text-amber-400" />
              <span>جاري حساب المسافة الفعلية...</span>
            </div>
          )}
        </div>

        {/* Footer info & confirmation */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="text-xs text-slate-300 space-y-1 w-full sm:w-auto">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500"></span>
              <span>الإقلاع: <strong className="text-emerald-400">{fromLocationInfo.state ? `${fromLocationInfo.state} ${fromLocationInfo.commune ? `- ${fromLocationInfo.commune}` : ''}` : 'لم يتم التحديد بعد'}</strong></span>
            </div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
              <span>التفريغ: <strong className="text-rose-400">{toLocationInfo.state ? `${toLocationInfo.state} ${toLocationInfo.commune ? `- ${toLocationInfo.commune}` : ''}` : 'لم يتم التحديد بعد'}</strong></span>
            </div>
            <div className="pt-1 text-amber-400 font-bold">
              🛣️ المسافة: {calculatedDistance > 0 ? `${calculatedDistance} كم` : '—'} 
              {isApproximate && <span className="text-xs text-slate-400 font-normal mr-1">(تقريبية)</span>}
            </div>
          </div>

          <div className="flex gap-3 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold transition flex-1 sm:flex-none"
            >
              إلغاء
            </button>
            <button
              type="button"
              disabled={!fromCoords || !toCoords || calculatedDistance <= 0}
              onClick={handleConfirm}
              className="px-6 py-2.5 bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 flex-1 sm:flex-none shadow-lg shadow-amber-500/20"
            >
              <Check className="w-4 h-4" />
              <span>تأكيد ونقل للحساب</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
