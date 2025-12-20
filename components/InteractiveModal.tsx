
import React from 'react';
import { X, Gift } from 'lucide-react';
import { Token } from '../types';

interface InteractiveModalProps {
  token: Token;
  onClose: () => void;
  onClaim: () => void;
}

export const InteractiveModal: React.FC<InteractiveModalProps> = ({ token, onClose, onClaim }) => {
  return (
    <div className="fixed inset-0 z-[200] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4 animate-in fade-in duration-300">
      <div className="relative w-full max-w-lg bg-[#f4e4bc] text-[#3e2723] rounded shadow-2xl overflow-hidden border-4 border-[#583e2e] ring-4 ring-black/40">
        
        {/* DECORATIVE CORNERS (CSS) */}
        <div className="absolute top-0 left-0 w-8 h-8 border-t-4 border-l-4 border-[#8b5a2b] rounded-tl-lg pointer-events-none"></div>
        <div className="absolute top-0 right-0 w-8 h-8 border-t-4 border-r-4 border-[#8b5a2b] rounded-tr-lg pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-8 h-8 border-b-4 border-l-4 border-[#8b5a2b] rounded-bl-lg pointer-events-none"></div>
        <div className="absolute bottom-0 right-0 w-8 h-8 border-b-4 border-r-4 border-[#8b5a2b] rounded-br-lg pointer-events-none"></div>

        {/* CLOSE BTN */}
        <button 
            onClick={onClose}
            className="absolute top-2 right-2 text-[#583e2e] hover:text-red-800 transition-colors z-10"
        >
            <X size={24} />
        </button>

        {/* CONTENT */}
        <div className="p-8 font-serif">
            <h2 className="text-2xl font-bold text-center uppercase tracking-widest border-b-2 border-[#8b5a2b]/30 pb-4 mb-4 font-serif">
                {token.noticeTitle || "Mysterious Object"}
            </h2>
            
            <div className="prose prose-p:text-[#3e2723] max-w-none mb-6 text-lg leading-relaxed whitespace-pre-wrap">
                {token.noticeContent || "You see nothing of note here."}
            </div>

            {/* REWARD SECTION */}
            {token.hasReward && token.rewardItem && !token.isRewardClaimed && (
                <div className="bg-[#e6d5a7] border border-[#8b5a2b]/30 p-4 rounded flex flex-col items-center gap-3 shadow-inner">
                    <div className="flex items-center gap-2 text-[#583e2e] font-bold uppercase tracking-wide text-sm">
                        <Gift size={16} /> Contents Discovered
                    </div>
                    <div className="text-xl font-bold">
                        {token.rewardItem.qty} x {token.rewardItem.name}
                    </div>
                    <button 
                        onClick={onClaim}
                        className="mt-2 px-6 py-2 bg-[#8b5a2b] hover:bg-[#6b4521] text-[#f4e4bc] font-bold uppercase tracking-widest rounded shadow hover:shadow-lg transition-all active:scale-95"
                    >
                        💰 Send to Party Stash
                    </button>
                </div>
            )}

            {token.isRewardClaimed && token.hasReward && (
                <div className="text-center text-sm italic text-[#8b5a2b] opacity-60 mt-4">
                    The contents have been looted.
                </div>
            )}
        </div>
      </div>
    </div>
  );
};
