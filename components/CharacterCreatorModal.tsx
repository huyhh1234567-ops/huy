
import React, { useState } from 'react';
import { RACES, CLASSES, BACKGROUNDS } from '../data/dndContent';
import { generateCharacter, CharacterSelections, STANDARD_ARRAY } from '../utils/characterGenerator';
import { Token, Ability } from '../types';
import * as RPG from '../utils/rpgSystem';
import { ChevronRight, ChevronLeft, Shield, Sword, BookOpen, User, Check, Dice5, Zap } from 'lucide-react';

interface CharacterCreatorModalProps {
    assetId: string;
    dropX: number;
    dropY: number;
    onClose: () => void;
    onSave: (token: Token) => void;
}

const STAT_LABELS: Record<Ability, string> = { str: 'Strength', dex: 'Dexterity', con: 'Constitution', int: 'Intelligence', wis: 'Wisdom', cha: 'Charisma' };

const CLASS_STAT_PRIORITY: Record<string, Ability[]> = {
    'barbarian': ['str', 'con', 'dex', 'wis', 'cha', 'int'],
    'bard': ['cha', 'dex', 'con', 'wis', 'int', 'str'],
    'cleric': ['wis', 'con', 'str', 'dex', 'int', 'cha'],
    'druid': ['wis', 'con', 'dex', 'int', 'str', 'cha'],
    'fighter': ['str', 'con', 'dex', 'wis', 'int', 'cha'],
    'monk': ['dex', 'wis', 'con', 'str', 'int', 'cha'],
    'paladin': ['str', 'cha', 'con', 'wis', 'dex', 'int'],
    'ranger': ['dex', 'wis', 'con', 'str', 'int', 'cha'],
    'rogue': ['dex', 'int', 'con', 'wis', 'cha', 'str'],
    'sorcerer': ['cha', 'con', 'dex', 'wis', 'int', 'str'],
    'warlock': ['cha', 'con', 'dex', 'wis', 'int', 'str'],
    'wizard': ['int', 'con', 'dex', 'wis', 'cha', 'str']
};

export const CharacterCreatorModal: React.FC<CharacterCreatorModalProps> = ({ assetId, dropX, dropY, onClose, onSave }) => {
    const [step, setStep] = useState(0);
    const [selections, setSelections] = useState<CharacterSelections>({
        raceId: '',
        classId: '',
        backgroundId: '',
        name: '',
        assignedStats: { str: 0, dex: 0, con: 0, int: 0, wis: 0, cha: 0 }
    });

    const handleNext = () => setStep(prev => prev + 1);
    const handleBack = () => setStep(prev => prev - 1);

    const handleCreate = () => {
        try {
            const tokenData = {
                id: crypto.randomUUID(),
                assetId: assetId,
                x: dropX, 
                y: dropY
            };
            const newToken = generateCharacter(selections, tokenData);
            onSave(newToken);
        } catch (e) {
            console.error("Failed to generate character:", e);
            alert("Error generating character. Check console.");
        }
    };

    const isStepValid = () => {
        if (step === 0) return !!selections.raceId;
        if (step === 1) return !!selections.classId;
        if (step === 2) return (Object.values(selections.assignedStats) as number[]).every(v => v > 0);
        if (step === 3) return !!selections.backgroundId && !!selections.name.trim();
        return true;
    };

    const handleAutoDistribute = () => {
        if (!selections.classId) return;
        const priorities = CLASS_STAT_PRIORITY[selections.classId];
        if (!priorities) return;

        const newStats = { ...selections.assignedStats };
        priorities.forEach((stat, index) => {
            newStats[stat] = STANDARD_ARRAY[index];
        });

        setSelections({ ...selections, assignedStats: newStats });
    };

    // --- STEP COMPONENTS ---

    // 1. RACE SELECTION
    const renderRaceStep = () => (
        <div className="grid grid-cols-3 gap-4 h-full overflow-y-auto custom-scrollbar p-1">
            {RACES.map(race => (
                <div 
                    key={race.id}
                    onClick={() => setSelections({ ...selections, raceId: race.id })}
                    className={`p-4 border-2 rounded-lg cursor-pointer transition-all hover:scale-[1.02] flex flex-col gap-2 ${selections.raceId === race.id ? 'border-[#d4af37] bg-[#d4af37]/10' : 'border-slate-700 bg-slate-800 hover:border-slate-500'}`}
                >
                    <div className="font-cinzel font-bold text-lg text-white">{race.name}</div>
                    <div className="text-xs text-slate-400">{race.size} • {race.speed} ft</div>
                    <div className="flex flex-wrap gap-1 mt-2">
                        {race.abilityBonuses && Object.entries(race.abilityBonuses).map(([stat, val]) => (
                            <span key={stat} className="text-[10px] bg-slate-950 px-2 py-0.5 rounded text-emerald-400 font-bold uppercase">
                                {stat} +{String(val)}
                            </span>
                        ))}
                    </div>
                    <ul className="text-xs text-slate-300 list-disc list-inside mt-2 space-y-1">
                        {(race.traits || []).slice(0, 3).map(t => <li key={t}>{t}</li>)}
                    </ul>
                </div>
            ))}
        </div>
    );

    // 2. CLASS SELECTION
    const renderClassStep = () => (
        <div className="grid grid-cols-3 gap-4 h-full overflow-y-auto custom-scrollbar p-1">
            {CLASSES.map(cls => {
                const primary = (cls as any).primaryAbility || (cls.savingThrows && cls.savingThrows.length > 0 ? [cls.savingThrows[0]] : ['?']);
                return (
                    <div 
                        key={cls.id}
                        onClick={() => setSelections({ ...selections, classId: cls.id })}
                        className={`p-4 border-2 rounded-lg cursor-pointer transition-all hover:scale-[1.02] flex flex-col gap-2 ${selections.classId === cls.id ? 'border-[#d4af37] bg-[#d4af37]/10' : 'border-slate-700 bg-slate-800 hover:border-slate-500'}`}
                    >
                        <div className="font-cinzel font-bold text-lg text-white">{cls.name}</div>
                        <div className="text-xs text-slate-400 font-bold flex gap-3">
                            <span>Hit Die: d{cls.hitDie}</span>
                            <span>Primary: {Array.isArray(primary) ? primary.join(', ').toUpperCase() : primary}</span>
                        </div>
                        <div className="text-xs text-slate-500 italic mt-1 line-clamp-3">{cls.description}</div>
                        <div className="mt-auto pt-2">
                            <span className="text-[10px] uppercase font-bold text-slate-500">Saves</span>
                            <div className="flex gap-1">
                                {(cls.savingThrows || []).map(s => <span key={s} className="text-[10px] bg-slate-900 px-1.5 rounded text-amber-500 font-bold uppercase">{s}</span>)}
                            </div>
                        </div>
                    </div>
                );
            })}
        </div>
    );

    // 3. STATS ASSIGNMENT
    const renderStatsStep = () => {
        const race = RACES.find(r => r.id === selections.raceId);
        const usedValues = Object.values(selections.assignedStats);

        return (
            <div className="flex flex-col h-full">
                <div className="flex items-center justify-between mb-2">
                    <h3 className="text-sm font-bold text-slate-400 uppercase">Standard Array</h3>
                    {selections.classId && (
                        <button 
                            onClick={handleAutoDistribute}
                            className="text-xs bg-amber-900/40 hover:bg-amber-800 text-amber-300 border border-amber-700/50 px-3 py-1 rounded flex items-center gap-1 transition-colors animate-pulse hover:animate-none"
                        >
                            <Zap size={12} /> Auto-Assign
                        </button>
                    )}
                </div>

                <div className="bg-slate-800 p-4 rounded mb-6 border border-slate-700">
                    <div className="flex gap-2">
                        {STANDARD_ARRAY.map(val => {
                            const isUsed = usedValues.includes(val);
                            return (
                                <div key={val} className={`px-3 py-1 rounded font-bold text-sm ${isUsed ? 'bg-slate-900 text-slate-600 line-through' : 'bg-emerald-900 text-emerald-100 border border-emerald-700'}`}>
                                    {val}
                                </div>
                            )
                        })}
                    </div>
                </div>

                <div className="grid grid-cols-1 gap-4 overflow-y-auto custom-scrollbar">
                    {(Object.keys(STAT_LABELS) as Ability[]).map(stat => {
                        const raceBonus = (race?.abilityBonuses && race.abilityBonuses[stat]) || 0;
                        const baseVal = selections.assignedStats[stat];
                        const total = baseVal + raceBonus;
                        const mod = RPG.getMod(total);

                        return (
                            <div key={stat} className="flex items-center gap-4 bg-slate-900 p-3 rounded border border-slate-800">
                                <div className="w-24 font-bold text-slate-300 uppercase tracking-wider text-xs">{STAT_LABELS[stat]}</div>
                                
                                <select 
                                    value={baseVal || ''}
                                    onChange={(e) => setSelections({
                                        ...selections,
                                        assignedStats: { ...selections.assignedStats, [stat]: parseInt(e.target.value) }
                                    })}
                                    className="bg-slate-950 border border-slate-700 text-white rounded px-2 py-1 w-20 text-center outline-none focus:border-[#d4af37]"
                                >
                                    <option value="" disabled>-</option>
                                    {STANDARD_ARRAY.map(val => (
                                        <option 
                                            key={val} 
                                            value={val} 
                                            disabled={usedValues.includes(val) && baseVal !== val}
                                        >
                                            {val}
                                        </option>
                                    ))}
                                </select>

                                <div className="text-xs text-slate-500 font-mono">
                                    Base {baseVal || 0} {raceBonus > 0 && <span className="text-emerald-400 font-bold"> + {raceBonus}</span>}
                                </div>

                                <div className="ml-auto flex flex-col items-end">
                                    <div className="text-2xl font-bold text-white">{total}</div>
                                    <div className="text-[10px] font-bold text-[#d4af37] bg-[#d4af37]/10 px-1 rounded">
                                        {mod >= 0 ? `+${mod}` : mod}
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>
        );
    };

    // 4. IDENTITY
    const renderIdentityStep = () => (
        <div className="flex flex-col h-full gap-6">
            <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Character Name</label>
                <input 
                    value={selections.name}
                    onChange={(e) => setSelections({...selections, name: e.target.value})}
                    placeholder="Enter name..."
                    className="w-full bg-slate-900 border-b-2 border-slate-700 text-2xl font-cinzel text-white px-2 py-2 outline-none focus:border-[#d4af37] placeholder-slate-700"
                    autoFocus
                />
            </div>

            <div className="flex-1 overflow-hidden flex flex-col">
                <label className="block text-xs font-bold text-slate-500 uppercase mb-2">Choose Background</label>
                <div className="grid grid-cols-2 gap-3 overflow-y-auto custom-scrollbar pr-2">
                    {BACKGROUNDS.map(bg => {
                        const skills = (bg as any).skillBonuses || (bg as any).skillProficiencies || [];
                        return (
                             <div 
                                key={bg.id}
                                onClick={() => setSelections({ ...selections, backgroundId: bg.id })}
                                className={`p-3 border rounded cursor-pointer transition-all ${selections.backgroundId === bg.id ? 'border-[#d4af37] bg-[#d4af37]/10' : 'border-slate-700 bg-slate-800 hover:border-slate-500'}`}
                            >
                                <div className="font-bold text-sm text-slate-200">{bg.name}</div>
                                <div className="text-[10px] text-slate-400 mt-1">
                                    {skills.map((s: string) => s.charAt(0).toUpperCase() + s.slice(1)).join(', ')}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {selections.backgroundId && (
                <div className="bg-slate-800 p-4 rounded border border-slate-700 text-sm text-slate-400 italic">
                    "{BACKGROUNDS.find(b => b.id === selections.backgroundId)?.feature || 'A unique background...'}"
                </div>
            )}
        </div>
    );

    // 5. REVIEW
    const renderReviewStep = () => {
        const race = RACES.find(r => r.id === selections.raceId);
        const cls = CLASSES.find(c => c.id === selections.classId);
        const bg = BACKGROUNDS.find(b => b.id === selections.backgroundId);

        return (
            <div className="flex flex-col items-center justify-center h-full text-center space-y-6">
                <div className="w-24 h-24 rounded-full bg-slate-800 border-4 border-[#d4af37] flex items-center justify-center shadow-[0_0_20px_rgba(212,175,55,0.3)]">
                    <User size={48} className="text-[#d4af37]" />
                </div>
                
                <div>
                    <h2 className="text-3xl font-cinzel font-bold text-white mb-2">{selections.name}</h2>
                    <div className="text-lg text-slate-400 flex items-center justify-center gap-2">
                        <span className="text-white font-bold">{race?.name}</span>
                        <span>•</span>
                        <span className="text-white font-bold">{cls?.name}</span>
                        <span>•</span>
                        <span className="text-slate-500">{bg?.name}</span>
                    </div>
                </div>

                <div className="grid grid-cols-6 gap-2 w-full max-w-md bg-slate-900 p-4 rounded-lg border border-slate-700">
                    {(Object.keys(STAT_LABELS) as Ability[]).map(stat => {
                         const raceBonus = (race?.abilityBonuses && race.abilityBonuses[stat]) || 0;
                         const total = selections.assignedStats[stat] + raceBonus;
                         return (
                             <div key={stat} className="flex flex-col items-center">
                                 <div className="text-[10px] font-bold text-slate-500 uppercase">{stat}</div>
                                 <div className="font-bold text-white">{total}</div>
                             </div>
                         )
                    })}
                </div>

                <button 
                    onClick={handleCreate}
                    className="mt-4 px-8 py-3 bg-gradient-to-r from-amber-700 to-amber-600 hover:from-amber-600 hover:to-amber-500 text-white font-cinzel font-bold uppercase tracking-widest rounded shadow-lg transform hover:scale-105 transition-all flex items-center gap-3"
                >
                    <Sword size={20} /> Forge Hero
                </button>
            </div>
        );
    };

    const STEPS = [
        { title: 'Ancestry', icon: <User size={16}/>, render: renderRaceStep },
        { title: 'Class', icon: <Shield size={16}/>, render: renderClassStep },
        { title: 'Abilities', icon: <Dice5 size={16}/>, render: renderStatsStep },
        { title: 'Identity', icon: <BookOpen size={16}/>, render: renderIdentityStep },
        { title: 'Review', icon: <Check size={16}/>, render: renderReviewStep },
    ];

    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 animate-in fade-in duration-300">
            <div className="w-full max-w-4xl h-[85vh] bg-[#1a1a20] rounded-lg shadow-2xl border border-[#404040] flex flex-col overflow-hidden">
                
                {/* HEADER */}
                <div className="bg-[#151518] p-4 border-b border-[#303030] flex justify-between items-center">
                    <h1 className="text-xl font-cinzel font-bold text-[#d4af37] tracking-wider flex items-center gap-2">
                        Create Character
                    </h1>
                    <button onClick={onClose} className="text-slate-500 hover:text-white transition-colors">Close</button>
                </div>

                {/* PROGRESS BAR */}
                <div className="bg-[#0f0f12] px-8 py-4 flex justify-between items-center relative">
                    {/* Line */}
                    <div className="absolute top-1/2 left-10 right-10 h-0.5 bg-slate-800 -z-0"></div>
                    
                    {STEPS.map((s, idx) => (
                        <div key={idx} className={`relative z-10 flex flex-col items-center gap-2 transition-colors ${idx <= step ? 'text-emerald-400' : 'text-slate-600'}`}>
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 bg-[#1a1a20] ${idx <= step ? 'border-emerald-500 text-emerald-400 shadow-[0_0_10px_rgba(16,185,129,0.3)]' : 'border-slate-700 text-slate-700'}`}>
                                {s.icon}
                            </div>
                            <span className="text-[10px] font-bold uppercase tracking-wider">{s.title}</span>
                        </div>
                    ))}
                </div>

                {/* CONTENT */}
                <div className="flex-1 overflow-hidden p-6 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]">
                    {STEPS[step].render()}
                </div>

                {/* FOOTER */}
                <div className="bg-[#151518] p-4 border-t border-[#303030] flex justify-between">
                    <button 
                        onClick={handleBack}
                        disabled={step === 0}
                        className="px-6 py-2 rounded border border-slate-600 text-slate-400 hover:bg-slate-800 disabled:opacity-30 disabled:cursor-not-allowed flex items-center gap-2 font-bold uppercase text-xs"
                    >
                        <ChevronLeft size={14}/> Back
                    </button>

                    {step < STEPS.length - 1 && (
                        <button 
                            onClick={handleNext}
                            disabled={!isStepValid()}
                            className="px-8 py-2 bg-[#d4af37] hover:bg-[#b5952f] disabled:bg-slate-700 disabled:text-slate-500 text-black font-bold uppercase text-xs rounded shadow-lg flex items-center gap-2 transition-all"
                        >
                            Next <ChevronRight size={14}/>
                        </button>
                    )}
                </div>
            </div>
        </div>
    );
};
