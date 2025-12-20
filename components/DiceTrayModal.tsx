
import React, { useEffect } from 'react';
import { CombatSession } from '../types';
import { Dice3D } from './Dice3D';
import { X, Minimize2, Maximize2, Shield, Sword, Skull, Dices } from 'lucide-react';

interface DiceTrayModalProps {
    session: CombatSession;
    attackerName: string;
    targetName: string;
    onClose: () => void;
    onMinimize: () => void;
    onRollAttack: () => void;
    onRollDamage: () => void;
    onApplyDamage: () => void;
}

export const DiceTrayModal: React.FC<DiceTrayModalProps> = ({
    session, attackerName, targetName,
    onClose, onMinimize, onRollAttack, onRollDamage, onApplyDamage
}) => {
    
    // --- SOUND EFFECTS ---
    useEffect(() => {
        if (session.phase === 'rolling-attack' || session.phase === 'rolling-damage') {
            // Play a sequence of clicks to simulate rolling
            const delays = [0, 100, 200, 350, 550];
            delays.forEach(d => setTimeout(playClickSound, d));
        }
    }, [session.phase]);

    const playClickSound = () => {
        try {
            const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            // Wood/Plastic click sound
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(300 + Math.random()*200, ctx.currentTime);
            osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.05);
            
            gain.gain.setValueAtTime(0.2, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
            
            osc.connect(gain);
            gain.connect(ctx.destination);
            
            osc.start();
            osc.stop(ctx.currentTime + 0.05);
        } catch(e) { /* ignore audio errors */ }
    };

    // --- RENDER MINIMIZED ---
    if (session.minimized) {
        return (
            <div className="fixed bottom-6 right-6 z-[200] flex items-center gap-3 bg-slate-900 border border-slate-600 p-3 rounded-lg shadow-2xl animate-in slide-in-from-bottom-4 ring-1 ring-white/10">
                <div className="bg-slate-800 p-2 rounded-md">
                    <Dices size={20} className="text-amber-500" />
                </div>
                <div className="flex flex-col min-w-[120px]">
                    <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider">{attackerName} vs {targetName}</span>
                    <div className="text-sm font-bold text-white flex items-center gap-2">
                        {session.phase.includes('attack') ? (
                            <>Roll: {session.attackRoll.total} <span className={session.attackRoll.total >= session.targetAC ? 'text-green-400' : 'text-red-400'}>({session.attackRoll.total >= session.targetAC ? 'HIT' : 'MISS'})</span></>
                        ) : (
                            <>Dmg: <span className="text-red-400">{session.damageRoll?.total || 0}</span></>
                        )}
                    </div>
                </div>
                <div className="flex gap-1 border-l border-slate-700 pl-2">
                    <button onClick={onMinimize} className="p-1.5 hover:bg-slate-700 rounded text-slate-300 transition-colors"><Maximize2 size={16}/></button>
                    <button onClick={onClose} className="p-1.5 hover:bg-slate-700 rounded text-slate-300 transition-colors"><X size={16}/></button>
                </div>
            </div>
        );
    }

    // --- DERIVED STATE ---
    const isRolling = session.phase === 'rolling-attack' || session.phase === 'rolling-damage';
    const isAttackPhase = session.phase.includes('attack') || session.phase === 'init-attack';
    
    // Result Calculation
    const attackTotal = session.attackRoll.total;
    const isHit = attackTotal >= session.targetAC;
    const isCrit = session.attackRoll.isCrit;
    
    // Dice Value to Show
    let diceValue = 0;
    if (isAttackPhase) diceValue = session.attackRoll.base;
    else diceValue = session.damageRoll?.total || 0;

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/40 backdrop-blur-sm pointer-events-none">
            {/* WINDOW */}
            <div className="bg-slate-950 rounded-xl shadow-2xl w-[28rem] overflow-hidden pointer-events-auto flex flex-col animate-in zoom-in-95 duration-300 border border-slate-700 ring-1 ring-white/10">
                
                {/* HEADER */}
                <div className="bg-slate-900 p-3 flex justify-between items-center border-b border-slate-800">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded bg-slate-800 flex items-center justify-center border border-slate-700">
                             <Sword size={16} className="text-amber-500" />
                        </div>
                        <div>
                            <div className="text-sm font-bold text-slate-200 uppercase tracking-wider leading-none mb-1">{session.actionName}</div>
                            <div className="text-[10px] text-slate-500 font-mono uppercase">{attackerName} ➔ {targetName}</div>
                        </div>
                    </div>
                    <div className="flex gap-1">
                        <button onClick={onMinimize} className="p-1.5 hover:bg-slate-800 rounded text-slate-400 transition-colors"><Minimize2 size={16}/></button>
                        <button onClick={onClose} className="p-1.5 hover:bg-slate-800 rounded text-slate-400 transition-colors"><X size={16}/></button>
                    </div>
                </div>

                {/* STAGE (THE TRAY) */}
                <div className="h-64 relative overflow-hidden flex items-center justify-center">
                    {/* Felt Background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-slate-800 to-slate-900 z-0 opacity-100" />
                    <div className="absolute inset-0 z-0 opacity-20" 
                        style={{ 
                            backgroundImage: 'radial-gradient(circle, #334155 1px, transparent 1px)', 
                            backgroundSize: '20px 20px' 
                        }} 
                    />
                    
                    {/* Dice Component */}
                    <div className="z-10 relative">
                        <Dice3D 
                            value={diceValue} 
                            isRolling={isRolling} 
                            onComplete={() => {}} 
                            color={isCrit ? '#ef4444' : isAttackPhase ? '#fbbf24' : '#ef4444'} 
                            size={120}
                        />
                    </div>

                    {/* Result Overlay */}
                    {!isRolling && session.phase === 'result-attack' && (
                        <div className={`absolute bottom-4 left-0 right-0 text-center pointer-events-none animate-in fade-in slide-in-from-bottom-2 duration-500`}>
                            <div className={`inline-block px-4 py-1 rounded-full text-xs font-black uppercase tracking-[0.2em] shadow-lg border ${isHit ? 'bg-green-900/80 border-green-500 text-green-300' : 'bg-red-900/80 border-red-500 text-red-300'}`}>
                                {isCrit ? 'Critical Hit' : isHit ? 'Target Hit' : 'Missed'}
                            </div>
                        </div>
                    )}
                </div>

                {/* FOOTER (CONTROLS) */}
                <div className="bg-slate-900 p-4 border-t border-slate-800 space-y-4">
                    
                    {/* Calculation Display */}
                    <div className="flex justify-between items-center text-xs font-mono text-slate-400 bg-slate-950/50 p-3 rounded border border-slate-800/50">
                        {isAttackPhase ? (
                            <>
                                <span className="flex items-center gap-2">
                                    <span className="text-slate-500">Roll</span>
                                    <span className="text-white font-bold text-lg">{session.attackRoll.base}</span>
                                    <span>+ {session.attackRoll.mod} =</span>
                                    <span className={`text-lg font-bold ${isHit ? 'text-green-400' : 'text-red-400'}`}>{attackTotal}</span>
                                </span>
                                <span className="flex items-center gap-1.5 text-slate-500 border-l border-slate-700 pl-3">
                                    Target AC <Shield size={12}/> <span className="text-white font-bold">{session.targetAC}</span>
                                </span>
                            </>
                        ) : (
                            <>
                                <span>Damage Calculation</span>
                                <span className="text-white font-bold text-lg flex items-baseline gap-2">
                                    {session.damageRoll?.total} 
                                    <span className="text-[10px] text-slate-500 uppercase font-normal">{session.damageRoll?.type}</span>
                                </span>
                            </>
                        )}
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-1 gap-2">
                        {session.phase === 'init-attack' && (
                            <button onClick={onRollAttack} className="w-full py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold uppercase tracking-wider rounded shadow-lg flex items-center justify-center gap-2 transition-all active:scale-[0.98]">
                                <Sword size={18}/> Roll To Hit
                            </button>
                        )}

                        {session.phase === 'result-attack' && isHit && (
                            <button onClick={onRollDamage} className="w-full py-3 bg-red-600 hover:bg-red-500 text-white font-bold uppercase tracking-wider rounded shadow-lg flex items-center justify-center gap-2 animate-in zoom-in duration-300 transition-all active:scale-[0.98]">
                                <Skull size={18}/> Roll Damage
                            </button>
                        )}

                        {session.phase === 'result-attack' && !isHit && (
                            <button onClick={onClose} className="w-full py-3 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 font-bold uppercase tracking-wider rounded transition-all">
                                Attack Missed (Close)
                            </button>
                        )}

                        {session.phase === 'result-damage' && (
                            <button onClick={onApplyDamage} className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold uppercase tracking-wider rounded shadow-lg flex items-center justify-center gap-2 animate-in zoom-in duration-300 transition-all active:scale-[0.98]">
                                Apply {session.damageRoll?.total} Damage
                            </button>
                        )}
                    </div>
                </div>

            </div>
        </div>
    );
};
