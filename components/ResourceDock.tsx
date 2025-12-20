
import React, { useState, useRef } from 'react';
import { Asset, AssetType, WeatherType, ScenePackage } from '../types';
import { Map, User, Music, Upload, Play, Pause, Trash2, GripVertical, CheckCircle, CloudSun, Box, Clapperboard, Save, PlayCircle, XCircle, Shield } from 'lucide-react';
import { WeatherControls } from './WeatherControls';

interface ResourceDockProps {
  assets: Asset[];
  onUpload: (files: FileList, type: AssetType, category?: string) => void;
  onRemoveAsset: (id: string) => void;
  onSetMap: (assetId: string | null) => void;
  currentMapId: string | null;
  // Weather Props
  weatherType: WeatherType;
  setWeatherType: (t: WeatherType) => void;
  intensity: number;
  setIntensity: (n: number) => void;
  darkness: number;
  setDarkness: (n: number) => void;
  // Scene Props
  scenes: ScenePackage[];
  onSaveScene: (name: string) => void;
  onActivateScene: (id: string) => void;
  onDeleteScene: (id: string) => void;
}

export const ResourceDock: React.FC<ResourceDockProps> = ({ 
    assets, onUpload, onRemoveAsset, onSetMap, currentMapId,
    weatherType, setWeatherType, intensity, setIntensity, darkness, setDarkness,
    scenes, onSaveScene, onActivateScene, onDeleteScene
}) => {
  const [activeTab, setActiveTab] = useState<'maps' | 'tokens' | 'objects' | 'items' | 'audio' | 'atmosphere' | 'scenes'>('tokens');
  const [audioPreviewId, setAudioPreviewId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [newSceneName, setNewSceneName] = useState('');
  const [showSceneInput, setShowSceneInput] = useState(false);

  // Helper to trigger file input
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploadCategory, setUploadCategory] = useState<string>(''); 

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
       const type = activeTab === 'audio' ? 'audio' : 'image';
       // Determine Category
       let category = uploadCategory;
       if (activeTab === 'maps') category = 'map';
       else if (activeTab === 'tokens') category = 'token';
       else if (activeTab === 'objects') category = 'object';
       else if (activeTab === 'items') category = 'item-icon';
       
       onUpload(e.target.files, type, category);
       e.target.value = ''; // Reset
    }
  };

  const triggerUpload = (category: string = '') => {
      setUploadCategory(category);
      if(fileInputRef.current) fileInputRef.current.click();
  };

  const handleDragStart = (e: React.DragEvent, asset: Asset) => {
    e.dataTransfer.setData('application/json', JSON.stringify({ 
        type: 'ASSET_DRAG', 
        assetId: asset.id, 
        assetType: asset.type,
        assetCategory: asset.category,
        url: asset.url // PASS URL FOR ITEM ROW DROPS
    }));
    e.dataTransfer.effectAllowed = 'copy';
  };

  const toggleAudioPreview = (asset: Asset) => {
      if (audioPreviewId === asset.id) {
          audioRef.current?.pause();
          setAudioPreviewId(null);
      } else {
          if (audioRef.current) {
              audioRef.current.src = asset.url;
              audioRef.current.play();
          }
          setAudioPreviewId(asset.id);
      }
  };

  // Filter Assets
  const mapAssets = assets.filter(a => a.type === 'image' && a.category === 'map');
  const tokenAssets = assets.filter(a => a.type === 'image' && a.category === 'token');
  const objectAssets = assets.filter(a => a.type === 'image' && a.category === 'object');
  const itemAssets = assets.filter(a => a.type === 'image' && a.category === 'item-icon');
  const audioAssets = assets.filter(a => a.type === 'audio');

  const tabClass = (id: string, color: string) => `flex-1 py-3 flex justify-center items-center gap-2 text-xs font-bold uppercase tracking-wider transition-colors ${activeTab === id ? `bg-slate-800 text-${color}-400 border-b-2 border-${color}-400` : 'text-slate-500 hover:text-slate-300'}`;

  return (
    <div className="flex flex-col h-full bg-slate-900 border-r border-slate-700 w-72 shrink-0 select-none">
      <input type="file" ref={fileInputRef} className="hidden" multiple onChange={handleFileSelect} accept={activeTab === 'audio' ? 'audio/*' : 'image/png, image/jpeg, image/webp, image/gif'} />
      <audio ref={audioRef} onEnded={() => setAudioPreviewId(null)} className="hidden" />

      {/* TABS HEADER */}
      <div className="flex border-b border-slate-700 bg-slate-950 overflow-x-auto custom-scrollbar">
          <button onClick={() => setActiveTab('scenes')} className={tabClass('scenes', 'pink')} title="Scenes">
              <Clapperboard size={14} />
          </button>
          <button onClick={() => setActiveTab('maps')} className={tabClass('maps', 'blue')} title="Maps">
              <Map size={14} />
          </button>
          <button onClick={() => setActiveTab('tokens')} className={tabClass('tokens', 'emerald')} title="Tokens">
              <User size={14} />
          </button>
          <button onClick={() => setActiveTab('objects')} className={tabClass('objects', 'amber')} title="Objects">
              <Box size={14} />
          </button>
          <button onClick={() => setActiveTab('items')} className={tabClass('items', 'yellow')} title="Items">
              <Shield size={14} />
          </button>
          <button onClick={() => setActiveTab('atmosphere')} className={tabClass('atmosphere', 'red')} title="Atmosphere">
              <CloudSun size={14} />
          </button>
          <button onClick={() => setActiveTab('audio')} className={tabClass('audio', 'purple')} title="Audio">
              <Music size={14} />
          </button>
      </div>

      {/* CONTENT AREA */}
      <div className="flex-1 overflow-y-auto bg-slate-900 p-3">
          
          {/* --- SCENES TAB --- */}
          {activeTab === 'scenes' && (
              <div className="space-y-4">
                  {!showSceneInput ? (
                    <button 
                        onClick={() => setShowSceneInput(true)}
                        className="w-full py-3 bg-pink-900/30 border border-pink-700 rounded-lg text-pink-300 hover:bg-pink-900/50 hover:text-white flex flex-col items-center gap-1 transition-colors"
                    >
                        <Save size={20} />
                        <span className="text-xs font-bold">Snapshot Current Scene</span>
                    </button>
                  ) : (
                    <div className="bg-slate-800 p-3 rounded border border-slate-600 space-y-2 animate-in fade-in slide-in-from-top-2">
                        <label className="text-[10px] text-slate-400 uppercase font-bold">Package Name</label>
                        <input 
                            value={newSceneName}
                            onChange={(e) => setNewSceneName(e.target.value)}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white focus:border-pink-500 outline-none"
                            placeholder="e.g. Goblin Ambush"
                            autoFocus
                        />
                        <div className="flex gap-2">
                            <button onClick={() => setShowSceneInput(false)} className="flex-1 py-1 bg-slate-700 text-[10px] rounded hover:bg-slate-600">Cancel</button>
                            <button 
                                onClick={() => { onSaveScene(newSceneName); setShowSceneInput(false); setNewSceneName(''); }}
                                disabled={!newSceneName.trim()} 
                                className="flex-1 py-1 bg-pink-600 text-[10px] rounded hover:bg-pink-500 disabled:opacity-50 font-bold"
                            >
                                Save
                            </button>
                        </div>
                    </div>
                  )}

                  <div className="space-y-2">
                      {scenes.map(scene => {
                          const thumbAsset = assets.find(a => a.id === scene.mapAssetId);
                          return (
                              <div key={scene.id} className="bg-slate-800 rounded border border-slate-700 overflow-hidden group hover:border-pink-500 transition-colors">
                                  {thumbAsset && (
                                      <div className="h-16 w-full bg-black relative">
                                          <img src={thumbAsset.url} className="w-full h-full object-cover opacity-60" />
                                          <div className="absolute inset-0 bg-gradient-to-t from-slate-900 to-transparent" />
                                      </div>
                                  )}
                                  <div className="p-2">
                                      <div className="flex items-center justify-between mb-2">
                                          <span className="font-bold text-xs text-slate-200 truncate">{scene.name}</span>
                                          <span className="text-[10px] text-slate-500">{new Date(scene.timestamp).toLocaleDateString()}</span>
                                      </div>
                                      <div className="flex gap-2">
                                          <button 
                                            onClick={() => {
                                                if(window.confirm(`Activate '${scene.name}'? This will replace current monsters/objects.`)) {
                                                    onActivateScene(scene.id);
                                                }
                                            }}
                                            className="flex-1 py-1.5 bg-pink-700 hover:bg-pink-600 text-white text-[10px] font-bold rounded flex items-center justify-center gap-1"
                                          >
                                              <PlayCircle size={12}/> Activate
                                          </button>
                                          <button 
                                            onClick={() => onDeleteScene(scene.id)}
                                            className="px-2 bg-slate-700 hover:bg-red-900 text-slate-400 hover:text-red-300 rounded"
                                          >
                                              <Trash2 size={12} />
                                          </button>
                                      </div>
                                  </div>
                              </div>
                          )
                      })}
                      {scenes.length === 0 && <p className="text-center text-slate-600 text-xs italic mt-4">No saved scenes.</p>}
                  </div>
              </div>
          )}

          {/* --- ATMOSPHERE TAB --- */}
          {activeTab === 'atmosphere' && (
              <WeatherControls 
                  weatherType={weatherType} setWeatherType={setWeatherType}
                  intensity={intensity} setIntensity={setIntensity}
                  darkness={darkness} setDarkness={setDarkness}
              />
          )}

          {/* --- MAPS TAB --- */}
          {activeTab === 'maps' && (
              <div className="space-y-4">
                  {currentMapId && (
                      <button 
                        onClick={() => onSetMap(null)}
                        className="w-full py-2 bg-red-900/30 border border-red-800 hover:bg-red-900/50 text-red-300 rounded text-xs font-bold flex items-center justify-center gap-2 mb-2"
                      >
                          <XCircle size={14} /> Unload Current Map
                      </button>
                  )}

                  <button 
                    onClick={() => triggerUpload('map')}
                    className="w-full py-3 border-2 border-dashed border-slate-700 rounded-lg text-slate-400 hover:border-blue-500 hover:text-blue-400 flex flex-col items-center gap-1 transition-colors"
                  >
                      <Upload size={20} />
                      <span className="text-xs font-bold">Upload Map Image</span>
                  </button>

                  <div className="grid grid-cols-1 gap-3">
                      {mapAssets.map(asset => (
                          <div 
                            key={asset.id}
                            className={`relative group rounded-lg overflow-hidden border-2 cursor-pointer transition-all ${currentMapId === asset.id ? 'border-blue-500 ring-2 ring-blue-500/20' : 'border-slate-700 hover:border-slate-500'}`}
                            onClick={() => onSetMap(asset.id)}
                          >
                              <div className="aspect-video bg-black">
                                  <img src={asset.url} alt={asset.name} className="w-full h-full object-cover opacity-70 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity">
                                  {currentMapId === asset.id ? (
                                      <span className="flex items-center gap-1 text-blue-400 font-bold bg-black/80 px-2 py-1 rounded text-xs"><CheckCircle size={12}/> Active</span>
                                  ) : (
                                      <span className="text-white text-xs font-bold bg-black/50 px-2 py-1 rounded">Set Background</span>
                                  )}
                              </div>
                              <div className="absolute top-1 right-1 opacity-0 group-hover:opacity-100">
                                   <button onClick={(e) => { e.stopPropagation(); onRemoveAsset(asset.id); }} className="p-1 bg-red-500/80 text-white rounded hover:bg-red-600"><Trash2 size={12}/></button>
                              </div>
                              <div className="bg-slate-800 px-2 py-1 text-xs truncate text-slate-300 font-mono">{asset.name}</div>
                          </div>
                      ))}
                      {mapAssets.length === 0 && <p className="text-center text-slate-600 text-xs italic mt-4">No maps uploaded.</p>}
                  </div>
              </div>
          )}

          {/* --- TOKENS TAB --- */}
          {activeTab === 'tokens' && (
              <div className="space-y-4">
                  <button 
                    onClick={() => triggerUpload('token')}
                    className="w-full py-3 border-2 border-dashed border-slate-700 rounded-lg text-slate-400 hover:border-emerald-500 hover:text-emerald-400 flex flex-col items-center gap-1 transition-colors"
                  >
                      <Upload size={20} />
                      <span className="text-xs font-bold">Upload Token Image</span>
                  </button>

                  <div className="grid grid-cols-3 gap-2">
                      {tokenAssets.map(asset => (
                          <div 
                            key={asset.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, asset)}
                            className="group relative aspect-square bg-slate-800 rounded-full border border-slate-600 cursor-grab active:cursor-grabbing hover:border-emerald-400 overflow-hidden shadow-lg"
                          >
                              <img src={asset.url} alt={asset.name} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                  <GripVertical className="text-white opacity-70" />
                              </div>
                              <button 
                                onClick={() => onRemoveAsset(asset.id)}
                                className="absolute top-0 right-0 p-0.5 bg-red-500 text-white rounded-full opacity-0 group-hover:opacity-100 transform scale-75 hover:bg-red-600"
                              >
                                  <Trash2 size={12} />
                              </button>
                          </div>
                      ))}
                  </div>
                  {tokenAssets.length === 0 && <p className="text-center text-slate-600 text-xs italic mt-4">No tokens uploaded.</p>}
              </div>
          )}

           {/* --- OBJECTS TAB --- */}
           {activeTab === 'objects' && (
              <div className="space-y-4">
                  <button 
                    onClick={() => triggerUpload('object')}
                    className="w-full py-3 border-2 border-dashed border-slate-700 rounded-lg text-slate-400 hover:border-amber-500 hover:text-amber-400 flex flex-col items-center gap-1 transition-colors"
                  >
                      <Upload size={20} />
                      <span className="text-xs font-bold">Upload Object Image</span>
                  </button>

                  <div className="grid grid-cols-3 gap-2">
                      {objectAssets.map(asset => (
                          <div 
                            key={asset.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, asset)}
                            className="group relative aspect-square bg-slate-800 rounded-md border border-slate-600 cursor-grab active:cursor-grabbing hover:border-amber-400 overflow-hidden shadow-lg"
                          >
                              <img src={asset.url} alt={asset.name} className="w-full h-full object-cover" />
                              <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                  <GripVertical className="text-white opacity-70" />
                              </div>
                              <button 
                                onClick={() => onRemoveAsset(asset.id)}
                                className="absolute top-0 right-0 p-0.5 bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transform scale-75 hover:bg-red-600"
                              >
                                  <Trash2 size={12} />
                              </button>
                          </div>
                      ))}
                  </div>
                  {objectAssets.length === 0 && <p className="text-center text-slate-600 text-xs italic mt-4">No objects uploaded.</p>}
              </div>
          )}

          {/* --- ITEMS TAB (NEW) --- */}
          {activeTab === 'items' && (
              <div className="space-y-4">
                   <button 
                    onClick={() => triggerUpload('item-icon')}
                    className="w-full py-3 border-2 border-dashed border-slate-700 rounded-lg text-slate-400 hover:border-yellow-500 hover:text-yellow-400 flex flex-col items-center gap-1 transition-colors"
                  >
                      <Upload size={20} />
                      <span className="text-xs font-bold">Upload Item Icon</span>
                  </button>

                  <div className="grid grid-cols-4 gap-2">
                       {itemAssets.map(asset => (
                           <div 
                                key={asset.id}
                                draggable
                                onDragStart={(e) => handleDragStart(e, asset)}
                                className="group relative aspect-square bg-slate-800 rounded border border-slate-600 cursor-grab active:cursor-grabbing hover:border-yellow-400 flex items-center justify-center p-1"
                           >
                               <img src={asset.url} alt={asset.name} className="w-full h-full object-contain" />
                               <button 
                                    onClick={() => onRemoveAsset(asset.id)}
                                    className="absolute top-0 right-0 p-0.5 bg-red-500 text-white rounded opacity-0 group-hover:opacity-100 transform scale-75 hover:bg-red-600"
                                >
                                    <Trash2 size={12} />
                                </button>
                           </div>
                       ))}
                  </div>
                  {itemAssets.length === 0 && <p className="text-center text-slate-600 text-xs italic mt-4">No icons uploaded.</p>}
              </div>
          )}

          {/* --- AUDIO TAB --- */}
          {activeTab === 'audio' && (
              <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-1">
                      {['music', 'ambience', 'sfx'].map(cat => (
                          <button 
                            key={cat} 
                            onClick={() => triggerUpload(cat)}
                            className="py-2 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-[10px] uppercase font-bold text-slate-400 hover:text-purple-400 flex flex-col items-center gap-1"
                          >
                              <Upload size={12} /> {cat}
                          </button>
                      ))}
                  </div>

                  <div className="space-y-2">
                      {audioAssets.map(asset => (
                          <div 
                            key={asset.id}
                            draggable
                            onDragStart={(e) => handleDragStart(e, asset)}
                            className="flex items-center gap-2 p-2 bg-slate-800 rounded border border-slate-700 hover:border-purple-500 group"
                          >
                              <button 
                                onClick={() => toggleAudioPreview(asset)}
                                className={`p-1.5 rounded-full shrink-0 ${audioPreviewId === asset.id ? 'bg-purple-500 text-white animate-pulse' : 'bg-slate-700 text-slate-400 hover:bg-slate-600'}`}
                              >
                                  {audioPreviewId === asset.id ? <Pause size={10} fill="currentColor" /> : <Play size={10} fill="currentColor" />}
                              </button>
                              
                              <div className="flex-1 min-w-0">
                                  <div className="text-xs font-medium text-slate-200 truncate">{asset.name}</div>
                                  <div className="text-[10px] text-slate-500 uppercase">{asset.category || 'audio'}</div>
                              </div>
                              
                              <GripVertical size={14} className="text-slate-600 cursor-grab active:cursor-grabbing" />
                              
                              <button onClick={() => onRemoveAsset(asset.id)} className="text-slate-600 hover:text-red-400 opacity-0 group-hover:opacity-100">
                                  <Trash2 size={12} />
                              </button>
                          </div>
                      ))}
                      {audioAssets.length === 0 && <p className="text-center text-slate-600 text-xs italic mt-4">No audio uploaded.</p>}
                  </div>
              </div>
          )}

      </div>
    </div>
  );
};
