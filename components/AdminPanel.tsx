
import React, { useState } from 'react';
import { SiteStatus, ParkData } from '../types';
import { Save, X, Settings, Users, Car, Tent, Shield, Waves, Plus, Minus, Loader2, Cloud, CheckCircle2, Info, Users2, Megaphone, AlertCircle, HeartPulse, Heart, MessageSquare } from 'lucide-react';
import { saveParkDataToSheet } from '../services/sheetService';

interface AdminPanelProps {
  data: ParkData;
  webAppUrl: string;
  onUpdate: (newData: ParkData) => void;
  onWebAppUrlUpdate: (url: string) => void;
  onClose: () => void;
}

const AdminPanel: React.FC<AdminPanelProps> = ({ data, webAppUrl, onUpdate, onWebAppUrlUpdate, onClose }) => {
  const [tempData, setTempData] = React.useState<ParkData>(data);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [announcementText, setAnnouncementText] = React.useState(data.announcements.join('\n'));
  const [saveStatus, setSaveStatus] = useState<'idle' | 'success' | 'error'>('idle');

  const handleWaterfallStatus = (index: number, status: SiteStatus) => {
    const newWaterfalls = [...tempData.waterfalls];
    newWaterfalls[index].status = status;
    setTempData({ ...tempData, waterfalls: newWaterfalls });
  };

  const handleWaterfallNote = (index: number, note: string) => {
    const newWaterfalls = [...tempData.waterfalls];
    newWaterfalls[index].note = note;
    setTempData({ ...tempData, waterfalls: newWaterfalls });
  };

  const handleZoneChange = (index: number, field: 'tentCount' | 'capacity', value: number) => {
    const newZones = [...tempData.campingZones];
    newZones[index][field] = Math.max(0, value);
    const ratio = newZones[index].tentCount / newZones[index].capacity;
    newZones[index].status = ratio >= 1 ? SiteStatus.FULL : ratio >= 0.8 ? SiteStatus.CROWDED : SiteStatus.NORMAL;
    setTempData({ ...tempData, campingZones: newZones });
  };

  const handleParkingStatus = (index: number, status: SiteStatus) => {
    const newParking = [...tempData.parkingAreas];
    newParking[index].status = status;
    // Set dummy numbers for backend compatibility
    if (status === SiteStatus.NORMAL) {
      newParking[index].availableSpots = 100;
      newParking[index].totalSpots = 100;
    } else if (status === SiteStatus.CROWDED) {
      newParking[index].availableSpots = 20;
      newParking[index].totalSpots = 100;
    } else {
      newParking[index].availableSpots = 0;
      newParking[index].totalSpots = 100;
    }
    setTempData({ ...tempData, parkingAreas: newParking });
  };

  const handlePushLive = async () => {
    setIsSaving(true);
    setSaveStatus('idle');
    const now = new Date();
    const finalAnnouncements = announcementText.split('\n').map(s => s.trim()).filter(s => s !== '');
    
    const finalData = {
      ...tempData,
      announcements: finalAnnouncements,
      lastUpdate: now.toLocaleTimeString('th-TH', { hour12: false, hour: '2-digit', minute: '2-digit' }),
      safety: {
        ...tempData.safety,
        majorIncidents: tempData.safety.majorCases > 0 ? `พบเคสหนัก ${tempData.safety.majorCases} ราย` : 'ปกติ'
      }
    };

    const success = await saveParkDataToSheet(webAppUrl, finalData);
    if (success) {
      onUpdate(finalData);
      setSaveStatus('success');
      setTimeout(() => { setIsConfirmOpen(false); onClose(); }, 1000);
    } else {
      setSaveStatus('error');
      alert("เกิดข้อผิดพลาดในการเชื่อมต่อ Google Sheets");
    }
    setIsSaving(false);
  };

  const getStatusColor = (status: SiteStatus, isActive: boolean) => {
    if (!isActive) return 'bg-white text-slate-300 border-slate-100 hover:border-slate-200';
    switch (status) {
      case SiteStatus.NORMAL: return 'bg-emerald-500 text-white shadow-emerald-200';
      case SiteStatus.CROWDED: return 'bg-orange-500 text-white shadow-orange-200';
      case SiteStatus.FULL: return 'bg-rose-600 text-white shadow-rose-200';
      case SiteStatus.CLOSED: return 'bg-slate-600 text-white shadow-slate-200';
      default: return 'bg-slate-900 text-white';
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
      {isConfirmOpen && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center p-6 bg-slate-900/40 backdrop-blur-md">
          <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-sm p-10 text-center relative border border-white/40">
            <div className={`w-20 h-20 rounded-[2rem] flex items-center justify-center mx-auto mb-6 ${saveStatus === 'success' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>
              {isSaving ? <Loader2 className="w-10 h-10 animate-spin" /> : saveStatus === 'success' ? <CheckCircle2 className="w-10 h-10" /> : <Cloud className="w-10 h-10" />}
            </div>
            <h3 className="text-2xl font-black text-slate-800 tracking-tight mb-3">
              {saveStatus === 'success' ? 'สำเร็จ!' : isSaving ? 'กำลังส่งข้อมูล...' : 'ยืนยันการบันทึกข้อมูล?'}
            </h3>
            {!isSaving && saveStatus !== 'success' && (
              <div className="flex flex-col gap-3">
                <button onClick={handlePushLive} className="w-full bg-slate-900 text-white py-4 rounded-[1.5rem] font-black tracking-widest uppercase shadow-xl flex items-center justify-center gap-3"><Save className="w-5 h-5" /> ยืนยัน</button>
                <button onClick={() => setIsConfirmOpen(false)} className="w-full py-2 text-slate-400 font-bold">ยกเลิก</button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-5xl max-h-[95vh] overflow-hidden flex flex-col border border-white/20">
        <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-slate-900 text-white rounded-2xl flex items-center justify-center"><Settings className="w-6 h-6" /></div>
            <div>
              <h2 className="text-xl font-black text-slate-800 tracking-tight leading-none mb-1">แผงควบคุมเจ้าหน้าที่ (Admin)</h2>
              <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest">สถานะ: ระบบคลาวด์ออนไลน์</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 bg-white border border-slate-100 rounded-xl hover:bg-slate-50 transition-all text-slate-400"><X className="w-6 h-6" /></button>
        </div>

        <div className="p-8 overflow-y-auto space-y-12">
          {/* Main Counters */}
          <section className="space-y-4">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 px-1"><Info className="w-4 h-4 text-emerald-500" /> สรุปจำนวนหลัก</h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
               {[
                 { label: 'นทท. รวม', icon: <Users className="w-3 h-3" />, key: 'totalTourists' },
                 { label: 'ยานพาหนะ', icon: <Car className="w-3 h-3" />, key: 'vehiclesIn' },
                 { label: 'เต็นท์รวม', icon: <Tent className="w-3 h-3" />, key: 'totalTents' },
                 { label: 'พักค้างแรม', icon: <Users2 className="w-3 h-3" />, key: 'totalPeopleInCamping' }
               ].map((stat) => (
                 <div key={stat.key} className="space-y-2">
                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1 flex items-center gap-1.5">{stat.icon} {stat.label}</label>
                    <input type="number" value={(tempData as any)[stat.key]} onChange={(e) => setTempData({...tempData, [stat.key]: parseInt(e.target.value) || 0})} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-slate-700 outline-none focus:ring-2 ring-emerald-500/20 focus:bg-white" />
                 </div>
               ))}
            </div>
          </section>

          {/* Detailed Safety & Rescue Reporting */}
          <section className="space-y-4">
            <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 px-1"><Shield className="w-4 h-4 text-rose-500" /> รายงานการกู้ชีพ-กู้ภัย (Rescue Report)</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
               <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">สถานะทีม (Team Status)</label>
                  <input type="text" value={tempData.safety.teamStatus} onChange={(e) => setTempData({...tempData, safety: {...tempData.safety, teamStatus: e.target.value}})} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-bold text-slate-700 outline-none focus:ring-2 ring-rose-500/20" placeholder="เช่น พร้อมปฏิบัติงาน" />
               </div>
               <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">ปฐมพยาบาล (เคสเบา)</label>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setTempData({...tempData, safety: {...tempData.safety, minorCases: Math.max(0, tempData.safety.minorCases - 1)}})} className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors"><Minus className="w-4 h-4" /></button>
                    <input type="number" value={tempData.safety.minorCases} onChange={(e) => setTempData({...tempData, safety: {...tempData.safety, minorCases: parseInt(e.target.value) || 0}})} className="flex-1 p-4 bg-slate-50 border border-slate-100 rounded-2xl font-black text-emerald-600 text-center outline-none" />
                    <button onClick={() => setTempData({...tempData, safety: {...tempData.safety, minorCases: tempData.safety.minorCases + 1}})} className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors"><Plus className="w-4 h-4" /></button>
                  </div>
               </div>
               <div className="space-y-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">เคสหนัก/ส่งต่อ</label>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setTempData({...tempData, safety: {...tempData.safety, majorCases: Math.max(0, tempData.safety.majorCases - 1)}})} className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors"><Minus className="w-4 h-4" /></button>
                    <input type="number" value={tempData.safety.majorCases} onChange={(e) => setTempData({...tempData, safety: {...tempData.safety, majorCases: parseInt(e.target.value) || 0}})} className="flex-1 p-4 bg-rose-50 border border-rose-100 rounded-2xl font-black text-rose-600 text-center outline-none" />
                    <button onClick={() => setTempData({...tempData, safety: {...tempData.safety, majorCases: tempData.safety.majorCases + 1}})} className="w-12 h-12 bg-slate-100 rounded-xl flex items-center justify-center text-slate-400 hover:text-emerald-500 transition-colors"><Plus className="w-4 h-4" /></button>
                  </div>
               </div>
            </div>
            <div className="space-y-2">
               <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">สรุปการกู้ชีพ-การบาดเจ็บที่พบ (Daily Summary)</label>
               <textarea value={tempData.safety.caseSummary} onChange={(e) => setTempData({...tempData, safety: {...tempData.safety, caseSummary: e.target.value}})} className="w-full p-4 bg-slate-50 border border-slate-100 rounded-2xl font-medium text-slate-700 h-24 outline-none focus:ring-2 ring-slate-200" placeholder="เช่น พบนักท่องเที่ยวลื่นล้ม 2 ราย ปฐมพยาบาลเบื้องต้นแล้ว..." />
            </div>
          </section>

          {/* Waterfalls - Optimized Card Layout for Mobile with Note Input */}
          <section className="space-y-4">
             <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 px-1"><Waves className="w-4 h-4 text-emerald-500" /> สถานะจุดท่องเที่ยว & ข้อแนะนำ</h3>
             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
               {tempData.waterfalls.map((wf, idx) => (
                 <div key={idx} className="p-4 bg-slate-50 border border-slate-100 rounded-3xl space-y-3 hover:shadow-md transition-shadow">
                    <div className="flex flex-col sm:flex-row justify-between items-center gap-2">
                       <span className="font-black text-slate-700 text-xs pl-1">{wf.level}</span>
                       <div className="flex gap-1 w-full sm:w-auto">
                         {[SiteStatus.NORMAL, SiteStatus.CROWDED, SiteStatus.FULL, SiteStatus.CLOSED].map((s) => (
                           <button key={s} onClick={() => handleWaterfallStatus(idx, s)} className={`flex-1 sm:flex-none px-2 py-1.5 rounded-xl text-[8px] font-black transition-all border ${getStatusColor(s, wf.status === s)}`}>{s}</button>
                         ))}
                       </div>
                    </div>
                    <div className="relative group">
                       <MessageSquare className="absolute left-3 top-3 w-3 h-3 text-slate-400 group-focus-within:text-emerald-500 transition-colors" />
                       <input 
                         type="text" 
                         value={wf.note || ''} 
                         onChange={(e) => handleWaterfallNote(idx, e.target.value)}
                         placeholder="เพิ่มหมายเหตุ / ข้อแนะนำ..."
                         className="w-full pl-8 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-[10px] font-bold text-slate-700 outline-none focus:ring-2 ring-emerald-500/10 focus:border-emerald-300 placeholder:text-slate-300"
                       />
                    </div>
                 </div>
               ))}
             </div>
          </section>

          {/* Camping Zones Details */}
          <section className="space-y-4">
             <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 px-1"><Tent className="w-4 h-4 text-indigo-500" /> รายละเอียดลานกางเต็นท์</h3>
             <div className="grid grid-cols-1 gap-3">
                {tempData.campingZones.map((zone, idx) => (
                    <div key={zone.id} className="p-5 bg-slate-50 border border-slate-100 rounded-[2rem] flex flex-col md:flex-row items-center gap-6">
                       <div className="flex items-center gap-3 w-full md:w-32">
                          <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center font-black text-slate-400 border border-slate-200">{zone.id}</div>
                          <span className="font-black text-slate-800 text-sm whitespace-nowrap">{zone.name}</span>
                       </div>
                       
                       <div className="flex flex-1 gap-6 w-full">
                          <div className="flex-1 space-y-1.5">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">จำนวนนับ (หลัง)</label>
                            <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100">
                                <button onClick={() => handleZoneChange(idx, 'tentCount', zone.tentCount - 1)} className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 hover:text-rose-500 transition-colors"><Minus className="w-4 h-4" /></button>
                                <input type="number" value={zone.tentCount} onChange={(e) => handleZoneChange(idx, 'tentCount', parseInt(e.target.value) || 0)} className="flex-1 text-center font-black text-slate-800 bg-transparent outline-none text-lg" />
                                <button onClick={() => handleZoneChange(idx, 'tentCount', zone.tentCount + 1)} className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 hover:text-emerald-500 transition-colors"><Plus className="w-4 h-4" /></button>
                            </div>
                          </div>

                          <div className="flex-1 space-y-1.5">
                            <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest px-1">ลานสูงสุด (Capacity)</label>
                            <div className="flex items-center gap-2 bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100">
                                <input type="number" value={zone.capacity} onChange={(e) => handleZoneChange(idx, 'capacity', parseInt(e.target.value) || 0)} className="flex-1 text-center font-black text-slate-500 bg-transparent outline-none text-lg" />
                            </div>
                          </div>
                       </div>
                    </div>
                ))}
             </div>
          </section>

          {/* Parking Areas */}
          <section className="space-y-4">
             <h3 className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 px-1"><Car className="w-4 h-4 text-blue-500" /> จัดการพื้นที่จอดรถ (ลาน A-E)</h3>
             <div className="grid grid-cols-1 gap-3">
                {tempData.parkingAreas.map((p, idx) => (
                  <div key={idx} className="p-5 bg-white border border-slate-100 rounded-[2rem] flex flex-col sm:flex-row justify-between items-center gap-4 hover:shadow-md transition-all group">
                     <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm border transition-colors ${
                           p.status === SiteStatus.NORMAL ? 'bg-emerald-50 text-emerald-600 border-emerald-100' :
                           p.status === SiteStatus.CROWDED ? 'bg-orange-50 text-orange-600 border-orange-100' :
                           'bg-rose-50 text-rose-600 border-rose-100'
                        }`}>
                           {p.name.charAt(p.name.indexOf(' ') + 1) || 'P'}
                        </div>
                        <span className="font-black text-slate-700 text-sm">{p.name}</span>
                     </div>
                     <div className="flex gap-2 w-full sm:w-auto">
                        <button 
                          onClick={() => handleParkingStatus(idx, SiteStatus.NORMAL)} 
                          className={`flex-1 sm:flex-none px-6 py-3 rounded-2xl text-[10px] font-black tracking-widest uppercase transition-all border ${getStatusColor(SiteStatus.NORMAL, p.status === SiteStatus.NORMAL)}`}
                        >
                          ว่าง
                        </button>
                        <button 
                          onClick={() => handleParkingStatus(idx, SiteStatus.CROWDED)} 
                          className={`flex-1 sm:flex-none px-6 py-3 rounded-2xl text-[10px] font-black tracking-widest uppercase transition-all border ${getStatusColor(SiteStatus.CROWDED, p.status === SiteStatus.CROWDED)}`}
                        >
                          หนาแน่น
                        </button>
                        <button 
                          onClick={() => handleParkingStatus(idx, SiteStatus.FULL)} 
                          className={`flex-1 sm:flex-none px-6 py-3 rounded-2xl text-[10px] font-black tracking-widest uppercase transition-all border ${getStatusColor(SiteStatus.FULL, p.status === SiteStatus.FULL)}`}
                        >
                          เต็ม
                        </button>
                     </div>
                  </div>
                ))}
             </div>
          </section>

          {/* Announcements */}
          <section className="space-y-4 pb-10">
              <label className="text-sm font-black text-slate-800 uppercase tracking-widest flex items-center gap-2 px-1"><Megaphone className="w-4 h-4 text-orange-500" /> ประกาศสำคัญ (พิมพ์ได้หลายบรรทัด)</label>
              <textarea 
                value={announcementText} 
                onChange={(e) => setAnnouncementText(e.target.value)} 
                className="w-full p-6 bg-slate-50 border border-slate-100 rounded-[2.5rem] font-bold text-slate-700 h-48 outline-none focus:ring-2 ring-orange-500/10 focus:bg-white transition-all text-base leading-relaxed" 
                placeholder="ป้อนข้อความประกาศ..." 
              />
          </section>
        </div>

        <div className="p-8 bg-slate-50/80 border-t border-slate-100 flex gap-4 shrink-0">
           <button onClick={onClose} className="flex-1 py-4 font-black text-slate-400 hover:text-slate-600 tracking-widest uppercase transition-colors">ปิดหน้าต่าง</button>
           <button onClick={() => setIsConfirmOpen(true)} className="flex-[2] bg-emerald-600 text-white py-4 rounded-[2rem] font-black tracking-widest uppercase flex items-center justify-center gap-3 shadow-xl shadow-emerald-100 hover:bg-emerald-700 hover:scale-[1.02] active:scale-95 transition-all">
             <Save className="w-5 h-5" /> อัปเดตข้อมูลทั้งหมดขึ้นคลาวด์
           </button>
        </div>
      </div>
    </div>
  );
};

export default AdminPanel;
