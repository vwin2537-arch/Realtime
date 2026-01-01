
import React, { useState, useEffect, useCallback } from 'react';
import { 
  Users, Car, Tent, MapPin, Clock, Megaphone, Settings, Phone, Shield, 
  Activity, Sparkles, Leaf, Lock, X, Palette, Recycle, Trash2, RefreshCw, Cloud, Navigation, AlertTriangle, HeartPulse, HardHat, ExternalLink, ChevronRight, Info
} from 'lucide-react';
import { SiteStatus, ParkData, ParkingArea, WaterfallLevel } from './types';
import AdminPanel from './components/AdminPanel';
import BrandingPanel from './components/BrandingPanel';
import { fetchParkDataFromSheet } from './services/sheetService';

const DEFAULT_WEBAPP_URL = 'https://script.google.com/macros/s/AKfycbzEhCvObikHG7vcN6oava9Waz2NOv4rypJa8ncmHbdJncaRVecC78FHaN8fJsisWJ_12Q/exec';

const DEFAULT_PARKING: ParkingArea[] = [
  { name: 'ลานจอด A (หน้าอุทยาน)', availableSpots: 100, totalSpots: 100, status: SiteStatus.NORMAL },
  { name: 'ลานจอด B (บ้านพัก)', availableSpots: 100, totalSpots: 100, status: SiteStatus.NORMAL },
  { name: 'ลานจอด C (ลานกางเต็นท์)', availableSpots: 100, totalSpots: 100, status: SiteStatus.NORMAL },
  { name: 'ลานจอด D', availableSpots: 100, totalSpots: 100, status: SiteStatus.NORMAL },
  { name: 'ลานจอด E', availableSpots: 100, totalSpots: 100, status: SiteStatus.NORMAL },
];

const getThaiDate = () => {
  const now = new Date();
  const months = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  const day = now.getDate();
  const month = months[now.getMonth()];
  const year = now.getFullYear() + 543;
  return `${day} ${month} ${year}`;
};

const getRecommendation = (item: WaterfallLevel) => {
  // 1. Priority: User provided note from Admin Panel
  if (item.note && item.note.trim() !== '') {
    return item.note;
  }
  
  // 2. Fallback: Default recommendation based on status
  switch (item.status) {
    case SiteStatus.CROWDED:
      return "นทท. ค่อนข้างหนาแน่น โปรดระมัดระวังและเว้นระยะห่าง";
    case SiteStatus.FULL:
      return "พื้นที่เต็มขีดความสามารถ แนะนำให้เลี่ยงไปจุดท่องเที่ยวอื่นก่อน";
    case SiteStatus.CLOSED:
      return "ปิดให้บริการชั่วคราว ขออภัยในความไม่สะดวก";
    default:
      return null;
  }
};

const App: React.FC = () => {
  const [data, setData] = useState<ParkData | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState<boolean>(false);
  const [isBrandingOpen, setIsBrandingOpen] = useState<boolean>(false);
  const [isLoginOpen, setIsLoginOpen] = useState<boolean>(false);
  const [loginTarget, setLoginTarget] = useState<'admin' | 'branding' | null>(null);
  const [password, setPassword] = useState<string>('');
  const [loginError, setLoginError] = useState<boolean>(false);
  
  const [webAppUrl, setWebAppUrl] = useState<string>(localStorage.getItem('erawan_webapp_url') || DEFAULT_WEBAPP_URL);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [hasInitialSync, setHasInitialSync] = useState(false);

  const initialLoad = useCallback(() => {
    const initialData: ParkData = {
      parkName: 'อุทยานแห่งชาติเอราวัณ',
      parkLogo: 'https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Thai_National_Parks_Seal.svg/1200px-Thai_National_Parks_Seal.svg.png',
      lastUpdate: '--:--',
      totalTourists: 0,
      vehiclesIn: 0,
      totalTents: 0,
      totalPeopleInCamping: 0,
      waterfalls: [
        { level: 'น้ำตกชั้นที่ 1 - 2', status: SiteStatus.NORMAL },
        { level: 'น้ำตกชั้นที่ 3', status: SiteStatus.NORMAL },
        { level: 'น้ำตกชั้นที่ 4', status: SiteStatus.NORMAL },
        { level: 'น้ำตกชั้นที่ 5', status: SiteStatus.NORMAL },
        { level: 'น้ำตกชั้นที่ 6 - 7', status: SiteStatus.NORMAL },
        { level: 'ลานกางเต็นท์', status: SiteStatus.NORMAL },
        { level: 'ศูนย์บริการนักท่องเที่ยว', status: SiteStatus.NORMAL },
        { level: 'ถ้ำพระธาตุ', status: SiteStatus.NORMAL },
      ],
      campingZones: [
        { id: 'A', name: 'โซน A', tentCount: 0, capacity: 100, status: SiteStatus.NORMAL },
        { id: 'B', name: 'โซน B', tentCount: 0, capacity: 200, status: SiteStatus.NORMAL },
        { id: 'C', name: 'โซน C', tentCount: 0, capacity: 150, status: SiteStatus.NORMAL },
      ],
      parkingAreas: DEFAULT_PARKING,
      safety: {
        teamStatus: 'พร้อมปฏิบัติงาน',
        minorCases: 0,
        majorCases: 0,
        caseSummary: 'สถานการณ์ปกติ',
        majorIncidents: 'ไม่มี'
      },
      announcements: ['ยินดีต้อนรับสู่อุทยานแห่งชาติเอราวัณ']
    };
    setData(initialData);
  }, []);

  const syncData = useCallback(async () => {
    if (!webAppUrl || !webAppUrl.startsWith('http')) return;
    setIsSyncing(true);
    try {
      const remoteData = await fetchParkDataFromSheet(webAppUrl);
      if (remoteData) {
        if (remoteData.parkingAreas.length < 5) {
          const paddedParking = [...remoteData.parkingAreas];
          for (let i = remoteData.parkingAreas.length; i < 5; i++) {
            paddedParking.push(DEFAULT_PARKING[i]);
          }
          remoteData.parkingAreas = paddedParking;
        }
        setData(remoteData);
        setHasInitialSync(true);
      }
    } catch (err) {
      console.error("Sync error:", err);
    } finally {
      setIsSyncing(false);
    }
  }, [webAppUrl]);

  useEffect(() => {
    initialLoad();
  }, [initialLoad]);

  useEffect(() => {
    if (webAppUrl && !hasInitialSync) {
      syncData();
    }
  }, [webAppUrl, hasInitialSync, syncData]);

  useEffect(() => {
    if (!webAppUrl) return;
    const interval = setInterval(syncData, 60000);
    return () => clearInterval(interval);
  }, [webAppUrl, syncData]);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    if (password === '2518') {
      setIsLoginOpen(false);
      if (loginTarget === 'admin') setIsAdminOpen(true);
      if (loginTarget === 'branding') setIsBrandingOpen(true);
      setPassword('');
      setLoginError(false);
      setLoginTarget(null);
    } else {
      setLoginError(true);
    }
  };

  if (!data) return null;

  const getProgressColor = (current: number, max: number) => {
    const ratio = current / max;
    if (ratio >= 1) return 'bg-rose-500';
    if (ratio >= 0.8) return 'bg-orange-500';
    return 'bg-emerald-500';
  };

  const getParkingDisplayStatus = (status: SiteStatus) => {
    if (status === SiteStatus.NORMAL) return 'ว่าง';
    return status;
  };

  return (
    <div className="min-h-screen pb-6 bg-[#F8FAFC]">
      {isLoginOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-sm p-8 relative">
            <button onClick={() => { setIsLoginOpen(false); setLoginTarget(null); setPassword(''); }} className="absolute top-6 right-6 p-2 text-slate-400 hover:text-rose-500 transition-colors"><X className="w-5 h-5" /></button>
            <div className="text-center mb-8">
              <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mx-auto mb-4"><Lock className="w-8 h-8" /></div>
              <h2 className="text-2xl font-black text-slate-800 tracking-tight leading-none">Staff Login</h2>
            </div>
            <form onSubmit={handleLogin} className="space-y-6">
              <input 
                type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoFocus
                className={`w-full p-4 bg-slate-50 border-2 rounded-2xl font-bold text-center text-2xl tracking-[0.5em] outline-none ${loginError ? 'border-red-500 bg-red-50 text-red-600' : 'border-slate-100 focus:border-emerald-500'}`}
                placeholder="••••"
              />
              <button type="submit" className="w-full bg-slate-900 text-white py-4 rounded-2xl font-black tracking-widest uppercase hover:bg-slate-800 active:scale-95 transition-all shadow-lg">ยืนยัน</button>
            </form>
          </div>
        </div>
      )}

      {isAdminOpen && <AdminPanel data={data} webAppUrl={webAppUrl} onUpdate={setData} onWebAppUrlUpdate={(url) => {setWebAppUrl(url); localStorage.setItem('erawan_webapp_url', url);}} onClose={() => setIsAdminOpen(false)} />}
      {isBrandingOpen && <BrandingPanel data={data} onUpdate={setData} onClose={() => setIsBrandingOpen(false)} />}

      <nav className="sticky top-0 z-40 bg-white/70 backdrop-blur-xl border-b border-slate-200/40 px-3 md:px-6 py-2.5 md:py-3">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-2.5 md:gap-5 group">
            <div className="w-9 h-9 md:w-12 md:h-12 bg-emerald-600 rounded-xl md:rounded-2xl flex items-center justify-center shadow-lg relative overflow-hidden shrink-0 group-hover:scale-105 transition-transform">
               <img src={data.parkLogo} className="w-full h-full object-contain p-2 brightness-0 invert" alt="Logo" />
               <button onClick={() => { setLoginTarget('branding'); setIsLoginOpen(true); }} className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity"><Palette className="w-4 h-4 text-white" /></button>
            </div>
            <div>
              <div className="flex items-center gap-1.5 md:gap-2">
                <h1 className="text-sm md:text-xl font-black text-slate-800 tracking-tight leading-tight">{data.parkName}</h1>
                <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[7px] md:text-[8px] font-black uppercase tracking-wider ${isSyncing ? 'bg-blue-50 text-blue-500 animate-pulse' : 'bg-emerald-50 text-emerald-600'}`}>
                  {isSyncing ? '...' : 'Live'}
                </div>
              </div>
              <div className="text-[8px] md:text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">อัปเดต {data.lastUpdate} • {getThaiDate()}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 md:gap-3">
            <button onClick={syncData} disabled={isSyncing} className="p-2 md:p-3 rounded-lg md:rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-emerald-500 transition-all shadow-sm">
              <RefreshCw className={`w-3.5 h-3.5 md:w-5 md:h-5 ${isSyncing ? 'animate-spin' : ''}`} />
            </button>
            <button onClick={() => { setLoginTarget('admin'); setIsLoginOpen(true); }} className="p-2 md:p-3 rounded-lg md:rounded-2xl bg-slate-900 text-white hover:bg-black transition-all shadow-lg"><Settings className="w-3.5 h-3.5 md:w-5 md:h-5" /></button>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-3 md:px-6 py-4 md:py-10 space-y-4 md:space-y-10">
        {/* Statistics Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 md:gap-6">
          <StatBox value={data.totalTourists} label="นักท่องเที่ยว" unit="คน" icon={<Users className="w-4 h-4 md:w-6 md:h-6" />} color="emerald" />
          <StatBox value={data.vehiclesIn} label="ยานพาหนะเข้า" unit="คัน" icon={<Car className="w-4 h-4 md:w-6 md:h-6" />} color="blue" />
          <StatBox value={data.totalTents} label="จำนวนเต็นท์" unit="หลัง" icon={<Tent className="w-4 h-4 md:w-6 md:h-6" />} color="indigo" />
          <StatBox value={data.totalPeopleInCamping} label="พักค้างแรม" unit="คน" icon={<Activity className="w-4 h-4 md:w-6 md:h-6" />} color="orange" />
        </div>

        {/* Main Sections Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 md:gap-10">
          {/* Left Column */}
          <div className="lg:col-span-6 space-y-4 md:space-y-10">
            {/* Waterfalls Status */}
            <section className="bg-white rounded-2xl md:rounded-3xl shadow-sm border border-slate-100 overflow-hidden group">
              <div className="p-4 md:p-8 border-b border-slate-50 flex items-center justify-between bg-slate-50/20">
                <h3 className="text-sm md:text-xl font-black text-slate-800 flex items-center gap-2 md:gap-3 tracking-tight"><MapPin className="w-4 h-4 md:w-5 md:h-5 text-emerald-500" /> สถานการณ์พื้นที่ท่องเที่ยว</h3>
              </div>
              <div className="divide-y divide-slate-50">
                {data.waterfalls.map((item, idx) => {
                  const recommendation = getRecommendation(item);
                  return (
                    <div key={idx} className="p-3 md:p-6 px-4 md:px-10 flex flex-col gap-1.5 hover:bg-slate-50/50 transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-xs md:text-base text-slate-700">{item.level}</span>
                        <StatusPill status={item.status} />
                      </div>
                      {recommendation && (
                        <div className="flex items-start gap-1.5 text-[9px] md:text-xs font-medium text-slate-500 bg-slate-50/80 p-2 rounded-lg border border-slate-100 mt-1">
                          <Info className={`w-3 h-3 md:w-4 md:h-4 shrink-0 mt-0.5 ${item.status === SiteStatus.FULL || item.status === SiteStatus.CLOSED ? 'text-rose-500' : 'text-orange-500'}`} />
                          <span className="leading-relaxed"><strong className="text-slate-800">คำแนะนำ:</strong> {recommendation}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Camping Zones Status */}
            <section className="bg-white rounded-2xl md:rounded-3xl shadow-sm border border-slate-100 p-4 md:p-10 space-y-4 md:space-y-8">
               <h3 className="text-sm md:text-2xl font-black text-slate-800 flex items-center gap-2 md:gap-3 tracking-tight"><Tent className="w-4 h-4 md:w-6 md:h-6 text-indigo-500" /> ลานกางเต็นท์</h3>
               <div className="grid gap-4 md:gap-8">
                {data.campingZones.map((z, i) => (
                  <div key={i} className="space-y-2 md:space-y-4">
                    <div className="flex justify-between items-end px-1">
                      <div className="flex items-center gap-2 md:gap-3">
                        <div className="w-7 h-7 md:w-10 md:h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-500 font-black text-[10px] md:text-sm">{z.id}</div>
                        <span className="text-xs md:text-lg font-bold text-slate-700">{z.name}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-[10px] md:text-sm font-black text-slate-800 tracking-tight">{z.tentCount} / {z.capacity}</span>
                        <p className="text-[7px] md:text-[8px] font-black text-slate-400 uppercase tracking-widest">ปัจจุบัน</p>
                      </div>
                    </div>
                    <div className="w-full h-2 md:h-4 bg-slate-100 rounded-full overflow-hidden p-0.5 md:p-1">
                       <div className={`h-full ${getProgressColor(z.tentCount, z.capacity)} transition-all duration-1000 rounded-full shadow-md`} style={{ width: `${Math.min(100, (z.tentCount/z.capacity)*100)}%` }}></div>
                    </div>
                  </div>
                ))}
               </div>
            </section>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-6 space-y-4 md:space-y-10">
            {/* Parking Areas Status */}
            <section className="bg-white rounded-2xl md:rounded-3xl shadow-sm border border-slate-100 p-4 md:p-10 space-y-4 md:space-y-8">
               <div className="flex items-center justify-between">
                 <h3 className="text-sm md:text-2xl font-black text-slate-800 flex items-center gap-2 md:gap-3 tracking-tight"><Car className="w-4 h-4 md:w-6 md:h-6 text-blue-500" /> พื้นที่จอดรถ</h3>
                 <div className="text-[7px] md:text-[10px] font-black text-slate-400 bg-slate-50 px-2 md:px-3 py-1 rounded-full uppercase tracking-widest">ลานจอด A-E</div>
               </div>
               <div className="grid gap-2 md:gap-4">
                {data.parkingAreas.map((p, i) => (
                  <div key={i} className="flex items-center justify-between p-3 md:p-5 bg-slate-50/50 rounded-xl md:rounded-3xl border border-slate-100 group">
                    <div className="flex items-center gap-2 md:gap-4">
                      <div className="w-7 h-7 md:w-10 md:h-10 rounded-lg bg-white border border-slate-100 flex items-center justify-center font-black text-[8px] md:text-xs text-slate-400 group-hover:text-blue-500 transition-colors">{p.name.split(' ')[1] || 'P'}</div>
                      <span className="font-bold text-xs md:text-base text-slate-700">{p.name}</span>
                    </div>
                    <StatusPill status={p.status} customLabel={getParkingDisplayStatus(p.status)} />
                  </div>
                ))}
               </div>
            </section>

            {/* Announcements */}
            <section className="bg-slate-900 rounded-2xl md:rounded-3xl p-6 md:p-12 text-white relative overflow-hidden shadow-xl md:shadow-2xl shadow-slate-200 group">
               <div className="absolute top-0 right-0 w-48 md:w-80 h-48 md:h-80 bg-emerald-600/10 blur-[80px] md:blur-[120px] rounded-full -translate-y-1/2 translate-x-1/2"></div>
               <Megaphone className="w-24 md:w-40 h-24 md:h-40 absolute -right-5 md:-right-10 -bottom-5 md:-bottom-10 text-white/5 rotate-12" />
               <h4 className="text-[8px] md:text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em] md:tracking-[0.3em] mb-4 md:mb-10 flex items-center gap-2 md:gap-4"><Megaphone className="w-4 md:w-6 h-4 md:h-6" /> ประกาศสำคัญ</h4>
               
               <div className="space-y-4 md:space-y-8 relative z-10">
                  {data.announcements.length > 0 ? data.announcements.map((msg, i) => (
                    <div key={i} className="flex gap-2.5 md:gap-8 items-start group/item">
                      <div className="mt-1 md:mt-2.5 w-1.5 md:w-2.5 h-1.5 md:h-2.5 bg-emerald-500 rounded-full shrink-0 shadow-[0_0_8px_rgba(16,185,129,0.7)] group-hover/item:scale-125 transition-transform"></div>
                      <p className="text-xs md:text-xl font-medium text-slate-200 leading-relaxed whitespace-pre-line group-hover/item:text-white transition-colors">{msg}</p>
                    </div>
                  )) : (
                    <p className="text-slate-500 font-bold uppercase tracking-widest text-center py-4 text-[10px]">ไม่มีประกาศในขณะนี้</p>
                  )}
               </div>
            </section>
          </div>
        </div>

        {/* Safety, Emergency & Contact - ABSOLUTE BOTTOM */}
        <div className="pt-2 md:pt-6">
          <section className="bg-white rounded-2xl md:rounded-3xl p-4 md:p-10 shadow-sm border border-slate-100 space-y-4 md:space-y-8">
            <div className="flex items-center justify-between">
              <h3 className="text-sm md:text-2xl font-black text-slate-800 flex items-center gap-2 md:gap-4 tracking-tight">
                <div className="w-8 h-8 md:w-12 md:h-12 bg-rose-50 rounded-lg md:rounded-xl flex items-center justify-center text-rose-500"><Shield className="w-4 h-4 md:w-7 md:h-7" /></div>
                ความปลอดภัย & กู้ชีพ
              </h3>
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2 md:gap-4">
               <div className="p-3 md:p-5 bg-slate-50 rounded-xl md:rounded-3xl border border-slate-100">
                  <p className="text-[7px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 md:mb-1.5 flex items-center gap-1.5"><HardHat className="w-2.5 md:w-3.5 h-2.5 md:h-3.5" /> Team Ready</p>
                  <p className="text-[11px] md:text-base font-black text-emerald-600">{data.safety.teamStatus}</p>
               </div>
               <div className="p-3 md:p-5 bg-slate-50 rounded-xl md:rounded-3xl border border-slate-100">
                  <p className="text-[7px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1 md:mb-1.5 flex items-center gap-1.5"><HeartPulse className="w-2.5 md:w-3.5 h-2.5 md:h-3.5 text-emerald-500" /> ปฐมพยาบาล</p>
                  <p className="text-sm md:text-2xl font-black text-slate-800">{data.safety.minorCases} <span className="text-[8px] md:text-[10px] text-slate-400 font-bold">ราย</span></p>
               </div>
               <div className="col-span-2 md:col-span-1 p-3 md:p-5 bg-rose-50 rounded-xl md:rounded-3xl border border-rose-100 flex items-center justify-between">
                  <div>
                    <p className="text-[7px] md:text-[10px] font-black text-rose-400 uppercase tracking-widest mb-1 flex items-center gap-1.5"><AlertTriangle className="w-2.5 md:w-3.5 h-2.5 md:h-3.5" /> เคสหนัก</p>
                    <p className="text-sm md:text-3xl font-black text-rose-600">{data.safety.majorCases} <span className="text-[8px] md:text-[10px] text-rose-400 font-bold">ราย</span></p>
                  </div>
                  <AlertTriangle className="w-6 h-6 md:w-12 md:h-12 text-rose-200" />
               </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-10 pt-2 md:pt-4">
              <div className="p-4 md:p-8 bg-slate-900 rounded-xl md:rounded-[2.5rem] text-slate-300 relative overflow-hidden group min-h-[80px] md:min-h-[140px] flex flex-col justify-center">
                 <Sparkles className="absolute -right-1 -top-1 w-8 md:w-16 h-8 md:h-16 text-emerald-500/10" />
                 <p className="text-[7px] md:text-[10px] font-black text-emerald-400 uppercase tracking-widest mb-1.5 md:mb-3">Rescue Summary</p>
                 <p className="text-xs md:text-base font-medium leading-relaxed italic text-white/90">"{data.safety.caseSummary}"</p>
              </div>

              <div className="p-6 md:p-10 bg-gradient-to-br from-slate-900 to-black rounded-2xl md:rounded-3xl text-center text-white shadow-lg active:scale-[0.98] transition-all">
                 <p className="text-[7px] md:text-[10px] font-black text-emerald-400 uppercase tracking-[0.2em] mb-2 md:mb-4">สอบถามข้อมูลเพิ่มเติมโทร</p>
                 <a href="tel:034574222" className="inline-flex items-center justify-center gap-2 md:gap-3 text-lg md:text-4xl font-black hover:text-emerald-400 transition-colors">
                    <div className="w-8 h-8 md:w-14 md:h-14 bg-emerald-500/20 rounded-lg md:rounded-2xl flex items-center justify-center group-hover:bg-emerald-500 transition-all">
                      <Phone className="w-4 h-4 md:w-8 md:h-8 text-emerald-500 group-hover:text-white" />
                    </div>
                    03 457 4222
                 </a>
                 <div className="mt-4 md:mt-8 pt-4 border-t border-white/10">
                    <p className="text-[8px] md:text-[11px] text-emerald-400/70 font-black uppercase tracking-widest flex items-center justify-center gap-2">
                       <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                       อุทยานแห่งชาติเอราวัณ
                    </p>
                 </div>
              </div>
            </div>
          </section>
        </div>
      </main>

      <footer className="max-w-7xl mx-auto px-4 py-8 border-t border-slate-200 mt-6 md:mt-10">
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 md:gap-6">
          <div className="flex items-center gap-3">
            <img src={data.parkLogo} className="w-6 h-6 md:w-8 md:h-8 object-contain opacity-30 grayscale" alt="Logo" />
            <div className="text-[8px] md:text-[10px] font-black text-slate-400 uppercase tracking-widest text-center md:text-left leading-tight">
              © {new Date().getFullYear() + 543} อุทยานแห่งชาติเอราวัณ<br className="md:hidden" /> จังหวัดกาญจนบุรี
            </div>
          </div>
          <div className="flex items-center gap-6 md:gap-8">
            <a href="#" className="text-[8px] md:text-[10px] font-black text-slate-400 hover:text-emerald-600 transition-colors uppercase tracking-widest">กรมอุทยานฯ</a>
            <a href="#" className="text-[8px] md:text-[10px] font-black text-slate-400 hover:text-emerald-600 transition-colors uppercase tracking-widest">คู่มือท่องเที่ยว</a>
          </div>
        </div>
      </footer>
    </div>
  );
};

const StatBox = ({ value, label, unit, icon, color }: any) => {
  const colors: any = { 
    emerald: 'bg-emerald-50 text-emerald-600 shadow-emerald-50', 
    blue: 'bg-blue-50 text-blue-600 shadow-blue-50', 
    indigo: 'bg-indigo-50 text-indigo-600 shadow-indigo-50', 
    orange: 'bg-orange-50 text-orange-600 shadow-orange-100' 
  };
  return (
    <div className="bg-white p-3 md:p-8 rounded-xl md:rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-lg transition-all duration-300 group">
      <div className={`w-8 h-8 md:w-14 md:h-14 ${colors[color]} rounded-lg md:rounded-2xl flex items-center justify-center mb-2 md:mb-6 shadow-inner`}>{icon}</div>
      <div className="flex items-baseline gap-0.5 md:gap-1.5 font-black text-slate-800">
        <span className="text-base md:text-4xl tracking-tighter">{value}</span>
        <span className="text-[7px] md:text-sm text-slate-400 font-bold uppercase">{unit}</span>
      </div>
      <p className="text-[7px] md:text-xs font-black text-slate-500 tracking-wider uppercase mt-0.5">{label}</p>
    </div>
  );
};

const StatusPill = ({ status, customLabel }: { status: SiteStatus, customLabel?: string }) => {
  const config = { 
    [SiteStatus.NORMAL]: 'bg-emerald-50 text-emerald-600 border-emerald-100', 
    [SiteStatus.CROWDED]: 'bg-orange-50 text-orange-600 border-orange-100', 
    [SiteStatus.FULL]: 'bg-rose-50 text-rose-600 border-rose-100', 
    [SiteStatus.CLOSED]: 'bg-slate-100 text-slate-500 border-slate-200' 
  };
  return <span className={`text-[8px] md:text-[11px] font-black px-2 md:px-5 py-0.5 md:py-1.5 rounded-full uppercase tracking-wider border shadow-sm ${config[status]} transition-transform`}>{customLabel || status}</span>;
};

export default App;
