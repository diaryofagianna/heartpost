import { useEffect, useRef, useState } from 'react';
import {
  getParticleAlpha,
  MAX_MAGIC_DUST_PARTICLES,
  spawnMagicBurst,
  spawnMagicDustTrail,
  stepMagicDustParticle,
  type MagicDustParticle,
} from '../utils/magicWandLogic';

const INTERACTIVE_SELECTOR =
  'a, button, input, textarea, select, [role="button"], [tabindex]:not([tabindex="-1"])';

const WAND_HOTSPOT_OFFSET = 8;

function drawFourPointSpark(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  color: string,
  glowColor: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;

  // Warm soft glow halo so starlight reads softly on cream paper
  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2.1);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(250, 210, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.1, 0, Math.PI * 2);
  ctx.fill();

  const inner = radius * 0.28;
  ctx.beginPath();
  ctx.moveTo(0, -radius);
  ctx.lineTo(inner, -inner);
  ctx.lineTo(radius, 0);
  ctx.lineTo(inner, inner);
  ctx.lineTo(0, radius);
  ctx.lineTo(-inner, inner);
  ctx.lineTo(-radius, 0);
  ctx.lineTo(-inner, -inner);
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 0.65;
  ctx.strokeStyle = 'rgba(166, 108, 42, 0.48)';
  ctx.stroke();

  ctx.restore();
}

function drawFivePointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rotation: number,
  color: string,
  glowColor: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.globalAlpha = alpha;

  const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, radius * 2.2);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(1, 'rgba(250, 210, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(0, 0, radius * 2.2, 0, Math.PI * 2);
  ctx.fill();

  const innerRadius = radius * 0.45;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? radius : innerRadius;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();

  ctx.fillStyle = color;
  ctx.fill();
  ctx.lineWidth = 0.65;
  ctx.strokeStyle = 'rgba(148, 92, 34, 0.46)';
  ctx.stroke();

  ctx.restore();
}

function drawGlowingOrb(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  color: string,
  glowColor: string,
  alpha: number
) {
  ctx.save();
  ctx.globalAlpha = alpha;

  const haloRadius = radius * 2.9;
  const glow = ctx.createRadialGradient(x, y, 0, x, y, haloRadius);
  glow.addColorStop(0, glowColor);
  glow.addColorStop(0.55, glowColor.replace(/[\d.]+\)$/, '0.28)'));
  glow.addColorStop(1, 'rgba(250, 210, 130, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, haloRadius, 0, Math.PI * 2);
  ctx.fill();

  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();

  ctx.lineWidth = 0.5;
  ctx.strokeStyle = 'rgba(176, 114, 44, 0.35)';
  ctx.stroke();

  ctx.restore();
}

export function MagicWandCursor() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wandRef = useRef<HTMLDivElement | null>(null);
  const particlesRef = useRef<MagicDustParticle[]>([]);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);

  const [enabled, setEnabled] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  });
  const [reducedMotion, setReducedMotion] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  });
  const [visible, setVisible] = useState(false);
  const [isInteractive, setIsInteractive] = useState(false);
  const [isPressed, setIsPressed] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const fineMq = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionMq = window.matchMedia('(prefers-reduced-motion: reduce)');

    const updateFine = () => setEnabled(fineMq.matches);
    const updateMotion = () => setReducedMotion(motionMq.matches);

    updateFine();
    updateMotion();

    fineMq.addEventListener('change', updateFine);
    motionMq.addEventListener('change', updateMotion);
    return () => {
      fineMq.removeEventListener('change', updateFine);
      motionMq.removeEventListener('change', updateMotion);
    };
  }, []);

  const active = enabled && !reducedMotion;

  useEffect(() => {
    const root = document.documentElement;
    if (active && visible) {
      root.classList.add('ce-wand-active');
    } else {
      root.classList.remove('ce-wand-active');
    }
    return () => {
      root.classList.remove('ce-wand-active');
    };
  }, [active, visible]);

  useEffect(() => {
    if (!active) {
      setVisible(false);
      setIsPressed(false);
      setIsInteractive(false);
      return;
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d') ?? null;

    let width = window.innerWidth;
    let height = window.innerHeight;
    let rafId = 0;
    let lastTick = performance.now();

    const resizeCanvas = () => {
      if (!canvas || !ctx) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const renderFrame = (now: number) => {
      if (!ctx) {
        rafId = 0;
        return;
      }

      const dtSeconds = (now - lastTick) / 1000;
      lastTick = now;

      const nextParticles: MagicDustParticle[] = [];
      for (const particle of particlesRef.current) {
        const updated = stepMagicDustParticle(particle, dtSeconds);
        if (updated) {
          nextParticles.push(updated);
        }
      }
      particlesRef.current = nextParticles;

      ctx.clearRect(0, 0, width, height);

      for (const particle of nextParticles) {
        const alpha = getParticleAlpha(particle);
        if (alpha <= 0.01) continue;

        if (particle.kind === 'orb') {
          drawGlowingOrb(
            ctx,
            particle.x,
            particle.y,
            particle.size,
            particle.color,
            particle.glowColor,
            alpha
          );
        } else if (particle.kind === 'spark4') {
          drawFourPointSpark(
            ctx,
            particle.x,
            particle.y,
            particle.size,
            particle.rotation,
            particle.color,
            particle.glowColor,
            alpha
          );
        } else {
          drawFivePointStar(
            ctx,
            particle.x,
            particle.y,
            particle.size,
            particle.rotation,
            particle.color,
            particle.glowColor,
            alpha
          );
        }
      }

      if (nextParticles.length > 0) {
        rafId = window.requestAnimationFrame(renderFrame);
      } else {
        rafId = 0;
      }
    };

    const ensureLoopRunning = () => {
      if (rafId !== 0 || particlesRef.current.length === 0) {
        return;
      }
      lastTick = performance.now();
      rafId = window.requestAnimationFrame(renderFrame);
    };

    const pushParticles = (incoming: MagicDustParticle[]) => {
      if (incoming.length === 0) return;
      const combined = particlesRef.current.concat(incoming);
      particlesRef.current =
        combined.length > MAX_MAGIC_DUST_PARTICLES
          ? combined.slice(combined.length - MAX_MAGIC_DUST_PARTICLES)
          : combined;
      ensureLoopRunning();
    };

    const positionWand = (x: number, y: number) => {
      const wandEl = wandRef.current;
      if (wandEl) {
        wandEl.style.transform = `translate3d(${x - WAND_HOTSPOT_OFFSET}px, ${y - WAND_HOTSPOT_OFFSET}px, 0)`;
      }
    };

    const updateInteractiveTarget = (target: EventTarget | null) => {
      if (!(target instanceof Element)) {
        setIsInteractive(false);
        return;
      }
      setIsInteractive(Boolean(target.closest(INTERACTIVE_SELECTOR)));
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        setVisible(false);
        return;
      }

      const x = event.clientX;
      const y = event.clientY;
      setVisible(true);
      positionWand(x, y);
      updateInteractiveTarget(event.target);

      const prev = lastPosRef.current;
      if (prev) {
        const trail = spawnMagicDustTrail(prev.x, prev.y, x, y);
        pushParticles(trail);
      }
      lastPosRef.current = { x, y };
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        setVisible(false);
        return;
      }
      setVisible(true);
      setIsPressed(true);
      positionWand(event.clientX, event.clientY);
      lastPosRef.current = { x: event.clientX, y: event.clientY };
      pushParticles(spawnMagicBurst(event.clientX, event.clientY, 11));
    };

    const handlePointerUp = () => {
      setIsPressed(false);
    };

    const handleMouseLeave = (event: MouseEvent) => {
      if (!event.relatedTarget) {
        setVisible(false);
        setIsPressed(false);
        lastPosRef.current = null;
      }
    };

    const handleWindowBlur = () => {
      setVisible(false);
      setIsPressed(false);
      lastPosRef.current = null;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    document.addEventListener('pointermove', handlePointerMove, { passive: true });
    document.addEventListener('pointerdown', handlePointerDown, { passive: true });
    window.addEventListener('pointerup', handlePointerUp, { passive: true });
    document.addEventListener('mouseout', handleMouseLeave, { passive: true });
    window.addEventListener('blur', handleWindowBlur);

    return () => {
      if (rafId !== 0) window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resizeCanvas);
      document.removeEventListener('pointermove', handlePointerMove);
      document.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('pointerup', handlePointerUp);
      document.removeEventListener('mouseout', handleMouseLeave);
      window.removeEventListener('blur', handleWindowBlur);
      particlesRef.current = [];
    };
  }, [active]);

  if (!active) {
    return null;
  }

  return (
    <>
      <canvas
        ref={canvasRef}
        className="ce-wand-canvas"
        data-testid="magic-wand-canvas"
        aria-hidden="true"
      />
      <div
        ref={wandRef}
        className={`ce-wand-pointer${visible ? ' is-visible' : ''}${isInteractive ? ' is-interactive' : ''}${isPressed ? ' is-pressed' : ''}`}
        data-testid="magic-wand-cursor"
        aria-hidden="true"
      >
        <div className="ce-wand-visual">
          <span className="ce-wand-star-glow" />
          <svg
            className="ce-wand-svg"
            viewBox="0 0 38 38"
            width="36"
            height="36"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <defs>
              <linearGradient
                id="ce-wand-wood"
                x1="10"
                y1="10"
                x2="34"
                y2="34"
                gradientUnits="userSpaceOnUse"
              >
                <stop offset="0%" stopColor="#B57A50" />
                <stop offset="55%" stopColor="#8A5A3C" />
                <stop offset="100%" stopColor="#5E3924" />
              </linearGradient>
              <radialGradient id="ce-wand-star-fill" cx="42%" cy="38%" r="65%">
                <stop offset="0%" stopColor="#FFFDF2" />
                <stop offset="45%" stopColor="#FFE69A" />
                <stop offset="100%" stopColor="#F4B23E" />
              </radialGradient>
            </defs>

            {/* Slender hand-carved wand shaft */}
            <path
              d="M9.6 11.4 L11.4 9.6 L33.6 30.8 C34.5 31.7 34.5 33.1 33.6 34 C32.7 34.9 31.3 34.9 30.4 34 Z"
              fill="url(#ce-wand-wood)"
              stroke="#2A2321"
              strokeWidth="1.35"
              strokeLinejoin="round"
            />

            {/* Warm ribbon & gold collar near the star tip */}
            <path
              d="M12.2 13.9 L13.9 12.2 L16.2 14.5 L14.5 16.2 Z"
              fill="#D8473D"
              stroke="#2A2321"
              strokeWidth="1.05"
              strokeLinejoin="round"
            />
            <path
              d="M10.4 12.1 L12.1 10.4 L13.6 11.9 L11.9 13.6 Z"
              fill="#FAD282"
              stroke="#2A2321"
              strokeWidth="1"
              strokeLinejoin="round"
            />

            {/* Subtle wood highlight */}
            <path
              d="M16.6 16.4 L30.8 30.5"
              stroke="rgba(255, 236, 204, 0.45)"
              strokeWidth="0.9"
              strokeLinecap="round"
            />

            {/* Glowing 5-point star at the wand tip (centered at 8, 8) */}
            <path
              d="M8 1.3 L9.95 5.3 L14.35 5.92 L11.15 9 L11.92 13.38 L8 11.3 L4.08 13.38 L4.85 9 L1.65 5.92 L6.05 5.3 Z"
              fill="url(#ce-wand-star-fill)"
              stroke="#3B2719"
              strokeWidth="1.2"
              strokeLinejoin="round"
            />

            {/* Inner luminous starlight glint */}
            <path
              d="M8 4.4 L8.65 7.35 L11.6 8 L8.65 8.65 L8 11.6 L7.35 8.65 L4.4 8 L7.35 7.35 Z"
              fill="#FFFFFF"
              opacity="0.88"
            />
          </svg>
        </div>
      </div>
    </>
  );
}
