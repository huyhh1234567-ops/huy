
import React, { useRef, useEffect, useState } from 'react';

interface FogLayerProps {
    width: number;
    height: number;
    gridSize: number;
    isEnabled: boolean;
    isEditing: boolean;
    brushSize: number; // in grid cells
    toolMode: 'reveal' | 'hide';
    onUpdate?: () => void;
}

export const FogLayer: React.FC<FogLayerProps> = ({
    width, height, gridSize, isEnabled, isEditing, brushSize, toolMode
}) => {
    const canvasRef = useRef<HTMLCanvasElement>(null);
    const [isDrawing, setIsDrawing] = useState(false);

    // Initial Fill
    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        
        if (canvas.width !== width || canvas.height !== height) {
            canvas.width = width;
            canvas.height = height;
            
            const ctx = canvas.getContext('2d');
            if (ctx) {
                ctx.fillStyle = 'black';
                ctx.fillRect(0, 0, width, height);
            }
        }
    }, [width, height]);

    const getMousePos = (e: React.MouseEvent) => {
        const canvas = canvasRef.current;
        if (!canvas) return { x: 0, y: 0 };
        const rect = canvas.getBoundingClientRect();
        return {
            x: (e.clientX - rect.left) * (canvas.width / rect.width),
            y: (e.clientY - rect.top) * (canvas.height / rect.height)
        };
    };

    const draw = (x: number, y: number) => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        // Reveal = Erase (destination-out), Hide = Paint Black (source-over)
        ctx.globalCompositeOperation = toolMode === 'reveal' ? 'destination-out' : 'source-over';
        ctx.fillStyle = 'black'; // Only matters for 'hide'

        ctx.beginPath();
        // Brush size is in grid cells
        const radius = (brushSize * gridSize) / 2;
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
    };

    const handleMouseDown = (e: React.MouseEvent) => {
        if (!isEditing) return;
        setIsDrawing(true);
        const { x, y } = getMousePos(e);
        draw(x, y);
    };

    const handleMouseMove = (e: React.MouseEvent) => {
        if (!isEditing || !isDrawing) return;
        const { x, y } = getMousePos(e);
        draw(x, y);
    };

    const handleMouseUp = () => {
        setIsDrawing(false);
    };

    if (!isEnabled) return null;

    return (
        <canvas
            ref={canvasRef}
            width={width}
            height={height}
            className={`absolute inset-0 z-10 transition-opacity duration-300 ${isEditing ? 'cursor-crosshair opacity-90' : 'pointer-events-none opacity-100'}`}
            style={{ mixBlendMode: 'normal' }}
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onContextMenu={e => e.preventDefault()}
        />
    );
};
