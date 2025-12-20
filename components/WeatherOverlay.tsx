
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
    alpha: number;
    life: number;
    maxLife: number;
    // Special props
    layer?: number; // 0 = background (slow/small), 1 = foreground (fast/large)
    swing?: number; // For sine wave motion
    color?: string;
    type?: 'rain' | 'splash' | 'snow' | 'ash' | 'ember' | 'fog' | 'cloud' | 'ray' | 'wind' | 'leaves'; 
}

export const WeatherOverlay: React.FC<WeatherOverlayProps> = ({ type, intensity }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    
    // State refs for animation loop
    const particles = useRef<Particle[]>([]);
    const splashes = useRef<Particle[]>([]); // Separate array for splash effects to optimize Rain loop
    const clouds = useRef<Particle[]>([]); // For fog/clouds
    const rays = useRef<Particle[]>([]); // For sunny rays
    
    const frameId = useRef<number>(0);
    const timeRef = useRef<number>(0);

    // --- RESIZE HANDLER ---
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
            if (ctx) ctx.scale(dpr, dpr);
            
            // Clear arrays on resize to prevent positioning bugs
            particles.current = [];
            splashes.current = [];
            clouds.current = [];
            rays.current = [];
        };

        const observer = new ResizeObserver(handleResize);
        observer.observe(container);
        return () => observer.disconnect();
    }, []);

    // --- MAIN RENDER LOOP ---
    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const render = () => {
            const width = container.clientWidth;
            const height = container.clientHeight;
            const ctx = canvas.getContext('2d');
            if (!ctx) return;

            // Normalized Intensity (0.0 - 1.0)
            const normInt = Math.max(0, Math.min(1, intensity / 100));
            timeRef.current += 0.01;

            // CLEAR SCREEN
            ctx.clearRect(0, 0, width, height);

            if (type === 'none') {
                frameId.current = requestAnimationFrame(render);
                return;
            }

            // --- WEATHER LOGIC ---

            if (type === 'rain' || type === 'storm') {
                drawRain(ctx, width, height, normInt, type === 'storm');
            } else if (type === 'snow') {
                drawSnow(ctx, width, height, normInt);
            } else if (type === 'ash') {
                drawAsh(ctx, width, height, normInt);
            } else if (type === 'sunny') {
                drawSunny(ctx, width, height, normInt);
            } else if (type === 'fog') {
                drawFog(ctx, width, height, normInt);
            } else if (type === 'wind') {
                drawWind(ctx, width, height, normInt);
            } else if (type === 'leaves') {
                // Reuse Wind logic but with leaf colors? Or reuse the old implementation.
                // For High Fidelity, let's make leaves distinct.
                drawLeaves(ctx, width, height, normInt);
            }

            frameId.current = requestAnimationFrame(render);
        };

        render();
        return () => cancelAnimationFrame(frameId.current);
    }, [type, intensity]);

    // ==================================================================================
    // GRAPHICS ENGINES
    // ==================================================================================

    // --- 1. RAIN SYSTEM ---
    const drawRain = (ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number, isStorm: boolean) => {
        const pList = particles.current;
        const sList = splashes.current;
        
        // Configuration
        const density = Math.floor((isStorm ? 1500 : 800) * intensity);
        const speedBase = isStorm ? 25 : 15;
        const angle = isStorm ? 0.3 : 0.1; // radians

        // Spawn Rain
        if (pList.length < density) {
            const layer = Math.random() > 0.7 ? 1 : 0; // 30% foreground
            pList.push({
                x: Math.random() * (w + 200) - 100, // wider spawn for angle
                y: Math.random() * h - h,
                vx: -2 + (Math.random() - 0.5) + (isStorm ? -3 : 0),
                vy: (Math.random() * 5 + speedBase) * (layer === 1 ? 1.5 : 1),
                size: layer === 1 ? Math.random() * 20 + 20 : Math.random() * 10 + 10, // length
                alpha: layer === 1 ? 0.8 : 0.4,
                layer: layer,
                life: 1,
                maxLife: 1,
                type: 'rain'
            });
        }

        // Draw Rain
        ctx.lineWidth = 1.5;
        ctx.lineCap = 'round';
        
        // Batch drawing by color/style if possible, but loop is fast enough
        for (let i = pList.length - 1; i >= 0; i--) {
            const p = pList[i];
            
            // Physics
            p.x += p.vx + angle * p.vy; // Apply angle
            p.y += p.vy;

            // Render
            // Blue-Grey Color: rgba(160, 190, 255, a)
            ctx.strokeStyle = `rgba(160, 190, 255, ${p.alpha * intensity})`;
            ctx.lineWidth = p.layer === 1 ? 2 : 1;
            
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(p.x - p.vx * 0.5, p.y + p.size); // Trail follows velocity
            ctx.stroke();

            // Splash & Reset
            if (p.y > h) {
                // 10% chance to spawn splash if it hits bottom (visual noise reduction)
                if (Math.random() < 0.2) {
                    sList.push({
                        x: p.x,
                        y: h,
                        vx: (Math.random() - 0.5) * 4,
                        vy: -(Math.random() * 3 + 1),
                        size: Math.random() * 2 + 1,
                        alpha: 0.6,
                        life: 10,
                        maxLife: 10,
                        type: 'splash'
                    });
                }
                
                // Respawn
                p.x = Math.random() * (w + 200) - 100;
                p.y = -p.size;
            }
        }

        // Draw Splashes
        for (let i = sList.length - 1; i >= 0; i--) {
            const s = sList[i];
            s.x += s.vx;
            s.y += s.vy;
            s.vy += 0.3; // Gravity
            s.life--;

            ctx.fillStyle = `rgba(180, 210, 255, ${s.alpha * (s.life / s.maxLife)})`;
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
            ctx.fill();

            if (s.life <= 0) sList.splice(i, 1);
        }

        // Storm Flash
        if (isStorm && Math.random() < 0.005 * intensity) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
            ctx.fillRect(0, 0, w, h);
        }
    };

    // --- 2. SNOW SYSTEM ---
    const drawSnow = (ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number) => {
        const pList = particles.current;
        const density = Math.floor(600 * intensity);

        // Spawn
        if (pList.length < density) {
            const size = Math.random() * 3 + 1.5;
            pList.push({
                x: Math.random() * w,
                y: -10,
                vx: 0,
                vy: (Math.random() * 1 + 0.5) * (1 + intensity), // Speed scales with intensity
                size: size,
                alpha: Math.random() * 0.5 + 0.5,
                swing: Math.random() * 3, // Frequency
                life: Math.random() * Math.PI * 2, // Phase offset
                maxLife: 0,
                type: 'snow'
            });
        }

        // VISUAL HACK: Enable Shadow for High Contrast
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 4;
        ctx.fillStyle = '#FFFFFF';

        for (let i = 0; i < pList.length; i++) {
            const p = pList[i];
            p.life += 0.02; // Time ticker
            p.y += p.vy;
            p.x += Math.sin(p.life) * 0.5; // Sine wave drift

            ctx.globalAlpha = p.alpha;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();

            if (p.y > h + 10) {
                p.y = -10;
                p.x = Math.random() * w;
            }
        }
        ctx.restore();
    };

    // --- 3. ASH SYSTEM ---
    const drawAsh = (ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number) => {
        const pList = particles.current;
        const density = Math.floor(400 * intensity);

        // Spawn
        if (pList.length < density) {
            const isEmber = Math.random() < 0.3; // 30% Glowing Embers
            pList.push({
                x: Math.random() * w,
                y: h + 10,
                vx: (Math.random() - 0.5) * 2,
                vy: -(Math.random() * 2 + 1) * (1 + intensity * 0.5),
                size: isEmber ? Math.random() * 2 + 1 : Math.random() * 4 + 2,
                alpha: 1,
                life: Math.random() * 100 + 50,
                maxLife: 150,
                type: isEmber ? 'ember' : 'ash'
            });
        }

        // Draw Dark Ash (No Glow)
        ctx.fillStyle = '#444444';
        for (let p of pList) {
            if (p.type !== 'ash') continue;
            p.x += p.vx + Math.sin(timeRef.current + p.life) * 0.5;
            p.y += p.vy;
            
            ctx.globalAlpha = 0.6;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
            ctx.fill();

            if (p.y < -10) { p.y = h+10; p.x = Math.random() * w; }
        }

        // Draw Embers (GLOW MODE)
        ctx.save();
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#FF4500'; // Orange Red Glow
        ctx.globalCompositeOperation = 'lighter'; // Additive blending for fire feel

        for (let p of pList) {
            if (p.type !== 'ember') continue;
            p.x += p.vx + Math.sin(timeRef.current * 2 + p.life) * 0.3;
            p.y += p.vy;
            p.life--;

            // Flicker alpha
            const flicker = Math.random() > 0.9 ? 0.5 : 1;
            ctx.fillStyle = `rgba(255, 140, 0, ${flicker})`; // Dark Orange
            
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI*2);
            ctx.fill();

            if (p.y < -10 || p.life <= 0) { 
                p.y = h+10; 
                p.x = Math.random() * w; 
                p.life = p.maxLife; 
            }
        }
        ctx.restore();
    };

    // --- 4. SUNNY SYSTEM ---
    const drawSunny = (ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number) => {
        // 1. Warm Overlay
        ctx.save();
        ctx.globalCompositeOperation = 'soft-light'; // Contrast boosting
        ctx.fillStyle = `rgba(255, 220, 150, ${0.3 * intensity})`;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();

        // 2. God Rays (Procedural)
        // Manage rays array
        if (rays.current.length < 5) {
            rays.current.push({
                x: Math.random() * w,
                y: 0,
                vx: (Math.random() - 0.5) * 0.2, // Slow drift
                vy: 0,
                size: Math.random() * 200 + 100, // Width
                alpha: Math.random() * 0.5,
                life: Math.random() * Math.PI * 2,
                maxLife: 0,
                type: 'ray'
            });
        }

        ctx.save();
        // Blend mode for light beams
        ctx.globalCompositeOperation = 'overlay'; 
        
        // Origin point for rays (Top Center-ish)
        const originX = w / 2;
        const originY = -100;

        for (let r of rays.current) {
            r.life += 0.005; // Rotate/Pulse
            const angle = Math.sin(r.life) * 0.2 + 0.3; // Slight angular sway
            
            ctx.translate(originX, originY);
            ctx.rotate(angle);
            
            const gradient = ctx.createLinearGradient(0, 0, 0, h * 1.5);
            // White to transparent
            gradient.addColorStop(0, `rgba(255, 255, 255, ${0.1 + (intensity * 0.1)})`);
            gradient.addColorStop(1, 'rgba(255, 255, 255, 0)');

            ctx.fillStyle = gradient;
            ctx.fillRect(-r.size/2, 0, r.size, h * 2); // Draw long beam

            // Reset matrix
            ctx.setTransform(1, 0, 0, 1, 0, 0);
        }
        ctx.restore();
    };

    // --- 5. FOG SYSTEM ---
    const drawFog = (ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number) => {
        const cList = clouds.current;
        const density = 15; // Low count, huge particles

        if (cList.length < density) {
            cList.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() * 0.5 + 0.2) * (intensity > 0.5 ? 2 : 1),
                vy: 0,
                size: Math.random() * 300 + 200, // Huge
                alpha: Math.random() * 0.2, // Very transparent
                life: 0,
                maxLife: 0,
                type: 'cloud'
            });
        }

        ctx.save();
        for (let c of cList) {
            c.x += c.vx;
            if (c.x - c.size > w) c.x = -c.size;

            const gradient = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.size);
            // Fog Color: Light Grey/Blue
            const opacity = (0.1 + (intensity * 0.3));
            gradient.addColorStop(0, `rgba(220, 230, 240, ${opacity})`);
            gradient.addColorStop(1, 'rgba(220, 230, 240, 0)');

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(c.x, c.y, c.size, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();
    };

    // --- 6. WIND SYSTEM ---
    const drawWind = (ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number) => {
        const pList = particles.current;
        const density = Math.floor(100 * intensity);

        if (pList.length < density) {
            pList.push({
                x: Math.random() * w,
                y: Math.random() * h,
                vx: (Math.random() * 15 + 20) * (intensity + 0.5), // VERY FAST
                vy: (Math.random() - 0.5) * 2,
                size: Math.random() * 100 + 50, // Line length
                alpha: Math.random() * 0.3 + 0.1,
                life: 0,
                maxLife: 0,
                type: 'wind'
            });
        }

        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        
        for (let i = 0; i < pList.length; i++) {
            const p = pList[i];
            p.x += p.vx;
            p.y += p.vy;

            // Fade in/out based on position to avoid hard cuts
            const fadeIn = Math.min(1, p.x / 100);
            const fadeOut = Math.min(1, (w - p.x) / 100);
            const alpha = p.alpha * fadeIn * fadeOut;

            const gradient = ctx.createLinearGradient(p.x, p.y, p.x - p.size, p.y);
            gradient.addColorStop(0, `rgba(255, 255, 255, 0)`);
            gradient.addColorStop(0.5, `rgba(200, 200, 200, ${alpha})`);
            gradient.addColorStop(1, `rgba(255, 255, 255, 0)`);

            ctx.strokeStyle = gradient;
            ctx.beginPath();
            ctx.moveTo(p.x - p.size, p.y);
            ctx.lineTo(p.x, p.y);
            ctx.stroke();

            if (p.x - p.size > w) {
                p.x = -p.size;
                p.y = Math.random() * h;
            }
        }
    };

    // --- 7. LEAVES SYSTEM ---
    const drawLeaves = (ctx: CanvasRenderingContext2D, w: number, h: number, intensity: number) => {
        const pList = particles.current;
        const density = Math.floor(200 * intensity);
        const colors = ['#d97706', '#b45309', '#78350f', '#65a30d'];

        if (pList.length < density) {
            pList.push({
                x: Math.random() * w,
                y: -20,
                vx: (Math.random() * 3 + 2) * (1 + intensity), // Move right fast
                vy: (Math.random() * 2 + 1), // Fall slow
                size: Math.random() * 5 + 3,
                alpha: 1,
                life: Math.random() * 360, // Rotation
                maxLife: (Math.random() - 0.5) * 5, // Rot Speed
                color: colors[Math.floor(Math.random() * colors.length)],
                type: 'leaves'
            });
        }

        for (let p of pList) {
            p.x += p.vx;
            p.y += p.vy;
            p.life += p.maxLife; // Rotate

            ctx.save();
            ctx.translate(p.x, p.y);
            ctx.rotate(p.life * Math.PI / 180);
            ctx.fillStyle = p.color || '#d97706';
            ctx.beginPath();
            // Draw Leaf Shape (Ellipse)
            ctx.ellipse(0, 0, p.size, p.size/2, 0, 0, Math.PI*2);
            ctx.fill();
            ctx.restore();

            if (p.x > w + 20 || p.y > h + 20) {
                p.x = -20;
                p.y = Math.random() * h * 0.5; // Respawn higher up
            }
        }
    };

    return (
        <div 
            ref={containerRef}
            className="absolute inset-0 pointer-events-none z-[100] overflow-hidden"
        >
            <canvas ref={canvasRef} className="block w-full h-full" />
        </div>
    );
};
