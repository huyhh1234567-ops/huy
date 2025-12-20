
import React, { useState, useRef } from 'react';
import { History, X } from 'lucide-react';
import { Dice3D } from './Dice3D';

export const DiceRoller: React.FC = () => {
    const [result, setResult] = useState<number | null>(null);
    const [currentDie, setCurrentDie] = useState<number>(20);
    const [isRolling, setIsRolling] = useState(false);
    const [history, setHistory] = useState<string[]>([]);
    const [showHistory, setShowHistory] = useState(false);

    // Audio Context Ref
    const audioContextRef = useRef<AudioContext | null>(null);

    const playRollSound = () => {
        try {
            if (!audioContextRef.current) {
                audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
            }
            const ctx = audioContextRef.current;
            if(ctx.state === 'suspended') ctx.resume();

            // Simulate Dice Shake/Roll sound
            const now = ctx.currentTime;
            [0, 0.1, 0.25, 0.4].forEach((delay) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.type = 'triangle';
                osc.frequency.setValueAtTime(400 + Math.random() * 200, now + delay);
                gain.gain.setValueAtTime(0.1, now + delay);
                gain.gain.exponentialRampToValueAtTime(0.01, now + delay + 0.05);
                
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.start(now + delay);
                osc.stop(now + delay + 0.05);
            });
        } catch (e) { /* ignore audio error */ }
    };

    const roll = (sides: number) => {
        if (isRolling) return;
        
        setIsRolling(true);
        setCurrentDie(sides);
        // We keep the previous result briefly visible or clear it. Let's clear for "clean" roll.
        setResult(null); 
        
        playRollSound();

        // 800ms Animation Duration
        setTimeout(() => {
            const val = Math.floor(Math.random() * sides) + 1;
            setResult(val);
            setIsRolling(false);
            setHistory(prev => [`D${sides}: ${val}`, ...prev].slice(0, 10));
        }, 800);
    };

    const diceTypes = [4, 6, 8, 10, 12, 20];

    return (
        <div className="absolute bottom-4 right-4 flex flex-col items-end gap-3 z-50 pointer-events-auto">
            
            {/* 3D RESULT POPUP */}
            {(isRolling || result !== null) && (
                <div className="mb-2 relative group animate-in fade-in zoom-in-95 duration-200">
                    <button 
                        onClick={() => setResult(null)}
                        className="absolute -top-2 -right-2 bg-slate-800 text-slate-400 rounded-full p-1 border border-slate-600 hover:text-white hover:bg-red-900 z-10 transition-colors shadow-lg"
                        title="Clear Result"
                    >
                        <X size={12} />
                    </button>
                    
                    <div className="bg-slate-950/90 backdrop-blur-md border border-amber-500/30 rounded-xl p-6 shadow-2xl flex flex-col items-center justify-center min-w-[160px] min-h-[160px] ring-1 ring-white/10">
                        {/* 3D Dice Stage */}
                        <div className="relative w-24 h-24 flex items-center justify-center mb-2">
                            <Dice3D 
                                value={result || 0} 
                                isRolling={isRolling} 
                                size={80} 
                                onComplete={() => {}}
                                // Color logic: Crit (Max) = Red, CritFail (1) = Blue, Normal = Amber
                                color={!result ? '#fbbf24' : (result === currentDie ? '#ef4444' : result === 1 ? '#3b82f6' : '#fbbf24')}
                            />
                        </div>
                        
                        {/* Text Result */}
                        {!isRolling && result !== null && (
                            <div className="text-center animate-in fade-in slide-in-from-bottom-2">
                                <div className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-0.5">D{currentDie} Result</div>
                                <div className={`text-4xl font-black leading-none ${result === currentDie ? 'text-green-400 drop-shadow-[0_0_10px_rgba(74,222,128,0.4)]' : result === 1 ? 'text-red-400' : 'text-white'}`}>
                                    {result}
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* CONTROLS ROW */}
            <div className="flex items-end gap-2">
                
                {/* History Button & Popover */}
                <div className="relative">
                    {showHistory && (
                        <div className="absolute bottom-12 right-0 bg-slate-900 border border-slate-700 rounded-lg p-2 w-32 shadow-xl animate-in fade-in slide-in-from-bottom-2 z-10">
                            <h4 className="text-[10px] font-bold text-slate-500 uppercase border-b border-slate-800 pb-1 mb-1">Recent Rolls</h4>
                            {history.length === 0 && <div className="text-[10px] text-slate-600 italic">No rolls yet</div>}
                            <div className="space-y-0.5 max-h-32 overflow-y-auto custom-scrollbar">
                                {history.map((h, i) => (
                                    <div key={i} className="text-xs text-slate-300 font-mono border-b border-slate-800/50 last:border-0 pb-0.5">{h}</div>
                                ))}
                            </div>
                        </div>
                    )}
                    <button 
                        onClick={() => setShowHistory(!showHistory)}
                        className={`p-2.5 rounded-lg border transition-all active:scale-95 shadow-lg ${showHistory ? 'bg-slate-800 border-amber-500 text-amber-500' : 'bg-slate-900 border-slate-700 text-slate-400 hover:text-white hover:border-slate-500'}`}
                        title="Toggle History"
                    >
                        <History size={20} />
                        {history.length > 0 && <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-blue-500 rounded-full border-2 border-slate-950" />}
                    </button>
                </div>

                {/* Dice Buttons */}
                <div className="bg-slate-900/95 border border-slate-700 p-1.5 rounded-xl flex gap-1.5 shadow-xl backdrop-blur-sm">
                    {diceTypes.map(sides => (
                        <button
                            key={sides}
                            onClick={() => roll(sides)}
                            disabled={isRolling}
                            className="w-10 h-10 rounded-lg bg-gradient-to-b from-slate-700 to-slate-800 border-t border-slate-600 hover:from-slate-600 hover:to-slate-700 hover:border-amber-500 text-slate-200 font-bold text-xs flex items-center justify-center transition-all active:scale-95 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed group"
                        >
                            <span className="group-hover:text-amber-400 transition-colors">D{sides}</span>
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
