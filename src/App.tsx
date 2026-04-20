/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  BarChart3, 
  Camera, 
  Cpu, 
  Eye, 
  LayoutDashboard, 
  MapPin, 
  Moon, 
  Settings, 
  ShieldAlert, 
  Upload, 
  Zap,
  Radio,
  Car,
  Bike,
  Bus,
  Truck,
  Siren,
  Maximize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  AreaChart,
  Area,
  Cell
} from 'recharts';

import { 
  TrafficAnalysis, 
  OperationMode, 
  LocationConfig, 
  LaneData 
} from './types';
import { LOCATIONS, VEHICLE_COLORS } from './constants';
import { analyzeTrafficImage } from './services/gemini';

const VEHICLE_ICONS: Record<string, React.ElementType> = {
  car: Car,
  bike: Bike,
  bus: Bus,
  truck: Truck,
  ambulance: Siren,
};

export default function App() {
  const [selectedLocation, setSelectedLocation] = useState<LocationConfig>(LOCATIONS[0]);
  const [mode, setMode] = useState<OperationMode>('AUTO');
  const [trafficData, setTrafficData] = useState<TrafficAnalysis | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [manualGreenLane, setManualGreenLane] = useState<number | null>(null);
  const [imageSrc, setImageSrc] = useState<string>(LOCATIONS[0].baseImage);
  const [viewType, setViewType] = useState<'LIVE' | 'SIMULATION'>('SIMULATION');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Initialize with location data
  useEffect(() => {
    setImageSrc(selectedLocation.baseImage);
    setTrafficData(null);
  }, [selectedLocation]);

  // Analyze the current image
  const handleAnalyze = async (src: string) => {
    setIsAnalyzing(true);
    try {
      let base64 = src;
      if (src.startsWith('http')) {
        const response = await fetch(src);
        const blob = await response.blob();
        base64 = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onloadend = () => resolve(reader.result as string);
          reader.readAsDataURL(blob);
        });
      }
      
      const cleanBase64 = base64.split(',')[1];
      const mimeType = base64.split(';')[0].split(':')[1];
      
      const result = await analyzeTrafficImage(cleanBase64, mimeType);
      
      if (result.emergencyDetected && mode !== 'EMERGENCY') {
        setMode('EMERGENCY');
      } else if (!result.emergencyDetected && mode === 'EMERGENCY') {
        setMode('AUTO');
      }

      setTrafficData(result);
    } catch (error) {
      console.error('Analysis failed:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const processedLanes = useMemo(() => {
    if (!trafficData) return [];
    let updatedLanes = [...trafficData.lanes];
    if (mode === 'EMERGENCY') {
      updatedLanes = updatedLanes.map(lane => ({ ...lane, status: lane.hasEmergency ? 'GREEN' : 'RED' }));
    } else if (mode === 'MANUAL' && manualGreenLane !== null) {
      updatedLanes = updatedLanes.map(lane => ({ ...lane, status: lane.id === manualGreenLane ? 'GREEN' : 'RED' }));
    } else {
      const maxCount = Math.max(...updatedLanes.map(l => l.count));
      updatedLanes = updatedLanes.map(lane => ({ ...lane, status: lane.count === maxCount ? 'GREEN' : 'RED' }));
    }
    return updatedLanes;
  }, [trafficData, mode, manualGreenLane]);

  useEffect(() => {
    if (!canvasRef.current || !trafficData) return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new Image();
    img.crossOrigin = "Anonymous";
    img.src = imageSrc;
    img.onload = () => {
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);
      const laneCount = trafficData.lanes.length;
      ctx.setLineDash([10, 10]);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.6)';
      ctx.lineWidth = 4;
      for (let i = 1; i < laneCount; i++) {
        const x = (img.width / laneCount) * i;
        ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, img.height); ctx.stroke();
      }
      ctx.setLineDash([]);
      trafficData.vehicles.forEach(vehicle => {
        const { ymin, xmin, ymax, xmax } = vehicle.box;
        const x = (xmin / 1000) * img.width;
        const y = (ymin / 1000) * img.height;
        const w = ((xmax - xmin) / 1000) * img.width;
        const h = ((ymax - ymin) / 1000) * img.height;
        ctx.strokeStyle = VEHICLE_COLORS[vehicle.type];
        ctx.lineWidth = 3;
        ctx.strokeRect(x, y, w, h);
      });
      processedLanes.forEach((lane, idx) => {
        const laneWidth = img.width / laneCount;
        const centerX = (idx * laneWidth) + (laneWidth / 2);
        ctx.beginPath(); ctx.arc(centerX, 60, 30, 0, Math.PI * 2);
        ctx.fillStyle = lane.status === 'GREEN' ? '#22c55e' : '#ef4444';
        ctx.fill();
        if (lane.hasEmergency) {
          ctx.fillStyle = '#ef4444'; ctx.font = 'bold 40px sans-serif'; ctx.textAlign = 'center';
          ctx.fillText('🚑 ALERT', centerX, 130);
        }
      });
    };
  }, [imageSrc, trafficData, processedLanes]);

  const onFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        const src = event.target?.result as string;
        setImageSrc(src);
        handleAnalyze(src);
        setViewType('LIVE');
      };
      reader.readAsDataURL(file);
    }
  };

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        videoRef.current.play();
        setViewType('LIVE');
      }
    } catch (err) { console.error('Camera error:', err); }
  };

  return (
    <div className="grid grid-cols-[240px_1fr_320px] h-screen bg-dash-bg text-slate-800 font-sans overflow-hidden">
      {/* Sidebar - Control Hub */}
      <aside className="bg-panel-bg border-r border-panel-border flex flex-col shadow-sm">
        <div className="p-6 border-b border-panel-border">
          <div className="flex items-center gap-2 mb-1">
            <div className="p-1.5 bg-blue-600 rounded-lg shadow-sm">
              <Zap className="w-4 h-4 text-white" />
            </div>
            <h1 className="text-lg font-extrabold tracking-tighter text-slate-900 leading-none">BHOPAL<br/><span className="text-blue-600 font-normal">TRAFFIC AI</span></h1>
          </div>
          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-2">Centralized Admin</p>
        </div>

        <nav className="flex-1 overflow-y-auto px-4 py-6 space-y-8">
          {/* Operation Modes */}
          <section>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-2">Operation Mode</h3>
            <div className="space-y-2">
              {[
                { id: 'AUTO', icon: Cpu, label: 'Auto AI', color: 'accent-green' },
                { id: 'MANUAL', icon: Radio, label: 'Manual Control', color: 'slate-400' },
                { id: 'EMERGENCY', icon: ShieldAlert, label: 'Emergency Priority', color: 'accent-red' },
                { id: 'NIGHT', icon: Moon, label: 'Night Protocol', color: 'accent-blue' }
              ].map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id as OperationMode)}
                  className={`w-full flex items-center justify-between p-3 rounded-xl transition-all border text-left group ${
                    mode === m.id 
                    ? `bg-panel-bg border-blue-200 shadow-sm ring-1 ring-blue-100` 
                    : 'bg-transparent border-transparent hover:bg-slate-50 text-slate-500'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <m.icon className={`w-4 h-4 ${mode === m.id ? 'text-blue-600' : 'text-slate-400'}`} />
                    <span className={`text-xs font-semibold ${mode === m.id ? 'text-slate-900' : ''}`}>{m.label}</span>
                  </div>
                  {mode === m.id && <div className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-pulse" />}
                </button>
              ))}
            </div>
          </section>

          {/* View Toggle */}
          <section>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-2">System View</h3>
            <div className="grid grid-cols-2 gap-2 p-1 bg-slate-100 rounded-lg">
              {(['SIMULATION', 'LIVE'] as const).map(v => (
                <button
                  key={v}
                  onClick={() => setViewType(v)}
                  className={`py-1.5 text-[10px] font-bold rounded-md transition-all ${
                    viewType === v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </section>

          {/* Location List Map-like */}
          <section>
             <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4 px-2">Active Zones</h3>
             <div className="space-y-1">
               {LOCATIONS.map((loc) => (
                 <button
                   key={loc.id}
                   onClick={() => setSelectedLocation(loc)}
                   className={`w-full text-left px-3 py-2.5 rounded-lg transition-all text-xs flex items-center justify-between group ${
                     selectedLocation.id === loc.id 
                     ? 'bg-blue-50 text-blue-700 font-bold' 
                     : 'text-slate-500 hover:bg-slate-50'
                   }`}
                 >
                   <div className="flex items-center gap-2">
                     <MapPin className={`w-3.5 h-3.5 ${selectedLocation.id === loc.id ? 'text-blue-600' : 'text-slate-300'}`} />
                     <span>{loc.name}</span>
                   </div>
                   {loc.type === 'HIGH' && (
                     <span className="text-[8px] bg-red-100 text-red-600 px-1.5 py-0.5 rounded-full font-black">HIGH</span>
                   )}
                 </button>
               ))}
             </div>
          </section>
        </nav>

        <div className="p-4 bg-slate-50 border-t border-panel-border">
          <div className="text-[9px] text-slate-400 text-center font-mono italic">"Ensure fair rotation of signals"</div>
        </div>
      </aside>

      {/* Main Viewport */}
      <main className="flex flex-col relative overflow-hidden bg-white/50">
        <header className="h-16 border-b border-panel-border flex items-center justify-between px-8 bg-white/80 backdrop-blur-md z-10">
           <div>
             <h2 className="text-xl font-bold text-slate-900 tracking-tight">{selectedLocation.name}</h2>
             <p className="text-[10px] text-slate-500 font-medium uppercase tracking-widest">{selectedLocation.type} Congestion Area • Real-time Sync</p>
           </div>

           <div className="flex items-center gap-3">
              <button onClick={startCamera} className="p-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-slate-600 transition-colors" title="Launch Camera">
                <Camera className="w-5 h-5" />
              </button>
              <button 
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition-all shadow-md shadow-blue-200"
              >
                <Upload className="w-4 h-4" />
                ANALYSIS FEED
              </button>
              <input type="file" ref={fileInputRef} onChange={onFileUpload} className="hidden" accept="image/*" />
           </div>
        </header>

        <div className="flex-1 p-6 relative flex flex-col gap-6">
          {viewType === 'SIMULATION' ? (
            /* Simulation Map View */
            <div className="flex-1 bg-slate-100 rounded-[2rem] border-2 border-dashed border-slate-200 relative overflow-hidden group shadow-inner">
               <div className="absolute inset-0 bg-[radial-gradient(#e2e8f0_1px,transparent_1px)] [background-size:20px_20px] opacity-50" />
               <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                 <div className="text-slate-300 font-black text-9xl rotate-[25deg] opacity-10 select-none">BHOPAL_MAPPING</div>
               </div>

               {LOCATIONS.map(loc => (
                 <motion.button
                   key={loc.id}
                   whileHover={{ scale: 1.1 }}
                   onClick={() => setSelectedLocation(loc)}
                   className="absolute z-10 -translate-x-1/2 -translate-y-1/2 group"
                   style={{ left: `${loc.coords.x}%`, top: `${loc.coords.y}%` }}
                 >
                    <div className={`p-1.5 rounded-full shadow-lg border-2 border-white transition-all ${
                      selectedLocation.id === loc.id ? 'bg-blue-600 scale-125' : 'bg-white'
                    }`}>
                      <div className={`w-3 h-3 rounded-full ${
                        loc.type === 'HIGH' ? 'bg-red-500 animate-pulse' : 'bg-green-500'
                      }`} />
                    </div>
                    <div className={`absolute left-1/2 top-full mt-2 -translate-x-1/2 px-2 py-1 bg-white border border-slate-200 rounded text-[9px] font-bold whitespace-nowrap shadow-sm opacity-0 group-hover:opacity-100 transition-opacity`}>
                      {loc.name}
                    </div>
                 </motion.button>
               ))}

               <div className="absolute bottom-8 left-8 bg-white/90 backdrop-blur p-4 rounded-2xl border border-slate-200 shadow-xl max-w-sm">
                  <h4 className="text-xs font-bold text-slate-900 mb-2 underline decoration-blue-500 decoration-2">Risk Analysis: {selectedLocation.name}</h4>
                  <div className="flex items-center gap-4 mb-3">
                    <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
                       <motion.div initial={{width:0}} animate={{width: `${selectedLocation.riskFactor}%`}} className={`h-full ${selectedLocation.riskFactor > 70 ? 'bg-red-500' : 'bg-emerald-500'}`} />
                    </div>
                    <span className="text-xs font-bold text-slate-700">{selectedLocation.riskFactor}% Risk</span>
                  </div>
                  <ul className="space-y-1.5">
                    {selectedLocation.pastEvents.map((evt, i) => (
                      <li key={i} className="text-[10px] text-slate-500 flex items-start gap-2">
                         <div className="w-1 h-1 bg-slate-300 rounded-full mt-1.5 flex-shrink-0" />
                         <span>{evt}</span>
                      </li>
                    ))}
                  </ul>
               </div>

               <div className="absolute top-8 right-8 flex flex-col gap-2">
                 <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-sm flex items-center gap-2">
                   <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                   <span className="text-[10px] font-bold text-slate-600">High Risk Zone</span>
                 </div>
                 <div className="px-3 py-1.5 bg-white border border-slate-200 rounded-lg shadow-sm flex items-center gap-2">
                   <div className="w-2 h-2 bg-green-500 rounded-full" />
                   <span className="text-[10px] font-bold text-slate-600">Low Risk Zone</span>
                 </div>
               </div>
            </div>
          ) : (
            /* Live Feed / Analysis View */
            <div className="flex-1 relative bg-slate-900 rounded-[2rem] shadow-2xl overflow-hidden group">
               <canvas ref={canvasRef} className="w-full h-full object-contain brightness-95 contrast-105" />
               <AnimatePresence>
                 {!trafficData && !isAnalyzing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/60 backdrop-blur-md">
                       <div className="w-20 h-px bg-white/20 mb-8" />
                       <button onClick={() => handleAnalyze(imageSrc)} className="px-12 py-4 bg-white hover:bg-slate-100 rounded-2xl text-slate-900 text-sm font-black tracking-widest uppercase transition-all shadow-xl active:scale-95">Analyze Live Frame</button>
                    </div>
                 )}
                 {isAnalyzing && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-blue-950/40 backdrop-blur-xl">
                       <div className="w-16 h-16 border-4 border-white/5 border-t-white rounded-full animate-spin mb-6" />
                       <h3 className="text-white font-black text-2xl italic tracking-tighter">AI PROBE SCANNING...</h3>
                       <p className="text-white/60 text-xs font-mono uppercase tracking-[0.5em] mt-2">Vectorizing congestion markers</p>
                    </div>
                 )}
               </AnimatePresence>
            </div>
          )}

          {/* Bottom Monitor Rail */}
          {trafficData && (
            <div className="grid grid-cols-4 gap-4">
               {processedLanes.map(lane => (
                 <div key={lane.id} className={`p-4 rounded-2xl border-2 transition-all flex items-center justify-between cursor-pointer ${
                   lane.status === 'GREEN' ? 'bg-emerald-50 border-emerald-200' : 'bg-red-50 border-red-100'
                 }`} onClick={() => mode === 'MANUAL' && setManualGreenLane(lane.id)}>
                    <div>
                      <div className="text-[10px] font-black text-slate-400 mb-1">LANE_0{lane.id}</div>
                      <div className={`text-xl font-bold ${lane.status === 'GREEN' ? 'text-emerald-700' : 'text-red-700'}`}>{lane.count} Vehicles</div>
                    </div>
                    <div className={`w-10 h-10 rounded-full flex items-center justify-center border-4 ${
                      lane.status === 'GREEN' ? 'bg-emerald-500 border-emerald-100 shadow-[0_0_15px_rgba(34,197,94,0.3)]' : 'bg-red-500 border-red-50 shadow-[0_0_15px_rgba(239,68,68,0.3)]'
                    }`}>
                      <div className="w-2 h-2 rounded-full bg-white animate-pulse" />
                    </div>
                 </div>
               ))}
            </div>
          )}
        </div>
      </main>

      {/* Side Panels - Stats & Controller */}
      <aside className="bg-panel-bg border-l border-panel-border overflow-y-auto flex flex-col">
        <div className="p-6 space-y-8 flex-1">
          {/* Dashboard Summary */}
          <section>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Traffic Performance</h3>
            <div className="bg-slate-50 rounded-[1.5rem] p-6 border border-slate-100 relative overflow-hidden group">
               <Activity className="absolute -right-4 -bottom-4 w-24 h-24 text-blue-500/5 group-hover:text-blue-500/10 transition-colors" />
               <div className="relative z-10">
                 <div className="text-[10px] text-slate-400 font-bold uppercase mb-1">Cumulative Throughput</div>
                 <div className="text-5xl font-extrabold text-slate-900 tracking-tighter">{trafficData?.totalCount || '--'}</div>
                 <div className="mt-4 flex items-center gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-700 uppercase">System Optimal</span>
                    <span className="text-[10px] text-slate-400 font-mono italic">Synced v.82</span>
                 </div>
               </div>
            </div>
          </section>

          {/* Lane Comparison Graph */}
          <section>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Density Comparison</h3>
            <div className="h-48 bg-slate-50 rounded-2xl border border-slate-100 p-2">
               {trafficData ? (
                 <ResponsiveContainer width="100%" height="100%">
                   <BarChart data={processedLanes}>
                     <XAxis dataKey="id" hide />
                     <Tooltip cursor={{fill: '#f1f5f9'}} contentStyle={{ borderRadius: '12px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }} />
                     <Bar dataKey="count" radius={[6, 6, 0, 0]}>
                        {processedLanes.map((entry, index) => (
                           <Cell key={`cell-${index}`} fill={entry.status === 'GREEN' ? '#22c55e' : '#cbd5e1'} />
                        ))}
                     </Bar>
                   </BarChart>
                 </ResponsiveContainer>
               ) : (
                 <div className="h-full flex items-center justify-center opacity-20"><BarChart3 className="w-10 h-10" /></div>
               )}
            </div>
          </section>

          {/* Risk Analysis Detail */}
          <section>
            <h3 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">Past Logic (Risk Map)</h3>
            <div className="space-y-4">
              <div className={`p-4 rounded-2xl border flex items-start gap-4 transition-all ${selectedLocation.riskFactor > 60 ? 'bg-red-50 border-red-100' : 'bg-emerald-50 border-emerald-100'}`}>
                {selectedLocation.riskFactor > 60 ? <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5" /> : <Eye className="w-5 h-5 text-emerald-600 mt-0.5" />}
                <div>
                   <div className={`text-xs font-bold uppercase mb-1 ${selectedLocation.riskFactor > 60 ? 'text-red-800' : 'text-emerald-800'}`}>
                     {selectedLocation.riskFactor > 60 ? 'High Risk Vector' : 'Stabilized Flow'}
                   </div>
                   <p className="text-[10px] text-slate-500 leading-relaxed italic">Historically, this junction peaks at {selectedLocation.riskFactor > 70 ? '8:45 AM' : '9:15 AM'}. Logic overrides frequent bottlenecking.</p>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Traffic Controller Specifics */}
        <div className="p-6 bg-slate-50 border-t border-panel-border">
           <div className="flex items-center justify-between mb-4">
              <h4 className="text-[10px] font-bold text-slate-900 uppercase tracking-[0.2em] flex items-center gap-2">
                 <Radio className="w-3.5 h-3.5 text-blue-600" />
                 Controller Log
              </h4>
              <div className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse" />
           </div>
           <div className="space-y-2">
              <div className="text-[10px] text-slate-500 p-2 bg-white border border-slate-200 rounded-lg font-mono">
                 <span className="text-blue-600 font-bold">[16:35:38]</span> SYNCING_LOC_DATA...
              </div>
              <div className="text-[10px] text-slate-500 p-2 bg-white border border-slate-200 rounded-lg font-mono">
                 <span className="text-blue-600 font-bold">[16:35:39]</span> AI_OPT_ENABLE: {selectedLocation.id}
              </div>
           </div>
        </div>
      </aside>
    </div>
  );
}

