
import React from 'react';
import { Token } from '../types';

interface PropComponentProps {
  token: Token;
  imageUrl: string;
  gridSize: number;
  onInteract: () => void;
  onContextMenu: (e: React.MouseEvent) => void;
}

export const PropComponent: React.FC<PropComponentProps> = ({
  token,
  imageUrl,
  gridSize,
  onInteract,
  onContextMenu
}) => {
  return (
    <div
      className="absolute cursor-grab active:cursor-grabbing hover:brightness-110 transition-all group"
      style={{
        left: token.x * gridSize,
        top: token.y * gridSize,
        width: token.size * gridSize,
        height: token.size * gridSize,
        zIndex: 5, // Lower than Actors (10)
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        onInteract();
      }}
      onContextMenu={(e) => {
        e.stopPropagation();
        onContextMenu(e);
      }}
    >
        {/* Simple Icon Rendering - No Combat UI */}
        <div className="w-full h-full relative drop-shadow-md">
           <img 
            src={imageUrl} 
            alt={token.name} 
            className="w-full h-full object-contain pointer-events-none select-none" 
            draggable={false}
           />
           
           {/* Hover Label */}
           <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-black/70 text-amber-200 text-[9px] px-1.5 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity font-serif border border-amber-900/50">
               {token.name}
           </div>

           {/* Reward Indicator (if unlooted) */}
           {token.rewards && token.rewards.length > 0 && !token.isRewardClaimed && (
               <div className="absolute -top-1 -right-1 w-3 h-3 bg-amber-400 rounded-full animate-pulse border border-white shadow-sm" title="Contains Loot" />
           )}
        </div>
    </div>
  );
};
