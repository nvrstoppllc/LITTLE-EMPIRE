
import React, { useState, useCallback, useEffect } from 'react';
import { 
  NumberStyle, 
  MaterialType,
  UniformConfig, 
  GeneratedImage, 
  ViewType,
  AspectRatio
} from './types';
import { generateUniformImage } from './geminiService';

const Header = () => (
  <header className="py-6 border-b border-gray-200 glass-panel sticky top-0 z-50">
    <div className="max-w-7xl mx-auto px-4 flex justify-between items-center">
      <div className="flex items-center gap-2">
        <div className="bg-orange-600 w-10 h-10 rounded-lg flex items-center justify-center shadow-lg">
          <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 10V3L4 14h7v7l9-11h-7z" />
          </svg>
        </div>
        <div>
          <h1 className="text-xl font-black tracking-tighter text-gray-900 leading-none">LITTLE EMPIRE</h1>
          <p className="text-[10px] text-orange-600 font-bold uppercase tracking-widest mt-1">Product Viz Engine • 16K Factory Grade</p>
        </div>
      </div>
      <div className="text-xs uppercase tracking-widest text-gray-400 font-semibold hidden md:block">
        Professional Sports Visualization
      </div>
    </div>
  </header>
);

const ViewLabel = ({ label }: { label: string }) => (
  <span className="absolute bottom-4 left-4 bg-black/70 backdrop-blur text-white text-[9px] px-3 py-1 rounded-full uppercase tracking-widest font-bold">
    {label}
  </span>
);

export default function App() {
  const [mockup, setMockup] = useState<string | null>(null);
  const [config, setConfig] = useState<UniformConfig>({
    playerName: '',
    jerseyNumber: '',
    numberStyle: NumberStyle.TACKLE_TWILL,
    material: MaterialType.COOLMESH,
    primaryColor: '',
    secondaryColor: '',
    accentColor: '',
    aspectRatio: '1:1'
  });
  const [isGenerating, setIsGenerating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [progress, setProgress] = useState(0);
  const [images, setImages] = useState<GeneratedImage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [showKeyDialog, setShowKeyDialog] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      // @ts-ignore
      const hasKey = await window.aistudio?.hasSelectedApiKey();
      if (!hasKey) {
        setShowKeyDialog(true);
      }
    };
    checkKey();
  }, []);

  useEffect(() => {
    if (statusMessage) {
      const timer = setTimeout(() => setStatusMessage(null), 3000);
      return () => clearTimeout(timer);
    }
  }, [statusMessage]);

  const handleKeySelection = async () => {
    // @ts-ignore
    await window.aistudio?.openSelectKey();
    setShowKeyDialog(false);
  };

  const processFile = (file: File) => {
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onloadend = () => setMockup(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) processFile(file);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) processFile(file);
  };

  const saveConfiguration = () => {
    try {
      localStorage.setItem('little_empire_config', JSON.stringify(config));
      setStatusMessage("Config saved!");
    } catch (err) {
      setError("Failed to save config.");
    }
  };

  const loadConfiguration = () => {
    try {
      const saved = localStorage.getItem('little_empire_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        setConfig(parsed);
        setStatusMessage("Config loaded!");
      } else {
        setStatusMessage("No saved configs");
      }
    } catch (err) {
      setError("Failed to load config.");
    }
  };

  const startGeneration = async () => {
    if (!mockup) return;
    setIsGenerating(true);
    setProgress(0);
    setError(null);
    setImages([]);
    
    const views: ViewType[] = ['FRONT', 'BACK', 'LEFT_SIDE', 'RIGHT_SIDE'];
    const labels = ['Front View', 'Back View', 'Left Side', 'Right Side'];
    const results: GeneratedImage[] = [];

    try {
      for (let i = 0; i < views.length; i++) {
        const url = await generateUniformImage(mockup, config, views[i]);
        const newImg = { id: `img-${i}`, url, label: labels[i] };
        results.push(newImg);
        setImages([...results]);
        setProgress(((i + 1) / views.length) * 100);
      }
    } catch (err: any) {
      if (err.message === "API_KEY_RESET_REQUIRED") {
        setShowKeyDialog(true);
      } else {
        setError("Generation failed. Please check design parameters.");
      }
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  };

  const aspectRatios: AspectRatio[] = ['1:1', '3:4', '4:3', '9:16', '16:9'];
  const materials = [
    { id: MaterialType.COOLMESH, label: 'CoolMesh', desc: 'Perforated' },
    { id: MaterialType.SPANDEX, label: 'Spandex', desc: 'Sleek' },
    { id: MaterialType.DRYFIT, label: 'DryFit', desc: 'Matte' }
  ];

  const getAspectRatioClass = (ratio: AspectRatio) => {
    switch (ratio) {
      case '1:1': return 'aspect-square';
      case '3:4': return 'aspect-[3/4]';
      case '4:3': return 'aspect-[4/3]';
      case '9:16': return 'aspect-[9/16]';
      case '16:9': return 'aspect-video';
      default: return 'aspect-square';
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex flex-col">
      <Header />

      <main className="flex-grow max-w-7xl mx-auto w-full px-4 py-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        <div className="lg:col-span-4 space-y-6">
          <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest">1. DESIGN SOURCE</h2>
              {mockup && (
                <button 
                  onClick={() => setMockup(null)} 
                  className="text-[10px] font-bold text-red-500 uppercase tracking-tight hover:underline transition-all"
                >
                  Reset
                </button>
              )}
            </div>
            <div className="relative">
              <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" id="mockup-upload" />
              <label 
                htmlFor="mockup-upload" 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`flex flex-col items-center justify-center border-2 border-dashed rounded-xl p-4 cursor-pointer transition-all ${
                  isDragging 
                    ? 'border-orange-600 bg-orange-50 scale-[1.02] shadow-lg' 
                    : mockup 
                      ? 'border-orange-500 bg-orange-50' 
                      : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                {mockup ? (
                  <div className="relative w-full">
                    <img src={mockup} alt="Mockup" className="w-full h-auto max-h-48 object-contain rounded-lg shadow-sm" />
                    {isDragging && (
                       <div className="absolute inset-0 bg-orange-600/20 backdrop-blur-[2px] rounded-lg flex items-center justify-center">
                          <span className="text-orange-700 font-black text-xs uppercase tracking-widest">Drop to Replace</span>
                       </div>
                    )}
                  </div>
                ) : (
                  <div className={`py-8 text-center transition-colors ${isDragging ? 'text-orange-600' : 'text-gray-400'}`}>
                    <svg className={`w-8 h-8 mx-auto mb-2 transition-transform duration-300 ${isDragging ? 'scale-125 opacity-100' : 'opacity-30'}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                    </svg>
                    <span className="text-xs font-black uppercase tracking-widest">
                      {isDragging ? 'Release to Upload' : 'Upload Template'}
                    </span>
                  </div>
                )}
              </label>
            </div>
          </section>

          <section className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 space-y-5">
            <div className="flex justify-between items-center">
              <h2 className="text-sm font-black text-gray-400 uppercase tracking-widest">2. SPECIFICATIONS</h2>
              <div className="flex gap-2">
                <button onClick={saveConfiguration} title="Save Config" className="p-1.5 rounded-lg bg-gray-50 border border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-orange-600 transition-all">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" /></svg>
                </button>
                <button onClick={loadConfiguration} title="Load Config" className="p-1.5 rounded-lg bg-gray-50 border border-gray-200 text-gray-500 hover:bg-gray-100 hover:text-orange-600 transition-all">
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-8l-4-4m0 0l-4 4m4-4v12" /></svg>
                </button>
              </div>
            </div>
            
            {statusMessage && (
              <div className="text-[10px] font-black text-center py-1.5 bg-orange-50 text-orange-600 rounded-lg uppercase tracking-widest animate-fade-in">
                {statusMessage}
              </div>
            )}

            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div className="col-span-1">
                  <label className="block text-[8px] font-black text-gray-500 uppercase mb-1">Primary (Body)</label>
                  <input type="color" value={config.primaryColor || '#000000'} onChange={e => setConfig({...config, primaryColor: e.target.value})} className="w-full h-10 bg-transparent rounded cursor-pointer" />
                </div>
                <div className="col-span-1">
                  <label className="block text-[8px] font-black text-gray-500 uppercase mb-1">Secondary (Panel)</label>
                  <input type="color" value={config.secondaryColor || '#666666'} onChange={e => setConfig({...config, secondaryColor: e.target.value})} className="w-full h-10 bg-transparent rounded cursor-pointer" />
                </div>
                <div className="col-span-1">
                  <label className="block text-[8px] font-black text-gray-500 uppercase mb-1">Accent (Trim)</label>
                  <input type="color" value={config.accentColor || '#ffffff'} onChange={e => setConfig({...config, accentColor: e.target.value})} className="w-full h-10 bg-transparent rounded cursor-pointer" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[9px] font-black text-gray-500 uppercase mb-1">Player Name</label>
                  <input type="text" value={config.playerName} onChange={e => setConfig({...config, playerName: e.target.value})} className="w-full bg-gray-50 border-gray-200 border rounded-lg px-3 py-2 text-xs font-bold focus:ring-1 focus:ring-orange-500 outline-none" placeholder="NAME" />
                </div>
                <div>
                  <label className="block text-[9px] font-black text-gray-500 uppercase mb-1">Jersey #</label>
                  <input type="text" value={config.jerseyNumber} onChange={e => setConfig({...config, jerseyNumber: e.target.value})} className="w-full bg-gray-50 border-gray-200 border rounded-lg px-3 py-2 text-xs font-bold focus:ring-1 focus:ring-orange-500 outline-none" placeholder="00" />
                </div>
              </div>

              <div className="space-y-3">
                 <label className="block text-[10px] font-black text-gray-500 uppercase">Fabric Selection</label>
                 <div className="grid grid-cols-3 gap-2">
                   {materials.map(mat => (
                     <button key={mat.id} onClick={() => setConfig({...config, material: mat.id})} className={`flex flex-col items-center py-2 px-1 rounded-xl border transition-all ${config.material === mat.id ? 'bg-orange-600 text-white border-orange-600 shadow-md scale-105' : 'bg-gray-50 text-gray-500 border-gray-200 hover:border-gray-300'}`}>
                       <span className="text-[10px] font-black uppercase tracking-tighter">{mat.label}</span>
                       <span className={`text-[8px] font-bold opacity-60 uppercase ${config.material === mat.id ? 'text-white' : 'text-gray-400'}`}>{mat.desc}</span>
                     </button>
                   ))}
                 </div>
              </div>

              <div className="space-y-3">
                 <label className="block text-[10px] font-black text-gray-500 uppercase">Application</label>
                 <div className="grid grid-cols-2 gap-2">
                   <button onClick={() => setConfig({...config, numberStyle: NumberStyle.TACKLE_TWILL})} className={`py-2 px-2 text-[10px] font-black rounded-lg border transition-all ${config.numberStyle === NumberStyle.TACKLE_TWILL ? 'bg-orange-600 text-white border-orange-600' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>Tackle Twill</button>
                   <button onClick={() => setConfig({...config, numberStyle: NumberStyle.PRINTED})} className={`py-2 px-2 text-[10px] font-black rounded-lg border transition-all ${config.numberStyle === NumberStyle.PRINTED ? 'bg-orange-600 text-white border-orange-600' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>Sublimated</button>
                 </div>
              </div>

              <div className="space-y-3">
                 <label className="block text-[10px] font-black text-gray-500 uppercase">Aspect Ratio</label>
                 <div className="grid grid-cols-5 gap-1">
                   {aspectRatios.map(ratio => (
                     <button key={ratio} onClick={() => setConfig({...config, aspectRatio: ratio})} className={`py-2 text-[10px] font-black rounded-lg border transition-all ${config.aspectRatio === ratio ? 'bg-orange-600 text-white border-orange-600' : 'bg-gray-50 text-gray-400 border-gray-200'}`}>{ratio}</button>
                   ))}
                 </div>
              </div>
            </div>
          </section>

          <button
            onClick={startGeneration}
            disabled={!mockup || isGenerating}
            className={`w-full py-4 rounded-2xl font-black text-sm tracking-widest flex items-center justify-center gap-3 shadow-xl transition-all active:scale-95 ${
              !mockup || isGenerating ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-orange-600 hover:bg-orange-700 text-white'
            }`}
          >
            {isGenerating ? "SHOOTING..." : "GENERATE PHOTOSHOOT"}
          </button>
          
          {isGenerating && (
            <div className="w-full bg-gray-200 h-2 rounded-full overflow-hidden">
              <div className="bg-orange-600 h-full transition-all duration-500" style={{ width: `${progress}%` }} />
            </div>
          )}
          {error && <p className="text-red-500 text-[10px] font-black text-center uppercase tracking-widest">{error}</p>}
        </div>

        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 min-h-[700px]">
            {images.length === 0 && !isGenerating ? (
              <div className="h-full min-h-[600px] flex flex-col items-center justify-center opacity-30">
                <svg className="w-24 h-24 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812-1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" /><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" /></svg>
                <p className="text-xs font-black uppercase tracking-widest">LITTLE EMPIRE STUDIO</p>
                <span className="text-[10px] font-bold text-gray-400 mt-2 uppercase tracking-tight">Factory-grade visualization pending</span>
              </div>
            ) : (
              <div className={`grid grid-cols-1 ${config.aspectRatio.includes('16') ? 'md:grid-cols-1' : 'md:grid-cols-2'} gap-6`}>
                {images.map(img => (
                  <div key={img.id} className="bg-gray-50 rounded-2xl p-4 border border-gray-200 flex flex-col items-center">
                    <div className={`relative group w-full ${getAspectRatioClass(config.aspectRatio)} bg-white rounded-xl overflow-hidden mb-4 shadow-sm border border-gray-100`}>
                        <img src={img.url} alt={img.label} className="w-full h-full object-cover cursor-zoom-in" onClick={() => window.open(img.url, '_blank')} />
                        <ViewLabel label={img.label} />
                    </div>
                    <a 
                        href={img.url} 
                        download={`shoot-${img.label.toLowerCase().replace(/[^a-z0-9]/g, '-')}.png`}
                        className="w-full bg-gray-900 text-white font-black py-3 rounded-xl text-[10px] tracking-widest uppercase flex items-center justify-center gap-2 hover:bg-black transition-all shadow-lg"
                    >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
                        DOWNLOAD 16K
                    </a>
                  </div>
                ))}
                {isGenerating && Array.from({ length: 4 - images.length }).map((_, i) => (
                  <div key={i} className={`w-full ${getAspectRatioClass(config.aspectRatio)} bg-gray-50 rounded-2xl animate-pulse border-2 border-dashed border-gray-200 flex flex-col items-center justify-center`}>
                    <div className="w-10 h-10 border-4 border-orange-600/20 border-t-orange-600 rounded-full animate-spin mb-4" />
                    <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest">Processing {['Front','Back','Left','Right'][images.length + i]} View...</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>

      {showKeyDialog && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-sm w-full p-8 text-center space-y-6 shadow-2xl">
            <h2 className="text-2xl font-black text-gray-900">STUDIO AUTH</h2>
            <p className="text-xs text-gray-500 font-bold uppercase tracking-widest">Authorized Little Empire API Key Required</p>
            <button onClick={handleKeySelection} className="w-full bg-orange-600 text-white font-black py-4 rounded-xl shadow-xl hover:bg-orange-700 transition-colors">AUTHENTICATE</button>
          </div>
        </div>
      )}
    </div>
  );
}
