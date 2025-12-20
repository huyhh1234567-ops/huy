
import React, { useState, useEffect } from 'react';
import { Token, Item, Ability, Spell, ItemType } from '../types';
import * as RPG from '../utils/rpgSystem';
import { Shield, Zap, Save, Plus, Trash2, Backpack, Sparkles, BookOpen, Skull, Heart, ChevronUp, User, Footprints } from 'lucide-react';
import { ItemRow } from './ItemRow';

interface CharacterSheetProps {
  token: Token | null;
  assetUrl?: string;
  onClose: () => void;
  onUpdate: (token: Token) => void;
}

const STAT_KEYS: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const CharacterSheet: React.FC<CharacterSheetProps> = ({ token, assetUrl, onClose, onUpdate }) => {
  if (!token) return null;
  const [data, setData] = useState<Token>(token);
  const [activeTab, setActiveTab] = useState<'main' | 'spells' | 'inventory' | 'bio'>('main');

  const handleSave = () => {
    onUpdate(data);
    onClose();
  };

  // --- HELPERS ---
  const updateStat = (key: Ability, val: number) => setData({ ...data, stats: { ...data.stats, [key]: val } });
  
  // MANUAL LEVEL UP (Calls System Logic)
  const performLevelUp = () => {
      const nextLevel = data.level + 1;
      if (nextLevel > 20) return;

      const levelsGained = 1;
      const conMod = RPG.getMod(data.stats.con);
      const hpGain = Math.floor(data.hitDice.face / 2) + 1 + conMod;

      setData({
          ...data,
          level: nextLevel,
          proficiencyBonus: RPG.calculateProficiency(nextLevel),
          hp: {
              ...data.hp,
              max: data.hp.max + Math.max(1, hpGain),
              current: data.hp.current + Math.max(1, hpGain)
          }
      });
  };

  const handleGainXP = (amount: number) => {
      const updatedToken = RPG.gainXP(data, amount);
      setData(updatedToken);
  };

  // --- SPELLBOOK LOGIC ---
  const addSpell = () => {
      const newSpell: Spell = {
          id: crypto.randomUUID(),
          name: 'New Spell',
          level: 0,
          school: 'Evocation',
          castingTime: '1 Action',
          range: '60 ft',
          components: 'V, S',
          duration: 'Instant',
          description: '',
          damage: '1d6',
          damageType: 'fire',
          attackType: 'ranged',
          scaling: true,
          prepared: true
      };
      setData({...data, spells: [...data.spells, newSpell]});
  };

  const updateSpell = (id: string, updates: Partial<Spell>) => {
      setData({...data, spells: data.spells.map(s => s.id === id ? { ...s, ...updates } : s)});
  };

  const toggleSlot = (level: number, idx: number) => {
      if (!data.spellSlots) return; // Safety check
      const slots = data.spellSlots[level];
      if (!slots) return;
      const newCurrent = idx < slots.current ? idx : idx + 1;
      setData({
          ...data, 
          spellSlots: { 
              ...data.spellSlots, 
              [level]: { ...slots, current: Math.max(0, Math.min(slots.max, newCurrent)) } 
          } 
      });
  };

  // --- INVENTORY LOGIC ---
  const addItem = () => setData({ ...data, inventory: [...data.inventory, { 
      id: crypto.randomUUID(), 
      name: 'New Item', 
      qty: 1, 
      type: 'item', 
      isEquipped: false, 
      description: '' 
  }] });
  
  const handleItemUpdate = (updatedItem: Item) => {
      setData({ ...data, inventory: data.inventory.map(i => i.id === updatedItem.id ? updatedItem : i) });
  };
  
  const handleItemDelete = (id: string) => {
      setData({ ...data, inventory: data.inventory.filter(i => i.id !== id) });
  };
  
  const handleItemEquip = (id: string) => {
      const item = data.inventory.find(i => i.id === id);
      if(item) {
          handleItemUpdate({ ...item, isEquipped: !item.isEquipped });
      }
  };

  // --- DERIVED MATH ---
  const combatActions = RPG.getCombatActions(data);
  const spellDC = 8 + RPG.getMod(data.stats[data.spellcastingAbility] || 10) + data.proficiencyBonus;
  const spellAtk = RPG.getMod(data.stats[data.spellcastingAbility] || 10) + data.proficiencyBonus;

  // --- XP VISUALIZATION ---
  const currentLevel = data.level;
  const xpCurrent = data.xp.current;
  const xpPrevLevel = RPG.XP_TABLE[currentLevel - 1] || 0;
  const xpNextLevel = RPG.XP_TABLE[currentLevel] || 355000;
  const xpProgress = xpCurrent - xpPrevLevel;
  const xpNeeded = xpNextLevel - xpPrevLevel;
  const percentComplete = Math.min(100, Math.max(0, (xpProgress / xpNeeded) * 100));

  // --- STYLES ---
  const bgClass = "bg-slate-900 text-slate-200 font-sans";
  const inputClass = "bg-black/30 border border-slate-700 rounded px-2 py-1 text-sm focus:border-amber-500 outline-none w-full";
  const labelClass = "text-[10px] uppercase font-bold text-slate-500 tracking-wider mb-0.5 block";
  const tabClass = (tab: string) => `px-4 py-2 text-sm font-bold uppercase tracking-wide border-b-2 transition-colors ${activeTab === tab ? 'border-amber-500 text-amber-400 bg-slate-800' : 'border-transparent text-slate-500 hover:text-slate-300'}`;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4">
      <div className={`w-full max-w-6xl h-[90vh] flex flex-col rounded-xl overflow-hidden shadow-2xl border border-slate-700 ${bgClass}`}>
        
        {/* HEADER */}
        <div className="bg-slate-950 p-4 border-b border-slate-800 flex justify-between items-start gap-6">
            <div className="flex gap-4 items-center">
                <div className="w-16 h-16 rounded-full bg-slate-800 border-2 border-slate-600 overflow-hidden shadow-lg relative group">
                    {assetUrl ? (
                         <img src={assetUrl} alt={data.name} className="w-full h-full object-cover" />
                    ) : (
                         <div className="w-full h-full flex items-center justify-center bg-slate-900 text-slate-600 font-bold text-2xl">
                             {data.name.charAt(0)}
                         </div>
                    )}
                </div>
                <div>
                    <input 
                        value={data.name} 
                        onChange={e => setData({...data, name: e.target.value})}
                        className="text-3xl font-bold bg-transparent border-none outline-none placeholder-slate-600 text-white w-full"
                        placeholder="Character Name"
                    />
                    <div className="flex gap-2 text-sm text-slate-400 font-mono mt-1">
                        <input value={data.race} onChange={e => setData({...data, race: e.target.value})} className="bg-transparent w-24 outline-none border-b border-dashed border-slate-700 focus:border-amber-500" placeholder="Race" />
                        <span>•</span>
                        <input value={data.class} onChange={e => setData({...data, class: e.target.value})} className="bg-transparent w-24 outline-none border-b border-dashed border-slate-700 focus:border-amber-500" placeholder="Class" />
                        <span>•</span>
                        <span className="text-amber-500 font-bold">Lvl {data.level}</span>
                    </div>
                </div>
            </div>

            {/* XP BAR */}
            <div className="flex-1 max-w-md">
                <div className="flex justify-between text-[10px] font-bold uppercase text-slate-500 mb-1">
                    <span>Experience Points</span>
                    {percentComplete >= 100 && data.level < 20 && (
                        <button onClick={performLevelUp} className="text-amber-400 animate-pulse flex items-center gap-1 hover:text-amber-300 font-bold">
                            <ChevronUp size={12}/> Level Up
                        </button>
                    )}
                    <span>{data.xp.current} / {xpNextLevel}</span>
                </div>
                <div className="h-2 bg-slate-800 rounded-full overflow-hidden relative">
                    <div 
                        className="h-full bg-amber-600 transition-all duration-500"
                        style={{ width: `${percentComplete}%` }} 
                    />
                </div>
                <div className="flex justify-end mt-1 gap-2">
                     <button onClick={() => handleGainXP(100)} className="text-[9px] px-2 py-0.5 bg-slate-800 rounded text-slate-400 hover:text-white">+100 XP</button>
                     <button onClick={() => handleGainXP(500)} className="text-[9px] px-2 py-0.5 bg-slate-800 rounded text-slate-400 hover:text-white">+500 XP</button>
                </div>
            </div>

            <div className="flex gap-2">
                 <button onClick={onClose} className="px-4 py-2 rounded border border-slate-600 hover:bg-slate-800 text-sm font-bold">Close</button>
                 <button onClick={handleSave} className="px-6 py-2 rounded bg-amber-600 hover:bg-amber-500 text-white text-sm font-bold flex items-center gap-2 shadow-lg shadow-amber-900/20">
                     <Save size={16}/> Save
                 </button>
            </div>
        </div>

        {/* NAVIGATION */}
        <div className="flex border-b border-slate-800 bg-slate-900/50">
            <button onClick={() => setActiveTab('main')} className={tabClass('main')}><User size={14} className="inline mr-2"/> Main</button>
            <button onClick={() => setActiveTab('spells')} className={tabClass('spells')}><Sparkles size={14} className="inline mr-2"/> Spells</button>
            <button onClick={() => setActiveTab('inventory')} className={tabClass('inventory')}><Backpack size={14} className="inline mr-2"/> Inventory</button>
            <button onClick={() => setActiveTab('bio')} className={tabClass('bio')}><BookOpen size={14} className="inline mr-2"/> Bio</button>
        </div>

        {/* CONTENT */}
        <div className="flex-1 overflow-y-auto p-6 bg-slate-900/80">
            
            {/* === MAIN TAB === */}
            {activeTab === 'main' && (
                <div className="grid grid-cols-12 gap-6">
                    {/* STATS COLUMN */}
                    <div className="col-span-3 space-y-4">
                        {STAT_KEYS.map(key => {
                            const mod = RPG.getMod(data.stats[key]);
                            return (
                                <div key={key} className="flex items-center bg-slate-950 border border-slate-800 rounded-lg p-2 relative group">
                                    <div className="flex-1 text-center">
                                        <div className="text-[10px] font-bold uppercase text-slate-500">{key}</div>
                                        <div className="text-2xl font-bold text-white tracking-tighter">{mod >= 0 ? `+${mod}` : mod}</div>
                                    </div>
                                    <div className="w-10 h-10 flex items-center justify-center bg-slate-900 rounded border border-slate-700 text-sm font-bold text-slate-400 group-hover:border-amber-500 group-hover:text-white transition-colors">
                                        <input 
                                            type="number" 
                                            value={data.stats[key]} 
                                            onChange={e => updateStat(key, parseInt(e.target.value) || 10)}
                                            className="w-full text-center bg-transparent outline-none" 
                                        />
                                    </div>
                                </div>
                            );
                        })}
                        <div className="bg-slate-950 p-2 rounded text-center border border-slate-800 mt-4">
                            <div className="text-[10px] text-slate-500 uppercase font-bold">Proficiency</div>
                            <div className="text-xl font-bold text-amber-500">+{data.proficiencyBonus}</div>
                        </div>
                    </div>

                    {/* COMBAT COLUMN */}
                    <div className="col-span-9 grid grid-cols-3 gap-6">
                        {/* VITALS ROW */}
                        <div className="col-span-3 grid grid-cols-5 gap-4">
                            <div className="bg-slate-800 p-3 rounded-lg border-2 border-slate-700 flex flex-col items-center relative">
                                <Shield size={20} className="text-slate-400 mb-1"/>
                                <input type="number" value={data.armorClass} onChange={e => setData({...data, armorClass: parseInt(e.target.value)})} className="text-3xl font-bold bg-transparent text-center w-full outline-none text-white"/>
                                <span className={labelClass}>AC</span>
                            </div>
                            <div className="bg-slate-800 p-3 rounded-lg border-2 border-slate-700 flex flex-col items-center">
                                <Zap size={20} className="text-yellow-500 mb-1"/>
                                <input type="number" value={data.initiative} onChange={e => setData({...data, initiative: parseInt(e.target.value)})} className="text-3xl font-bold bg-transparent text-center w-full outline-none text-white"/>
                                <span className={labelClass}>Init</span>
                            </div>
                            
                            {/* SPEED BOX (NEW) */}
                            <div className="bg-slate-800 p-3 rounded-lg border-2 border-slate-700 flex flex-col items-center relative">
                                <Footprints size={20} className="text-blue-400 mb-1"/>
                                <input type="number" value={data.speed} onChange={e => setData({...data, speed: parseInt(e.target.value)})} className="text-3xl font-bold bg-transparent text-center w-full outline-none text-white"/>
                                <span className="absolute top-2 right-2 text-[9px] text-slate-500 font-mono">ft.</span>
                                <span className={labelClass}>Speed</span>
                            </div>

                            <div className="bg-slate-800 p-3 rounded-lg border-2 border-slate-700 flex flex-col items-center">
                                <Heart size={20} className="text-red-500 mb-1"/>
                                <div className="flex items-baseline gap-1">
                                    <input type="number" value={data.hp.current} onChange={e => setData({...data, hp: {...data.hp, current: parseInt(e.target.value)}})} className="text-3xl font-bold bg-transparent text-center w-16 outline-none text-white"/>
                                    <span className="text-slate-500">/</span>
                                    <input type="number" value={data.hp.max} onChange={e => setData({...data, hp: {...data.hp, max: parseInt(e.target.value)}})} className="text-xl font-bold bg-transparent text-center w-12 outline-none text-slate-400"/>
                                </div>
                                <span className={labelClass}>HP</span>
                            </div>
                             <div className="bg-slate-800 p-3 rounded-lg border-2 border-slate-700 flex flex-col items-center">
                                <Skull size={20} className="text-slate-400 mb-1"/>
                                <div className="flex flex-col gap-1 w-full px-2">
                                    <div className="flex justify-between items-center text-[10px] text-green-400 font-bold uppercase">
                                        <span>Succ</span>
                                        <div className="flex gap-1">{[1,2,3].map(i => <div key={i} className={`w-2 h-2 rounded-full border border-green-500 ${data.deathSaves.successes >= i ? 'bg-green-500' : ''}`} onClick={() => setData({...data, deathSaves: {...data.deathSaves, successes: data.deathSaves.successes >= i ? i-1 : i}})}/>)}</div>
                                    </div>
                                    <div className="flex justify-between items-center text-[10px] text-red-400 font-bold uppercase">
                                        <span>Fail</span>
                                        <div className="flex gap-1">{[1,2,3].map(i => <div key={i} className={`w-2 h-2 rounded-full border border-red-500 ${data.deathSaves.failures >= i ? 'bg-red-500' : ''}`} onClick={() => setData({...data, deathSaves: {...data.deathSaves, failures: data.deathSaves.failures >= i ? i-1 : i}})}/>)}</div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* SKILLS */}
                        <div className="col-span-1 bg-slate-950 rounded-lg p-4 border border-slate-800 h-96 overflow-y-auto">
                            <h3 className="text-xs font-bold text-slate-400 uppercase border-b border-slate-800 pb-2 mb-2">Skills</h3>
                            <div className="space-y-1">
                                {Object.entries(data.skills || {}).map(([key, val]) => {
                                    return (
                                        <div key={key} className="flex items-center justify-between text-xs py-1 hover:bg-slate-900 rounded cursor-pointer" onClick={() => setData({...data, skills: {...data.skills, [key]: !val}})}>
                                            <span className={`text-slate-300 ${val ? 'font-bold text-white' : ''} capitalize`}>{key.replace(/([A-Z])/g, ' $1').trim()}</span>
                                            <div className={`w-2 h-2 rounded-full ${val ? 'bg-amber-500' : 'bg-slate-800 border border-slate-600'}`}/>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>

                        {/* ACTIONS LIST */}
                        <div className="col-span-2 bg-slate-950 rounded-lg p-4 border border-slate-800 h-96 overflow-y-auto">
                            <h3 className="text-xs font-bold text-slate-400 uppercase border-b border-slate-800 pb-2 mb-2">Available Actions</h3>
                            <div className="space-y-2">
                                {combatActions.map((action, idx) => (
                                    <div key={idx} className="bg-slate-900 p-2 rounded border border-slate-800 flex justify-between items-center group hover:border-slate-600">
                                        <div>
                                            <div className="font-bold text-sm text-amber-500">{action.name}</div>
                                            <div className="text-[10px] text-slate-500 uppercase">{action.type} • {action.range}</div>
                                        </div>
                                        <div className="text-right text-xs font-mono text-slate-300">
                                            <div>{RPG.formatBonus(action.toHitBonus)} Hit</div>
                                            <div>{action.damageDice}{RPG.formatBonus(action.damageBonus)} {action.damageType.substring(0,3)}</div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {/* ... (Rest of Tabs kept same) ... */}
            {activeTab === 'spells' && (
                <div className="space-y-6">
                    {/* SPELL STATS HEADER */}
                    <div className="grid grid-cols-4 gap-4 bg-slate-950 p-4 rounded-lg border border-slate-800">
                        <div>
                             <label className={labelClass}>Spell Ability</label>
                             <select 
                                value={data.spellcastingAbility}
                                onChange={e => setData({...data, spellcastingAbility: e.target.value as Ability})}
                                className={inputClass}
                             >
                                 {STAT_KEYS.map(k => <option key={k} value={k}>{k.toUpperCase()}</option>)}
                             </select>
                        </div>
                        <div className="text-center">
                            <label className={labelClass}>Save DC</label>
                            <div className="text-2xl font-bold text-white">{spellDC}</div>
                        </div>
                        <div className="text-center">
                            <label className={labelClass}>Attack Mod</label>
                            <div className="text-2xl font-bold text-white">+{spellAtk}</div>
                        </div>
                        <div className="flex items-center justify-end">
                            <button onClick={addSpell} className="px-3 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded flex items-center gap-1">
                                <Plus size={14}/> Add Spell
                            </button>
                        </div>
                    </div>

                    {/* SPELL SLOTS TRACKER */}
                    <div className="bg-slate-950 p-4 rounded-lg border border-slate-800 flex gap-6 overflow-x-auto">
                        {[1,2,3,4,5,6,7,8,9].map(level => {
                            const slots = (data.spellSlots && data.spellSlots[level]) || { current: 0, max: 0 };
                            return (
                                <div key={level} className="flex flex-col items-center gap-1 min-w-[50px]">
                                    <span className="text-[10px] font-bold text-slate-500 uppercase">Lvl {level}</span>
                                    <div className="flex flex-col gap-1">
                                        {Array.from({length: slots.max}).map((_, i) => (
                                            <div 
                                                key={i} 
                                                onClick={() => toggleSlot(level, i)}
                                                className={`w-3 h-3 rounded-full border cursor-pointer transition-colors ${i < slots.current ? 'bg-indigo-500 border-indigo-400' : 'bg-slate-900 border-slate-700'}`}
                                            />
                                        ))}
                                        {slots.max === 0 && <span className="text-[9px] text-slate-700">-</span>}
                                    </div>
                                    <input 
                                        type="number" 
                                        value={slots.max} 
                                        onChange={e => setData({...data, spellSlots: {...(data.spellSlots || {}), [level]: { ...slots, max: parseInt(e.target.value) || 0, current: parseInt(e.target.value) || 0 }}})}
                                        className="w-8 text-center bg-transparent border-b border-slate-700 text-[10px] text-slate-400 focus:border-indigo-500 outline-none mt-1"
                                    />
                                </div>
                            )
                        })}
                    </div>

                    {/* SPELL LIST */}
                    <div className="space-y-4">
                        {[0,1,2,3,4,5,6,7,8,9].map(level => {
                            const spells = data.spells.filter(s => s.level === level);
                            if (spells.length === 0) return null;
                            return (
                                <div key={level}>
                                    <h3 className="text-sm font-bold text-indigo-400 border-b border-indigo-900/50 pb-1 mb-2">
                                        {level === 0 ? 'Cantrips' : `Level ${level}`}
                                    </h3>
                                    <div className="grid grid-cols-2 gap-2">
                                        {spells.map(spell => (
                                            <div key={spell.id} className="bg-slate-900 p-3 rounded border border-slate-800 hover:border-indigo-500/50 group transition-colors">
                                                <div className="flex justify-between items-start mb-2">
                                                    <input 
                                                        value={spell.name} 
                                                        onChange={e => updateSpell(spell.id, { name: e.target.value })}
                                                        className="font-bold text-slate-200 bg-transparent outline-none w-full"
                                                    />
                                                    <button onClick={() => setData({...data, spells: data.spells.filter(s => s.id !== spell.id)})} className="text-slate-600 hover:text-red-500 opacity-0 group-hover:opacity-100">
                                                        <Trash2 size={12}/>
                                                    </button>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-500 mb-2">
                                                    <input value={spell.castingTime} onChange={e => updateSpell(spell.id, { castingTime: e.target.value })} className="bg-transparent border-b border-slate-800 focus:border-indigo-500 outline-none" placeholder="Time"/>
                                                    <input value={spell.range} onChange={e => updateSpell(spell.id, { range: e.target.value })} className="bg-transparent border-b border-slate-800 focus:border-indigo-500 outline-none" placeholder="Range"/>
                                                </div>
                                                <div className="flex gap-2">
                                                    <input value={spell.damage} onChange={e => updateSpell(spell.id, { damage: e.target.value })} className="bg-slate-950 px-2 py-1 rounded text-xs text-center w-16 outline-none text-red-300" placeholder="dmg"/>
                                                    <select value={spell.damageType} onChange={e => updateSpell(spell.id, { damageType: e.target.value })} className="bg-slate-950 text-[10px] rounded outline-none text-slate-400">
                                                        <option value="fire">Fire</option>
                                                        <option value="cold">Cold</option>
                                                        <option value="lightning">Lightning</option>
                                                        <option value="necrotic">Necrotic</option>
                                                        <option value="radiant">Radiant</option>
                                                        <option value="force">Force</option>
                                                        <option value="psychic">Psychic</option>
                                                    </select>
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>
                            )
                        })}
                    </div>
                </div>
            )}

            {activeTab === 'inventory' && (
                <div className="space-y-4">
                     <div className="flex justify-end">
                         <button onClick={addItem} className="px-3 py-1 bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold rounded flex items-center gap-1">
                            <Plus size={14}/> Add Item
                        </button>
                     </div>
                     <div className="space-y-1">
                        {data.inventory.map(item => (
                            <ItemRow 
                                key={item.id} 
                                item={item}
                                onUpdate={handleItemUpdate}
                                onDelete={handleItemDelete}
                                onEquip={handleItemEquip}
                            />
                        ))}
                        {data.inventory.length === 0 && <div className="text-center text-slate-600 text-xs italic">Empty Inventory</div>}
                     </div>
                </div>
            )}

            {activeTab === 'bio' && (
                <div className="grid grid-cols-2 gap-6 h-full">
                    <div className="flex flex-col gap-2">
                        <label className={labelClass}>Traits & Personality</label>
                        <textarea 
                            value={data.traits} 
                            onChange={e => setData({...data, traits: e.target.value})}
                            className="flex-1 bg-slate-950 border border-slate-800 rounded p-4 outline-none resize-none focus:border-amber-500 text-sm leading-relaxed"
                            placeholder="Personality traits, ideals, bonds, flaws..."
                        />
                    </div>
                    <div className="flex flex-col gap-2">
                         <label className={labelClass}>Features & Notes</label>
                        <textarea 
                            value={data.features} 
                            onChange={e => setData({...data, features: e.target.value})}
                            className="flex-1 bg-slate-950 border border-slate-800 rounded p-4 outline-none resize-none focus:border-amber-500 text-sm leading-relaxed"
                             placeholder="Class features, feats, campaign notes..."
                        />
                    </div>
                </div>
            )}

        </div>
      </div>
    </div>
  );
};
