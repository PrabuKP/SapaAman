import { useEffect, useState } from "react";
import { MapPin, Navigation, Calendar, Clock, RefreshCw, AlertTriangle, ExternalLink, ChevronRight, Shield } from "lucide-react";
import { formatTime, formatDate } from "../utils";

interface LocationData {
  lat: number;
  lng: number;
  timestamp: number;
  ownerId: string;
  active: boolean;
}

interface Props {
  shareId: string;
}

export default function LihatLokasiView({ shareId }: Props) {
  const [data, setData] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);

  async function fetchLocation(quiet = false) {
    if (!quiet) setLoading(true);
    else setIsRefreshing(true);

    try {
      const response = await fetch(`/api/baca-lokasi?id=${shareId}`);
      if (!response.ok) {
        throw new Error("Gagal mengambil data lokasi. Link mungkin sudah kedaluwarsa.");
      }
      const json = await response.json();
      setData(json);
      setError(null);
    } catch (err: any) {
      setError(err.message || "Terjadi kesalahan koneksi.");
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  }

  useEffect(() => {
    fetchLocation();

    // Poll every 10 seconds for live updates
    const interval = setInterval(() => {
      fetchLocation(true);
    }, 10000);

    return () => clearInterval(interval);
  }, [shareId]);

  if (loading) {
    return (
      <div className="min-h-screen bg-neutral-900 text-neutral-800 flex items-center justify-center p-4">
        <div className="bg-white rounded-[32px] p-8 max-w-sm w-full shadow-2xl border border-neutral-100 flex flex-col items-center justify-center text-center space-y-4">
          <div className="relative w-16 h-16 flex items-center justify-center">
            <div className="absolute inset-0 border-4 border-red-500 border-t-transparent rounded-full animate-spin"></div>
            <MapPin className="text-red-500 w-6 h-6 animate-pulse" />
          </div>
          <div>
            <h3 className="text-sm font-black tracking-tight text-neutral-900 uppercase">MEMBUAT TAUTAN</h3>
            <p className="text-xs text-neutral-500 mt-1">Mengambil koordinat GPS langsung...</p>
          </div>
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-neutral-900 text-neutral-800 flex items-center justify-center p-4">
        <div className="bg-white rounded-[32px] p-8 max-w-sm w-full shadow-2xl border border-neutral-100 flex flex-col items-center justify-center text-center">
          <div className="bg-red-100 p-3.5 rounded-full text-red-600 mb-4 animate-bounce">
            <AlertTriangle className="w-8 h-8" />
          </div>
          <h2 className="text-base font-black tracking-tight text-neutral-900 uppercase">Tautan Tidak Valid</h2>
          <p className="text-xs text-neutral-500 mt-2 mb-6 leading-relaxed">
            {error || "Sesi pembagian lokasi tidak ditemukan atau telah kedaluwarsa secara permanen."}
          </p>
          <button
            onClick={() => fetchLocation()}
            className="w-full bg-neutral-900 hover:bg-neutral-800 text-white font-bold py-3 px-4 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Coba Muat Ulang
          </button>
        </div>
      </div>
    );
  }

  // OpenStreetMap embed coordinates bounding box (roughly zoom 16 around the point)
  const delta = 0.003;
  const bbox = `${data.lng - delta}%2C${data.lat - delta}%2C${data.lng + delta}%2C${data.lat + delta}`;
  const mapUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${data.lat}%2C${data.lng}`;

  const googleMapsDirUrl = `https://www.google.com/maps/dir/?api=1&destination=${data.lat},${data.lng}`;
  const googleMapsPinUrl = `https://maps.google.com/?q=${data.lat},${data.lng}`;

  return (
    <div className="w-full h-screen bg-neutral-900 flex items-center justify-center font-sans overflow-hidden p-0 sm:p-4">
      {/* Phone emulator frame on desktops, full screen on mobile */}
      <div className="w-full h-full sm:w-[390px] sm:h-[820px] bg-white sm:rounded-[48px] sm:shadow-2xl overflow-hidden relative sm:border-[10px] sm:border-neutral-800 flex flex-col">
        
        {/* iOS style Top Bar for Emulator decoration (hidden on true mobile) */}
        <div className="h-10 w-full hidden sm:flex items-center justify-between px-8 pt-4 select-none shrink-0 bg-white">
          <span className="text-xs font-bold text-neutral-900">9:41</span>
          <div className="flex items-center space-x-1.5">
            <span className="text-[10px] font-bold text-neutral-400 font-mono">LTE</span>
            <div className="w-5 h-2.5 rounded-sm border border-neutral-800 p-0.5 flex items-center">
              <div className="w-full h-full bg-neutral-800 rounded-2xs"></div>
            </div>
          </div>
        </div>

        {/* HEADER SECTION - Clean style */}
        <header className="px-6 pt-3 pb-4 flex justify-between items-center border-b border-neutral-100 bg-white shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`w-2.5 h-2.5 rounded-full ${data.active ? "bg-red-500 animate-ping" : "bg-neutral-300"}`}></div>
            <div>
              <h1 className="text-sm font-black tracking-tight text-neutral-900 uppercase">
                PEMANTAUAN LOKASI
              </h1>
              <p className="text-[9px] text-neutral-400 font-bold uppercase font-mono tracking-wider -mt-0.5">
                ID: {shareId}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5">
            {isRefreshing && <RefreshCw className="w-3.5 h-3.5 text-neutral-400 animate-spin" />}
            <span className={`text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider ${data.active ? "bg-red-50 text-red-600 border border-red-100" : "bg-neutral-100 text-neutral-500 border border-neutral-200"}`}>
              {data.active ? "LIPUTAN AKTIF" : "SESI SELESAI"}
            </span>
          </div>
        </header>

        {/* MAP PANEL AREA */}
        <div className="flex-1 relative min-h-[220px] w-full bg-neutral-50 border-b border-neutral-100">
          <iframe
            title="Peta Lokasi"
            width="100%"
            height="100%"
            style={{ border: 0 }}
            src={mapUrl}
            className="absolute inset-0"
          />
          
          {!data.active && (
            <div className="absolute inset-0 bg-neutral-900/60 backdrop-blur-[2px] flex items-center justify-center p-6 text-center z-10">
              <div className="bg-white border border-neutral-200 p-5 rounded-2xl max-w-[280px] shadow-lg space-y-2">
                <AlertTriangle className="text-amber-500 w-8 h-8 mx-auto" />
                <h3 className="font-bold text-xs text-neutral-900 uppercase">Pelacakan Dihentikan</h3>
                <p className="text-[10px] text-neutral-500 leading-normal">
                  Pengguna telah mematikan pelacakan langsung. Posisi di atas menunjukkan titik GPS terakhir.
                </p>
                <button
                  onClick={() => fetchLocation(false)}
                  className="w-full bg-neutral-900 hover:bg-neutral-800 text-white text-[10px] font-bold py-1.5 px-3 rounded-lg transition-colors cursor-pointer"
                >
                  Perbarui Data
                </button>
              </div>
            </div>
          )}
        </div>

        {/* INFO & ACTIONS PANEL (Sticky at bottom) */}
        <div className="bg-neutral-50 p-6 rounded-t-[32px] border-t border-neutral-100 shadow-[0_-8px_25px_rgba(0,0,0,0.02)] space-y-4 pb-12">
          
          <div className="space-y-3">
            <div className="flex items-start gap-3 bg-white p-3 rounded-xl border border-neutral-100">
              <div className="bg-red-100 p-2 rounded-lg text-red-600 mt-0.5 shrink-0">
                <MapPin className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] text-neutral-400 font-bold uppercase tracking-wider">Koordinat Terakhir</p>
                <p className="text-xs font-bold font-mono text-neutral-800 mt-0.5 truncate">
                  {data.lat.toFixed(6)}, {data.lng.toFixed(6)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-neutral-100">
                <Clock className="w-3.5 h-3.5 text-neutral-400" />
                <div>
                  <p className="text-[8px] text-neutral-400 font-bold uppercase tracking-wider">Pukul</p>
                  <p className="text-[11px] font-bold text-neutral-700">{formatTime(data.timestamp)}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 bg-white p-2.5 rounded-xl border border-neutral-100">
                <Calendar className="w-3.5 h-3.5 text-neutral-400" />
                <div>
                  <p className="text-[8px] text-neutral-400 font-bold uppercase tracking-wider">Tanggal</p>
                  <p className="text-[11px] font-bold text-neutral-700 truncate">{formatDate(data.timestamp)}</p>
                </div>
              </div>
            </div>
          </div>

          {/* Action Navigation Buttons */}
          <div className="space-y-2 pt-1">
            <a
              href={googleMapsDirUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-red-600 hover:bg-red-700 text-white font-bold py-3 px-4 rounded-xl transition-all shadow-md shadow-red-900/10 flex items-center justify-center gap-2 text-xs text-center cursor-pointer"
            >
              <Navigation className="w-4 h-4 fill-current" /> Navigasi ke Lokasi (Google Maps)
            </a>
            
            <a
              href={googleMapsPinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full bg-neutral-900 hover:bg-neutral-800 text-white font-bold py-2 px-4 rounded-xl transition-all flex items-center justify-center gap-1.5 text-xs text-center cursor-pointer"
            >
              Buka Pin Peta <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          <p className="text-[9px] text-neutral-400 text-center uppercase tracking-wider font-semibold">
            SAPAAMAN • Pemantauan Real-Time Aktif
          </p>
        </div>

        {/* Home Indicator line decoration inside the device mock */}
        <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-28 h-1 bg-neutral-200 rounded-full hidden sm:block pointer-events-none z-30"></div>
      </div>
    </div>
  );
}
