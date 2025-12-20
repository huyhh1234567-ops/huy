import React, { useRef, useEffect } from 'react';
import { WeatherType } from '../types';

interface WeatherOverlayProps {
    type: WeatherType;
    intensity: number; // 0 to 100
}

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    size: number;
    life: number;
    // Type specifics
    rotation?: number;
    rotationSpeed?: number;
    color?: string;
    swing?: number; // For snow swaying
    swingOffset?: number;
}

export const WeatherOverlay: React.FC<WeatherOverlayProps> = ({ type, intensity }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    
    // Mutable state for animation loop
    const particles = useRef<Particle[]>([]);
    const lightningOpacity = useRef(0);
    const frameId = useRef<number>(0);

    // --- INITIALIZATION & RESIZE (HIGH DPI) ---
    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const handleResize = (entries: ResizeObserverEntry[]) => {
            const entry = entries[0];
            const width = entry.contentRect.width;
            const height = entry.contentRect.height;
            const dpr = window.devicePixelRatio || 1;

            canvas.width = width * dpr;
            canvas.height = height * dpr;
            canvas.style.width = `${width}px`;
            canvas.style.height = `${height}px`;

            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.scale(dpr, dpr);
            }
            
            // Reset particles on resize to avoid clustering
            particles.current = [];
        };

        const observer = new ResizeObserver(handleResize);
        observer.observe(container);

        return () => observer.disconnect();
    }, []);

    // --- PARTICLE FACTORY ---
    const createParticle = (w: number, h: number): Particle => {
        const x = Math.random() * w;
        const y = Math.random() * h - h; // Start above screen
        
        // Base physics based on intensity (0-100)
        const speedMod = 1 + (intensity / 100); 

        // Map generic types to physics
        const effectType = (type === 'storm') ? 'rain' : (type === 'fog') ? 'snow' : type;

        if (effectType === 'rain' || effectType === 'none') { 
            return {
                x, y,
                vx: (Math.random() - 0.5) * 2, // Slight wind
                vy: (Math.random() * 10 + 15) * speedMod, // Fast fall
                size: Math.random() * 20 + 10, // Length of streak
                life: 1
            };
        } else if (effectType === 'snow') {
            const isFog = type === 'fog';
            return {
                x, y,
                vx: isFog ? (Math.random() * 0.5) : 0, 
                vy: (Math.random() * 2 + 1) * speedMod * (isFog ? 0.2 : 0.5), // Slow fall
                size: isFog ? Math.random() * 1.5 : Math.random() * 2 + 1,
                life: 1,
                swing: Math.random() * 2 + 0.5,
                swingOffset: Math.random() * Math.PI * 2
            };
        } else if (effectType === 'leaves') {
             const colors = ['#d97706', '#b45309', '#78350f', '#92400e'];
             return {
                 x, y,
                 vx: (Math.random() * 2 + 1), // Drift right
                 vy: (Math.random() * 2 + 1) * speedMod * 0.5,
                 size: Math.random() * 6 + 4,
                 life: 1,
                 rotation: Math.random() * 360,
                 rotationSpeed: (Math.random() - 0.5) * 5,
                 color: colors[Math.floor(Math.random() * colors.length)]
             };
        } else if (effectType === 'embers') {
            return {
                x, y: h + 10, // Start below screen
                vx: (Math.random() - 0.5),
                vy: -(Math.random() * 3 + 1) * speedMod, // Rise up
                size: Math.random() * 3,
                life: 1, // Opacity
                color: `rgba(255, ${Math.floor(Math.random() * 100)}, 0`
            };
        }

        // Default
        return { x: 0, y: 0, vx: 0, vy: 0, size: 0, life: 0 };
    };

    // --- RENDER LOOP ---
    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const render = () => {
            const width = container.clientWidth;
            const height = container.clientHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // 1. Clear Screen
            ctx.clearRect(0, 0, width, height);

            // Optimization: Stop if weather is none
            if (type === 'none') {
                particles.current = [];
                frameId.current = requestAnimationFrame(render);
                return;
            }

            // 2. Storm Flash Logic (Storm type OR High Intensity Rain)
            const isStorm = type === 'storm' || (type === 'rain' && intensity > 70);
            if (isStorm) { 
                // Random chance to flash
                if (Math.random() < 0.005) {
                    lightningOpacity.current = 0.6 + (Math.random() * 0.3); // Instant flash
                }
            }
            if (lightningOpacity.current > 0) {
                ctx.fillStyle = `rgba(255, 255, 255, ${lightningOpacity.current})`;
                ctx.fillRect(0, 0, width, height);
                lightningOpacity.current = Math.max(0, lightningOpacity.current - 0.05); // Decay
            }

            // 3. Fog Layer (Procedural circles)
            // Fog type OR Snow OR High Intensity Rain
            if (type === 'fog' || type === 'snow' || (type === 'rain' && intensity > 80)) {
                 // Opacity Logic
                 const fogOpacity = type === 'fog' ? 0.3 + (intensity/200) : 0.05;
                 const fogColor = type === 'snow' ? `rgba(200, 210, 255, ${fogOpacity})` : `rgba(180, 190, 200, ${fogOpacity})`;
                 ctx.fillStyle = fogColor;
                 ctx.fillRect(0, 0, width, height);
            }

            // 4. Manage Particle Count
            // Density calculation: 
            let densityMod = intensity / 20;
            if (type === 'fog') densityMod = intensity / 50; // Less particles for fog

            const targetCount = Math.floor((width * height) / 15000) * densityMod;
            
            // Add particles if needed
            while(particles.current.length < targetCount) {
                particles.current.push(createParticle(width, height));
            }
            // Remove particles if too many (when lowering intensity)
            if (particles.current.length > targetCount) {
                particles.current.splice(0, particles.current.length - targetCount);
            }

            // 5. Update & Draw Particles
            ctx.lineCap = 'round';
            
            particles.current.forEach((p, i) => {
                
                // --- PHYSICS ---
                p.x += p.vx;
                p.y += p.vy;

                // Snow/Fog Sway
                if ((type === 'snow' || type === 'fog') && p.swing) {
                    p.x += Math.sin(p.y * 0.02 + (p.swingOffset || 0)) * 0.5;
                }
                
                // Leaves Rotation
                if (type === 'leaves' && p.rotation !== undefined && p.rotationSpeed) {
                    p.rotation += p.rotationSpeed;
                }

                // Embers Decay
                if (type === 'embers') {
                    p.life -= 0.01;
                }

                // Reset / Wrap logic
                const isOffScreen = 
                    (type !== 'embers' && p.y > height + 20) || 
                    (type === 'embers' && p.y < -20) ||
                    (p.x < -50 || p.x > width + 50) ||
                    (p.life <= 0);

                if (isOffScreen) {
                    particles.current[i] = createParticle(width, height);
                    // Randomize Y start to prevent "waves" of respawning
                    particles.current[i].y = type === 'embers' ? height + 10 : -20; 
                }

                // --- DRAWING ---
                
                const drawType = (type === 'storm') ? 'rain' : (type === 'fog') ? 'snow' : type;

                if (drawType === 'rain') {
                    ctx.beginPath();
                    // Blue-grey rain color
                    ctx.strokeStyle = `rgba(174, 194, 224, ${0.3 + (intensity/200)})`; 
                    ctx.lineWidth = 1.5;
                    ctx.moveTo(p.x, p.y);
                    // Streak effect based on velocity
                    ctx.lineTo(p.x + p.vx, p.y + p.size); 
                    ctx.stroke();
                } 
                else if (drawType === 'snow') {
                    ctx.fillStyle = `rgba(255, 255, 255, ${type === 'fog' ? 0.3 : 0.6 + (intensity/300)})`;
                    ctx.beginPath();
                    // Soft circle
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fill();
                }
                else if (drawType === 'leaves') {
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate((p.rotation || 0) * Math.PI / 180);
                    ctx.fillStyle = p.color || '#d97706';
                    // Draw a simple leaf shape (ellipse)
                    ctx.beginPath();
                    ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
                else if (drawType === 'embers') {
                    ctx.fillStyle = `${p.color}, ${p.life})`;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fill();
                }
            });

            frameId.current = requestAnimationFrame(render);
        };

        // Start Loop
        render();

        return () => cancelAnimationFrame(frameId.current);
    }, [type, intensity]);


    return (
        <div 
            ref={containerRef}
            className="absolute inset-0 pointer-events-none z-[100] overflow-hidden"
        >
            <canvas ref={canvasRef} className="block" />
        </div>
    );
};
