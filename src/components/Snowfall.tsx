import { useEffect, useRef, useState } from 'react';
import {
  createSnowflakes,
  stepSnowflake,
  type Snowflake,
} from '../utils/snowLogic';

interface SnowfallProps {
  dimmed?: boolean;
}

export function Snowfall({ dimmed = false }: SnowfallProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const handleChange = () => setReducedMotion(mq.matches);
    handleChange();
    mq.addEventListener('change', handleChange);
    return () => mq.removeEventListener('change', handleChange);
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let flakes: Snowflake[] = [];
    let rafId = 0;
    let startTime = performance.now();
    let lastTime = startTime;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      flakes = createSnowflakes(width, height);
    };

    const drawFlakes = () => {
      ctx.clearRect(0, 0, width, height);
      for (const flake of flakes) {
        // Outer translucent halo keeps flakes soft over pastel gradients
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius * 1.9, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${(flake.opacity * 0.34).toFixed(3)})`;
        ctx.fill();

        // Crisp inner snow core
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 254, 251, ${flake.opacity.toFixed(3)})`;
        ctx.fill();

        // Subtle warm rim on flakes so they read cleanly on cream paper
        if (flake.radius > 1.8) {
          ctx.lineWidth = 0.65;
          ctx.strokeStyle = `rgba(202, 178, 156, ${(flake.opacity * 0.36).toFixed(3)})`;
          ctx.stroke();
        }
      }
    };

    resize();
    window.addEventListener('resize', resize);

    if (reducedMotion) {
      drawFlakes();
      return () => {
        window.removeEventListener('resize', resize);
      };
    }

    const mq =
      typeof window !== 'undefined' && window.matchMedia
        ? window.matchMedia('(prefers-reduced-motion: reduce)')
        : null;

    const tick = (now: number) => {
      if (mq?.matches) {
        setReducedMotion(true);
        return;
      }

      const dtSeconds = (now - lastTime) / 1000;
      const elapsedSeconds = (now - startTime) / 1000;
      lastTime = now;

      for (let i = 0; i < flakes.length; i++) {
        flakes[i] = stepSnowflake(
          flakes[i],
          dtSeconds,
          width,
          height,
          elapsedSeconds
        );
      }

      drawFlakes();
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      className={`ce-snow${dimmed ? ' is-dimmed' : ''}`}
      data-testid="snowfall-canvas"
      data-motion={reducedMotion ? 'reduced' : 'active'}
      aria-hidden="true"
    />
  );
}
