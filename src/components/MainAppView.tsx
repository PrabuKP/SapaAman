import { useState, useEffect, useRef, FormEvent } from "react";
import { 
  ShieldAlert, 
  Share2, 
  Phone, 
  MapPin, 
  UserPlus, 
  Trash2, 
  StopCircle, 
  AlertTriangle, 
  Navigation, 
  Plus, 
  Copy, 
  Check, 
  MessageSquare,
  Shield,
  Clock,
  ExternalLink,
  ChevronRight,
  Sparkles
} from "lucide-react";
import { Contact } from "../types";
import { getCurrentLocation, generateId, formatTime, formatWhatsAppNumber } from "../utils";

export default function MainAppView() {
  // User Identity
  const [ownerId, setOwnerId] = useState<string>("");

  // Location and Tracking state
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loadingCoords, setLoadingCoords] = useState<boolean>(false);
  const [errorCoords, setErrorCoords] = useState<string | null>(null);
  const [isSharing, setIsSharing] = useState<boolean>(false);
  const [shareId, setShareId] = useState<string | null>(null);
  const [lastUpdated, setLastUpdated] = useState<number | null>(null);

  // Trusted Contacts State
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [newContactName, setNewContactName] = useState("");
  const [newContactPhone, setNewContactPhone] = useState("");
  const [syncingContacts, setSyncingContacts] = useState(false);

  // SOS Active State
  const [sosActive, setSosActive] = useState(false);
  const [sosLoading, setSosLoading] = useState(false);
  const [sosShareUrl, setSosShareUrl] = useState<string>("");

  // Copy Feedback
  const [copied, setCopied] = useState(false);

  // Tracking timer ref
  const trackingIntervalRef = useRef<NodeJS.Timeout | null>(null);

  // Initialize Anonymous ID & Load Contacts
  useEffect(() => {
    let storedId = localStorage.getItem("perempuan_owner_id");
    if (!storedId) {
      storedId = "owner_" + generateId();
      localStorage.setItem("perempuan_owner_id", storedId);
    }
    setOwnerId(storedId);

    // Initial contacts load from localStorage (instant fallback)
    const localContactsStr = localStorage.getItem("perempuan_contacts");
    let initialContacts: Contact[] = [];
    if (localContactsStr) {
      try {
        initialContacts = JSON.parse(localContactsStr);
        setContacts(initialContacts);
      } catch (e) {
        console.error("Gagal parse kontak lokal", e);
      }
    }

    // Try to sync/fetch latest contacts from Netlify Blobs via API
    fetchContactsFromBlobs(storedId, initialContacts);

    // Get initial location
    fetchCurrentCoords(true);
  }, []);

  // Fetch current coordinates helper
  async function fetchCurrentCoords(silent = false) {
    if (!silent) setLoadingCoords(true);
    try {
      const position = await getCurrentLocation();
      setCoords({
        lat: position.coords.latitude,
        lng: position.coords.longitude
      });
      setErrorCoords(null);
      return { lat: position.coords.latitude, lng: position.coords.longitude };
    } catch (err: any) {
      console.error("Gagal mendapatkan lokasi:", err);
      setErrorCoords(err.message || "Izin lokasi ditolak atau tidak tersedia.");
      return null;
    } finally {
      setLoadingCoords(false);
    }
  }

  // Fetch contacts from Netlify Blobs via server
  async function fetchContactsFromBlobs(userId: string, fallback: Contact[]) {
    setSyncingContacts(true);
    try {
      const res = await fetch(`/api/kelola-kontak?ownerId=${userId}`);
      if (res.ok) {
        const json = await res.json();
        if (json.contacts && Array.isArray(json.contacts)) {
          setContacts(json.contacts);
          localStorage.setItem("perempuan_contacts", JSON.stringify(json.contacts));
          return;
        }
      }
    } catch (err) {
      console.warn("Gagal sinkronisasi kontak dari server, memakai data lokal:", err);
    } finally {
      setSyncingContacts(false);
    }
  }

  // Save contacts to Blobs & local
  async function saveContacts(updatedContacts: Contact[]) {
    setContacts(updatedContacts);
    localStorage.setItem("perempuan_contacts", JSON.stringify(updatedContacts));

    if (!ownerId) return;

    setSyncingContacts(true);
    try {
      await fetch(`/api/kelola-kontak?ownerId=${ownerId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ contacts: updatedContacts })
      });
    } catch (err) {
      console.error("Gagal backup kontak ke Netlify Blobs:", err);
    } finally {
      setSyncingContacts(false);
    }
  }

  // Handle add contact
  function handleAddContact(e: FormEvent) {
    e.preventDefault();
    if (!newContactName.trim() || !newContactPhone.trim()) return;

    const newContact: Contact = {
      id: "contact_" + generateId(),
      name: newContactName.trim(),
      phone: newContactPhone.trim()
    };

    const updated = [...contacts, newContact];
    saveContacts(updated);
    setNewContactName("");
    setNewContactPhone("");
  }

  // Handle delete contact
  function handleDeleteContact(id: string) {
    const updated = contacts.filter(c => c.id !== id);
    saveContacts(updated);
  }

  // Start Location Sharing Session
  async function startLocationSharing() {
    setLoadingCoords(true);
    try {
      // 1. Get latest precise location
      const current = await fetchCurrentCoords(true);
      if (!current) {
        throw new Error("Tidak dapat memperoleh lokasi Anda. Pastikan GPS aktif dan izin diberikan.");
      }

      // 2. Register session in Blobs
      const response = await fetch("/api/simpan-lokasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lat: current.lat,
          lng: current.lng,
          ownerId: ownerId
        })
      });

      if (!response.ok) {
        throw new Error("Gagal membuat sesi pelacakan di server.");
      }

      const json = await response.json();
      setShareId(json.shareId);
      setIsSharing(true);
      setLastUpdated(Date.now());
      setErrorCoords(null);

      // 3. Set up polling update interval (every 10 seconds)
      if (trackingIntervalRef.current) clearInterval(trackingIntervalRef.current);
      trackingIntervalRef.current = setInterval(() => {
        updateTrackingPosition(json.shareId);
      }, 10000);

    } catch (err: any) {
      setErrorCoords(err.message || "Gagal mengaktifkan pelacakan.");
      alert(err.message || "Gagal mengaktifkan pelacakan.");
    } finally {
      setLoadingCoords(false);
    }
  }

  // Update position in active session
  async function updateTrackingPosition(currentShareId: string) {
    try {
      const position = await getCurrentLocation();
      const newLat = position.coords.latitude;
      const newLng = position.coords.longitude;

      setCoords({ lat: newLat, lng: newLng });

      const res = await fetch("/api/update-lokasi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          shareId: currentShareId,
          lat: newLat,
          lng: newLng,
          active: true
        })
      });

      if (res.ok) {
        setLastUpdated(Date.now());
      }
    } catch (err) {
      console.error("Gagal mengirim update lokasi berkala:", err);
    }
  }

  // Stop Location Sharing Session
  async function stopLocationSharing() {
    if (trackingIntervalRef.current) {
      clearInterval(trackingIntervalRef.current);
      trackingIntervalRef.current = null;
    }

    if (shareId) {
      try {
        await fetch("/api/update-lokasi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            shareId: shareId,
            active: false
          })
        });
      } catch (err) {
        console.error("Gagal menonaktifkan sesi di server:", err);
      }
    }

    setIsSharing(false);
    setShareId(null);
  }

  // Clean up interval on unmount
  useEffect(() => {
    return () => {
      if (trackingIntervalRef.current) clearInterval(trackingIntervalRef.current);
    };
  }, []);

  // Trigger SOS Action (Big thumb button)
  async function triggerSOS() {
    setSosActive(true);
    setSosLoading(true);

    let activeShareId = shareId;
    let finalShareUrl = "";

    try {
      // 1. Get current location
      const current = await fetchCurrentCoords(true);
      
      if (current) {
        // 2. Save location and get shareId
        const response = await fetch("/api/simpan-lokasi", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            lat: current.lat,
            lng: current.lng,
            ownerId: ownerId
          })
        });

        if (response.ok) {
          const json = await response.json();
          activeShareId = json.shareId;
          setShareId(json.shareId);
          setIsSharing(true);
          setLastUpdated(Date.now());

          // Start polling
          if (trackingIntervalRef.current) clearInterval(trackingIntervalRef.current);
          trackingIntervalRef.current = setInterval(() => {
            updateTrackingPosition(json.shareId);
          }, 10000);
        }
      }

      // 3. Build share link
      const hostUrl = window.location.origin;
      const pathWithId = activeShareId ? `${hostUrl}?id=${activeShareId}` : `${hostUrl}`;
      finalShareUrl = pathWithId;
      setSosShareUrl(pathWithId);

      // 4. Send to all trusted contacts via WhatsApp deep links
      if (contacts.length > 0) {
        // Trigger first contact WhatsApp automatically
        const firstContact = contacts[0];
        const messageText = `DARURAT! Saya butuh bantuan segera. Pantau lokasi langsung saya di sini: ${pathWithId}`;
        const waUrl = `https://wa.me/${formatWhatsAppNumber(firstContact.phone)}?text=${encodeURIComponent(messageText)}`;
        
        // Open WhatsApp tab after a minor delay
        setTimeout(() => {
          window.open(waUrl, "_blank");
        }, 800);
      } else {
        // Fallback or alert if no contacts
        console.warn("Belum ada kontak darurat.");
      }

    } catch (err) {
      console.error("SOS Geolocation/API failed, showing fallback UI:", err);
      // Still show SOS view with emergency options even if API fails
      setSosShareUrl(window.location.origin);
    } finally {
      setSosLoading(false);
    }
  }

  // Share Link via Web Share API
  async function handleWebShare() {
    const url = shareId ? `${window.location.origin}?id=${shareId}` : window.location.origin;
    const text = `Pantau lokasi perjalanan langsung saya demi keamanan di sini: ${url}`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: "Pantauan Perjalanan Saya",
          text: text,
          url: url
        });
      } catch (e) {
        console.log("Web Share dibatalkan atau gagal", e);
      }
    } else {
      // Fallback copy to clipboard
      navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  }

  // General Copy Link helper
  function copyToClipboard(text: string) {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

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

        {/* HEADER SECTION - Clean Design */}
        <header className="px-6 pt-3 pb-4 flex justify-between items-center border-b border-neutral-100 bg-white shrink-0">
          <div>
            <h1 className="text-xl font-black tracking-tighter text-neutral-900">
              SAPA<span className="text-red-600">AMAN</span>
            </h1>
            <p className="text-[9px] text-neutral-400 font-bold uppercase tracking-wider -mt-1 font-mono">Keamanan Perempuan</p>
          </div>
          <div className="flex items-center space-x-2">
            <div className={`w-2.5 h-2.5 rounded-full ${isSharing ? "bg-red-500" : "bg-green-500"} animate-pulse`}></div>
            <span className="text-[10px] font-bold text-neutral-500 uppercase tracking-widest">
              {isSharing ? "PELACAKAN AKTIF" : "Sistem Aktif"}
            </span>
          </div>
        </header>

        {/* CORE VIEW SCROLL AREA */}
        <main className="flex-1 overflow-y-auto px-6 py-4 space-y-4 pb-44 bg-white">

          {/* SOS STATUS MODAL / FLOATING CARD (When SOS is triggered) */}
          {sosActive && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-4 shadow-md space-y-3 animate-in fade-in zoom-in duration-200">
              <div className="flex items-start gap-3">
                <div className="bg-red-600 p-2 rounded-xl text-white animate-pulse shrink-0">
                  <ShieldAlert className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <h3 className="text-xs font-black tracking-tight text-neutral-900 uppercase">MODE SOS AKTIF</h3>
                  <p className="text-[11px] text-red-800 leading-snug">
                    Sinyal darurat telah dikirim ke kontak terpercaya. Harap bagikan lokasi atau hubungi nomor di bawah.
                  </p>
                </div>
                <button 
                  onClick={() => setSosActive(false)}
                  className="text-neutral-500 hover:text-neutral-900 text-[10px] font-bold px-2 py-1 bg-neutral-100 rounded-lg border border-neutral-200"
                >
                  Tutup
                </button>
              </div>

              {/* Emergency Contacts Direct Trigger list */}
              <div className="space-y-2">
                <p className="text-[9px] font-black text-red-800 uppercase tracking-wider">Kirim Pesan Darurat Ulang (WhatsApp):</p>
                {contacts.length === 0 ? (
                  <div className="bg-white p-3 rounded-xl border border-red-100 text-center text-[11px] text-neutral-500">
                    Belum ada kontak terdaftar. Tambahkan kontak tepercaya Anda di bawah.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {contacts.map((contact) => {
                      const messageText = `DARURAT! Saya sedang dalam bahaya dan butuh bantuan segera. Pantau lokasi langsung saya di sini: ${sosShareUrl || window.location.origin}`;
                      const waUrl = `https://wa.me/${formatWhatsAppNumber(contact.phone)}?text=${encodeURIComponent(messageText)}`;
                      return (
                        <a
                          key={contact.id}
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-2.5 bg-white border border-red-200 hover:bg-red-50 rounded-xl transition-all"
                        >
                          <div className="flex items-center gap-2">
                            <div className="bg-green-100 p-1 rounded-md text-green-600">
                              <MessageSquare className="w-3.5 h-3.5" />
                            </div>
                            <span className="text-xs font-bold text-neutral-800">{contact.name}</span>
                          </div>
                          <span className="text-[10px] text-green-700 font-bold flex items-center gap-0.5">
                            Kirim WA <ChevronRight className="w-3 h-3" />
                          </span>
                        </a>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Quick Dial in emergency panel */}
              <div className="space-y-1.5 pt-1.5 border-t border-red-100">
                <p className="text-[9px] font-black text-red-800 uppercase tracking-wider">Telepon Langsung Bantuan:</p>
                <div className="grid grid-cols-2 gap-2">
                  <a
                    href="tel:112"
                    className="bg-red-600 hover:bg-red-700 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs text-center transition-all shadow-sm"
                  >
                    <Phone className="w-3.5 h-3.5 fill-current" /> Darurat 112
                  </a>
                  <a
                    href="tel:110"
                    className="bg-neutral-900 hover:bg-neutral-800 text-white font-bold py-2.5 rounded-xl flex items-center justify-center gap-1.5 text-xs text-center transition-all"
                  >
                    <Phone className="w-3.5 h-3.5" /> Polisi 110
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* GPS INDICATOR BANNER / RADAR */}
          <div className="w-full h-28 bg-neutral-100 rounded-2xl relative overflow-hidden flex items-center justify-center border border-neutral-200">
            <div className="absolute inset-0 opacity-20 bg-[radial-gradient(#000_1px,transparent_1px)] [background-size:16px_16px]"></div>
            <div className="z-10 flex flex-col items-center text-center px-4">
              <div className={`w-8 h-8 ${isSharing ? "bg-red-500" : "bg-blue-500"} rounded-full flex items-center justify-center shadow-md mb-1.5 text-white animate-pulse`}>
                <MapPin className="w-4 h-4" />
              </div>
              <p className="text-[11px] font-bold text-neutral-800">
                {coords ? `Lokasi Terdeteksi: ${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}` : "Memperoleh Sinyal GPS..."}
              </p>
              <p className="text-[10px] text-neutral-500">
                {lastUpdated ? `Pembaruan terakhir: ${formatTime(lastUpdated)}` : "Siap melakukan pembagian lokasi"}
              </p>
            </div>
          </div>

          {/* DUAL ACTION CONTROLLER */}
          <div className="grid grid-cols-2 gap-3">
            <button 
              onClick={startLocationSharing}
              disabled={loadingCoords || isSharing}
              className={`flex flex-col items-start p-4 border rounded-2xl transition-colors cursor-pointer text-left ${isSharing ? "bg-neutral-50 border-neutral-200 opacity-50" : "bg-neutral-50 border-neutral-200 hover:bg-neutral-100 active:bg-neutral-200"}`}
            >
              <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center mb-2 text-blue-600">
                <Share2 className="w-4 h-4" />
              </div>
              <span className="text-xs font-bold text-neutral-800">Bagikan Lokasi</span>
              <span className="text-[10px] text-neutral-500">{loadingCoords ? "Memproses..." : "Tautan Sekali Klik"}</span>
            </button>

            <button 
              onClick={isSharing ? stopLocationSharing : startLocationSharing}
              className={`flex flex-col items-start p-4 border rounded-2xl transition-colors cursor-pointer text-left ${isSharing ? "bg-red-50 border-red-200 hover:bg-red-100" : "bg-neutral-50 border-neutral-200 hover:bg-neutral-100 active:bg-neutral-200"}`}
            >
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center mb-2 ${isSharing ? "bg-red-100 text-red-600" : "bg-purple-100 text-purple-600"}`}>
                {isSharing ? <StopCircle className="w-4 h-4" /> : <Sparkles className="w-4 h-4" />}
              </div>
              <span className="text-xs font-bold text-neutral-800">{isSharing ? "Hentikan Lacak" : "Lacak Langsung"}</span>
              <span className="text-[10px] text-neutral-500">{isSharing ? "Sesi Aktif" : "Update tiap 10 dtk"}</span>
            </button>
          </div>

          {/* ACTIVE SHARE LINK INFO */}
          {isSharing && (
            <div className="bg-emerald-50 border border-emerald-100 rounded-2xl p-4 flex flex-col space-y-3 animate-in fade-in duration-200">
              <div className="flex justify-between items-center gap-2">
                <div className="min-w-0 flex-1">
                  <span className="text-[9px] font-black text-emerald-800 uppercase tracking-widest">Tautan Pelacakan Aktif</span>
                  <p className="text-xs font-mono text-emerald-900 mt-0.5 truncate">
                    {shareId ? `${window.location.origin}?id=${shareId}` : ""}
                  </p>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button
                    onClick={handleWebShare}
                    className="p-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-lg transition-colors cursor-pointer"
                    title="Bagikan Tautan"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => copyToClipboard(shareId ? `${window.location.origin}?id=${shareId}` : "")}
                    className="p-2 bg-emerald-100 hover:bg-emerald-200 text-emerald-900 rounded-lg transition-colors cursor-pointer"
                    title="Salin Tautan"
                  >
                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* GPS ERROR WARNING */}
          {errorCoords && (
            <div className="bg-amber-50 border border-amber-100 rounded-2xl p-3 flex items-start gap-2.5">
              <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
              <p className="text-[11px] text-amber-800 leading-snug">
                {errorCoords}. Silakan aktifkan GPS perangkat Anda agar koordinat peta terkirim secara berkala.
              </p>
            </div>
          )}

          {/* QUICK DIAL SECTION */}
          <section className="space-y-2">
            <h2 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest">Panggilan Darurat Cepat</h2>
            <div className="flex space-x-2">
              <a href="tel:112" className="flex-1 bg-neutral-950 hover:bg-neutral-800 text-white p-3 rounded-xl flex flex-col items-center justify-center transition-colors">
                <span className="text-lg font-black leading-none">112</span>
                <span className="text-[8px] uppercase font-bold text-neutral-400 mt-1">Nasional</span>
              </a>
              <a href="tel:110" className="flex-1 bg-neutral-950 hover:bg-neutral-800 text-white p-3 rounded-xl flex flex-col items-center justify-center transition-colors">
                <span className="text-lg font-black leading-none">110</span>
                <span className="text-[8px] uppercase font-bold text-neutral-400 mt-1">Polisi</span>
              </a>
              <a href="tel:129" className="flex-1 bg-neutral-950 hover:bg-neutral-800 text-white p-3 rounded-xl flex flex-col items-center justify-center transition-colors">
                <span className="text-lg font-black leading-none">129</span>
                <span className="text-[8px] uppercase font-bold text-neutral-400 mt-1">SAPA</span>
              </a>
            </div>
          </section>

          {/* TRUSTED PLACES AND DIRECTIONS */}
          <section className="bg-orange-50 border border-orange-100 rounded-2xl p-4 space-y-3">
            <h2 className="text-[10px] font-bold text-orange-700 uppercase tracking-widest">Arah Tempat Aman Terdekat</h2>
            
            <div className="flex justify-between items-center gap-2">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-orange-950">Kantor Polisi Terdekat</span>
                <span className="text-[10px] text-orange-600">Mencari bantuan perlindungan fisik</span>
              </div>
              <a 
                href={coords ? `https://www.google.com/maps/search/kantor+polisi/@${coords.lat},${coords.lng},15z` : "https://www.google.com/maps/search/kantor+polisi"}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 bg-orange-200 hover:bg-orange-300 text-orange-900 rounded-xl transition-colors cursor-pointer"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polygon points="3 11 22 2 13 21 11 13 3 11"></polygon></svg>
              </a>
            </div>

            <div className="border-t border-orange-200/60 pt-2.5 flex justify-between items-center gap-2">
              <div className="flex flex-col">
                <span className="text-xs font-bold text-orange-950">Rumah Sakit Terdekat</span>
                <span className="text-[10px] text-orange-600">Pusat medis & darurat ambulans</span>
              </div>
              <a 
                href={coords ? `https://www.google.com/maps/search/rumah+sakit/@${coords.lat},${coords.lng},15z` : "https://www.google.com/maps/search/rumah+sakit"}
                target="_blank"
                rel="noopener noreferrer"
                className="p-2.5 bg-orange-200 hover:bg-orange-300 text-orange-900 rounded-xl transition-colors cursor-pointer"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3"><polygon points="3 11 22 2 13 21 11 13 3 11"></polygon></svg>
              </a>
            </div>
          </section>

          {/* TRUSTED CONTACTS LIST & FORM */}
          <section className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <h2 className="text-[10px] font-bold text-neutral-400 uppercase tracking-widest flex items-center gap-1.5">
                <UserPlus className="w-3.5 h-3.5 text-neutral-500" /> Kontak Tepercaya
              </h2>
              {syncingContacts && (
                <span className="text-[9px] text-neutral-400 font-mono">Menyelaraskan...</span>
              )}
            </div>

            <p className="text-[11px] text-neutral-500 leading-snug">
              Kontak ini akan dikirimi link peta pelacakan langsung Anda melalui tautan WhatsApp darurat saat SOS ditekan.
            </p>

            <div className="space-y-1.5">
              {contacts.length === 0 ? (
                <div className="text-center py-5 px-3 border border-dashed border-neutral-200 rounded-xl bg-neutral-50 text-[11px] text-neutral-500">
                  Belum ada kontak terdaftar. Tambahkan minimal 1 kontak di bawah.
                </div>
              ) : (
                <div className="space-y-1.5">
                  {contacts.map((contact) => (
                    <div
                      key={contact.id}
                      className="flex items-center justify-between p-3 bg-neutral-50 border border-neutral-100 rounded-xl hover:border-neutral-200 transition-colors"
                    >
                      <div>
                        <p className="text-xs font-bold text-neutral-800">{contact.name}</p>
                        <p className="text-[10px] text-neutral-500 font-mono">{contact.phone}</p>
                      </div>
                      <button
                        onClick={() => handleDeleteContact(contact.id)}
                        className="text-neutral-400 hover:text-red-500 p-1.5 rounded-lg hover:bg-red-50 transition-colors cursor-pointer"
                        title="Hapus Kontak"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Form to add a trusted contact */}
            <form onSubmit={handleAddContact} className="space-y-2 pt-1">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Nama Panggilan"
                  value={newContactName}
                  onChange={(e) => setNewContactName(e.target.value)}
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 transition-colors"
                  required
                />
                <input
                  type="tel"
                  placeholder="No WhatsApp (08...)"
                  value={newContactPhone}
                  onChange={(e) => setNewContactPhone(e.target.value)}
                  className="bg-neutral-50 border border-neutral-200 rounded-xl px-3 py-2 text-xs text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 transition-colors"
                  required
                />
              </div>
              <button
                type="submit"
                className="w-full bg-neutral-900 hover:bg-neutral-800 text-white text-xs font-bold py-2.5 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Tambahkan Kontak Tepercaya
              </button>
            </form>
          </section>

        </main>

        {/* SOS ZONE (Massive target at bottom of the page) - Styled as a sticky footer inside the device */}
        <footer className="p-6 bg-white border-t border-neutral-100 flex flex-col items-center absolute bottom-0 left-0 right-0 z-20 shrink-0 shadow-[0_-8px_20px_rgba(0,0,0,0.02)]">
          <button 
            onClick={triggerSOS}
            disabled={sosLoading}
            className="w-full h-20 bg-red-600 hover:bg-red-700 text-white rounded-3xl shadow-[0_8px_30px_rgb(220,38,38,0.4)] flex flex-col items-center justify-center transform active:scale-95 transition-all mb-3 cursor-pointer"
          >
            <span className="text-2xl font-black tracking-widest uppercase">S O S</span>
            <span className="text-[10px] font-bold opacity-80 uppercase tracking-wider">TEKAN UNTUK BANTUAN DARURAT</span>
          </button>
          <div className="flex items-center justify-center gap-1.5 text-neutral-400 text-[10px] font-semibold tracking-wider">
            <span>SISTEM SATU TANGAN AKTIF</span>
          </div>
        </footer>

        {/* Home Indicator line decoration inside the device mock */}
        <div className="absolute bottom-1 left-1/2 transform -translate-x-1/2 w-28 h-1 bg-neutral-200 rounded-full hidden sm:block pointer-events-none z-30"></div>
      </div>
    </div>
  );
}
