import React from 'react';
import { Token } from '../types';
import { Shield, Heart, Skull } from 'lucide-react';

interface TokenComponentProps {
  token: Token;
  imageUrl: string;
  gridSize: number;
  isSelected: boolean;
  onSelect: () => void;
  onUpdate: (t: Token) => void;
}

export const TokenComponent: React.FC<TokenComponentProps> = ({
  token,
  imageUrl,
  gridSize,
  isSelected,
}) => {
  // Use new structure hp.current / hp.max
  const hpPercent = Math.max(0, Math.min(100, (token.hp.current / token.hp.max) * 100));
  
  return (
    <div
      className={`absolute transition-all duration-75 group`}
      style={{
        left: token.x * gridSize,
        top: token.y * gridSize,
        width: token.size * gridSize,
        height: token.size * gridSize,
      }}
    >
      {/* Selection Ring */}
      <div 
        className={`w-full h-full rounded-full border-2 overflow-visible relative box-border ${
          isSelected ? 'border-amber-400 shadow-[0_0_15px_rgba(251,191,36,0.6)] bg-amber-400/10' : 'border-transparent hover:border-white/50'
        }`}
      >
        {/* Token Image */}
        <div className="w-full h-full rounded-full overflow-hidden shadow-lg">
           <img src={imageUrl} alt={token.name} className="w-full h-full object-cover pointer-events-none" />
        </div>

        {/* Status Overlay: Dead */}
        {token.hp.current <= 0 && (
             <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-full pointer-events-none">
                 <Skull className="text-red-500 w-2/3 h-2/3" />
             </div>
        )}

        {/* Health Bar (Floating below) */}
        <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 w-[120%] h-1.5 bg-slate-900 rounded-full border border-black pointer-events-none overflow-hidden">
            <div 
                className={`h-full transition-all duration-300 ${hpPercent < 30 ? 'bg-red-500' : hpPercent < 60 ? 'bg-yellow-500' : 'bg-green-500'}`}
                style={{ width: `${hpPercent}%` }}
            />
        </div>

        {/* Mini Stats (Visible on Select) */}
        {(isSelected) && (
             <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-slate-900/95 text-white text-[10px] px-2 py-0.5 rounded flex items-center gap-2 border border-slate-700 whitespace-nowrap z-50 pointer-events-none shadow-xl">
                 <span className="flex items-center gap-1 text-red-400 font-bold"><Heart size={8} fill="currentColor" /> {token.hp.current}</span>
                 <span className="text-slate-600">|</span>
                 <span className="flex items-center gap-1 text-blue-400 font-bold"><Shield size={8} fill="currentColor" /> {token.armorClass}</span>
             </div>
        )}
      </div>
    </div>
  );
};
