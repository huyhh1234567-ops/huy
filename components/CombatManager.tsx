
import React from 'react';
import { Token } from '../types';
import * as RPG from '../utils/rpgSystem';
import { Swords, Crosshair, X } from 'lucide-react';
import { InitiativeTracker } from './InitiativeTracker';

interface CombatManagerProps {
  tokens: Token[];
  activeTokenId: string | null;
  onUpdateToken: (token: Token) => void;
  combatList: string[]; 
  setCombatList: (list: string[]) => void;
  turnIndex: number;
  onTurnChange: (newIndex: number) => void; // CHANGED from setTurnIndex
  // New props for targeting
  onActionSelect: (action: RPG.CombatAction) => void;
  isTargeting: boolean;
  targetingActionId: string | null;
  onCancel: () => void;
  // Range Visualization
  onHoverAction: (range: number | null) => void;
}

export const CombatManager: React.FC<CombatManagerProps> = ({ 
    tokens, activeTokenId, onUpdateToken, combatList, setCombatList, turnIndex, onTurnChange,
    onActionSelect, isTargeting, targetingActionId, onCancel, onHoverAction
}) => {
    
    const activeToken = tokens.find(t => t.id === activeTokenId);
    const actions = activeToken ? RPG.getCombatActions(activeToken) : [];

    const handleUpdateCombat = (list: string[], turn: number) => {
        setCombatList(list);
        onTurnChange(turn);
    };

    return (
        <div className="flex flex-col h-1/2 border-t border-slate-700 bg-slate-900">
            {/* ACTION BAR (When Token Selected) */}
            <div className="p-2 border-b border-slate-700 bg-slate-800">
                <h3 className="text-xs font-bold text-slate-400 uppercase mb-2 flex items-center gap-2">
                    <Swords size={12} /> Active Actions
                </h3>
                
                {!activeToken && <div className="text-xs text-slate-500 italic">Select a token to see actions.</div>}
                
                {activeToken && (
                    <div className="grid grid-cols-2 gap-2">
                        {actions.map(action => {
                            const isActive = targetingActionId === action.id;
                            return (
                                <button
                                    key={action.id}
                                    onClick={() => onActionSelect(action)}
                                    onMouseEnter={() => onHoverAction(RPG.parseRange(action.range))}
                                    onMouseLeave={() => onHoverAction(null)}
                                    className={`flex flex-col items-start p-2 rounded border transition-all text-left group relative ${isActive ? 'bg-amber-900/30 border-amber-500 ring-1 ring-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.2)]' : 'hover:bg-slate-700 hover:border-amber-500/50 border-slate-600 bg-slate-800'} ${isTargeting && !isActive ? 'opacity-50' : ''}`}
                                >
                                    <span className={`text-xs font-bold ${isActive ? 'text-amber-400' : 'text-slate-200 group-hover:text-amber-200'}`}>
                                        {action.name} {isActive && <span className="animate-pulse ml-1 text-[10px]">●</span>}
                                    </span>
                                    <div className="flex justify-between w-full text-[10px] text-slate-400 mt-1 font-mono">
                                        <span>Hit: {RPG.formatBonus(action.toHitBonus)}</span>
                                        <span>Dmg: {action.damageDice} {RPG.formatBonus(action.damageBonus)}</span>
                                    </div>
                                </button>
                            );
                        })}
                        {actions.length === 0 && <div className="col-span-2 text-xs text-slate-500 italic">No equipped weapons.</div>}
                    </div>
                )}
                
                {isTargeting && (
                    <div className="mt-2 bg-amber-900/50 text-amber-200 text-xs p-2 rounded flex items-center justify-between animate-pulse border border-amber-600">
                        <div className="flex items-center gap-2">
                            <Crosshair size={14} /> Select a target on map...
                        </div>
                        <button 
                            onClick={(e) => { e.stopPropagation(); onCancel(); }}
                            className="bg-amber-950/50 hover:bg-amber-900 rounded p-0.5 border border-amber-700/50"
                        >
                            <X size={12} />
                        </button>
                    </div>
                )}
            </div>

            {/* INITIATIVE TRACKER */}
            <div className="flex-1 overflow-hidden">
                <InitiativeTracker 
                    tokens={tokens}
                    combatList={combatList}
                    turnIndex={turnIndex}
                    onUpdateCombat={handleUpdateCombat}
                    onUpdateToken={onUpdateToken}
                    selectedTokenIds={activeTokenId ? [activeTokenId] : []}
                />
            </div>
        </div>
    );
};
