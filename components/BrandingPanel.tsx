
import React, { useState, useRef } from 'react';
import { ParkData } from '../types';
import { X, Image as ImageIcon, Type, Save, Upload, Trash2 } from 'lucide-react';

interface BrandingPanelProps {
  data: ParkData;
  onUpdate: (newData: ParkData) => void;
  onClose: () => void;
}

const BrandingPanel: React.FC<BrandingPanelProps> = ({ data, onUpdate, onClose }) => {
  const [name, setName] = useState(data.parkName);
  const [logo, setLogo] = useState(data.parkLogo);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLogo(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSave = () => {
    onUpdate({
      ...data,
      parkName: name,
      parkLogo: logo
    });
    onClose();
  };

  const resetLogo = () => {
    setLogo('https://upload.wikimedia.org/wikipedia/commons/thumb/d/d4/Thai_National_Parks_Seal.svg/1200px-Thai_National_Parks_Seal.svg.png');
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
      <div className="bg-white rounded-[2.5rem] shadow-2xl w-full max-w-md overflow-hidden flex flex-col border border-white/20">
        <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/50">
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 bg-emerald-600 text-white rounded-2xl flex items-center justify-center">
              <ImageIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-black text-slate-800 tracking-tight">Park Branding</h2>
              <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">Update Logo & Name</p>
            </div>
          </div>
          <button onClick={onClose} className="p-3 bg-white border border-slate-100 rounded-xl hover:bg-slate-50 transition-all text-slate-400">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-8 space-y-8">
          <div className="space-y-2">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 flex items-center gap-2">
              <Type className="w-3 h-3" /> Park Name
            </label>
            <input 
              type="text" 
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full p-4 bg-slate-50 border-none rounded-2xl focus:ring-2 ring-emerald-500 font-bold text-slate-700 outline-none"
              placeholder="ชื่ออุทยาน..."
            />
          </div>

          <div className="space-y-4">
            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-1 flex items-center gap-2">
              <Upload className="w-3 h-3" /> Upload Logo
            </label>
            
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileChange}
              accept="image/*"
              className="hidden"
            />

            <div className="flex flex-col gap-4">
              <div className="flex gap-4 items-center">
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="w-24 h-24 rounded-[1.5rem] bg-slate-50 border-2 border-dashed border-slate-200 flex items-center justify-center overflow-hidden shrink-0 cursor-pointer hover:border-emerald-400 hover:bg-emerald-50 transition-all group"
                >
                  {logo ? (
                    <img src={logo} className="w-full h-full object-contain p-2" alt="Preview" />
                  ) : (
                    <Upload className="text-slate-300 group-hover:text-emerald-500 w-6 h-6" />
                  )}
                </div>
                
                <div className="flex-1 space-y-2">
                  <button 
                    onClick={() => fileInputRef.current?.click()}
                    className="w-full py-2.5 px-4 bg-slate-900 text-white rounded-xl text-xs font-black uppercase tracking-widest hover:bg-slate-800 active:scale-95 transition-all flex items-center justify-center gap-2"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    Choose Image
                  </button>
                  <button 
                    onClick={resetLogo}
                    className="w-full py-2.5 px-4 bg-white border border-slate-200 text-slate-400 rounded-xl text-xs font-bold hover:text-red-500 hover:border-red-100 hover:bg-red-50 transition-all flex items-center justify-center gap-2"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Reset Default
                  </button>
                </div>
              </div>
              <p className="text-[10px] text-slate-400 font-medium px-1 italic text-center">
                รองรับไฟล์ภาพ JPG, PNG ขนาดแนะนำอัตราส่วน 1:1
              </p>
            </div>
          </div>
        </div>

        <div className="p-8 bg-slate-50/80 border-t border-slate-100 flex gap-4">
          <button onClick={onClose} className="flex-1 py-4 font-bold text-slate-400 hover:text-slate-600 transition-colors">Discard</button>
          <button 
            onClick={handleSave}
            className="flex-[2] bg-emerald-600 text-white py-4 rounded-[1.5rem] font-black tracking-widest uppercase flex items-center justify-center gap-3 shadow-xl shadow-emerald-100 hover:scale-[1.02] active:scale-95 transition-all"
          >
            <Save className="w-5 h-5" />
            Apply Branding
          </button>
        </div>
      </div>
    </div>
  );
};

export default BrandingPanel;
