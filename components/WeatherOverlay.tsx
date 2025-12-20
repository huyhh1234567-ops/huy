
import React, { useRef, useEffect } from 'react';
import { WeatherType } from '../types';

interface WeatherOverlayProps {
    type: WeatherType;
    intensity: number; // 0 to 100
}

interface Particle {
    x: number;
    y: number;
    z: number; // Depth: 0 (far) to 1 (near)
    vx: number;
    vy: number;
    size: number;
    color: string;
    // Specifics
    life: number; // 0 to 1 (for fading)
    maxLife: number;
    angle: number; // For rotation (leaves)
    spin: number; // Rotation speed
    swayOffset: number; // For sine wave motion (snow)
    type: 'rain' | 'snow' | 'ember' | 'leaf' | 'fog';
}

export const WeatherOverlay: React.FC<WeatherOverlayProps> = ({ type, intensity }) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const containerRef = useRef<HTMLDivElement>(null);
    
    // Mutable state for the animation loop (bypassing React state for performance)
    const particles = useRef<Particle[]>([]);
    const lightningState = useRef({ opacity: 0, timer: 0 });
    const frameId = useRef<number>(0);
    const dims = useRef({ w: 0, h: 0 });

    // --- CONFIGURATION ---
    const getParticleCount = (w: number, h: number) => {
        // Base density calculation
        const area = w * h;
        const factor = intensity / 100;
        switch (type) {
            case 'rain': return Math.floor(area / 3000 * factor);
            case 'storm': return Math.floor(area / 2000 * factor);
            case 'snow': return Math.floor(area / 4000 * factor);
            case 'leaves': return Math.floor(area / 15000 * factor); // Fewer leaves
            case 'embers': return Math.floor(area / 5000 * factor);
            case 'fog': return Math.floor(area / 20000 * factor); // Very few, large particles
            default: return 0;
        }
    };

    const resetParticle = (p: Particle, w: number, h: number, init: boolean = false) => {
        p.z = Math.random() * 0.8 + 0.2; // Depth 0.2 - 1.0
        const speedMult = p.z; // Parallax speed multiplier

        // Position
        if (init) {
            p.x = Math.random() * w;
            p.y = Math.random() * h;
        } else {
            // Respawn logic based on type
            if (type === 'embers') {
                p.x = Math.random() * w;
                p.y = h + 10;
            } else {
                p.x = Math.random() * w;
                p.y = -20;
            }
        }

        // Shared physics defaults
        p.angle = Math.random() * 360;
        p.spin = (Math.random() - 0.5) * 0.2;
        p.swayOffset = Math.random() * Math.PI * 2;
        p.life = 1.0;
        p.maxLife = Math.random() * 0.5 + 0.5;

        // Type Specifics
        if (type === 'rain' || type === 'storm') {
            p.type = 'rain';
            p.vy = (20 + Math.random() * 10) * speedMult;
            p.vx = (type === 'storm' ? 8 : 2) * speedMult + (Math.random() - 0.5); // Wind
            p.size = (20 + Math.random() * 20) * speedMult; // Length of drop
            // Color: Blue-grey, alpha based on depth
            const alpha = 0.3 * p.z;
            p.color = `rgba(170, 190, 220, ${alpha})`;
        } 
        else if (type === 'snow') {
            p.type = 'snow';
            p.vy = (1 + Math.random() * 2) * speedMult;
            p.vx = (1 + Math.random()) * speedMult; // Slight wind
            p.size = (2 + Math.random() * 3) * speedMult; // Radius
            p.color = `rgba(255, 255, 255, ${0.7 * p.z})`;
        }
        else if (type === 'leaves') {
            p.type = 'leaf';
            p.vy = (2 + Math.random() * 3) * speedMult;
            p.vx = (3 + Math.random() * 2) * speedMult;
            p.size = (6 + Math.random() * 6) * speedMult;
            // Autumn colors
            const colors = ['#d97706', '#b45309', '#78350f', '#a16207'];
            p.color = colors[Math.floor(Math.random() * colors.length)];
        }
        else if (type === 'embers') {
            p.type = 'ember';
            p.vy = -(1 + Math.random() * 3) * speedMult; // Rise
            p.vx = (Math.random() - 0.5) * 2 * speedMult;
            p.size = (1 + Math.random() * 3) * speedMult;
            p.color = `rgba(255, ${Math.floor(Math.random() * 150)}, 0, ${p.z})`;
        }
        else if (type === 'fog') {
            p.type = 'fog';
            p.vx = (0.2 + Math.random() * 0.3) * (Math.random() > 0.5 ? 1 : -1);
            p.vy = 0;
            p.size = Math.min(w, h) * 0.3 + Math.random() * 100; // Huge blobs
            p.color = `rgba(200, 210, 220, ${0.05 + (intensity/1000)})`;
        }
    };

    // --- ANIMATION LOOP ---
    useEffect(() => {
        const canvas = canvasRef.current;
        const container = containerRef.current;
        if (!canvas || !container) return;

        const ctx = canvas.getContext('2d', { alpha: true });
        if (!ctx) return;

        // Resize Handler
        const handleResize = () => {
            const dpr = window.devicePixelRatio || 1;
            const w = container.clientWidth;
            const h = container.clientHeight;
            
            if (canvas.width !== w * dpr || canvas.height !== h * dpr) {
                canvas.width = w * dpr;
                canvas.height = h * dpr;
                canvas.style.width = `${w}px`;
                canvas.style.height = `${h}px`;
                ctx.scale(dpr, dpr);
                dims.current = { w, h };
                
                // Re-init particles on drastic resize
                particles.current = [];
            }
        };
        handleResize();
        const resizeObserver = new ResizeObserver(handleResize);
        resizeObserver.observe(container);

        // Render Function
        const render = () => {
            const { w, h } = dims.current;
            ctx.clearRect(0, 0, w, h);

            // 1. STORM LIGHTNING
            if (type === 'storm') {
                // Random trigger
                if (lightningState.current.opacity <= 0.01 && Math.random() < 0.005) {
                    lightningState.current.opacity = 0.8; // Flash brightness
                }
                
                if (lightningState.current.opacity > 0) {
                    ctx.fillStyle = `rgba(255, 255, 255, ${lightningState.current.opacity})`;
                    ctx.fillRect(0, 0, w, h);
                    lightningState.current.opacity *= 0.85; // Decay
                }
            }

            // 2. PARTICLE MANAGEMENT
            if (type !== 'none') {
                const targetCount = getParticleCount(w, h);
                
                // Add missing
                if (particles.current.length < targetCount) {
                    for (let i = 0; i < 10; i++) { // Add in chunks to avoid frame drop
                        if (particles.current.length >= targetCount) break;
                        const p = {} as Particle;
                        resetParticle(p, w, h, true);
                        particles.current.push(p);
                    }
                }
                // Remove excess
                if (particles.current.length > targetCount) {
                    particles.current.splice(targetCount);
                }
            } else {
                particles.current = [];
            }

            // 3. DRAW PARTICLES
            particles.current.forEach(p => {
                // Update Physics
                p.x += p.vx;
                p.y += p.vy;

                // Type Specific Physics
                if (p.type === 'snow') {
                    p.x += Math.sin(frameId.current * 0.02 + p.swayOffset) * 0.5;
                }
                else if (p.type === 'leaf') {
                    p.angle += p.spin;
                    p.x += Math.sin(frameId.current * 0.01 + p.swayOffset) * 1;
                }
                else if (p.type === 'ember') {
                    p.life -= 0.005;
                    p.x += Math.sin(frameId.current * 0.05 + p.swayOffset) * 0.5;
                }

                // Boundary Check
                let reset = false;
                if (type === 'embers') {
                    if (p.y < -50 || p.life <= 0) reset = true;
                } else {
                    if (p.y > h + 50 || p.x > w + 50 || p.x < -50) reset = true;
                }

                if (reset) {
                    resetParticle(p, w, h);
                }

                // Drawing
                ctx.beginPath();

                if (p.type === 'rain') {
                    ctx.strokeStyle = p.color;
                    ctx.lineWidth = 1.5 * p.z;
                    ctx.lineCap = 'round';
                    ctx.moveTo(p.x, p.y);
                    // Angle the rainstreak based on velocity vector
                    ctx.lineTo(p.x + p.vx * 2, p.y + p.size);
                    ctx.stroke();
                } 
                else if (p.type === 'snow') {
                    ctx.fillStyle = p.color;
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fill();
                }
                else if (p.type === 'leaf') {
                    ctx.save();
                    ctx.translate(p.x, p.y);
                    ctx.rotate(p.angle * Math.PI / 180);
                    ctx.fillStyle = p.color;
                    ctx.ellipse(0, 0, p.size, p.size / 2, 0, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.restore();
                }
                else if (p.type === 'ember') {
                    ctx.fillStyle = `rgba(255, 120, 0, ${p.life * p.z})`;
                    ctx.shadowBlur = 10;
                    ctx.shadowColor = 'orange';
                    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                    ctx.fill();
                    ctx.shadowBlur = 0;
                }
                else if (p.type === 'fog') {
                    // Soft gradient circle
                    const grad = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
                    grad.addColorStop(0, p.color);
                    grad.addColorStop(1, 'rgba(255,255,255,0)');
                    ctx.fillStyle = grad;
                    ctx.fillRect(p.x - p.size, p.y - p.size, p.size * 2, p.size * 2);
                }
            });

            frameId.current = requestAnimationFrame(render);
        };

        render();

        return () => {
            cancelAnimationFrame(frameId.current);
            resizeObserver.disconnect();
        };
    }, [type, intensity]); // Re-init when type changes

    if (type === 'none') return null;

    return (
        <div ref={containerRef} className="absolute inset-0 pointer-events-none z-[20] overflow-hidden">
            <canvas ref={canvasRef} className="block w-full h-full" />
        </div>
    );
};
