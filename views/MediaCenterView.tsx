
import React, { useState, useRef } from 'react';
import { Promo } from '../types';
import { GoogleGenAI } from "@google/genai";

type UploadStatus = 'uploading' | 'transcoding' | 'optimizing' | 'syncing';

interface PendingUpload {
  id: string;
  name: string;
  type: 'image' | 'video';
  progress: number;
  status: UploadStatus;
}

interface MediaCenterProps {
  promos: Promo[];
  setPromos: React.Dispatch<React.SetStateAction<Promo[]>>;
}

const MediaCenterView: React.FC<MediaCenterProps> = ({ promos, setPromos }) => {
  const [pendingUploads, setPendingUploads] = useState<PendingUpload[]>([]);
  const [filter, setFilter] = useState<'all' | 'image' | 'video'>('all');
  const [previewItem, setPreviewItem] = useState<Promo | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showGenModal, setShowGenModal] = useState(false);
  const [genPrompt, setGenPrompt] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileList = Array.from(files);
    const newPending: PendingUpload[] = fileList.map((file, idx) => ({
      id: `pending-${Date.now()}-${idx}`,
      name: file.name,
      type: file.type.startsWith('video') ? 'video' : 'image',
      progress: 0,
      status: 'uploading'
    }));

    setPendingUploads(prev => [...prev, ...newPending]);

    fileList.forEach((file, idx) => {
      const pendingId = newPending[idx].id;
      const isVideo = file.type.startsWith('video');
      
      if (isVideo) {
        simulateVideoUpload(file, pendingId);
      } else {
        simulateImageUpload(file, pendingId);
      }
    });
  };

  const simulateImageUpload = (file: File, pendingId: string) => {
    let progress = 0;
    const interval = setInterval(() => {
      progress += Math.floor(Math.random() * 15) + 5;
      if (progress >= 100) {
        clearInterval(interval);
        finalizeFile(file, pendingId);
      } else {
        setPendingUploads(prev => prev.map(p => p.id === pendingId ? { ...p, progress } : p));
      }
    }, 100);
  };

  const simulateVideoUpload = async (file: File, pendingId: string) => {
    // Phase 1: Uploading
    let progress = 0;
    await new Promise<void>(resolve => {
      const interval = setInterval(() => {
        progress += Math.floor(Math.random() * 8) + 2;
        if (progress >= 100) {
          clearInterval(interval);
          resolve();
        } else {
          setPendingUploads(prev => prev.map(p => p.id === pendingId ? { ...p, progress } : p));
        }
      }, 150);
    });

    // Phase 2: Transcoding
    setPendingUploads(prev => prev.map(p => p.id === pendingId ? { ...p, status: 'transcoding', progress: 0 } : p));
    await new Promise(resolve => setTimeout(resolve, 1500));
    
    // Phase 3: Optimizing
    setPendingUploads(prev => prev.map(p => p.id === pendingId ? { ...p, status: 'optimizing', progress: 50 } : p));
    await new Promise(resolve => setTimeout(resolve, 1200));

    // Phase 4: Syncing
    setPendingUploads(prev => prev.map(p => p.id === pendingId ? { ...p, status: 'syncing', progress: 90 } : p));
    await new Promise(resolve => setTimeout(resolve, 800));

    finalizeFile(file, pendingId);
  };

  const finalizeFile = (file: File, pendingId: string) => {
    const newPromo: Promo = {
      id: `promo-${Date.now()}-${Math.random()}`,
      title: file.name.split('.')[0],
      type: file.type.startsWith('video') ? 'video' : 'image',
      url: URL.createObjectURL(file),
      createdAt: new Date().toISOString(),
    };

    setPromos(prev => [newPromo, ...prev]);
    setPendingUploads(prev => prev.filter(p => p.id !== pendingId));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  };

  const generateAIPromo = async () => {
    if (!genPrompt.trim()) return;
    
    setIsGenerating(true);
    setShowGenModal(false);
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: {
          parts: [{ text: `A professional, high-end promotional advertisement graphic for: ${genPrompt}. Commercial studio lighting, cinematic style, sharp focus, 4k.` }],
        },
        config: {
          imageConfig: { aspectRatio: "16:9" }
        }
      });

      let imageUrl = '';
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData) {
          imageUrl = `data:image/png;base64,${part.inlineData.data}`;
          break;
        }
      }

      if (imageUrl) {
        const newPromo: Promo = {
          id: `ai-promo-${Date.now()}`,
          title: genPrompt.length > 25 ? genPrompt.substring(0, 25) + '...' : genPrompt,
          type: 'image',
          url: imageUrl,
          createdAt: new Date().toISOString(),
        };
        setPromos(prev => [newPromo, ...prev]);
      }
    } catch (error) {
      console.error("AI Generation Error:", error);
    } finally {
      setIsGenerating(false);
      setGenPrompt('');
    }
  };

  const filteredPromos = promos.filter(p => filter === 'all' || p.type === filter);

  const getStatusLabel = (upload: PendingUpload) => {
    if (upload.type === 'image') return 'Uploading Image';
    switch (upload.status) {
      case 'uploading': return 'Uploading Video';
      case 'transcoding': return 'AI Transcoding';
      case 'optimizing': return 'Stream Optimization';
      case 'syncing': return 'Cloud Deployment';
      default: return 'Processing';
    }
  };

  return (
    <div className="space-y-8 animate-in fade-in duration-500 pb-20">
      {/* Dynamic Header & Drag-Drop Zone */}
      <div 
        onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => { e.preventDefault(); setIsDragging(false); handleFiles(e.dataTransfer.files); }}
        className={`bg-white p-12 rounded-[4rem] border-2 border-dashed transition-all duration-500 flex flex-col lg:flex-row items-center justify-between gap-10 shadow-sm relative overflow-hidden ${
          isDragging ? 'border-indigo-600 bg-indigo-50/50 scale-[1.01] shadow-2xl shadow-indigo-100' : 'border-slate-200'
        }`}
      >
        <div className="flex-1 text-center lg:text-left z-10">
          <div className="flex items-center justify-center lg:justify-start space-x-4 mb-4">
            <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-xl rotate-3">
              <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h14a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
              </svg>
            </div>
            <h2 className="text-4xl font-black text-slate-900 tracking-tight">Media Center</h2>
          </div>
          <p className="text-slate-500 font-medium text-xl max-w-xl">
            Centralized hub for all store graphics, high-res displays, and AI-generated video promos.
          </p>
        </div>
        
        <div className="flex flex-wrap items-center justify-center gap-4 shrink-0 z-10">
          <button 
            onClick={() => setShowGenModal(true)}
            className="group relative px-8 py-5 bg-white text-indigo-600 border-2 border-indigo-600 rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-xl hover:bg-indigo-600 hover:text-white transition-all active:scale-95 overflow-hidden"
          >
            <span className="relative z-10 flex items-center space-x-3">
              <svg className="w-5 h-5 group-hover:animate-pulse" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
              </svg>
              <span>AI Gen Design</span>
            </span>
          </button>
          <button 
            onClick={() => fileInputRef.current?.click()}
            className="px-12 py-5 bg-indigo-600 text-white rounded-[2rem] font-black text-xs uppercase tracking-widest shadow-2xl shadow-indigo-200 hover:bg-indigo-700 hover:-translate-y-1 transition-all active:scale-95 flex items-center space-x-3"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" />
            </svg>
            <span>Import Assets</span>
          </button>
          <input type="file" ref={fileInputRef} onChange={handleFileUpload} className="hidden" multiple accept="image/*,video/*" />
        </div>
      </div>

      {/* Persistent AI Generation Status */}
      {isGenerating && (
        <div className="bg-indigo-900/90 backdrop-blur-md p-10 rounded-[3rem] shadow-2xl animate-in slide-in-from-top-4 duration-700 text-white border border-indigo-400/30">
          <div className="flex items-center space-x-6">
            <div className="w-16 h-16 border-8 border-white/10 border-t-white rounded-full animate-spin"></div>
            <div>
              <h3 className="text-2xl font-black uppercase tracking-tight mb-1">Synthesizing Creative...</h3>
              <p className="text-indigo-200 font-medium">Gemini is rendering your custom promotional visual.</p>
            </div>
          </div>
          <div className="h-3 bg-white/10 rounded-full overflow-hidden mt-8 shadow-inner">
            <div className="h-full bg-gradient-to-r from-indigo-400 to-white w-full animate-pulse"></div>
          </div>
        </div>
      )}

      {/* Individual File Progress Tracking */}
      {pendingUploads.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {pendingUploads.map(upload => (
            <div key={upload.id} className="bg-white p-8 rounded-[3rem] border border-indigo-100 shadow-2xl animate-in zoom-in-95 duration-500 group relative">
              <div className="flex items-center justify-between mb-5">
                <div className="flex items-center space-x-4 overflow-hidden">
                   <div className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 ${upload.type === 'video' ? 'bg-rose-50 text-rose-500' : 'bg-blue-50 text-blue-500'}`}>
                      {upload.type === 'video' ? (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z"/></svg>
                      ) : (
                        <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h14a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                      )}
                   </div>
                   <div className="truncate">
                      <p className="text-base font-black text-slate-900 truncate tracking-tight">{upload.name}</p>
                      <div className="flex items-center space-x-2">
                        <span className={`w-1.5 h-1.5 rounded-full animate-ping ${upload.status === 'uploading' ? 'bg-blue-500' : 'bg-indigo-600'}`}></span>
                        <p className="text-[10px] font-black text-indigo-600 uppercase tracking-[0.2em]">
                          {getStatusLabel(upload)}
                        </p>
                      </div>
                   </div>
                </div>
                <div className="text-right shrink-0">
                   <span className="text-lg font-black text-indigo-600">{upload.progress}%</span>
                </div>
              </div>
              <div className="h-4 bg-slate-50 rounded-full overflow-hidden shadow-inner p-1">
                <div 
                  className={`h-full transition-all duration-700 rounded-full shadow-[0_0_10px_rgba(79,70,229,0.4)] ${
                    upload.status === 'uploading' ? 'bg-blue-500' : 'bg-gradient-to-r from-indigo-600 to-indigo-400'
                  }`} 
                  style={{ width: `${upload.progress}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Asset Browsing Filters */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-6 px-4">
        <div className="flex space-x-2 bg-white/60 backdrop-blur-2xl p-2 rounded-[2rem] border border-slate-200 shadow-sm w-full sm:w-fit">
          {(['all', 'image', 'video'] as const).map(t => (
            <button
              key={t}
              onClick={() => setFilter(t)}
              className={`flex-1 sm:flex-none px-10 py-3 rounded-[1.5rem] text-xs font-black uppercase tracking-widest transition-all ${
                filter === t ? 'bg-indigo-600 text-white shadow-xl' : 'text-slate-500 hover:text-slate-900 hover:bg-white'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="flex items-center space-x-3">
          <span className="w-10 h-0.5 bg-slate-200 rounded-full"></span>
          <p className="text-xs font-black text-slate-400 uppercase tracking-[0.3em]">
            {filteredPromos.length} Visual Assets
          </p>
        </div>
      </div>

      {/* Masonry Content Grid */}
      {filteredPromos.length === 0 ? (
        <div className="bg-white p-40 rounded-[5rem] border-2 border-slate-100 flex flex-col items-center justify-center text-center shadow-inner">
           <div className="w-32 h-32 bg-slate-50 rounded-[3rem] flex items-center justify-center mb-8 text-slate-200 rotate-12 transition-transform hover:rotate-0">
             <svg className="w-16 h-16" fill="none" stroke="currentColor" viewBox="0 0 24 24">
               <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h14a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
             </svg>
           </div>
           <h3 className="text-3xl font-black text-slate-900 mb-3 tracking-tight">The Gallery Awaits</h3>
           <p className="text-slate-400 max-w-sm font-medium text-lg mb-10 leading-relaxed">Your media vault is currently empty. Start by importing assets or use our AI Designer for fresh content.</p>
           <button 
             onClick={() => setShowGenModal(true)}
             className="px-10 py-4 bg-indigo-50 text-indigo-600 rounded-full font-black uppercase text-xs tracking-widest hover:bg-indigo-100 transition-all border border-indigo-100"
           >
             Trigger AI Asset Creation
           </button>
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 xl:columns-4 gap-8 space-y-8 px-2">
          {filteredPromos.map(promo => (
            <div 
              key={promo.id} 
              className="break-inside-avoid group bg-white rounded-[3rem] border border-slate-200 overflow-hidden shadow-sm hover:shadow-2xl transition-all duration-700 hover:-translate-y-3 animate-in fade-in zoom-in-95"
            >
              <div className="relative overflow-hidden bg-slate-100 min-h-[160px]">
                {promo.type === 'image' ? (
                  <img src={promo.url} className="w-full h-auto block transition-transform duration-[2s] group-hover:scale-105" alt={promo.title} />
                ) : (
                  <video src={promo.url} className="w-full h-auto block" muted loop onMouseOver={e => e.currentTarget.play()} onMouseOut={e => e.currentTarget.pause()} />
                )}
                
                {/* Visual Action Overlay */}
                <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-all duration-500 flex flex-col items-center justify-center space-y-6 backdrop-blur-md">
                   <div className="flex items-center space-x-4">
                     <button 
                       onClick={() => setPreviewItem(promo)} 
                       className="w-16 h-16 bg-white text-slate-900 rounded-[2rem] hover:bg-indigo-50 shadow-2xl hover:scale-110 active:scale-90 transition-all flex items-center justify-center"
                     >
                       <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/>
                       </svg>
                     </button>
                     <button 
                       onClick={() => setPromos(prev => prev.filter(p => p.id !== promo.id))} 
                       className="w-16 h-16 bg-rose-500 text-white rounded-[2rem] hover:bg-rose-600 shadow-2xl hover:scale-110 active:scale-90 transition-all flex items-center justify-center"
                     >
                       <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/>
                       </svg>
                     </button>
                   </div>
                   <div className="px-6 py-2 bg-white/10 rounded-full border border-white/20">
                      <p className="text-white text-[9px] font-black uppercase tracking-[0.4em]">Asset Management</p>
                   </div>
                </div>

                {/* Information Badges */}
                <div className="absolute top-6 left-6 flex flex-col space-y-3 pointer-events-none">
                  <div className="px-4 py-2 bg-white/90 backdrop-blur-xl rounded-2xl shadow-xl border border-white/50 flex items-center space-x-2">
                    <div className={`w-2 h-2 rounded-full ${promo.type === 'image' ? 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.5)]' : 'bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.5)]'}`}></div>
                    <span className="text-[10px] font-black text-slate-900 uppercase tracking-widest">{promo.type}</span>
                  </div>
                  {promo.id.startsWith('ai-') && (
                    <div className="px-4 py-2 bg-indigo-600 text-white rounded-2xl shadow-xl font-black text-[10px] uppercase tracking-widest flex items-center space-x-2">
                      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                      <span>AI GEN</span>
                    </div>
                  )}
                </div>
              </div>
              
              <div className="p-8 bg-white border-t border-slate-50">
                <h4 className="text-xl font-black text-slate-900 truncate mb-1 leading-tight tracking-tight">{promo.title}</h4>
                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center space-x-2 text-slate-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-[11px] font-bold uppercase tracking-widest">{new Date(promo.createdAt).toLocaleDateString()}</span>
                  </div>
                  <button className="w-10 h-10 bg-slate-50 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 rounded-xl transition-all flex items-center justify-center">
                     <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.368 2.684 3 3 0 00-5.368-2.684z" />
                     </svg>
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Modern AI Designer Modal */}
      {showGenModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-6">
           <div className="absolute inset-0 bg-slate-950/90 backdrop-blur-2xl animate-in fade-in duration-500" onClick={() => setShowGenModal(false)}></div>
           <div className="relative bg-white w-full max-w-2xl rounded-[4rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-500 border border-white/20">
              <div className="p-12 pb-8 border-b border-slate-50 relative overflow-hidden">
                 <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-50 rounded-full -mr-32 -mt-32 opacity-50 blur-3xl"></div>
                 <div className="w-20 h-20 bg-indigo-600 text-white rounded-[2rem] flex items-center justify-center mb-8 shadow-2xl shadow-indigo-200 rotate-6">
                    <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M13 10V3L4 14h7v7l9-11h-7z" />
                    </svg>
                 </div>
                 <h3 className="text-4xl font-black text-slate-900 mb-3 tracking-tighter">AI Visual Synthesizer</h3>
                 <p className="text-xl text-slate-500 font-medium leading-relaxed">Describe a promotional concept, and SaleOS will design a unique visual asset for your store inventory or marketing displays.</p>
              </div>
              <div className="p-12 space-y-10">
                 <div className="space-y-4">
                   <div className="flex justify-between items-center ml-1">
                     <label className="text-xs font-black text-slate-400 uppercase tracking-[0.3em]">Design Concept</label>
                     <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-3 py-1 rounded-full">Gemini 2.5 Flash</span>
                   </div>
                   <textarea 
                     autoFocus
                     className="w-full h-48 p-8 bg-slate-50 border-2 border-slate-100 rounded-[3rem] outline-none focus:border-indigo-600 focus:ring-8 focus:ring-indigo-50 transition-all text-lg font-medium resize-none shadow-inner leading-relaxed"
                     placeholder="e.g. 'Artisanal coffee being poured into a ceramic mug, warm ambient lighting, steam rising, high-end cafe aesthetic'..."
                     value={genPrompt}
                     onChange={(e) => setGenPrompt(e.target.value)}
                   />
                 </div>
                 <div className="grid grid-cols-2 gap-6">
                    <button 
                      onClick={() => setShowGenModal(false)} 
                      className="py-6 bg-slate-100 text-slate-600 rounded-full font-black text-xs uppercase tracking-widest hover:bg-slate-200 transition-all active:scale-95"
                    >
                      Dismiss
                    </button>
                    <button 
                      onClick={generateAIPromo} 
                      disabled={!genPrompt.trim()} 
                      className="py-6 bg-indigo-600 text-white rounded-full font-black text-xs uppercase tracking-widest shadow-2xl shadow-indigo-100 hover:bg-indigo-700 disabled:opacity-50 transition-all active:scale-95 flex items-center justify-center space-x-3"
                    >
                      <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                      <span>Generate Asset</span>
                    </button>
                 </div>
              </div>
           </div>
        </div>
      )}

      {/* Cinematic Fullscreen Preview */}
      {previewItem && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/98 backdrop-blur-3xl p-6 md:p-20 animate-in fade-in duration-500">
           <div className="absolute top-10 right-10 flex items-center space-x-6">
              <button 
                onClick={() => setPromos(prev => prev.filter(p => p.id !== previewItem.id))}
                className="w-16 h-16 bg-rose-500 text-white rounded-[2rem] hover:bg-rose-600 transition-all active:scale-90 shadow-2xl flex items-center justify-center"
                title="Purge Asset"
              >
                 <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>
              </button>
              <button onClick={() => setPreviewItem(null)} className="w-16 h-16 bg-white/10 text-white hover:bg-white/20 rounded-[2rem] transition-all active:scale-90 shadow-2xl backdrop-blur-md flex items-center justify-center">
                 <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
           </div>
           
           <div className="w-full h-full max-w-7xl flex flex-col items-center justify-center">
              <div className="w-full max-h-[75vh] rounded-[5rem] overflow-hidden shadow-[0_0_120px_rgba(79,70,229,0.3)] border border-white/10 bg-black flex items-center justify-center animate-in zoom-in-90 duration-700">
                 {previewItem.type === 'image' ? (
                   <img src={previewItem.url} className="max-w-full max-h-full object-contain" alt={previewItem.title} />
                 ) : (
                   <video src={previewItem.url} controls autoPlay className="max-w-full max-h-full" />
                 )}
              </div>
              
              <div className="mt-16 text-center space-y-4 animate-in slide-in-from-bottom-12 duration-1000 delay-200">
                <p className="text-indigo-400 font-black uppercase tracking-[0.6em] text-xs">Asset Insight Detail</p>
                <h3 className="text-6xl font-black text-white tracking-tighter leading-none">{previewItem.title}</h3>
                <div className="flex items-center justify-center space-x-10 pt-4">
                  <div className="flex flex-col items-center">
                    <span className="text-slate-500 font-black text-[9px] uppercase tracking-[0.3em] mb-1">Generated On</span>
                    <span className="text-slate-200 font-bold uppercase tracking-widest text-sm">{new Date(previewItem.createdAt).toLocaleDateString()}</span>
                  </div>
                  <div className="w-px h-8 bg-slate-800"></div>
                  <div className="flex flex-col items-center">
                    <span className="text-slate-500 font-black text-[9px] uppercase tracking-[0.3em] mb-1">Media Format</span>
                    <span className="text-slate-200 font-bold uppercase tracking-widest text-sm">{previewItem.type}</span>
                  </div>
                </div>
              </div>
           </div>
        </div>
      )}
    </div>
  );
};

export default MediaCenterView;
