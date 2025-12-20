
import React, { useState } from 'react';
import { Asset, Token, GridConfig, AudioChannel, InventoryItem, ItemType } from '../types';
import { AudioMixer } from './AudioMixer';
import { ChevronDown, ChevronRight, Layers, Map, Users, Target, Crosshair, Trash2, Skull, Shield, Box, PenTool, MessageSquare, Gift, Lock, Unlock, RotateCcw, Backpack, LogOut, Eye, EyeOff, Eraser, CloudFog, UserMinus, GripVertical, Plus } from 'lucide-react';
import { ItemRow } from './ItemRow';

interface RightSidebarProps {
  tokens: Token[];
  assets: Asset[];
  gridConfig: GridConfig;
  setGridConfig: (c: GridConfig) => void;
  mapAsset: Asset | null;
  onClearMap: () => void;
  selectedTokenId: string | null;
  onSelectToken: (id: string | null) => void;
  onCenterView: (id: string) => void;
  onDeleteToken: (id: string) => void;
  audioChannels: AudioChannel[];
  onDropAudio: (cid: string, aid: string) => void;
  onUpdateChannel: (cid: string, u: Partial<AudioChannel>) => void;
  onUpdateToken?: (t: Token) => void;
  partyInventory: InventoryItem[];
  onDistributeItem: (itemId: string, targetTokenId: string) => void;
  onUpdatePartyItem: (item: InventoryItem) => void;
  
  // Fog Props passed from App
  fogEnabled: boolean;
  setFogEnabled: (b: boolean) => void;
  fogEditMode: boolean;
  setFogEditMode: (b: boolean) => void;
  fogTool: 'reveal' | 'hide';
  setFogTool: (t: 'reveal' | 'hide') => void;
  fogBrushSize: number;
  setFogBrushSize: (n: number) => void;
}

const PanelSection: React.FC<{ 
    title: string; 
    icon: React.ReactNode; 
    children: React.ReactNode; 
    defaultOpen?: boolean 
}> = ({ title, icon, children, defaultOpen = true }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    return (
        <div className="border-b border-slate-700 bg-slate-900">
            <button 
                onClick={() => setIsOpen(!isOpen)}
                className="w-full p-3 flex items-center justify-between text-slate-300 hover:bg-slate-800 transition-colors"
            >
                <div className="flex items-center gap-2 font-bold text-xs uppercase tracking-wider">
                    {icon} {title}
                </div>
                {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
            </button>
            {isOpen && <div className="p-3 bg-slate-800/50">{children}</div>}
        </div>
    );
};

const TokenRow: React.FC<{
    token: Token;
    isSelected: boolean;
    onSelect: () => void;
    onCenter: () => void;
    onDelete: () => void;
}> = ({ token, isSelected, onSelect, onCenter, onDelete }) => (
    <div 
        className={`flex items-center justify-between p-2 rounded text-xs transition-colors border mb-1 ${isSelected ? 'bg-blue-900/20 border-blue-500/50 text-blue-200' : 'bg-slate-900 border-transparent hover:bg-slate-700/50 text-slate-300'}`}
    >
        <button 
            onClick={onSelect}
            className="flex-1 text-left truncate font-medium flex items-center gap-2"
        >
            <span className={`w-2 h-2 rounded-full ${token.actorType === 'monster' ? 'bg-red-500' : token.actorType === 'interactive' ? 'bg-amber-500' : 'bg-emerald-500'}`}></span>
            {token.name}
            {token.onBoard === false && <span className="text-[10px] text-slate-500 italic">(Stored)</span>}
        </button>
        
        <div className="flex items-center gap-1 opacity-50 hover:opacity-100">
            {token.onBoard !== false && (
                <button 
                    title="Center View"
                    onClick={onCenter}
                    className="p-1 hover:text-white hover:bg-slate-600 rounded"
                >
                    <Crosshair size={12} />
                </button>
            )}
            <button 
                title={token.onBoard === false ? "Permanently Delete" : "Unload (Store)"}
                onClick={onDelete}
                className="p-1 hover:text-red-400 hover:bg-slate-600 rounded"
            >
                {token.onBoard === false ? <Trash2 size={12} /> : <UserMinus size={12} />}
            </button>
        </div>
    </div>
);

const RosterRow: React.FC<{
    token: Token;
    onDelete: () => void;
}> = ({ token, onDelete }) => {
    
    const handleDragStart = (e: React.DragEvent) => {
        e.dataTransfer.setData('application/json', JSON.stringify({
            type: 'ROSTER_TOKEN_DRAG',
            tokenId: token.id
        }));
    };

    return (
        <div 
            draggable
            onDragStart={handleDragStart}
            className="flex items-center justify-between p-2 rounded text-xs bg-slate-900/50 border border-slate-700/50 hover:border-slate-500 cursor-grab active:cursor-grabbing mb-1 group"
        >
            <div className="flex items-center gap-2 flex-1 min-w-0">
                <GripVertical size={12} className="text-slate-600" />
                <div className="flex flex-col min-w-0">
                    <span className="font-bold text-slate-300 truncate">{token.name}</span>
                    <span className="text-[10px] text-slate-500 capitalize">{token.class || token.actorType} {token.level > 0 ? `Lvl ${token.level}` : ''}</span>
                </div>
            </div>
             <button 
                title="Permanently Delete"
                onClick={onDelete}
                className="p-1 hover:text-red-400 hover:bg-slate-800 rounded opacity-0 group-hover:opacity-100 transition-opacity"
            >
                <Trash2 size={12} />
            </button>
        </div>
    );
};


export const RightSidebar: React.FC<RightSidebarProps> = ({
    tokens, assets, gridConfig, setGridConfig, mapAsset, onClearMap,
    selectedTokenId, onSelectToken, onCenterView, onDeleteToken,
    audioChannels, onDropAudio, onUpdateChannel, onUpdateToken,
    partyInventory, onDistributeItem, onUpdatePartyItem,
    fogEnabled, setFogEnabled, fogEditMode, setFogEditMode, fogTool, setFogTool, fogBrushSize, setFogBrushSize
}) => {
    
    // Filter visible tokens
    const visibleTokens = tokens.filter(t => t.onBoard !== false);
    
    const heroes = visibleTokens.filter(t => t.actorType === 'player');
    const monsters = visibleTokens.filter(t => t.actorType === 'monster');
    const objects = visibleTokens.filter(t => t.actorType === 'interactive');
    
    const selectedToken = tokens.find(t => t.id === selectedTokenId);

    // MODE 1: INTERACTIVE OBJECT CONFIGURATOR
    if (selectedToken && selectedToken.actorType === 'interactive' && onUpdateToken) {
         
         const addReward = () => {
             const newItem: InventoryItem = {
                 id: crypto.randomUUID(),
                 name: 'New Item',
                 qty: 1,
                 type: 'item',
                 isEquipped: false,
                 description: '',
                 stats: {}
             };
             onUpdateToken({ ...selectedToken, rewards: [...(selectedToken.rewards || []), newItem] });
         };

         const updateReward = (updated: InventoryItem) => {
             const newRewards = selectedToken.rewards.map(r => r.id === updated.id ? updated : r);
             onUpdateToken({ ...selectedToken, rewards: newRewards });
         };

         const deleteReward = (id: string) => {
             const newRewards = selectedToken.rewards.filter(r => r.id !== id);
             onUpdateToken({ ...selectedToken, rewards: newRewards });
         };

         return (
             <div className="flex flex-col h-full bg-slate-900 border-l border-slate-700 w-80 shrink-0 overflow-y-auto custom-scrollbar">
                <div className="p-4 bg-slate-950 border-b border-amber-900/30 flex items-center justify-between">
                    <div>
                        <div className="flex items-center gap-2 text-amber-500 font-bold uppercase tracking-widest mb-1">
                            <PenTool size={16} /> Object Config
                        </div>
                        <input 
                            value={selectedToken.name}
                            onChange={e => onUpdateToken({...selectedToken, name: e.target.value})}
                            className="bg-transparent text-sm font-bold text-white outline-none border-b border-dashed border-slate-700 focus:border-amber-500 w-full"
                        />
                    </div>
                    <button onClick={() => onSelectToken(null)} className="text-slate-500 hover:text-white"><LogOut size={14}/></button>
                </div>
                
                <div className="p-4 space-y-6">
                    {/* MESSAGE CONFIG */}
                    <div className="space-y-3">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-400 uppercase">
                            <MessageSquare size={12}/> Interaction Message
                        </div>
                        <input 
                            placeholder="Title (e.g. Old Chest)"
                            value={selectedToken.noticeTitle || ''}
                            onChange={e => onUpdateToken({...selectedToken, noticeTitle: e.target.value})}
                            className="w-full bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs text-white focus:border-amber-500 outline-none"
                        />
                        <textarea 
                            placeholder="Description when player clicks..."
                            value={selectedToken.noticeContent || ''}
                            onChange={e => onUpdateToken({...selectedToken, noticeContent: e.target.value})}
                            className="w-full h-24 bg-slate-800 border border-slate-700 rounded px-3 py-2 text-xs text-slate-300 focus:border-amber-500 outline-none resize-none"
                        />
                    </div>

                    {/* LOOT CONFIG */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase">
                            <div className="flex items-center gap-2"><Gift size={12}/> Rewards / Loot</div>
                            <button onClick={addReward} className="text-emerald-400 hover:text-emerald-300 flex items-center gap-1">
                                <Plus size={12} /> Add
                            </button>
                        </div>
                        
                        <div className="space-y-2">
                             {(selectedToken.rewards || []).map(item => (
                                 <ItemRow 
                                    key={item.id}
                                    item={item}
                                    onUpdate={updateReward}
                                    onDelete={deleteReward}
                                 />
                             ))}
                             {(selectedToken.rewards || []).length === 0 && (
                                 <div className="text-center p-4 border-2 border-dashed border-slate-800 rounded text-slate-600 text-xs italic">
                                     No items inside.
                                 </div>
                             )}
                        </div>
                        
                        <div className="flex items-center gap-2 mt-2">
                            <input 
                                type="checkbox"
                                checked={selectedToken.isRewardClaimed || false}
                                onChange={e => onUpdateToken({...selectedToken, isRewardClaimed: e.target.checked})}
                                id="claimed"
                            />
                            <label htmlFor="claimed" className="text-xs text-slate-400 cursor-pointer select-none">Mark as Looted / Empty</label>
                        </div>
                    </div>
                </div>
             </div>
         );
    }

    // MODE 2: STANDARD LISTS
    return (
        <div className="flex flex-col h-full bg-slate-900 border-l border-slate-700 w-80 shrink-0 overflow-y-auto">
            
            {/* 0. PARTY LOOT */}
            <PanelSection title="Party Loot / Unclaimed" icon={<Backpack size={14} />}>
                 <div className="space-y-2">
                     {partyInventory.length === 0 && <div className="text-xs text-slate-500 italic text-center py-2">No unclaimed items.</div>}
                     {partyInventory.map(item => (
                         <ItemRow 
                            key={item.id}
                            item={item}
                            onUpdate={onUpdatePartyItem}
                            onDistribute={onDistributeItem}
                            possibleRecipients={heroes}
                         />
                     ))}
                 </div>
            </PanelSection>

            {/* 1. ROSTER (NEW) */}
            <PanelSection title={`Roster (${tokens.length})`} icon={<Users size={14} />}>
                 <div className="space-y-1">
                     <p className="text-[10px] text-slate-500 mb-2 italic">Drag tokens to the map to deploy.</p>
                     {tokens.map(token => (
                         <RosterRow 
                             key={token.id} 
                             token={token}
                             onDelete={() => { if(confirm("Permanently delete this token?")) onDeleteToken(token.id); }}
                         />
                     ))}
                     {tokens.length === 0 && <div className="text-xs text-slate-500 italic text-center py-2">No tokens in roster.</div>}
                 </div>
            </PanelSection>

            {/* 2. AUDIO MIXER */}
            <PanelSection title="Audio Mixer" icon={<Layers size={14} />}>
                 <div className="space-y-4">
                     <AudioMixer 
                        channels={audioChannels} 
                        assets={assets} 
                        onDropAudio={onDropAudio} 
                        onUpdateChannel={onUpdateChannel} 
                     />
                 </div>
            </PanelSection>

            {/* 3. MAP & FOG */}
            <PanelSection title="Map & Fog" icon={<Map size={14} />}>
                <div className="space-y-4">
                    {/* CURRENT MAP */}
                    <div className="bg-slate-900 p-2 rounded border border-slate-700 mb-2">
                        <label className="text-[10px] text-slate-500 uppercase font-bold block mb-1">Current Map</label>
                        <div className="text-xs text-slate-200 truncate flex items-center justify-between">
                            {mapAsset ? mapAsset.name : <span className="text-slate-500 italic">No Map Loaded</span>}
                            {mapAsset && (
                                <button onClick={onClearMap} className="text-red-400 hover:text-red-300">
                                    <Trash2 size={12} />
                                </button>
                            )}
                        </div>
                    </div>

                    {/* GRID CONFIG */}
                    <div className="space-y-3 border-b border-slate-800 pb-4">
                        <div>
                            <div className="flex justify-between text-xs text-slate-400 mb-1">
                                <span>Grid Size</span>
                                <span>{gridConfig.size}px</span>
                            </div>
                            <input 
                                type="range" min="20" max="200" step="5"
                                value={gridConfig.size}
                                onChange={(e) => setGridConfig({...gridConfig, size: parseInt(e.target.value)})}
                                className="w-full h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>
                    </div>

                    {/* FOG CONTROLS */}
                    <div className="space-y-3">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-slate-400 uppercase">Fog of War</span>
                            <div className="flex items-center gap-2">
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input type="checkbox" checked={fogEnabled} onChange={e => setFogEnabled(e.target.checked)} className="sr-only peer" />
                                    <div className="w-9 h-5 bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                                </label>
                            </div>
                        </div>

                        {fogEnabled && (
                            <div className="bg-slate-950 p-3 rounded border border-slate-800 space-y-3 animate-in fade-in slide-in-from-top-2">
                                <div className="grid grid-cols-2 gap-2">
                                    <button 
                                        onClick={() => { setFogEditMode(true); setFogTool('reveal'); }}
                                        className={`py-2 text-xs font-bold rounded flex items-center justify-center gap-2 ${fogEditMode && fogTool === 'reveal' ? 'bg-amber-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                                    >
                                        <Eraser size={14}/> Reveal
                                    </button>
                                    <button 
                                        onClick={() => { setFogEditMode(true); setFogTool('hide'); }}
                                        className={`py-2 text-xs font-bold rounded flex items-center justify-center gap-2 ${fogEditMode && fogTool === 'hide' ? 'bg-indigo-600 text-white shadow-lg' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                                    >
                                        <CloudFog size={14}/> Hide
                                    </button>
                                </div>
                                
                                <div>
                                    <div className="flex justify-between text-[10px] text-slate-500 font-bold uppercase mb-1">
                                        <span>Brush Size</span>
                                        <span>{fogBrushSize} cells</span>
                                    </div>
                                    <input 
                                        type="range" min="1" max="8" 
                                        value={fogBrushSize}
                                        onChange={(e) => setFogBrushSize(parseInt(e.target.value))}
                                        className="w-full h-1 bg-slate-600 rounded-lg appearance-none cursor-pointer"
                                    />
                                </div>

                                {fogEditMode && (
                                    <button 
                                        onClick={() => setFogEditMode(false)}
                                        className="w-full py-1 text-[10px] bg-red-900/30 text-red-300 hover:bg-red-900/50 rounded border border-red-900/50"
                                    >
                                        Stop Editing (ESC)
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                </div>
            </PanelSection>

            {/* 4. ACTIVE ON BOARD */}
            <PanelSection title={`Active Heroes (${heroes.length})`} icon={<Shield size={14} />}>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                    {heroes.map(token => (
                        <TokenRow 
                            key={token.id} token={token} isSelected={selectedTokenId === token.id}
                            onSelect={() => onSelectToken(token.id)}
                            onCenter={() => onCenterView(token.id)}
                            onDelete={() => onDeleteToken(token.id)} // This will now soft-delete
                        />
                    ))}
                    {heroes.length === 0 && <div className="text-xs text-slate-500 italic p-2">None active. Drag from Roster.</div>}
                </div>
            </PanelSection>

             <PanelSection title={`Active Monsters (${monsters.length})`} icon={<Skull size={14} />}>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                    {monsters.map(token => (
                        <TokenRow 
                            key={token.id} token={token} isSelected={selectedTokenId === token.id}
                            onSelect={() => onSelectToken(token.id)}
                            onCenter={() => onCenterView(token.id)}
                            onDelete={() => onDeleteToken(token.id)}
                        />
                    ))}
                     {monsters.length === 0 && <div className="text-xs text-slate-500 italic p-2">None active. Drag from Roster.</div>}
                </div>
            </PanelSection>

             <PanelSection title={`Active Objects (${objects.length})`} icon={<Box size={14} />}>
                <div className="space-y-1 max-h-40 overflow-y-auto pr-1 custom-scrollbar">
                    {objects.map(token => (
                        <TokenRow 
                            key={token.id} token={token} isSelected={selectedTokenId === token.id}
                            onSelect={() => onSelectToken(token.id)}
                            onCenter={() => onCenterView(token.id)}
                            onDelete={() => onDeleteToken(token.id)}
                        />
                    ))}
                </div>
            </PanelSection>

        </div>
    );
};
