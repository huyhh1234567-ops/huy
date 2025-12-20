
import React, { useState } from 'react';
import { Token, Ability, MonsterAction } from '../types';
import * as RPG from '../utils/rpgSystem';
import { Shield, Heart, Footprints, X } from 'lucide-react';

interface MonsterSheetProps {
  token: Token;
  assetUrl?: string;
  onClose: () => void;
  onUpdate: (token: Token) => void;
  onActionClick?: (action: MonsterAction) => void; // Hook for triggering rolls
}

const ABILITIES: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha'];

export const MonsterSheet: React.FC<MonsterSheetProps> = ({ token, assetUrl, onClose, onUpdate, onActionClick }) => {
  const [data, setData] = useState<Token>(token);

  const save = () => {
    onUpdate(data);
    onClose();
  };

  const handleActionRoll = (action: MonsterAction) => {
      // Create a combat action and pass it up if needed, or handle simple roll here
      // Ideally, this connects to the main CombatManager logic, but for now we can alert or log
      // In a real VTT, this would prep the dice roller.
      console.log("Rolled action:", action);
  };

  // Styles
  const paperBg = "bg-[#fdf1dc]";
  const redText = "text-[#58180D]";
  const redBorder = "border-[#58180D]";
  const divider = <hr className={`border-t-2 ${redBorder} my-2 opacity-80`} />;
  const taperedDivider = <div className="h-1 w-full bg-gradient-to-r from-transparent via-[#58180D] to-transparent my-3 opacity-80"></div>;

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 font-serif">
      <div className={`w-full max-w-2xl max-h-[90vh] flex flex-col rounded-sm shadow-2xl overflow-hidden ${paperBg} text-black relative`}>
        
        {/* Close Button */}
        <button onClick={save} className="absolute top-2 right-2 p-1 hover:bg-black/10 rounded-full z-10">
            <X size={24} className={redText} />
        </button>

        <div className="flex-1 overflow-y-auto p-6 custom-scrollbar">
            
            {/* HEADER */}
            <div className="flex gap-6 mb-4">
                <div className="w-24 h-24 shrink-0 bg-white border-2 border-[#58180D] shadow-inner p-1">
                     {assetUrl ? <img src={assetUrl} className="w-full h-full object-cover" /> : <div className="w-full h-full bg-slate-200"/>}
                </div>
                <div className="flex-1">
                    <input 
                        value={data.name} 
                        onChange={e => setData({...data, name: e.target.value})}
                        className={`text-3xl font-bold uppercase tracking-wider bg-transparent border-b border-dashed border-slate-400 w-full outline-none ${redText}`}
                        placeholder="MONSTER NAME"
                    />
                    <div className="italic text-sm mt-1 flex gap-1">
                        <select 
                            value={data.sizeCategory} 
                            onChange={e => setData({...data, sizeCategory: e.target.value as any})}
                            className="bg-transparent outline-none"
                        >
                            <option>Tiny</option><option>Small</option><option>Medium</option><option>Large</option><option>Huge</option><option>Gargantuan</option>
                        </select>
                        <input value={data.creatureType} onChange={e => setData({...data, creatureType: e.target.value})} className="bg-transparent w-24 outline-none" placeholder="fiend" />, 
                        <input value={data.alignment} onChange={e => setData({...data, alignment: e.target.value})} className="bg-transparent w-32 outline-none" placeholder="chaotic evil" />
                    </div>
                </div>
            </div>

            {taperedDivider}

            {/* VITALS */}
            <div className="space-y-1 text-[#58180D] text-sm">
                <div className="flex items-center gap-2">
                    <span className="font-bold">Armor Class</span>
                    <input type="number" value={data.armorClass} onChange={e => setData({...data, armorClass: parseInt(e.target.value)})} className="w-12 bg-transparent border-b border-black text-center font-bold"/>
                    <span className="italic text-gray-600">(natural armor)</span>
                </div>
                <div className="flex items-center gap-2">
                    <span className="font-bold">Hit Points</span>
                    <div className="flex items-center">
                        <input type="number" value={data.hp.current} onChange={e => setData({...data, hp: {...data.hp, current: parseInt(e.target.value)}})} className="w-12 bg-transparent border-b border-black text-center"/>
                        <span>/</span>
                        <input type="number" value={data.hp.max} onChange={e => setData({...data, hp: {...data.hp, max: parseInt(e.target.value)}})} className="w-12 bg-transparent border-b border-black text-center"/>
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="font-bold">Speed</span>
                    <input type="number" value={data.speed} onChange={e => setData({...data, speed: parseInt(e.target.value)})} className="w-12 bg-transparent border-b border-black text-center"/> ft.
                </div>
            </div>

            {taperedDivider}

            {/* ABILITY SCORES */}
            <div className="flex justify-between px-2 text-[#58180D]">
                {ABILITIES.map(abil => {
                    const mod = RPG.getMod(data.stats[abil]);
                    return (
                        <div key={abil} className="flex flex-col items-center">
                            <span className="font-bold uppercase text-xs">{abil}</span>
                            <div className="flex items-baseline gap-1">
                                <input 
                                    type="number" 
                                    value={data.stats[abil]} 
                                    onChange={e => setData({...data, stats: {...data.stats, [abil]: parseInt(e.target.value)}})}
                                    className="w-8 text-lg font-bold bg-transparent text-center outline-none"
                                />
                                <span className="text-xs">({mod >= 0 ? `+${mod}` : mod})</span>
                            </div>
                        </div>
                    )
                })}
            </div>

            {taperedDivider}

            {/* DETAILS */}
            <div className="space-y-1 text-sm">
                 <div className="flex gap-2"><span className="font-bold text-[#58180D]">Senses</span> <input value={data.senses} onChange={e => setData({...data, senses: e.target.value})} className="flex-1 bg-transparent border-b border-dashed border-gray-400 outline-none"/></div>
                 <div className="flex gap-2"><span className="font-bold text-[#58180D]">Languages</span> <input value={data.languages} onChange={e => setData({...data, languages: e.target.value})} className="flex-1 bg-transparent border-b border-dashed border-gray-400 outline-none"/></div>
                 <div className="flex gap-2 items-center">
                     <span className="font-bold text-[#58180D]">Challenge</span> 
                     <input type="number" value={data.challengeRating} onChange={e => setData({...data, challengeRating: parseFloat(e.target.value)})} className="w-12 bg-transparent border-b border-black text-center"/> 
                     <span className="text-gray-600">({data.xpValue} XP)</span>
                 </div>
            </div>

            {taperedDivider}

            {/* TRAITS */}
            <div className="space-y-3 mb-6">
                {data.monsterTraits.map((trait, idx) => (
                    <div key={idx} className="text-sm">
                        <span className="font-bold italic text-[#58180D]">{trait.name}.</span> {trait.description}
                    </div>
                ))}
                <button 
                    onClick={() => setData({...data, monsterTraits: [...data.monsterTraits, {name: 'New Trait', description: 'Description'}]})}
                    className="text-xs text-gray-400 hover:text-black"
                >+ Add Trait</button>
            </div>

            {/* ACTIONS */}
            <h3 className={`text-2xl font-bold uppercase border-b-2 ${redBorder} mb-4 ${redText}`}>Actions</h3>
            <div className="space-y-4">
                {data.monsterActions.map((action, idx) => (
                    <div key={action.id} className="text-sm group relative pl-2 hover:bg-[#58180D]/5 rounded p-1 transition-colors">
                        <div className="flex items-baseline gap-2">
                             <input 
                                value={action.name} 
                                onChange={e => {
                                    const newActions = [...data.monsterActions];
                                    newActions[idx].name = e.target.value;
                                    setData({...data, monsterActions: newActions});
                                }}
                                className={`font-bold italic ${redText} bg-transparent outline-none w-1/3`}
                             />
                             <span className="text-xs text-gray-500 uppercase font-bold tracking-wide">[{action.type}]</span>
                        </div>
                        
                        <div className="flex gap-4 text-xs mt-1 mb-1 text-gray-700 font-mono">
                            <label>Hit: +<input type="number" value={action.toHit} onChange={e => {const n=[...data.monsterActions]; n[idx].toHit=parseInt(e.target.value); setData({...data, monsterActions:n})}} className="w-8 bg-transparent border-b border-gray-300 text-center"/></label>
                            <label>Reach: <input type="number" value={action.reach} onChange={e => {const n=[...data.monsterActions]; n[idx].reach=parseInt(e.target.value); setData({...data, monsterActions:n})}} className="w-8 bg-transparent border-b border-gray-300 text-center"/> ft</label>
                            <label>Dmg: <input value={action.hitDamage} onChange={e => {const n=[...data.monsterActions]; n[idx].hitDamage=e.target.value; setData({...data, monsterActions:n})}} className="w-16 bg-transparent border-b border-gray-300 text-center"/></label>
                        </div>
                        
                        <textarea 
                             value={action.desc} 
                             onChange={e => {
                                const newActions = [...data.monsterActions];
                                newActions[idx].desc = e.target.value;
                                setData({...data, monsterActions: newActions});
                            }}
                             className="w-full bg-transparent outline-none resize-none text-gray-900"
                             rows={2}
                        />

                        <button 
                            onClick={() => {
                                const newActions = data.monsterActions.filter(a => a.id !== action.id);
                                setData({...data, monsterActions: newActions});
                            }}
                            className="absolute top-1 right-1 opacity-0 group-hover:opacity-100 text-red-500"
                        >
                            <X size={14}/>
                        </button>
                    </div>
                ))}
                <button 
                    onClick={() => setData({...data, monsterActions: [...data.monsterActions, {id: crypto.randomUUID(), name: 'Attack', type: 'melee', desc: 'Melee Weapon Attack: +5 to hit, reach 5 ft., one target. Hit: 6 (1d6 + 3) slashing damage.', toHit: 5, reach: 5, hitDamage: '1d6+3'}]})}
                    className="w-full py-2 border border-dashed border-[#58180D] text-[#58180D] font-bold text-xs uppercase hover:bg-[#58180D] hover:text-[#fdf1dc] transition-colors"
                >
                    + Add Action
                </button>
            </div>

        </div>
      </div>
    </div>
  );
};
