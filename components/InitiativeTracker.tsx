
import React, { useState } from 'react';
import { Token } from '../types';
import * as RPG from '../utils/rpgSystem';
import { Dices, RotateCw, ArrowDownAz, Shield, X, Plus } from 'lucide-react';

interface InitiativeTrackerProps {
    tokens: Token[];
    combatList: string[];
    turnIndex: number;
    onUpdateCombat: (list: string[], turn: number) => void;
    onUpdateToken: (token: Token) => void;
    selectedTokenIds: string[]; // NEW: For adding selected tokens
}

export const InitiativeTracker: React.FC<InitiativeTrackerProps> = ({
    tokens, combatList, turnIndex, onUpdateCombat, onUpdateToken, selectedTokenIds
}) => {
    const [round, setRound] = useState(1);

    // Filter tokens that are actually in combat list
    const combatants = combatList
        .map(id => tokens.find(t => t.id === id))
        .filter(t => t !== undefined) as Token[];

    const handleAddSelected = () => {
        // Filter out IDs already in combat
        const newIds = selectedTokenIds.filter(id => !combatList.includes(id));
        if (newIds.length === 0) return;
        
        onUpdateCombat([...combatList, ...newIds], turnIndex);
    };

    const handleRemove = (id: string) => {
        const newList = combatList.filter(c => c !== id);
        // Adjust turn index if needed
        let newTurn = turnIndex;
        if (turnIndex >= newList.length) newTurn = 0;
        
        onUpdateCombat(newList, newTurn);
    };

    const handleRollInitiative = () => {
        const updates: Token[] = [];
        
        // Only roll for combatants currently in the list
        const rolled = combatants.map(c => {
            const dexMod = RPG.getMod(c.stats.dex);
            const roll = Math.floor(Math.random() * 20) + 1;
            const total = roll + dexMod;
            
            updates.push({ ...c, initiative: total });
            return { id: c.id, total, dex: c.stats.dex };
        });

        // Batch update
        updates.forEach(onUpdateToken);

        // Sort: Total Descending
        rolled.sort((a, b) => {
            if (b.total !== a.total) return b.total - a.total;
            return b.dex - a.dex;
        });

        // Update List Order
        onUpdateCombat(rolled.map(r => r.id), 0);
        setRound(1);
    };

    const handleSort = () => {
        const sorted = [...combatants].sort((a, b) => {
             if (b.initiative !== a.initiative) return b.initiative - a.initiative;
             return a.stats.dex - b.stats.dex; 
        });
        onUpdateCombat(sorted.map(t => t.id), 0);
    };

    const nextTurn = () => {
        if (combatList.length === 0) return;
        let next = turnIndex + 1;
        if (next >= combatList.length) {
            next = 0;
            setRound(r => r + 1);
        }
        onUpdateCombat(combatList, next);
    };

    const updateInitiative = (id: string, val: number) => {
        const t = tokens.find(tk => tk.id === id);
        if (t) onUpdateToken({ ...t, initiative: val });
    };

    return (
        <div className="flex flex-col h-full bg-slate-900">
            {/* CONTROLS */}
            <div className="p-2 border-b border-slate-700 space-y-2">
                <button 
                    onClick={handleAddSelected}
                    disabled={selectedTokenIds.length === 0}
                    className="w-full py-2 bg-emerald-800 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-emerald-100 rounded text-xs font-bold uppercase flex items-center justify-center gap-2 border border-emerald-600/50"
                >
                    <Plus size={14} /> Add Selected ({selectedTokenIds.length})
                </button>

                <div className="flex gap-2">
                    <button 
                        onClick={handleRollInitiative}
                        disabled={combatList.length === 0}
                        className="flex-1 py-1.5 bg-amber-700 hover:bg-amber-600 disabled:opacity-50 text-white rounded text-xs font-bold uppercase flex items-center justify-center gap-2"
                    >
                        <Dices size={14} /> Roll List
                    </button>
                    <button 
                        onClick={handleSort}
                        title="Sort by Value"
                        className="px-2 bg-slate-700 hover:bg-slate-600 text-slate-300 rounded"
                    >
                        <ArrowDownAz size={14} />
                    </button>
                </div>
            </div>

            {/* ROUND COUNTER */}
            <div className="bg-slate-950 px-3 py-1 text-center text-[10px] font-bold text-slate-500 uppercase tracking-widest border-b border-slate-800">
                Round {round}
            </div>

            {/* LIST */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1 custom-scrollbar">
                {combatants.map((c, idx) => {
                    const isTurn = idx === turnIndex;
                    return (
                        <div 
                            key={c.id}
                            className={`flex items-center gap-2 p-2 rounded border transition-all group ${isTurn ? 'bg-amber-900/20 border-amber-500 shadow-lg scale-[1.02]' : 'bg-slate-800 border-slate-700 opacity-80'}`}
                        >
                            <div className={`text-xl font-bold w-8 text-center ${isTurn ? 'text-amber-500' : 'text-slate-500'}`}>
                                <input 
                                    type="number"
                                    value={c.initiative}
                                    onChange={(e) => updateInitiative(c.id, parseInt(e.target.value) || 0)}
                                    className="w-full bg-transparent text-center outline-none appearance-none"
                                />
                            </div>
                            
                            <div className="flex-1 min-w-0">
                                <div className={`text-xs font-bold truncate ${isTurn ? 'text-white' : 'text-slate-300'}`}>
                                    {c.name}
                                </div>
                                <div className="text-[10px] text-slate-500 flex items-center gap-2">
                                    <span className="flex items-center gap-0.5"><Shield size={8}/> AC {c.armorClass}</span>
                                    <span>HP {c.hp.current}/{c.hp.max}</span>
                                </div>
                            </div>
                            
                            <button 
                                onClick={() => handleRemove(c.id)}
                                className="opacity-0 group-hover:opacity-100 p-1 hover:text-red-400 text-slate-500 transition-opacity"
                            >
                                <X size={12}/>
                            </button>
                        </div>
                    );
                })}
                {combatants.length === 0 && (
                    <div className="text-center py-8 px-4 text-xs text-slate-600 italic border-2 border-dashed border-slate-800 rounded m-2">
                        Select tokens on the map, then click <strong className="text-emerald-500">Add Selected</strong> to begin.
                    </div>
                )}
            </div>

            {/* NEXT BUTTON */}
            <div className="p-2 border-t border-slate-700">
                <button 
                    onClick={nextTurn}
                    disabled={combatList.length === 0}
                    className="w-full py-3 bg-blue-700 hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed text-white rounded font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg"
                >
                    Next Turn <RotateCw size={16} />
                </button>
            </div>
        </div>
    );
};
