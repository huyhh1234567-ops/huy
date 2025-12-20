
import React, { useState } from 'react';
import { Item, ItemType, Token } from '../types';
import { ChevronDown, ChevronRight, Trash2, Shield, Sword, Box, Heart, Circle, Backpack, GripVertical } from 'lucide-react';

interface ItemRowProps {
  item: Item;
  onUpdate: (updatedItem: Item) => void;
  onDelete?: (itemId: string) => void;
  onEquip?: (itemId: string) => void;
  // Optional distribution for Party Loot
  onDistribute?: (itemId: string, targetTokenId: string) => void;
  possibleRecipients?: Token[];
}

export const ItemRow: React.FC<ItemRowProps> = ({ item, onUpdate, onDelete, onEquip, onDistribute, possibleRecipients }) => {
  const [expanded, setExpanded] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);

  const getTypeIcon = (t: ItemType) => {
    switch(t) {
        case 'weapon': return <Sword size={12} />;
        case 'armor': return <Shield size={12} />;
        case 'consumable': return <Heart size={12} />;
        case 'loot': return <Box size={12} />;
        default: return <Circle size={12} />;
    }
  };

  // --- DRAG & DROP LOGIC ---
  const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(true);
  };

  const handleDragLeave = () => setIsDragOver(false);

  const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragOver(false);
      
      const data = e.dataTransfer.getData('application/json');
      if (data) {
          try {
              const payload = JSON.parse(data);
              // Expecting payload from ResourceDock: { type: 'ASSET_DRAG', assetCategory: 'item-icon', url: '...' }
              if (payload.type === 'ASSET_DRAG' && payload.assetCategory === 'item-icon' && payload.url) {
                  onUpdate({ ...item, imageSrc: payload.url });
              }
          } catch (err) {
              console.error("Drop failed", err);
          }
      }
  };

  // --- STATS UPDATE HELPERS ---
  const updateStat = (field: string, value: any) => {
      onUpdate({ ...item, stats: { ...item.stats, [field]: value } });
  };

  return (
    <div className={`rounded border transition-colors ${expanded ? 'bg-slate-800 border-slate-600' : 'bg-slate-900 border-slate-800 hover:border-slate-700'}`}>
        
        {/* ROW HEADER */}
        <div className="flex items-center p-2 gap-3">
            
            {/* 1. DROP ZONE ICON */}
            <div 
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={`w-10 h-10 rounded border-2 shrink-0 flex items-center justify-center overflow-hidden transition-all relative group
                    ${isDragOver ? 'border-amber-400 bg-amber-900/50 scale-105' : 'border-slate-700 bg-slate-950'}
                `}
            >
                {item.imageSrc ? (
                    <img src={item.imageSrc} alt={item.name} className="w-full h-full object-contain" />
                ) : (
                    <div className="text-slate-600 group-hover:text-slate-400">{getTypeIcon(item.type)}</div>
                )}
                
                {/* Hover hint */}
                <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 flex items-center justify-center pointer-events-none">
                    <span className="text-[8px] text-white font-bold uppercase text-center leading-none">Drop<br/>Icon</span>
                </div>
            </div>

            {/* 2. INFO & CLICK TO EXPAND */}
            <div className="flex-1 min-w-0 cursor-pointer" onClick={() => setExpanded(!expanded)}>
                <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-200 truncate">{item.name}</span>
                    <span className="text-[10px] uppercase font-bold text-slate-500 bg-slate-800 px-1.5 rounded">{item.type}</span>
                    {item.isEquipped && <span className="text-[9px] uppercase font-bold text-emerald-400 border border-emerald-500/30 px-1 rounded">Equipped</span>}
                </div>
                <div className="text-xs text-slate-500 truncate flex gap-2">
                    <span>Qty: {item.qty}</span>
                    {item.stats?.damage && <span>• {item.stats.damage} {item.stats.damageType?.substring(0,3)}</span>}
                    {item.stats?.acBase && <span>• AC {item.stats.acBase}</span>}
                </div>
            </div>

            {/* 3. QUICK ACTIONS */}
            <div className="flex items-center gap-1">
                {onEquip && (item.type === 'weapon' || item.type === 'armor') && (
                    <button 
                        onClick={() => onEquip(item.id)}
                        title={item.isEquipped ? "Unequip" : "Equip"}
                        className={`p-1.5 rounded hover:bg-slate-700 ${item.isEquipped ? 'text-emerald-400' : 'text-slate-500'}`}
                    >
                        <Shield size={14} />
                    </button>
                )}
                <button onClick={() => setExpanded(!expanded)} className="p-1 text-slate-500 hover:text-white">
                    {expanded ? <ChevronDown size={14}/> : <ChevronRight size={14}/>}
                </button>
            </div>
        </div>

        {/* EXPANDED DETAILS */}
        {expanded && (
            <div className="p-3 border-t border-slate-700 space-y-3 bg-slate-900/50 animate-in slide-in-from-top-1 fade-in duration-200">
                
                {/* BASIC EDIT */}
                <div className="grid grid-cols-4 gap-2">
                    <div className="col-span-3">
                         <label className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Name</label>
                         <input 
                            value={item.name}
                            onChange={(e) => onUpdate({...item, name: e.target.value})}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-white outline-none focus:border-amber-500"
                         />
                    </div>
                    <div>
                         <label className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Qty</label>
                         <input 
                            type="number"
                            value={item.qty}
                            onChange={(e) => onUpdate({...item, qty: parseInt(e.target.value) || 1})}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-center text-white outline-none focus:border-amber-500"
                         />
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <div>
                        <label className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Type</label>
                        <select 
                            value={item.type}
                            onChange={(e) => onUpdate({...item, type: e.target.value as ItemType})}
                            className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-300 outline-none focus:border-amber-500"
                        >
                            <option value="item">Item</option>
                            <option value="weapon">Weapon</option>
                            <option value="armor">Armor</option>
                            <option value="consumable">Consumable</option>
                            <option value="loot">Loot</option>
                        </select>
                    </div>
                    {/* Distribution Logic (Party Loot Only) */}
                    {onDistribute && possibleRecipients && (
                        <div>
                            <label className="text-[9px] uppercase font-bold text-amber-500 block mb-1">Give To</label>
                            <select 
                                className="w-full bg-amber-900/20 border border-amber-700/50 rounded px-2 py-1 text-xs text-amber-200 outline-none focus:border-amber-500"
                                onChange={(e) => {
                                    if(e.target.value) {
                                        onDistribute(item.id, e.target.value);
                                        e.target.value = '';
                                    }
                                }}
                                defaultValue=""
                            >
                                <option value="" disabled>Select Hero...</option>
                                {possibleRecipients.map(h => <option key={h.id} value={h.id}>{h.name}</option>)}
                            </select>
                        </div>
                    )}
                </div>

                {/* CONDITIONAL STATS */}
                {item.type === 'weapon' && (
                    <div className="bg-slate-950 p-2 rounded border border-slate-800 grid grid-cols-3 gap-2">
                         <input placeholder="1d8" value={item.stats?.damage || ''} onChange={e => updateStat('damage', e.target.value)} className="bg-transparent border-b border-slate-700 text-xs text-white placeholder-slate-600 outline-none text-center" />
                         <input placeholder="slashing" value={item.stats?.damageType || ''} onChange={e => updateStat('damageType', e.target.value)} className="bg-transparent border-b border-slate-700 text-xs text-white placeholder-slate-600 outline-none text-center" />
                         <input placeholder="Range (5ft)" value={item.stats?.range || ''} onChange={e => updateStat('range', e.target.value)} className="bg-transparent border-b border-slate-700 text-xs text-white placeholder-slate-600 outline-none text-center" />
                         <input placeholder="Properties (Light, Finesse)" value={item.stats?.properties?.join(', ') || ''} onChange={e => updateStat('properties', e.target.value.split(',').map(s=>s.trim()))} className="col-span-3 bg-transparent border-b border-slate-700 text-xs text-white placeholder-slate-600 outline-none" />
                    </div>
                )}

                {item.type === 'armor' && (
                    <div className="bg-slate-900 p-2 rounded border border-slate-800 flex gap-2">
                        <div className="flex-1">
                            <label className="text-[9px] uppercase font-bold text-slate-500">AC</label>
                            <input type="number" value={item.stats?.acBase || 10} onChange={e => updateStat('acBase', parseInt(e.target.value))} className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs" />
                        </div>
                        <div className="flex-1">
                            <label className="text-[9px] uppercase font-bold text-slate-500">Category</label>
                            <select value={item.stats?.category || 'Light'} onChange={e => updateStat('category', e.target.value)} className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs">
                                <option>Light</option><option>Medium</option><option>Heavy</option><option>Shield</option>
                            </select>
                        </div>
                    </div>
                )}

                {/* DESCRIPTION */}
                <div>
                     <label className="text-[9px] uppercase font-bold text-slate-500 block mb-1">Notes / Description</label>
                     <textarea 
                        rows={2}
                        value={item.description || ''}
                        onChange={(e) => onUpdate({...item, description: e.target.value})}
                        className="w-full bg-slate-950 border border-slate-700 rounded px-2 py-1 text-xs text-slate-300 outline-none resize-none focus:border-amber-500"
                     />
                </div>

                {onDelete && (
                    <button 
                        onClick={() => { if(confirm("Delete item?")) onDelete(item.id); }}
                        className="w-full py-1.5 flex items-center justify-center gap-2 text-[10px] font-bold uppercase text-red-400 hover:bg-red-900/30 rounded transition-colors"
                    >
                        <Trash2 size={12}/> Delete Item
                    </button>
                )}

            </div>
        )}
    </div>
  );
};
