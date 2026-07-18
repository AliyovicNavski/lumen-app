/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../AppContext';
import { Book } from '../types';
import { Sparkles, Compass, Moon, Filter, ZoomIn, ZoomOut, RotateCcw, Sliders, Dices, ChevronDown, ChevronUp, Maximize, Minimize } from 'lucide-react';

// Seeded pseudo-random generator based on a float/integer seed
function seededRandom(seed: number) {
  let s = seed;
  return function() {
    const x = Math.sin(s++) * 10000;
    return x - Math.floor(x);
  };
}

// Return a slightly blue tinted color based on book tags to add realistic stellar variation
export function getStarTint(tagName: string): string {
  if (!tagName) return '#ECF5FF'; // Very soft ice white-blue
  let hash = 0;
  for (let i = 0; i < tagName.length; i++) {
    hash = tagName.charCodeAt(i) + ((hash << 5) - hash);
  }
  const type = Math.abs(hash) % 4;
  if (type === 0) return '#F0F9FF'; // sky-50 (Extremely close to white with a tiny ice hint)
  if (type === 1) return '#ECF5FF'; // Very soft ice white-blue
  if (type === 2) return '#F8FAFC'; // Pure white with slate-50 hint
  return '#E0F2FE'; // Faint ice blue (sky-100)
}

// Helper to determine star color based on tint and progress ratio
export function getStarColor(book: Book): string {
  const tint = getStarTint(book.tags[0] || '');
  if (book.status === 'Finished') {
    return tint;
  }
  
  const ratio = book.totalPages > 0 ? book.pagesRead / book.totalPages : 0;
  if (ratio === 0) {
    return 'rgb(60, 72, 88)'; // Beautiful deep slate blue for unread
  }

  // Interpolate between deep slate blue rgb(60, 72, 88) and tint hex
  const rStart = 60;
  const gStart = 72;
  const bStart = 88;

  const rEnd = parseInt(tint.substring(1, 3), 16);
  const gEnd = parseInt(tint.substring(3, 5), 16);
  const bEnd = parseInt(tint.substring(5, 7), 16);

  const r = Math.round(rStart + (rEnd - rStart) * ratio);
  const g = Math.round(gStart + (gEnd - gStart) * ratio);
  const b = Math.round(bStart + (bEnd - bStart) * ratio);

  return `rgb(${r}, ${g}, ${b})`;
}

export const TheSky: React.FC = () => {
  const { books, paths, tags, settings, setActiveBookId } = useApp();

  // Celestial Customizer States
  const [seed, setSeed] = useState<number>(42);
  const [closeness, setCloseness] = useState<number>(1.0);
  const [randomness, setRandomness] = useState<number>(0.7);
  const [bgStarCount, setBgStarCount] = useState<number>(150000);
  const [bgStarSize, setBgStarSize] = useState<number>(1.6);
  const [bgStarBrightness, setBgStarBrightness] = useState<number>(1.2);

  // Generate randomized positions for each book dynamically
  // Mix between a mathematical Fibonacci spiral and organic randomized positioning
  const bookPositions = useMemo(() => {
    const coords: Record<string, { x: number; y: number }> = {};
    
    books.forEach((book, bookIndex) => {
      // Create a stable seeded random sequence unique to this book index and seed
      const rand = seededRandom(seed + bookIndex * 17);
      
      // Golden spiral (Fibonacci) angle
      const baseAngle = bookIndex * (137.5 * (Math.PI / 180));
      // Spiral radius (distributed outward from center)
      const baseRadius = Math.sqrt(bookIndex / Math.max(1, books.length)) * 32;

      // Coordinate matching spiral
      const spiralX = 50 + Math.cos(baseAngle) * baseRadius;
      const spiralY = 50 + Math.sin(baseAngle) * baseRadius;

      // Coordinate matching pure organic star scatter
      const randomX = 15 + rand() * 70;
      const randomY = 15 + rand() * 70;

      // Mix spiral galaxy structure and random star voids based on randomness slider
      let x = spiralX * (1 - randomness) + randomX * randomness;
      let y = spiralY * (1 - randomness) + randomY * randomness;

      // Apply closeness scaling factor (scales distance from center 50,50)
      x = 50 + (x - 50) * closeness;
      y = 50 + (y - 50) * closeness;

      // Safeguard boundaries [5%, 95%]
      x = Math.max(5, Math.min(95, x));
      y = Math.max(5, Math.min(95, y));

      coords[book.id] = { x, y };
    });

    return coords;
  }, [books, seed, closeness, randomness]);

  // Filter States
  const [activePathFilter, setActivePathFilter] = useState<string>('all');
  const [activeTagFilter, setActiveTagFilter] = useState<string>('all');
  const [hoveredBookId, setHoveredBookId] = useState<string | null>(null);

  // Interactive Zoom and Pan States
  const [zoom, setZoom] = useState<number>(1.0);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [startPan, setStartPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isControlsCollapsed, setIsControlsCollapsed] = useState<boolean>(true);

  // Fullscreen elements
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isUiVisible, setIsUiVisible] = useState<boolean>(true);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().then(() => {
        setIsFullscreen(true);
      }).catch(err => {
        console.error("Error enabling full-screen:", err);
      });
    } else {
      document.exitFullscreen().then(() => {
        setIsFullscreen(false);
      }).catch(err => {
        console.error("Error exiting full-screen:", err);
      });
    }
  };

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  // Handle auto-hiding UI in fullscreen after 3 seconds of mouse/touch inactivity
  useEffect(() => {
    if (!isFullscreen) {
      setIsUiVisible(true);
      return;
    }

    let timeoutId: any;

    const resetTimer = () => {
      setIsUiVisible(true);
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        setIsUiVisible(false);
      }, 3000);
    };

    resetTimer();

    const events = ['mousemove', 'mousedown', 'keydown', 'touchstart', 'click'];
    events.forEach(event => {
      window.addEventListener(event, resetTimer);
    });

    return () => {
      clearTimeout(timeoutId);
      events.forEach(event => {
        window.removeEventListener(event, resetTimer);
      });
    };
  }, [isFullscreen]);

  // Canvas Reference for Faint Background Stars
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Render high-performance background stars to Canvas (Zero DOM Nodes = Zero Lag!)
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Use a large offscreen canvas layout for maximum detail and crispness (3000x3000px square)
    const width = 3000;
    const height = 3000;
    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);

    // Seeded random for background stars (derived from the seed)
    const randBg = seededRandom(seed * 153 + 789);

    // Generate clusters of varying sizes and locations to match a realistic night sky
    const numClusters = 8;
    const clusters: { x: number; y: number; radius: number }[] = [];
    for (let c = 0; c < numClusters; c++) {
      clusters.push({
        x: randBg() * width,
        y: randBg() * height,
        radius: 150 + randBg() * 300
      });
    }

    const numStars = bgStarCount;
    for (let i = 0; i < numStars; i++) {
      let x = 0;
      let y = 0;

      const roll = randBg();
      if (roll < 0.45) {
        // 45% of stars: place in a diagonal Milky Way galactic band (y = x) with normal-approx noise
        const t = randBg() * width; 
        const offset = (randBg() + randBg() + randBg() - 1.5) * 220; // belt spread
        x = (t + offset + width) % width;
        y = (t - offset + height) % height;
      } else if (roll < 0.80) {
        // 35% of stars: place in one of the localized nebulous clusters
        const clusterIdx = Math.floor(randBg() * numClusters);
        const cluster = clusters[clusterIdx];
        const angle = randBg() * Math.PI * 2;
        // Concentrate heavily near the cluster core
        const dist = Math.pow(randBg(), 1.6) * cluster.radius;
        x = (cluster.x + Math.cos(angle) * dist + width) % width;
        y = (cluster.y + Math.sin(angle) * dist + height) % height;
      } else {
        // 20% of stars: sparse uniform background field
        x = randBg() * width;
        y = randBg() * height;
      }

      // Calculate radial distance from exact center of canvas (1500, 1500)
      const dx = x - 1500;
      const dy = y - 1500;
      const distFromCenter = Math.sqrt(dx * dx + dy * dy);

      // Smooth fall-off to ensure there are absolutely zero harsh edges near canvas borders
      // Fades out from 700px radius down to absolute zero at 1450px radius
      let falloff = 1;
      if (distFromCenter > 700) {
        falloff = Math.max(0, 1 - (distFromCenter - 700) / 750);
        falloff = falloff * falloff; // beautiful quadratic curve
      }

      if (falloff <= 0) continue;

      // Make background stars individually smaller
      const sizeFactor = Math.pow(randBg(), 3);
      const r = (0.1 + sizeFactor * 0.35) * bgStarSize;

      // Reduce brightness by 75% (0.25 scale factor) and apply brightness slider
      const baseOpacity = (0.35 + randBg() * 0.50) * 0.25 * bgStarBrightness;
      const opacity = Math.min(1.0, baseOpacity * falloff);

      // Subtle atmospheric warm color spectrum tinting
      const colorVal = randBg();
      let color = `rgba(255, 246, 225, ${opacity})`; // Default warm ivory/cream
      if (colorVal < 0.05) {
        color = `rgba(186, 230, 253, ${opacity})`; // Very rare cool blue-white star
      } else if (colorVal < 0.35) {
        color = `rgba(254, 215, 170, ${opacity})`; // Beautiful warm gold/amber star (amber-200)
      } else if (colorVal < 0.70) {
        color = `rgba(254, 243, 199, ${opacity})`; // Soft golden white (amber-100)
      } else if (colorVal < 0.88) {
        color = `rgba(253, 230, 138, ${opacity})`; // Warm rich amber
      } else {
        color = `rgba(254, 205, 211, ${opacity})`; // Soft warm rose/peach/reddish star
      }

      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
    }
  }, [seed, bgStarCount, bgStarSize, bgStarBrightness]);

  // Handle wheel scrolling for zoom
  const handleWheel = (e: React.WheelEvent) => {
    const zoomFactor = 0.05;
    const nextZoom = e.deltaY < 0 ? Math.min(3, zoom + zoomFactor) : Math.max(0.8, zoom - zoomFactor);
    setZoom(nextZoom);
  };

  // Mouse Drag-to-Pan Handlers
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button !== 0) return; // Left click only
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setStartPan({ x: pan.x, y: pan.y });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!isDragging) return;
    const dx = (e.clientX - dragStart.x) / zoom;
    const dy = (e.clientY - dragStart.y) / zoom;
    
    // Limit panning so they cannot infinitely pan away
    const maxW = window.innerWidth * 0.2;
    const maxH = window.innerHeight * 0.2;
    setPan({
      x: Math.max(-maxW, Math.min(maxW, startPan.x + dx)),
      y: Math.max(-maxH, Math.min(maxH, startPan.y + dy))
    });
  };

  const handleMouseUpOrLeave = () => {
    setIsDragging(false);
  };

  // Touch Support for Mobile
  const handleTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length !== 1) return;
    setIsDragging(true);
    setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    setStartPan({ x: pan.x, y: pan.y });
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (!isDragging || e.touches.length !== 1) return;
    const dx = (e.touches[0].clientX - dragStart.x) / zoom;
    const dy = (e.touches[0].clientY - dragStart.y) / zoom;
    
    // Limit panning so they cannot infinitely pan away
    const maxW = window.innerWidth * 0.2;
    const maxH = window.innerHeight * 0.2;
    setPan({
      x: Math.max(-maxW, Math.min(maxW, startPan.x + dx)),
      y: Math.max(-maxH, Math.min(maxH, startPan.y + dy))
    });
  };

  // We include all books (completed, in-progress, and unread) on the sky
  const skyBooks = books;

  // Helper to determine star visual size based on page count and unread status
  const getStarSize = (pages: number, isUnread: boolean): { width: number; height: number; ringSize: number } => {
    if (isUnread) {
      // Unread stars: much smaller relative to read ones
      if (pages <= 200) {
        return { width: 3, height: 3, ringSize: 8 };
      } else if (pages <= 400) {
        return { width: 4.2, height: 4.2, ringSize: 10 };
      } else if (pages <= 700) {
        return { width: 5.5, height: 5.5, ringSize: 12 };
      } else {
        return { width: 7, height: 7, ringSize: 14 };
      }
    } else {
      // Read/Reading stars: larger and extremely bright
      if (pages <= 200) {
        return { width: 8, height: 8, ringSize: 22 };
      } else if (pages <= 400) {
        return { width: 12, height: 12, ringSize: 28 };
      } else if (pages <= 700) {
        return { width: 16, height: 16, ringSize: 36 };
      } else {
        return { width: 20, height: 20, ringSize: 44 };
      }
    }
  };

  // Check if a book matches filters
  const matchesFilter = (book: Book): boolean => {
    const matchPath = activePathFilter === 'all' || book.readingPathId === activePathFilter;
    const matchTag = activeTagFilter === 'all' || book.tags.includes(activeTagFilter);
    return matchPath && matchTag;
  };

  return (
    <div 
      ref={containerRef} 
      className={`h-full flex flex-col bg-[#010204] text-neutral-200 select-none overflow-hidden relative ${
        !isUiVisible && isFullscreen ? 'cursor-none' : ''
      }`}
    >
      {/* TOP CONTROL OVERLAY */}
      <div className={`p-6 border-b border-white/[0.05] bg-[#0B0B0D]/80 backdrop-blur-md flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 z-20 transition-all duration-700 ease-in-out ${
        isFullscreen ? 'absolute top-0 left-0 right-0' : 'relative'
      } ${
        !isUiVisible && isFullscreen ? '-translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
      }`}>
        <div className="flex items-center gap-3">
          <div className="p-2 bg-neutral-900 border border-neutral-800 rounded-xl text-[#F5F5F7]">
            <Moon size={16} style={{ color: settings.accentColor }} />
          </div>
          <div>
            <h2 className="font-serif text-2xl font-medium tracking-wide text-neutral-100">
              The Celestial Library
            </h2>
            <p className="text-[11px] text-neutral-500 font-sans tracking-wide">
              Every page read brightens a star. Completed books shine brilliant white, and unread stars are dim.
            </p>
          </div>
        </div>

        {/* Filters and buttons */}
        <div className="flex flex-wrap items-center gap-3">
          
          {/* Stage filter */}
          {paths.length > 0 && (
            <div className="flex items-center gap-1.5 bg-neutral-950 px-2.5 py-1.5 rounded-xl border border-white/[0.05]">
              <Compass size={12} className="text-neutral-500" />
              <select
                value={activePathFilter}
                onChange={(e) => setActivePathFilter(e.target.value)}
                className="bg-transparent border-none text-[11px] text-neutral-400 focus:outline-none cursor-pointer"
              >
                <option value="all">All Stages</option>
                {paths.map(p => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>
            </div>
          )}

          {/* Tag filter */}
          <div className="flex items-center gap-1.5 bg-neutral-950 px-2.5 py-1.5 rounded-xl border border-white/[0.05]">
            <Filter size={12} className="text-neutral-500" />
            <select
              value={activeTagFilter}
              onChange={(e) => setActiveTagFilter(e.target.value)}
              className="bg-transparent border-none text-[11px] text-neutral-400 focus:outline-none cursor-pointer"
            >
              <option value="all">All Tags</option>
              {tags.map(t => (
                <option key={t.id} value={t.name}>{t.name}</option>
              ))}
            </select>
          </div>
        </div>
      </div>
 
      {/* STAGE: THE NIGHT SKY CANVAS with Drag and Scroll Wheel Zoom */}
      <div 
        className={`flex-1 relative overflow-hidden p-8 z-0 select-none ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUpOrLeave}
        onMouseLeave={handleMouseUpOrLeave}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleMouseUpOrLeave}
      >
        {/* Outer container handles scale zooming exactly from the center of the viewport */}
        <div 
          className="absolute inset-0 select-none pointer-events-none transition-transform duration-150 ease-out"
          style={{
            transform: `scale(${zoom})`,
            transformOrigin: 'center center'
          }}
        >
          {/* Inner container handles translation/panning without division. No transitions during dragging for perfect responsiveness! */}
          <div 
            className={`absolute w-[140%] h-[140%] left-[-20%] top-[-20%] pointer-events-auto select-none ${isDragging ? '' : 'transition-transform duration-150 ease-out'}`}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px)`,
            }}
          >
            {/* Rotating container that rotates very slowly like the actual night sky */}
            <div className="absolute inset-0 animate-cosmic-rotation origin-center">
              {/* Extra large perfect square container for stars to prevent stretch and out-of-bounds rotation */}
              <div 
                className="absolute pointer-events-none select-none z-0"
                style={{
                  width: '3600px',
                  height: '3600px',
                  left: '50%',
                  top: '50%',
                  transform: 'translate(-50%, -50%)',
                }}
              >
                {/* Shooting Stars (Perfect straight lines traveling at beautiful angles) */}
                <div className="absolute rounded-full pointer-events-none bg-gradient-to-r from-sky-200 to-transparent opacity-0 animate-shooting-1" style={{ top: '25%', left: '75%', width: '140px', height: '1.2px' }} />
                <div className="absolute rounded-full pointer-events-none bg-gradient-to-r from-white to-transparent opacity-0 animate-shooting-2" style={{ top: '45%', left: '35%', width: '150px', height: '1.2px' }} />
                <div className="absolute rounded-full pointer-events-none bg-gradient-to-r from-amber-100 to-transparent opacity-0 animate-shooting-3" style={{ top: '65%', left: '80%', width: '130px', height: '1.2px' }} />
                <div className="absolute rounded-full pointer-events-none bg-gradient-to-r from-purple-100 to-transparent opacity-0 animate-shooting-4" style={{ top: '15%', left: '20%', width: '140px', height: '1.2px' }} />

                {/* Background deep-field stars drawn using Canvas for high-performance zero-lag rendering */}
                <canvas 
                  ref={canvasRef} 
                  className="absolute inset-0 w-full h-full pointer-events-none select-none" 
                />
              </div>
   
            {/* Stars Rendering */}
            {skyBooks.length > 0 ? (
              skyBooks.map((book) => {
                const pos = bookPositions[book.id] || { x: 50, y: 50 };
                const isFinished = book.status === 'Finished';
                const isReading = book.status === 'Reading';
                const isUnread = book.status === 'Unread';
                const starColor = getStarColor(book);
                const { width, height, ringSize } = getStarSize(book.totalPages, isUnread);
                const matches = matchesFilter(book);
                const progressRatio = book.totalPages > 0 ? book.pagesRead / book.totalPages : 0;
     
                return (
                  <div
                    key={book.id}
                    className="absolute"
                    style={{
                      left: `${pos.x}%`,
                      top: `${pos.y}%`,
                      transform: 'translate(-50%, -50%)',
                      zIndex: matches ? 20 : 10,
                    }}
                  >
                    {/* Reverse-rotation container: cancels orbital tilt, guaranteeing tooltip and star contents stay perfectly upright */}
                    <div
                      id={`sky-star-${book.id}`}
                      onClick={() => setActiveBookId(book.id)}
                      onMouseEnter={() => setHoveredBookId(book.id)}
                      onMouseLeave={() => setHoveredBookId(null)}
                      className="relative select-none cursor-pointer group animate-cosmic-rotation-reverse origin-center"
                      style={{
                        opacity: matches ? 1 : 0.12,
                        filter: matches ? 'none' : 'blur(0.5px)',
                      }}
                    >
                      {/* Active Hover Tooltip Card (Keeps text perfectly upright and clean) */}
                      <div className="absolute bottom-8 left-1/2 -translate-x-1/2 pointer-events-none z-50">
                        <div 
                          className="w-48 bg-[#0B0B0D]/95 border border-white/10 p-3 rounded-xl shadow-2xl opacity-0 scale-95 group-hover:opacity-100 group-hover:scale-100 transition-all duration-300 text-left pointer-events-none"
                          style={{ transform: `scale(${1 / Math.max(0.7, Math.min(2, zoom))})`, transformOrigin: 'bottom center' }}
                        >
                          <div className="font-serif text-xs font-semibold text-neutral-100 tracking-wide line-clamp-1">
                            {book.title}
                          </div>
                          <div className="text-[10px] text-neutral-400 font-sans mt-0.5 truncate">
                            by {book.author}
                          </div>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {book.tags.map((t, idx) => (
                              <span key={idx} className={`text-[8px] font-mono px-1.5 py-0.5 rounded ${idx === 0 ? 'bg-[#D4AF37]/10 text-[#D4AF37] border border-[#D4AF37]/20' : 'bg-neutral-800 text-neutral-500'}`}>
                                {idx === 0 ? 'Primary: ' : ''}{t}
                              </span>
                            ))}
                          </div>
                          <div className="flex items-center justify-between mt-2 pt-2 border-t border-white/[0.05] text-[9px] font-mono text-neutral-500 uppercase tracking-widest">
                            <span>{book.totalPages} Pages</span>
                            {isFinished && book.dateFinished ? (
                              <span className="text-neutral-400">{new Date(book.dateFinished).toLocaleDateString('en-US', { month: 'short', year: '2-digit' })}</span>
                            ) : isReading ? (
                              <span style={{ color: settings.accentColor }}>{book.pagesRead}/{book.totalPages} pages</span>
                            ) : (
                              <span className="text-neutral-600">Unread</span>
                            )}
                          </div>
                        </div>
                      </div>
      
                      {/* Star Glow Core */}
                      <div className="relative flex items-center justify-center">
                        {/* Soft Background Star Glow */}
                        <div 
                          className="absolute rounded-full blur-[3px] transition-all duration-500 group-hover:scale-150"
                          style={{
                            width: `${width + 8}px`,
                            height: `${height + 8}px`,
                            backgroundColor: isFinished || isReading ? starColor : 'transparent',
                            opacity: isFinished ? 0.07 : isReading ? 0.07 * progressRatio : 0,
                          }}
                        />
      
                        {/* Twinkling Star Point / Star Node Representation */}
                        <div 
                          className={`rounded-full transition-all duration-300 ${
                            isFinished || isReading 
                              ? 'animate-twinkle group-hover:scale-125' 
                              : 'opacity-80 transition-opacity duration-300 group-hover:opacity-100' // Dim but clearly visible unread star
                          }`}
                          style={{
                            width: `${width}px`,
                            height: `${height}px`,
                            backgroundColor: starColor,
                            color: starColor,
                            '--star-glow': starColor,
                            boxShadow: isFinished 
                              ? `0 0 9px 2px ${starColor}, 0 0 4px ${starColor}` // Full bright bloom
                              : isReading 
                                ? `0 0 ${9 * progressRatio}px ${2 * progressRatio}px ${starColor}, 0 0 ${4 * progressRatio}px ${starColor}` // Progress-scaled bloom
                                : 'none'
                          } as React.CSSProperties}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            ) : (
              /* Empty Sky */
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center p-8">
                <Sparkles size={36} className="text-neutral-600 mb-4 animate-pulse" />
                <h4 className="font-serif text-lg text-neutral-400">The sky is currently dark.</h4>
                <p className="text-xs text-neutral-600 max-w-sm mt-1.5 font-sans leading-relaxed">
                  As you read books and complete them inside your library, they will ascend permanently here as bright stars in your constellation of knowledge.
                </p>
              </div>
            )}
            </div>
          </div>
        </div>
      </div>

      {/* FLOATING COSMIC CONTROLS PANEL (BOTTOM-LEFT) */}
      <div className={`absolute bottom-14 left-6 bg-[#0B0B0D]/90 border border-white/10 p-4 rounded-2xl shadow-xl z-30 backdrop-blur-md w-64 select-none transition-all duration-500 max-h-[75vh] overflow-y-auto scrollbar-thin ${
        !isUiVisible && isFullscreen ? '-translate-x-full opacity-0 pointer-events-none scale-95' : 'translate-x-0 opacity-100 scale-100'
      }`}>
        <button
          onClick={() => setIsControlsCollapsed(!isControlsCollapsed)}
          className="w-full flex items-center justify-between text-neutral-100 cursor-pointer focus:outline-none"
        >
          <div className="flex items-center gap-2">
            <Sliders size={14} style={{ color: settings.accentColor }} />
            <span className="font-serif text-xs font-semibold tracking-wide">Constellation Architect</span>
          </div>
          {isControlsCollapsed ? (
            <ChevronUp size={14} className="text-neutral-400" />
          ) : (
            <ChevronDown size={14} className="text-neutral-400" />
          )}
        </button>
        
        {!isControlsCollapsed && (
          <div className="space-y-4 mt-3 pt-3 border-t border-white/[0.05] animate-fade-in">
            {/* Seed slider with direct randomize button */}
            <div className="space-y-1.5">
              <div className="flex justify-between items-center text-[10px] uppercase font-mono tracking-wider text-neutral-400">
                <span>Cosmic Seed</span>
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    setSeed(Math.floor(Math.random() * 100) + 1);
                  }}
                  className="hover:text-white transition-colors p-0.5 flex items-center justify-center"
                  title="Randomize Seed"
                  style={{ color: settings.accentColor }}
                >
                  <Dices size={12} />
                </button>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="1"
                  max="100"
                  value={seed}
                  onChange={(e) => setSeed(parseInt(e.target.value))}
                  className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer"
                  style={{ accentColor: settings.accentColor }}
                />
                <span className="text-[10px] font-mono font-bold text-neutral-300 min-w-5 text-right">{seed}</span>
              </div>
            </div>

            {/* Closeness/Density slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] uppercase font-mono tracking-wider text-neutral-400">
                <span>Star Closeness</span>
                <span className="text-[9px] text-neutral-500 font-sans">
                  {closeness < 0.7 ? 'Nebula' : closeness > 1.3 ? 'Scattered' : 'Balanced'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0.4"
                  max="1.8"
                  step="0.05"
                  value={closeness}
                  onChange={(e) => setCloseness(parseFloat(e.target.value))}
                  className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer"
                  style={{ accentColor: settings.accentColor }}
                />
                <span className="text-[10px] font-mono font-bold text-neutral-300 min-w-5 text-right">{Math.round(closeness * 100)}%</span>
              </div>
            </div>

            {/* Randomness slider */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] uppercase font-mono tracking-wider text-neutral-400">
                <span>Distribution</span>
                <span className="text-[9px] text-neutral-500 font-sans">
                  {randomness < 0.3 ? 'Spiral Galaxy' : randomness > 0.8 ? 'Deep Space' : 'Hybrid'}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="range"
                  min="0.0"
                  max="1.0"
                  step="0.05"
                  value={randomness}
                  onChange={(e) => setRandomness(parseFloat(e.target.value))}
                  className="w-full h-1 bg-neutral-800 rounded-lg appearance-none cursor-pointer"
                  style={{ accentColor: settings.accentColor }}
                />
                <span className="text-[10px] font-mono font-bold text-neutral-300 min-w-5 text-right">{Math.round(randomness * 100)}%</span>
              </div>
            </div>


          </div>
        )}
      </div>

      {/* ZOOM AND RESET CONTROLS PANEL (BOTTOM-RIGHT) */}
      <div className={`absolute bottom-14 right-6 flex items-center gap-2 bg-[#0B0B0D]/90 border border-white/10 p-2.5 rounded-2xl shadow-xl z-30 backdrop-blur-md transition-all duration-500 ${
        !isUiVisible && isFullscreen ? 'translate-x-full opacity-0 pointer-events-none scale-95' : 'translate-x-0 opacity-100 scale-100'
      }`}>
        <button
          onClick={() => setZoom(z => Math.min(3, z + 0.2))}
          className="p-2 bg-neutral-950 hover:bg-[#121215] border border-white/[0.05] rounded-xl text-neutral-300 hover:text-white transition-all cursor-pointer"
          title="Zoom In"
        >
          <ZoomIn size={14} />
        </button>
        <div className="text-[10px] font-mono text-neutral-400 min-w-12 text-center select-none">
          {Math.round(zoom * 100)}%
        </div>
        <button
          onClick={() => setZoom(z => Math.max(0.8, z - 0.2))}
          className="p-2 bg-neutral-950 hover:bg-[#121215] border border-white/[0.05] rounded-xl text-neutral-300 hover:text-white transition-all cursor-pointer"
          title="Zoom Out"
        >
          <ZoomOut size={14} />
        </button>
        <div className="w-[1px] h-4 bg-white/10 mx-1" />
        <button
          onClick={() => {
            setZoom(1.0);
            setPan({ x: 0, y: 0 });
          }}
          className="p-2 bg-neutral-950 hover:bg-[#121215] border border-white/[0.05] rounded-xl text-neutral-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider"
          title="Reset View"
        >
          <RotateCcw size={12} />
          Reset
        </button>
        <div className="w-[1px] h-4 bg-white/10 mx-1" />
        <button
          onClick={toggleFullscreen}
          className="p-2 bg-neutral-950 hover:bg-[#121215] border border-white/[0.05] rounded-xl text-neutral-300 hover:text-white transition-all cursor-pointer flex items-center gap-1.5 text-[10px] font-mono font-bold uppercase tracking-wider"
          title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
        >
          {isFullscreen ? <Minimize size={12} /> : <Maximize size={12} />}
          {isFullscreen ? "Exit" : "Full"}
        </button>
      </div>

      {/* STATIC DECORATIVE BOTTOM RAIL */}
      <div className={`px-6 py-3 border-t border-white/[0.05] bg-[#0B0B0D] flex items-center justify-between text-[10px] font-mono uppercase tracking-widest text-neutral-600 shrink-0 z-20 transition-all duration-700 ease-in-out ${
        isFullscreen ? 'absolute bottom-0 left-0 right-0' : 'relative'
      } ${
        !isUiVisible && isFullscreen ? 'translate-y-full opacity-0 pointer-events-none' : 'translate-y-0 opacity-100'
      }`}>
        <span>GALAXY OF INTELLECT</span>
        <span>{skyBooks.filter(b => b.status === 'Finished').length} Stars Completed</span>
      </div>
    </div>
  );
};
