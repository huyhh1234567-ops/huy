
import React from 'react';
import { WeatherType } from '../types';
import { CloudRain, CloudSnow, Wind, CloudFog, CloudLightning, Sun, Moon, Ban, Flame, SunMedium } from 'lucide-react';

interface WeatherControlsProps {
    weatherType: WeatherType;
    setWeatherType: (t: WeatherType) => void;
    intensity: number;
    setIntensity: (n: number) => void;
    darkness: number;
    setDarkness: (n: number) => void;
}

export const WeatherControls: React.FC<WeatherControlsProps> = ({
    weatherType, setWeatherType, intensity, setIntensity, darkness, setDarkness
}) => {
    const types: {id: WeatherType, icon: React.ReactNode, label: string}[] = [
        { id: 'none', icon: <Ban size={18}/>, label: 'Clear' },
        { id: 'sunny', icon: <SunMedium size={18}/>, label: 'Sunny' },
        { id: 'rain', icon: <CloudRain size={18}/>, label: 'Rain' },
        { id: 'storm', icon: <CloudLightning size={18}/>, label: 'Storm' },
        { id: 'snow', icon: <CloudSnow size={18}/>, label: 'Snow' },
        { id: 'fog', icon: <CloudFog size={18}/>, label: 'Fog' },
        { id: 'wind', icon: <Wind size={18}/>, label: 'Wind' },
        { id: 'ash', icon: <Flame size={18}/>, label: 'Ash' },
        { id: 'leaves', icon: <Wind size={18} className="text-amber-600"/>, label: 'Leaves' },
    ];

    return (
        <div className="space-y-6 p-1">
            {/* Type Selector */}
            <div className="grid grid-cols-3 gap-2">
                {types.map(t => (
                    <button
                        key={t.id}
                        onClick={() => setWeatherType(t.id)}
                        className={`flex flex-col items-center justify-center p-3 rounded-lg border-2 transition-all ${weatherType === t.id ? 'border-amber-500 bg-amber-500/10 text-amber-400 shadow-[0_0_10px_rgba(245,158,11,0.3)]' : 'border-slate-700 bg-slate-800 text-slate-400 hover:border-slate-500 hover:text-slate-200'}`}
                    >
                        {t.icon}
                        <span className="text-[10px] font-bold uppercase mt-1">{t.label}</span>
                    </button>
                ))}
            </div>

            {/* Sliders */}
            <div className="space-y-4 bg-slate-800/50 p-3 rounded-lg border border-slate-700">
                
                {/* Intensity */}
                <div>
                    <div className="flex justify-between text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">
                        <span>Intensity</span>
                        <span>{Math.round(intensity)}%</span>
                    </div>
                    <input 
                        type="range" min="0" max="100" 
                        value={intensity} 
                        onChange={e => setIntensity(parseInt(e.target.value))}
                        className="w-full h-1.5 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                </div>

                <div className="h-px bg-slate-700/50" />

                {/* Darkness / Time */}
                <div>
                    <div className="flex justify-between text-xs font-bold text-slate-400 mb-2 uppercase tracking-wider">
                        <span>Ambience</span>
                        <span className="flex items-center gap-1">
                            {darkness < 30 ? <Sun size={10} className="text-yellow-500"/> : <Moon size={10} className="text-blue-400"/>}
                            {Math.round(darkness)}%
                        </span>
                    </div>
                    <input 
                        type="range" min="0" max="100" 
                        value={darkness} 
                        onChange={e => setDarkness(parseInt(e.target.value))}
                        className="w-full h-1.5 bg-slate-600 rounded-lg appearance-none cursor-pointer accent-blue-500"
                    />
                    <div className="flex justify-between text-[9px] text-slate-500 mt-1 font-mono uppercase">
                        <span>Day</span>
                        <span>Night</span>
                    </div>
                </div>

            </div>
        </div>
    );
};
