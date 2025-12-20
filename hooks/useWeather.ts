import { useEffect, RefObject } from 'react';
import { WeatherType } from '../types';

export const useWeather = (
    canvasRef: RefObject<HTMLCanvasElement>, 
    type: WeatherType, 
    intensity: number,
    viewportRef: RefObject<HTMLElement> // Changed from containerRef to viewportRef for screen-space rendering
) => {
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || type === 'none') return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let particles: any[] = [];
    
    const resize = () => {
        if(viewportRef.current) {
            canvas.width = viewportRef.current.clientWidth;
            canvas.height = viewportRef.current.clientHeight;
        } else {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        }
    };
    
    // Initial resize
    resize();
    window.addEventListener('resize', resize);

    // Particle Classes
    const createParticle = () => {
        const x = Math.random() * canvas.width;
        const y = Math.random() * canvas.height;
        const speed = (Math.random() * 2 + 1) * (intensity / 50); // Speed scales with intensity
        
        if (type === 'rain') {
            return { x, y: -20, vy: speed + 5, l: Math.random() * 20 + 10, type: 'rain' };
        }
        if (type === 'snow') {
            return { x, y: -10, vy: speed, vx: Math.random() * 2 - 1, size: Math.random() * 3 + 1, type: 'snow' };
        }
        if (type === 'embers') {
            return { x, y: canvas.height + 10, vy: -speed * 0.5, vx: Math.random() * 2 - 1, size: Math.random() * 2, type: 'embers', life: 1 };
        }
        // Leaves
        if (type === 'leaves') {
             return { x, y: -10, vy: speed * 0.5, vx: Math.random() * 2 - 1, rotation: Math.random() * 360, size: Math.random() * 5 + 3, type: 'leaves' };
        }
        return {};
    };

    // Populate initial particles
    const particleCount = Math.floor((canvas.width * canvas.height) / 10000) * (intensity / 20);
    particles = [];
    for(let i=0; i<particleCount; i++) {
        particles.push({ ...createParticle(), y: Math.random() * canvas.height });
    }

    const render = () => {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Update & Draw
        particles.forEach((p, i) => {
            if (type === 'rain') {
                p.y += p.vy;
                ctx.strokeStyle = 'rgba(174, 194, 224, 0.5)';
                ctx.lineWidth = 1;
                ctx.beginPath();
                ctx.moveTo(p.x, p.y);
                ctx.lineTo(p.x, p.y + p.l);
                ctx.stroke();
                if (p.y > canvas.height) particles[i] = createParticle();
            } else if (type === 'snow') {
                p.y += p.vy;
                p.x += Math.sin(p.y * 0.01) * 0.5;
                ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                if (p.y > canvas.height) particles[i] = createParticle();
            } else if (type === 'embers') {
                p.y += p.vy;
                p.x += p.vx + Math.sin(p.y * 0.05);
                p.life -= 0.01;
                ctx.fillStyle = `rgba(255, 100, 0, ${p.life})`;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
                if (p.y < 0 || p.life <= 0) particles[i] = createParticle();
            } else if (type === 'leaves') {
                p.y += p.vy;
                p.x += Math.sin(p.y * 0.02) * 1;
                p.rotation += 2;
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation * Math.PI / 180);
                ctx.fillStyle = 'rgba(210, 105, 30, 0.8)'; // Brownish orange
                ctx.fillRect(-p.size/2, -p.size/2, p.size, p.size);
                ctx.restore();
                if (p.y > canvas.height) particles[i] = createParticle();
            }
        });

        animationId = requestAnimationFrame(render);
    };

    render();

    return () => {
        cancelAnimationFrame(animationId);
        window.removeEventListener('resize', resize);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [type, intensity]);
};