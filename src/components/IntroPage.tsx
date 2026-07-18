import React, { useEffect, useRef } from 'react';
import { motion } from 'motion/react';

interface IntroPageProps {
  onEnter: () => void;
  accentColor: string;
}

export const IntroPage: React.FC<IntroPageProps> = ({ onEnter, accentColor }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Stars data
    const numStars = 100;
    const stars: Array<{
      x: number;
      y: number;
      size: number;
      alpha: number;
      speed: number;
      twinkleSpeed: number;
    }> = [];

    for (let i = 0; i < numStars; i++) {
      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 1.5 + 0.5,
        alpha: Math.random(),
        speed: Math.random() * 0.15 + 0.05, // very slow, steady movement
        twinkleSpeed: Math.random() * 0.015 + 0.005,
      });
    }

    const handleResize = () => {
      if (!canvas) return;
      const prevWidth = width;
      const prevHeight = height;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;

      // Adjust star positions on resize so they scale proportionally and do not cluster in the corners
      stars.forEach((star) => {
        star.x = (star.x / prevWidth) * width;
        star.y = (star.y / prevHeight) * height;
        if (isNaN(star.x) || star.x > width) star.x = Math.random() * width;
        if (isNaN(star.y) || star.y > height) star.y = Math.random() * height;
      });
    };

    window.addEventListener('resize', handleResize);

    // Render loop
    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Deep space background gradient
      const bgGrad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        10,
        width / 2,
        height / 2,
        Math.max(width, height)
      );
      bgGrad.addColorStop(0, '#040406');
      bgGrad.addColorStop(1, '#010102');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, width, height);

      // Draw faint nebulae glow
      ctx.beginPath();
      const nebulaGrad = ctx.createRadialGradient(
        width / 2,
        height / 2,
        0,
        width / 2,
        height / 2,
        Math.min(width, height) * 0.8
      );
      nebulaGrad.addColorStop(0, `${accentColor}0A`);
      nebulaGrad.addColorStop(0.5, '#00000000');
      ctx.fillStyle = nebulaGrad;
      ctx.arc(width / 2, height / 2, Math.min(width, height) * 0.8, 0, Math.PI * 2);
      ctx.fill();

      // Draw and update stars
      stars.forEach((star) => {
        star.alpha += star.twinkleSpeed;
        if (star.alpha > 1 || star.alpha < 0.1) {
          star.twinkleSpeed = -star.twinkleSpeed;
        }

        // Slow horizontal movement from right to left
        star.x -= star.speed;

        // Wrap around screen to the right
        if (star.x < 0) {
          star.x = width;
          star.y = Math.random() * height;
        }

        ctx.fillStyle = `rgba(255, 255, 255, ${Math.max(0.1, Math.min(1, star.alpha))})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      window.removeEventListener('resize', handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, [accentColor]);

  return (
    <div className="relative w-full h-screen overflow-hidden flex items-center justify-center bg-[#020204] text-[#F5F5F7] font-sans antialiased">
      {/* Interactive starry background */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Intro Content Card */}
      <div className="relative z-10 max-w-lg w-full px-6 flex flex-col items-center text-center">
        {/* Brand Name "Lumen" */}
        <motion.h1
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ delay: 0.3, duration: 1.2, ease: 'easeOut' }}
          className="font-serif text-6xl md:text-7xl font-normal tracking-[4px] text-neutral-100"
        >
          Lumen
        </motion.h1>

        {/* Subtitle */}
        <motion.p
          initial={{ y: 15, opacity: 0 }}
          animate={{ y: 0, opacity: 0.8 }}
          transition={{ delay: 0.6, duration: 1.2, ease: 'easeOut' }}
          className="mt-4 text-sm md:text-base font-light tracking-[2px] text-neutral-300 font-serif italic"
        >
          Illuminate your reading journey.
        </motion.p>

        {/* Minimalist Divider */}
        <motion.div
          initial={{ scaleX: 0, opacity: 0 }}
          animate={{ scaleX: 1, opacity: 0.15 }}
          transition={{ delay: 0.9, duration: 1.5, ease: 'easeInOut' }}
          className="w-24 h-[1px] bg-white my-8"
        />

        {/* Intro Tagline */}
        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 0.5 }}
          transition={{ delay: 1.1, duration: 1.2 }}
          className="text-xs font-mono uppercase tracking-[2.5px] text-neutral-400 mb-12 max-w-xs leading-relaxed"
        >
          An immersive reading sanctuary & knowledge constellation map.
        </motion.p>

        {/* ENTER APP BUTTON */}
        <motion.button
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          whileHover={{ scale: 1.03, boxShadow: `0 0 25px ${accentColor}22` }}
          whileTap={{ scale: 0.98 }}
          transition={{
            type: 'spring',
            stiffness: 400,
            damping: 30,
            delay: 1.3,
          }}
          onClick={onEnter}
          className="group relative px-8 py-3.5 rounded-full border font-sans text-xs font-semibold uppercase tracking-[2px] cursor-pointer overflow-hidden transition-all duration-300"
          style={{
            borderColor: `${accentColor}33`,
            backgroundColor: 'rgba(11, 11, 13, 0.4)',
            color: '#F5F5F7',
          }}
        >
          <span
            className="absolute inset-0 w-full h-full opacity-0 group-hover:opacity-10 transition-opacity duration-500"
            style={{ backgroundColor: accentColor }}
          />
          <span className="relative flex items-center gap-2">
            Enter Lumen
          </span>
        </motion.button>
      </div>

      {/* Ambient footer info */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 0.3 }}
        transition={{ delay: 1.6, duration: 1.5 }}
        className="absolute bottom-6 left-1/2 -translate-x-1/2 text-[9px] font-mono uppercase tracking-[3px] text-neutral-500"
      >
        Lumen © 2026
      </motion.div>
    </div>
  );
};
