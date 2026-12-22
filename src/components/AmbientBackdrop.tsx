import { useEffect, useRef } from 'react';
import {
  getAmbientParticleRgb,
  type AccentThemeId,
  type BackgroundGradientId,
  type ThemeMode,
} from '../lib/theme';

interface AmbientBackdropProps {
  mode: ThemeMode;
  accent: AccentThemeId;
  background: BackgroundGradientId;
  enabled: boolean;
}

interface Particle {
  x: number;
  y: number;
  radius: number;
  depth: number;
  speedY: number;
  swayAmp: number;
  swaySpeed: number;
  phase: number;
  alpha: number;
}

const PARTICLE_COUNT = 26;

export function AmbientBackdrop({
  mode,
  accent,
  background,
  enabled,
}: AmbientBackdropProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !enabled) return;

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reducedMotion) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const particleRgb = getAmbientParticleRgb({ mode, accent, background });
    const isDark = mode === 'dark';

    let width = 0;
    let height = 0;
    let rafId = 0;
    let hidden = document.hidden;

    const particles: Particle[] = [];

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const initParticles = () => {
      particles.length = 0;
      for (let i = 0; i < PARTICLE_COUNT; i += 1) {
        const depth = 0.4 + Math.random() * 0.9; // solid-drawing parallax depth
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          radius: 1 + depth * 1.6,
          depth,
          speedY: (0.14 + Math.random() * 0.22) * depth,
          swayAmp: 12 + Math.random() * 20,
          swaySpeed: 0.0005 + Math.random() * 0.0006,
          phase: Math.random() * Math.PI * 2,
          alpha: (isDark ? 0.18 : 0.2) + depth * (isDark ? 0.2 : 0.16),
        });
      }
    };

    resize();
    initParticles();

    const draw = (time: number) => {
      if (hidden) return;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.y -= p.speedY;
        if (p.y < -12) {
          p.y = height + 12;
          p.x = Math.random() * width;
        }
        // Arc motion: gentle horizontal sine curve paired with steady lift
        const drawX = p.x + Math.sin(time * p.swaySpeed + p.phase) * p.swayAmp;
        const pulse = 0.78 + 0.22 * Math.sin(time * 0.0012 + p.phase);

        ctx.beginPath();
        ctx.arc(drawX, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${particleRgb}, ${(p.alpha * pulse).toFixed(3)})`;
        ctx.fill();
      }

      rafId = window.requestAnimationFrame(draw);
    };

    const onVisibility = () => {
      hidden = document.hidden;
      if (!hidden) {
        rafId = window.requestAnimationFrame(draw);
      } else {
        window.cancelAnimationFrame(rafId);
      }
    };

    window.addEventListener('resize', resize, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
      ctx.clearRect(0, 0, width, height);
    };
  }, [accent, background, enabled, mode]);

  return (
    <div
      className="ambient-backdrop pointer-events-none fixed inset-0 z-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Static volumetric atmosphere layer (always visible, respects reduced motion) */}
      <div className={`volumetric-cloud cloud-layer-far ${enabled ? 'is-animated' : ''}`} />
      <div className={`volumetric-cloud cloud-layer-mid ${enabled ? 'is-animated' : ''}`} />
      <div className={`volumetric-cloud cloud-layer-near ${enabled ? 'is-animated' : ''}`} />
      <div className={`volumetric-mist ${enabled ? 'is-animated' : ''}`} />

      {enabled && <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />}
    </div>
  );
}
