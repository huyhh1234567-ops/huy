import React, { useRef, useState, useEffect, useCallback } from 'react';
import { Asset, Token, GridConfig, WeatherType } from '../types';
import { TokenComponent } from './TokenComponent';
import { WeatherOverlay } from './WeatherOverlay';
import { FogLayer } from './FogLayer';
import * as RPG from '../utils/rpgSystem';

interface FloatingText {
    id: string;
    x: number;
    y: number;
    text: string;
    color: string;
}

export type InteractionMode = 'IDLE' | 'MOVEMENT_PLANNING' | 'TARGETING' | 'FOG_EDIT';

interface StageProps {
  mapAsset: Asset | null;
  tokens: Token[];
  assets: Asset[];
  gridConfig: GridConfig;
  weatherType: WeatherType;
  weatherIntensity: number;
  darkness: number; 
  onDropAsset: (assetId: string, x: number, y: number, type: 'map' | 'token' | 'object' | 'roster_token') => void;
  onUpdateToken: (token: Token) => void;
  onSelectToken: (tokenId: string | null) => void;
  selectedTokenId: string | null;
  centerOnTokenId?: string | null;
  
  // INTERACTION STATE MGT
  interactionMode: InteractionMode;
  setInteractionMode: (mode: InteractionMode) => void;

  onTargetToken: (targetId: string) => void;
  targetingRange: number | null; 
  floatingTexts: FloatingText[];
  hoveredRange?: number | null; 
  onInteractObject?: (tokenId: string) => void;
  
  // FOG PROPS
  fogEnabled: boolean;
  fogTool: 'reveal' | 'hide';
  fogBrushSize: number;

  // MOVEMENT
  movementHistory: Record<string, number>;
  onCommitMovement: (id: string, distance: number) => void;
  
  // GLOBAL
  onCancelInteraction: () => void;
}

export const Stage: React.FC<StageProps> = ({
  mapAsset, tokens, assets, gridConfig, weatherType, weatherIntensity, darkness,
  onDropAsset, onUpdateToken, onSelectToken, selectedTokenId, centerOnTokenId,
  interactionMode, setInteractionMode, onTargetToken, targetingRange, floatingTexts, hoveredRange, onInteractObject,
  fogEnabled, fogTool, fogBrushSize,
  movementHistory, onCommitMovement, onCancelInteraction
}) => {
  
  // Filter visible tokens for rendering
  const visibleTokens = tokens.filter(t => t.onBoard !== false);

  const viewportRef = useRef<HTMLDivElement>(null); 
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // --- CAMERA STATE ---
  const [viewOffset, setViewOffset] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [isPanning, setIsPanning] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });
  
  // --- MOVEMENT STATE ---
  const [movingTokenId, setMovingTokenId] = useState<string | null>(null);
  const [ghostPos, setGhostPos] = useState<{x: number, y: number} | null>(null);
  
  // --- DRAG STATE (Standard Drag) ---
  const [draggingTokenId, setDraggingTokenId] = useState<string | null>(null);
  const [tokenDragStartPos, setTokenDragStartPos] = useState<{x: number, y: number} | null>(null);
  const [isSpaceDown, setIsSpaceDown] = useState(false);
  const [cursorPos, setCursorPos] = useState({ x: 0, y: 0 }); 
  const [mousePixelPos, setMousePixelPos] = useState({ x: 0, y: 0 }); // Track raw pixel pos for smooth lines
  const [hoveredTargetTokenId, setHoveredTargetTokenId] = useState<string | null>(null); // For Snap to Target
  
  // --- MEASUREMENT STATE (Ctrl+Drag) ---
  const [isMeasuring, setIsMeasuring] = useState(false);
  const [measureStart, setMeasureStart] = useState<{x: number, y: number} | null>(null);
  const [measureEnd, setMeasureEnd] = useState<{x: number, y: number} | null>(null);

  // --- GIZMO STATE ---
  const [resizingTokenId, setResizingTokenId] = useState<string | null>(null);

  const [mapImage, setMapImage] = useState<HTMLImageElement | null>(null);
  const [canvasDims, setCanvasDims] = useState({ w: 0, h: 0 });

  // --- 1. LOAD MAP IMAGE ---
  useEffect(() => {
    if (mapAsset) {
        const img = new Image();
        img.src = mapAsset.url;
        img.onload = () => setMapImage(img);
    } else {
        setMapImage(null);
    }
  }, [mapAsset]);

  // --- 2. KEYBOARD CONTROLS (Space & Ctrl) ---
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { 
        if(e.code === 'Space') {
            if(e.target === document.body) e.preventDefault();
            setIsSpaceDown(e.type === 'keydown');
        }
        if(e.key === 'Escape') {
            onCancelInteraction();
        }
    };
    window.addEventListener('keydown', handleKey);
    window.addEventListener('keyup', handleKey);
    return () => { 
        window.removeEventListener('keydown', handleKey); 
        window.removeEventListener('keyup', handleKey); 
    };
  }, [onCancelInteraction]);

  // --- 3. CENTER VIEW ---
  useEffect(() => {
    if (centerOnTokenId && viewportRef.current) {
        const token = visibleTokens.find(t => t.id === centerOnTokenId);
        if (token) {
            const rect = viewportRef.current.getBoundingClientRect();
            setViewOffset({
                x: (rect.width / 2) - (token.x * gridConfig.size * zoom),
                y: (rect.height / 2) - (token.y * gridConfig.size * zoom)
            });
        }
    }
  }, [centerOnTokenId]);

  // --- 4. CANVAS SETUP (HIGH DPI) ---
  useEffect(() => {
    const canvas = canvasRef.current;
    const container = viewportRef.current;
    if (!canvas || !container) return;

    const resizeObserver = new ResizeObserver((entries) => {
        const { width, height } = entries[0].contentRect;
        setCanvasDims({ w: width, h: height });
        const dpr = window.devicePixelRatio || 1;
        canvas.width = Math.floor(width * dpr);
        canvas.height = Math.floor(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;

        const ctx = canvas.getContext('2d');
        if (ctx) {
            ctx.resetTransform();
            ctx.scale(dpr, dpr);
            ctx.imageSmoothingEnabled = true;
            ctx.imageSmoothingQuality = 'high';
        }
        draw(); 
    });

    resizeObserver.observe(container);
    return () => resizeObserver.disconnect();
  }, []); 

  // --- HELPER: GIZMO HANDLES ---
  const getGizmoRects = (token: Token) => {
      const gs = gridConfig.size;
      const x = token.x * gs;
      const y = token.y * gs;
      const w = token.size * gs;
      const h = token.size * gs;
      const size = 10 / zoom; 
      
      return [
          { x: x - size/2, y: y - size/2, w: size, h: size },
          { x: x + w - size/2, y: y - size/2, w: size, h: size },
          { x: x - size/2, y: y + h - size/2, w: size, h: size },
          { x: x + w - size/2, y: y + h - size/2, w: size, h: size }
      ];
  };

  // --- HELPER: DRAW RULER (Shared) ---
  const drawRuler = (ctx: CanvasRenderingContext2D, start: {x: number, y: number}, end: {x: number, y: number}, color: string, labelOverride?: string, isDashed?: boolean) => {
      ctx.save();
      
      // Draw Line
      ctx.beginPath();
      ctx.moveTo(start.x, start.y);
      ctx.lineTo(end.x, end.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = 4 / zoom;
      ctx.lineCap = 'round';
      if (isDashed) ctx.setLineDash([15/zoom, 10/zoom]);
      ctx.stroke();

      // Distance
      const dx = Math.abs(end.x - start.x);
      const dy = Math.abs(end.y - start.y);
      const distPx = Math.sqrt(dx*dx + dy*dy);
      // Only calculate if label not provided, but usually label is provided for complex cases
      // If labelOverride is missing, use default measurement
      let label = labelOverride;
      if(!label) {
          const distFeet = (distPx / gridConfig.size) * 5;
          label = `${distFeet.toFixed(1)} ft`;
      }
      
      const midX = (start.x + end.x) / 2;
      const midY = (start.y + end.y) / 2;

      ctx.translate(midX, midY);
      ctx.fillStyle = 'rgba(0,0,0,0.85)';
      
      // Background Box
      const fontSize = 14 / zoom;
      ctx.font = `bold ${fontSize}px sans-serif`;
      const textMetrics = ctx.measureText(label);
      const pad = 6 / zoom;
      
      ctx.beginPath();
      ctx.roundRect(
          -textMetrics.width/2 - pad, 
          -fontSize/2 - pad, 
          textMetrics.width + pad*2, 
          fontSize + pad*2, 
          4/zoom
      );
      ctx.fill();
      ctx.strokeStyle = color;
      ctx.lineWidth = 2 / zoom;
      ctx.setLineDash([]);
      ctx.stroke();

      ctx.fillStyle = color;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 0, 0);

      ctx.restore();
  };

  // --- 5. MAIN DRAW LOOP ---
  const draw = useCallback(() => {
      const canvas = canvasRef.current;
      const container = viewportRef.current;
      if (!canvas || !container) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = window.devicePixelRatio || 1;
      const width = container.clientWidth;
      const height = container.clientHeight;

      // CLEAR 
      ctx.save();
      ctx.resetTransform();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.scale(dpr, dpr); 

      // APPLY CAMERA
      ctx.translate(viewOffset.x, viewOffset.y);
      ctx.scale(zoom, zoom);

      // DRAW MAP
      if (mapImage) {
          ctx.imageSmoothingEnabled = true;
          ctx.imageSmoothingQuality = 'high';
          ctx.drawImage(mapImage, 0, 0);
      }

      // DRAW GRID
      if (gridConfig.opacity > 0) {
          const startX = Math.floor(-viewOffset.x / zoom / gridConfig.size) * gridConfig.size;
          const startY = Math.floor(-viewOffset.y / zoom / gridConfig.size) * gridConfig.size;
          const endX = Math.ceil((width - viewOffset.x) / zoom / gridConfig.size) * gridConfig.size;
          const endY = Math.ceil((height - viewOffset.y) / zoom / gridConfig.size) * gridConfig.size;

          ctx.beginPath();
          ctx.strokeStyle = gridConfig.color;
          ctx.lineWidth = 1 / zoom; 
          ctx.globalAlpha = gridConfig.opacity;

          for (let x = startX; x <= endX; x += gridConfig.size) { ctx.moveTo(x, startY); ctx.lineTo(x, endY); }
          for (let y = startY; y <= endY; y += gridConfig.size) { ctx.moveTo(startX, y); ctx.lineTo(endX, y); }
          ctx.stroke();
          ctx.globalAlpha = 1.0;
      }

      // DRAW COMBAT RANGE (Red Circle - Hover)
      // Only show if NOT targeting (as Line is better) and NOT moving
      if (hoveredRange && selectedTokenId && interactionMode === 'IDLE') {
          const token = visibleTokens.find(t => t.id === selectedTokenId);
          if (token) {
              const tokenRadiusPx = (token.size * gridConfig.size) / 2;
              const rangePx = (hoveredRange / 5) * gridConfig.size;
              const totalRadius = tokenRadiusPx + rangePx;
              const cx = token.x * gridConfig.size + tokenRadiusPx;
              const cy = token.y * gridConfig.size + tokenRadiusPx;

              ctx.save();
              ctx.beginPath();
              ctx.arc(cx, cy, totalRadius, 0, 2 * Math.PI);
              ctx.fillStyle = 'rgba(255, 50, 50, 0.15)'; 
              ctx.strokeStyle = 'rgba(255, 50, 50, 0.6)';
              ctx.lineWidth = 2 / zoom; 
              ctx.fill();
              ctx.stroke();
              ctx.restore();
          }
      }

      // DRAW TARGETING LINE (NEW)
      if (interactionMode === 'TARGETING' && selectedTokenId) {
          const attacker = visibleTokens.find(t => t.id === selectedTokenId);
          if (attacker) {
              const halfGrid = gridConfig.size / 2;
              const startX = attacker.x * gridConfig.size + halfGrid; // Snap center
              const startY = attacker.y * gridConfig.size + halfGrid;
              
              let endX = mousePixelPos.x;
              let endY = mousePixelPos.y;

              // Snap to Hovered Target if valid
              if (hoveredTargetTokenId) {
                  const target = visibleTokens.find(t => t.id === hoveredTargetTokenId);
                  if (target) {
                      endX = target.x * gridConfig.size + (target.size * gridConfig.size) / 2;
                      endY = target.y * gridConfig.size + (target.size * gridConfig.size) / 2;
                  }
              }

              // Calculate Logic
              const dx = Math.abs(endX - startX);
              const dy = Math.abs(endY - startY);
              const distPx = Math.sqrt(dx*dx + dy*dy);
              const distFt = (distPx / gridConfig.size) * 5;
              const maxRange = targetingRange || 5;
              const isOutOfRange = distFt > maxRange + 0.5; // Slight epsilon tolerance

              const color = isOutOfRange ? '#ff0000' : '#39ff14'; // Red vs Neon Green
              const label = `${distFt.toFixed(1)} ft / ${maxRange} ft`;

              drawRuler(ctx, {x: startX, y: startY}, {x: endX, y: endY}, color, label, isOutOfRange);
          }
      }

      // DRAW GHOST TOKEN (MOVEMENT PLANNING)
      if (interactionMode === 'MOVEMENT_PLANNING' && movingTokenId && ghostPos) {
          const token = visibleTokens.find(t => t.id === movingTokenId);
          if (token) {
                // Calculate Distances
                const dx = Math.abs(ghostPos.x - token.x);
                const dy = Math.abs(ghostPos.y - token.y);
                const currentMoveDist = Math.sqrt(dx*dx + dy*dy) * 5;
                const used = movementHistory[token.id] || 0;
                const maxSpeed = token.speed || 30;
                const total = used + currentMoveDist;
                const isOver = total > maxSpeed;

                const color = isOver ? '#ef4444' : '#ffffff';
                const label = isOver 
                    ? `⚠️ ${Math.round(total)}ft / ${maxSpeed}ft` 
                    : `${currentMoveDist.toFixed(1)} ft (Left: ${(maxSpeed - total).toFixed(1)} ft)`;

                const gs = gridConfig.size;
                const startX = token.x * gs + gs/2;
                const startY = token.y * gs + gs/2;
                const endX = ghostPos.x * gs + gs/2;
                const endY = ghostPos.y * gs + gs/2;

                // Ruler
                drawRuler(ctx, {x: startX, y: startY}, {x: endX, y: endY}, color, label);

                // Ghost
                ctx.save();
                ctx.globalAlpha = 0.6;
                const gx = ghostPos.x * gridConfig.size;
                const gy = ghostPos.y * gridConfig.size;
                const size = token.size * gridConfig.size;
                
                ctx.beginPath();
                ctx.arc(gx + size/2, gy + size/2, size/2, 0, Math.PI*2);
                ctx.fillStyle = isOver ? 'rgba(239, 68, 68, 0.3)' : 'rgba(255, 255, 255, 0.2)';
                ctx.fill();
                ctx.strokeStyle = color;
                ctx.lineWidth = 2 / zoom;
                ctx.stroke();
                ctx.restore();
          }
      }

      // DRAW MEASUREMENT RULER (Ctrl+Drag)
      if (isMeasuring && measureStart && measureEnd) {
          // Convert raw world pixels to drawRuler input
          const startGrid = { x: measureStart.x, y: measureStart.y };
          const endGrid = { x: measureEnd.x, y: measureEnd.y };
          drawRuler(ctx, startGrid, endGrid, '#facc15');
      }

      // DRAW GIZMO (Selected Token Box)
      if (selectedTokenId && interactionMode === 'IDLE') {
          const token = visibleTokens.find(t => t.id === selectedTokenId);
          if (token) {
              const gs = gridConfig.size;
              ctx.strokeStyle = '#06b6d4';
              ctx.lineWidth = 2 / zoom;
              ctx.strokeRect(token.x * gs, token.y * gs, token.size * gs, token.size * gs);
              ctx.fillStyle = '#ffffff';
              getGizmoRects(token).forEach(h => {
                  ctx.fillRect(h.x, h.y, h.w, h.h);
                  ctx.strokeRect(h.x, h.y, h.w, h.h);
              });
          }
      }

      ctx.restore();

  }, [mapImage, viewOffset, zoom, gridConfig, hoveredRange, selectedTokenId, visibleTokens, interactionMode, movingTokenId, ghostPos, isMeasuring, measureStart, measureEnd, movementHistory, mousePixelPos, hoveredTargetTokenId, targetingRange]);

  useEffect(() => { requestAnimationFrame(draw); }, [draw]);

  // --- MOUSE HANDLERS ---

  const handleMouseDown = (e: React.MouseEvent) => {
    // 0. FOG MODE
    if (interactionMode === 'FOG_EDIT') return; 

    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const worldX = (e.clientX - rect.left - viewOffset.x) / zoom;
    const worldY = (e.clientY - rect.top - viewOffset.y) / zoom;
    const gridX = Math.floor(worldX / gridConfig.size);
    const gridY = Math.floor(worldY / gridConfig.size);

    // 1. MOVEMENT CONFIRM (Left Click)
    if (interactionMode === 'MOVEMENT_PLANNING' && e.button === 0) {
        if (movingTokenId && ghostPos) {
            const token = visibleTokens.find(t => t.id === movingTokenId);
            if (token) {
                // ENFORCEMENT CHECK
                const dx = Math.abs(ghostPos.x - token.x);
                const dy = Math.abs(ghostPos.y - token.y);
                const dist = Math.sqrt(dx*dx + dy*dy) * 5;
                const used = movementHistory[token.id] || 0;
                const maxSpeed = token.speed || 30;

                if (used + dist > maxSpeed) {
                    return; // Block
                }

                // Valid Move
                onUpdateToken({...token, x: ghostPos.x, y: ghostPos.y});
                onCommitMovement(token.id, dist);
            }
        }
        setInteractionMode('IDLE');
        setMovingTokenId(null);
        setGhostPos(null);
        return;
    }

    // 2. TARGETING CONFIRM (Left Click)
    if (interactionMode === 'TARGETING' && e.button === 0) {
        // Identify target under mouse
        const targetToken = visibleTokens.find(t => 
            worldX >= t.x * gridConfig.size && 
            worldX <= (t.x + t.size) * gridConfig.size &&
            worldY >= t.y * gridConfig.size &&
            worldY <= (t.y + t.size) * gridConfig.size
        );

        if (targetToken) {
            // RANGE CHECK (HARD BLOCK)
            const attacker = visibleTokens.find(t => t.id === selectedTokenId);
            if (attacker) {
                // Calc center-to-center distance in ft
                const c1 = { x: attacker.x * gridConfig.size + (attacker.size * gridConfig.size)/2, y: attacker.y * gridConfig.size + (attacker.size * gridConfig.size)/2 };
                const c2 = { x: targetToken.x * gridConfig.size + (targetToken.size * gridConfig.size)/2, y: targetToken.y * gridConfig.size + (targetToken.size * gridConfig.size)/2 };
                const dx = Math.abs(c1.x - c2.x);
                const dy = Math.abs(c1.y - c2.y);
                const distFt = (Math.sqrt(dx*dx + dy*dy) / gridConfig.size) * 5;
                const maxRange = targetingRange || 5;

                if (distFt > maxRange + 0.5) { // Tolerance
                    alert("Out of range!"); 
                    // CRITICAL FIX: DO NOT RESET INTERACTION MODE HERE
                    return; 
                }
            }

            onTargetToken(targetToken.id);
            // setInteractionMode('IDLE'); // Handled by App.tsx logic on successful target
        } else {
            // Clicked empty space - Optional: Cancel targeting? 
            // For better UX, maybe just do nothing so user can click again correctly
            // setInteractionMode('IDLE'); 
        }
        return;
    }

    // 3. MEASUREMENT (Ctrl + Left)
    if (e.button === 0 && (e.ctrlKey || e.metaKey)) {
        setIsMeasuring(true);
        setMeasureStart({ x: worldX, y: worldY });
        setMeasureEnd({ x: worldX, y: worldY });
        return;
    }

    // 4. PANNING (Middle / Space / Right)
    if (e.button === 2 || isSpaceDown || e.button === 1) {
        setIsPanning(true);
        setDragStart({ x: e.clientX - viewOffset.x, y: e.clientY - viewOffset.y });
        return; 
    }
    
    // 5. GIZMO
    if (selectedTokenId && interactionMode === 'IDLE') {
        const token = visibleTokens.find(t => t.id === selectedTokenId);
        if (token) {
            const handles = getGizmoRects(token);
            const hitHandle = handles.find(h => 
                worldX >= h.x && worldX <= h.x + h.w &&
                worldY >= h.y && worldY <= h.y + h.h
            );
            if (hitHandle) {
                setResizingTokenId(token.id);
                return;
            }
        }
    }

    // 6. DEFAULT SELECT
    if (e.button === 0 && interactionMode === 'IDLE') {
        const targetToken = visibleTokens.find(t => 
            worldX >= t.x * gridConfig.size && 
            worldX <= (t.x + t.size) * gridConfig.size &&
            worldY >= t.y * gridConfig.size &&
            worldY <= (t.y + t.size) * gridConfig.size
        );
        if (targetToken) {
            // Handle Shift+Click for multi-selection later? For now, singular.
            onSelectToken(targetToken.id);
            
            // Initiate Drag
            setDraggingTokenId(targetToken.id);
            setTokenDragStartPos({x: targetToken.x, y: targetToken.y});
        } else {
            onSelectToken(null);
        }
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!viewportRef.current) return;
    const rect = viewportRef.current.getBoundingClientRect();
    const rawX = (e.clientX - rect.left - viewOffset.x) / zoom;
    const rawY = (e.clientY - rect.top - viewOffset.y) / zoom;
    setMousePixelPos({ x: rawX, y: rawY });

    const gridX = Math.floor(rawX / gridConfig.size);
    const gridY = Math.floor(rawY / gridConfig.size);
    setCursorPos({ x: gridX, y: gridY });

    // SNAP LOGIC (For Targeting)
    if (interactionMode === 'TARGETING') {
        const targetToken = visibleTokens.find(t => 
            rawX >= t.x * gridConfig.size && 
            rawX <= (t.x + t.size) * gridConfig.size &&
            rawY >= t.y * gridConfig.size &&
            rawY <= (t.y + t.size) * gridConfig.size
        );
        if (targetToken && targetToken.id !== selectedTokenId) {
            setHoveredTargetTokenId(targetToken.id);
        } else {
            setHoveredTargetTokenId(null);
        }
    }

    if (interactionMode === 'FOG_EDIT') return; 

    if (interactionMode === 'MOVEMENT_PLANNING') {
        setGhostPos({ x: gridX, y: gridY });
        return;
    }

    if (isMeasuring) {
        setMeasureEnd({ x: rawX, y: rawY });
        return;
    }

    if (isPanning) {
        e.preventDefault();
        setViewOffset({
            x: e.clientX - dragStart.x,
            y: e.clientY - dragStart.y
        });
        return;
    }
    
    if (resizingTokenId) {
        const token = visibleTokens.find(t => t.id === resizingTokenId);
        if (token) {
            const centerX = token.x * gridConfig.size + (token.size * gridConfig.size)/2;
            const centerY = token.y * gridConfig.size + (token.size * gridConfig.size)/2;
            const dist = Math.max(Math.abs(rawX - centerX), Math.abs(rawY - centerY));
            let newSize = Math.round(((dist * 2) / gridConfig.size) * 2) / 2;
            newSize = Math.max(0.5, Math.min(10, newSize));
            if (newSize !== token.size) onUpdateToken({ ...token, size: newSize });
        }
        return;
    }

    // Standard Drag
    if (draggingTokenId && interactionMode === 'IDLE') {
        const token = visibleTokens.find(t => t.id === draggingTokenId);
        if (token && (token.x !== gridX || token.y !== gridY)) {
             onUpdateToken({ ...token, x: gridX, y: gridY });
        }
    }
  };

  const handleMouseUp = () => {
      setIsMeasuring(false);
      setMeasureStart(null);
      setMeasureEnd(null);
      setIsPanning(false);
      setDraggingTokenId(null);
      setTokenDragStartPos(null);
      setResizingTokenId(null);
  };

  const handleDoubleClick = (e: React.MouseEvent) => {
      if (interactionMode !== 'IDLE') return;

      if (!viewportRef.current) return;
      const rect = viewportRef.current.getBoundingClientRect();
      const worldX = (e.clientX - rect.left - viewOffset.x) / zoom;
      const worldY = (e.clientY - rect.top - viewOffset.y) / zoom;

      const targetToken = visibleTokens.find(t => 
        worldX >= t.x * gridConfig.size && 
        worldX <= (t.x + t.size) * gridConfig.size &&
        worldY >= t.y * gridConfig.size &&
        worldY <= (t.y + t.size) * gridConfig.size
      );

      if (targetToken) {
          setInteractionMode('MOVEMENT_PLANNING');
          setMovingTokenId(targetToken.id);
          setGhostPos({ x: targetToken.x, y: targetToken.y });
          onSelectToken(targetToken.id);
      }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
      e.preventDefault();
      
      // Global Cancel Logic
      if (interactionMode !== 'IDLE') {
          onCancelInteraction();
          setHoveredTargetTokenId(null);
          setMovingTokenId(null);
          setGhostPos(null);
      }
  };

  const handleWheel = (e: React.WheelEvent) => {
    const scaleFactor = 1.1;
    const direction = e.deltaY > 0 ? -1 : 1;
    const newZoom = Math.min(Math.max(zoom * (direction === 1 ? scaleFactor : 1 / scaleFactor), 0.1), 5);
    
    if (viewportRef.current) {
        const rect = viewportRef.current.getBoundingClientRect();
        const mouseX = e.clientX - rect.left;
        const mouseY = e.clientY - rect.top;
        const scaleChange = newZoom - zoom;
        setViewOffset(prev => ({
            x: prev.x - ((mouseX - prev.x) / zoom) * scaleChange,
            y: prev.y - ((mouseY - prev.y) / zoom) * scaleChange
        }));
    }
    setZoom(newZoom);
  };

  const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      const data = e.dataTransfer.getData('application/json');
      if (!data) return;
      try {
          const payload = JSON.parse(data);
          if (viewportRef.current) {
              const rect = viewportRef.current.getBoundingClientRect();
              const gx = Math.floor(((e.clientX - rect.left - viewOffset.x) / zoom) / gridConfig.size);
              const gy = Math.floor(((e.clientY - rect.top - viewOffset.y) / zoom) / gridConfig.size);
              
              if (payload.type === 'ASSET_DRAG') {
                  const { assetId, assetCategory } = payload;
                  if (assetCategory === 'token' || assetCategory === 'map' || assetCategory === 'object') {
                      onDropAsset(assetId, gx, gy, assetCategory);
                  }
              } else if (payload.type === 'ROSTER_TOKEN_DRAG') {
                  // NEW: Handle existing token drop from roster
                  // We re-use onDropAsset signature for now, but handle it by passing specific category or ID
                  // Alternatively, expose a new prop. Let's hijack 'onDropAsset' logic in App.tsx or use a special assetId format
                  // Better: pass a special category 'ROSTER_RESTORE'
                  onDropAsset(payload.tokenId, gx, gy, 'roster_token');
              }
          }
      } catch(err) { console.error(err); }
  };

  let cursorClass = 'cursor-default';
  if (interactionMode === 'FOG_EDIT') cursorClass = 'cursor-crosshair';
  else if (interactionMode === 'TARGETING') cursorClass = 'cursor-crosshair';
  else if (interactionMode === 'MOVEMENT_PLANNING') cursorClass = 'cursor-move';
  else if (isMeasuring) cursorClass = 'cursor-col-resize';
  else if (isPanning) cursorClass = 'cursor-grabbing';
  else if (isSpaceDown) cursorClass = 'cursor-grab';
  else if (resizingTokenId) cursorClass = 'cursor-nwse-resize';

  return (
    <div 
      ref={viewportRef}
      className={`flex-1 relative overflow-hidden bg-black select-none ${cursorClass}`}
      onMouseDown={handleMouseDown}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onDoubleClick={handleDoubleClick}
      onContextMenu={handleContextMenu}
      onWheel={handleWheel}
      onDrop={handleDrop}
      onDragOver={e => e.preventDefault()}
    >
      {/* 1. MAP & GRID LAYER */}
      <canvas 
        ref={canvasRef}
        className="absolute inset-0 z-0"
        style={{ width: '100%', height: '100%' }}
      />

      {/* 2. FOG OF WAR LAYER */}
      <div 
        className="absolute origin-top-left will-change-transform z-[5]"
        style={{ 
            transform: `translate(${viewOffset.x}px, ${viewOffset.y}px) scale(${zoom})`,
            width: mapImage ? mapImage.width : 2000, 
            height: mapImage ? mapImage.height : 2000 
        }}
      >
          <FogLayer 
              width={mapImage ? mapImage.width : 2000} 
              height={mapImage ? mapImage.height : 2000} 
              gridSize={gridConfig.size}
              isEnabled={fogEnabled}
              isEditing={interactionMode === 'FOG_EDIT'}
              brushSize={fogBrushSize}
              toolMode={fogTool}
          />
      </div>

      {/* 3. NIGHT MODE */}
      <div 
        className="absolute inset-0 pointer-events-none z-[8] bg-slate-900 transition-opacity duration-1000 ease-in-out"
        style={{ opacity: darkness / 100, mixBlendMode: 'multiply' }}
      />

      {/* 4. TOKENS LAYER (Only Render Visible Tokens) */}
      <div 
        className="absolute origin-top-left will-change-transform z-10"
        style={{ transform: `translate(${viewOffset.x}px, ${viewOffset.y}px) scale(${zoom})` }}
      >
        {visibleTokens.map(token => {
            const asset = assets.find(a => a.id === token.assetId);
            if (!asset) return null;
            return (
                <div key={token.id} style={{zIndex: 10, position: 'absolute'}}>
                    <TokenComponent 
                        token={token} 
                        imageUrl={asset.url} 
                        gridSize={gridConfig.size} 
                        isSelected={selectedTokenId === token.id} 
                        onSelect={()=>{}} onUpdate={()=>{}}
                    />
                </div>
            )
        })}

        {floatingTexts.map(ft => (
            <div 
                key={ft.id} 
                className="absolute text-3xl font-bold font-serif pointer-events-none drop-shadow-[0_2px_2px_rgba(0,0,0,0.8)] animate-[float-up_1s_ease-out_forwards]"
                style={{ 
                    left: ft.x * gridConfig.size + gridConfig.size/2, 
                    top: ft.y * gridConfig.size, 
                    color: ft.color,
                    transform: 'translate(-50%, -100%)'
                }}
            >
                {ft.text}
            </div>
        ))}
      </div>

      {/* 5. WEATHER */}
      <WeatherOverlay type={weatherType} intensity={weatherIntensity} />
      
      <style>{`@keyframes float-up { 0% { opacity: 1; transform: translate(-50%, -50%); } 100% { opacity: 0; transform: translate(-50%, -200%); } }`}</style>
    </div>
  );
};