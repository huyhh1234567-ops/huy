
import React, { useEffect, useState } from 'react';

interface Dice3DProps {
    value: number;
    isRolling: boolean;
    onComplete: () => void;
    size?: number; // pixels
    color?: string; // hex
}

export const Dice3D: React.FC<Dice3DProps> = ({ 
    value, isRolling, onComplete, 
    size = 120, color = '#fbbf24' // amber-400
}) => {
    // Front face is 0,0,0 rotation.
    const [transform, setTransform] = useState('rotateX(0deg) rotateY(0deg)');
    
    useEffect(() => {
        if (!isRolling) {
            // Reset to Front Face
            setTransform('rotateX(0deg) rotateY(0deg)');
            const t = setTimeout(onComplete, 600);
            return () => clearTimeout(t);
        }
    }, [isRolling]);

    const faceStyle: React.CSSProperties = {
        position: 'absolute',
        width: `${size}px`,
        height: `${size}px`,
        border: `4px solid ${color}`,
        backgroundColor: 'rgba(20, 20, 20, 0.95)',
        color: color,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        fontSize: `${size/2}px`,
        fontWeight: 'bold',
        backfaceVisibility: 'hidden',
        boxShadow: `inset 0 0 ${size/4}px ${color}40`, // Low opacity inner glow
        borderRadius: '12px' // Slightly rounded corners
    };

    const half = size / 2;

    return (
        <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
            {/* SHADOW */}
            <div 
                className={`absolute rounded-full bg-black blur-xl transition-all duration-300 ${isRolling ? 'w-24 h-24 opacity-40 scale-110' : 'w-20 h-8 opacity-60 scale-100'}`}
                style={{ top: '80%', transform: 'translateY(40px)' }}
            />

            <div className="perspective-container" style={{ width: size, height: size, perspective: '800px' }}>
                <div 
                    className={`dice-cube relative w-full h-full ${isRolling ? 'animate-wild-tumble' : 'transition-transform duration-700 cubic-bezier(0.34, 1.56, 0.64, 1)'}`}
                    style={{ 
                        transformStyle: 'preserve-3d',
                        transform: isRolling ? undefined : transform 
                    }}
                >
                    {/* FRONT (Result) */}
                    <div style={{ ...faceStyle, transform: `translateZ(${half}px)` }}>
                        {!isRolling ? value : ''}
                    </div>
                    
                    {/* BACK */}
                    <div style={{ ...faceStyle, transform: `rotateY(180deg) translateZ(${half}px)` }}>
                        <div className="grid grid-cols-2 gap-2 opacity-50"><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current"/></div>
                    </div>
                    
                    {/* RIGHT */}
                    <div style={{ ...faceStyle, transform: `rotateY(90deg) translateZ(${half}px)` }}>
                         <div className="w-3 h-3 rounded-full bg-current opacity-50"/>
                    </div>
                    
                    {/* LEFT */}
                    <div style={{ ...faceStyle, transform: `rotateY(-90deg) translateZ(${half}px)` }}>
                         <div className="flex gap-2 opacity-50"><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current"/></div>
                    </div>
                    
                    {/* TOP */}
                    <div style={{ ...faceStyle, transform: `rotateX(90deg) translateZ(${half}px)` }}>
                         <div className="flex gap-1 opacity-50"><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current"/></div>
                    </div>
                    
                    {/* BOTTOM */}
                    <div style={{ ...faceStyle, transform: `rotateX(-90deg) translateZ(${half}px)` }}>
                         <div className="grid grid-cols-2 gap-1 opacity-50"><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current"/><div className="w-2 h-2 rounded-full bg-current col-span-2 mx-auto"/></div>
                    </div>
                </div>
            </div>

            <style>{`
                @keyframes wildTumble {
                    0% { transform: rotate3d(1, 1, 1, 0deg); }
                    25% { transform: rotate3d(2, -1, 0, 120deg); }
                    50% { transform: rotate3d(-1, 2, 1, 240deg); }
                    75% { transform: rotate3d(0, 1, -2, 300deg); }
                    100% { transform: rotate3d(1, 1, 1, 360deg); }
                }
                .animate-wild-tumble {
                    animation: wildTumble 0.6s infinite linear;
                }
            `}</style>
        </div>
    );
};
