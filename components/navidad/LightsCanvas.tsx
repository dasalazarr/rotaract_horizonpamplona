'use client';

import { useEffect, useRef } from 'react';

/**
 * Fondo del hero: luces cálidas desenfocadas (bokeh) que caen despacio, como nieve iluminada.
 * Decorativo: respeta prefers-reduced-motion (se pinta una vez, quieto) y se pausa fuera de pantalla.
 */
interface Light { x: number; y: number; r: number; vy: number; vx: number; a: number; phase: number; hue: number }

export function LightsCanvas({ className = '' }: { className?: string }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let w = 0, h = 0, raf = 0, visible = true, last = performance.now();
    let lights: Light[] = [];

    const spawn = (anyY: boolean): Light => {
      const depth = Math.random();
      return {
        x: Math.random() * w,
        y: anyY ? Math.random() * h : -20,
        r: 1.2 + depth * depth * 9,
        vy: 6 + depth * 22,
        vx: (Math.random() - 0.5) * 6,
        a: 0.12 + depth * 0.55,
        phase: Math.random() * Math.PI * 2,
        hue: Math.random() < 0.82 ? 40 + Math.random() * 8 : 150 + Math.random() * 20, // oro y algún verde
      };
    };

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      w = canvas.clientWidth; h = canvas.clientHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(Math.min(140, (w * h) / 9000));
      lights = Array.from({ length: n }, () => spawn(true));
    };

    const draw = (t: number) => {
      ctx.clearRect(0, 0, w, h);
      for (const l of lights) {
        const tw = 0.75 + 0.25 * Math.sin(t / 900 + l.phase);
        const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r * 2.6);
        const light = l.hue < 100 ? `hsla(${l.hue}, 85%, 70%,` : `hsla(${l.hue}, 45%, 62%,`;
        g.addColorStop(0, `${light} ${l.a * tw})`);
        g.addColorStop(0.35, `${light} ${l.a * tw * 0.55})`);
        g.addColorStop(1, `${light} 0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(l.x, l.y, l.r * 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
    };

    const tick = (t: number) => {
      const dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      for (let i = 0; i < lights.length; i++) {
        const l = lights[i];
        l.y += l.vy * dt;
        l.x += (l.vx + Math.sin(t / 2400 + l.phase) * 4) * dt;
        if (l.y - l.r * 3 > h) lights[i] = spawn(false);
      }
      draw(t);
      if (visible) raf = requestAnimationFrame(tick);
    };

    resize();
    if (reduce) { draw(0); } else { raf = requestAnimationFrame(tick); }

    const ro = new ResizeObserver(() => { resize(); if (reduce) draw(0); });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => {
      const was = visible;
      visible = e.isIntersecting;
      if (visible && !was && !reduce) { last = performance.now(); raf = requestAnimationFrame(tick); }
    });
    io.observe(canvas);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); };
  }, []);

  return <canvas ref={ref} className={className} aria-hidden="true" />;
}
