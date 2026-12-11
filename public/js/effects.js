/**
 * Game-feel effects (v1.1). Pure presentation, like renderer.js: nothing here
 * changes game state, so the authoritative server is unaffected.
 *
 *  - floating damage numbers (merged per target so a shotgun blast shows one total)
 *  - screen shake using a "trauma" value that decays over time
 *  - red damage vignette and a low-health pulse
 *  - spawn-in rings when a fighter respawns
 *
 * Motion respects prefers-reduced-motion: no shake, numbers fade without rising,
 * the low-health warning stays on but stops pulsing.
 */

/** CSS-equivalent cubic-bezier easing, solved numerically for canvas use. */
export function cubicBezier(x1, y1, x2, y2) {
  const cx = 3 * x1, bx = 3 * (x2 - x1) - cx, ax = 1 - cx - bx;
  const cy = 3 * y1, by = 3 * (y2 - y1) - cy, ay = 1 - cy - by;
  const sx = (t) => ((ax * t + bx) * t + cx) * t;
  const sy = (t) => ((ay * t + by) * t + cy) * t;
  const dx = (t) => (3 * ax * t + 2 * bx) * t + cx;
  return (x) => {
    if (x <= 0) return 0;
    if (x >= 1) return 1;
    let t = x;
    for (let i = 0; i < 6; i++) { // Newton-Raphson
      const err = sx(t) - x, d = dx(t);
      if (Math.abs(err) < 1e-5 || Math.abs(d) < 1e-6) break;
      t -= err / d;
    }
    return sy(Math.min(1, Math.max(0, t)));
  };
}

/** Same curve as the --ease-out token in style.css. */
export const easeOut = cubicBezier(0.23, 1, 0.32, 1);

const reducedMotion = typeof matchMedia === 'function'
  ? matchMedia('(prefers-reduced-motion: reduce)')
  : { matches: false };

const NUMBER_LIFE = 0.7;   // seconds a damage number stays on screen
const NUMBER_RISE = 30;    // px it floats upwards
const MERGE_MS = 90;       // hits on the same target this close together add up
const RING_LIFE = 0.45;    // respawn ring duration
const MAX_SHAKE = 14;      // px at full trauma

export class Effects {
  constructor() { this.reset(); }

  reset() {
    this.numbers = [];
    this.rings = [];
    this.trauma = 0;
    this.hurt = 0;
  }

  /** Show damage dealt above a target. */
  damageNumber(targetId, x, y, dmg, now) {
    const recent = this.numbers.find((n) => n.targetId === targetId && now - n.born < MERGE_MS);
    if (recent) {
      recent.value += dmg;
      recent.x = x; recent.y = y;
      recent.age = 0;
      return;
    }
    this.numbers.push({ targetId, x, y, value: dmg, age: 0, born: now, drift: (Math.random() - 0.5) * 16 });
  }

  /** Add camera shake (0..1). Ignored when the player prefers reduced motion. */
  addTrauma(amount) {
    if (reducedMotion.matches) return;
    this.trauma = Math.min(1, this.trauma + amount);
  }

  /** Flash the red vignette after taking damage. */
  hurtFlash(dmg) { this.hurt = Math.min(1, this.hurt + dmg / 40); }

  /** Expanding ring where a fighter respawns. */
  spawnRing(x, y, color) { this.rings.push({ x, y, color, age: 0 }); }

  update(dt) {
    for (const n of this.numbers) n.age += dt;
    for (const r of this.rings) r.age += dt;
    this.numbers = this.numbers.filter((n) => n.age < NUMBER_LIFE);
    this.rings = this.rings.filter((r) => r.age < RING_LIFE);
    this.trauma = Math.max(0, this.trauma - dt * 1.6);
    this.hurt = Math.max(0, this.hurt - dt * 2.2);
  }

  /** Camera offset for this frame. Smooth noise (two sines), not random jitter. */
  shakeOffset(now) {
    if (!this.trauma) return { x: 0, y: 0 };
    const s = this.trauma * this.trauma * MAX_SHAKE;
    return {
      x: s * (Math.sin(now * 0.047) * 0.6 + Math.sin(now * 0.113) * 0.4),
      y: s * (Math.sin(now * 0.061 + 1.3) * 0.6 + Math.sin(now * 0.097) * 0.4),
    };
  }

  /** Called by the renderer while the camera transform is active (world space). */
  drawWorld(ctx) {
    for (const r of this.rings) {
      const k = r.age / RING_LIFE, e = easeOut(k);
      ctx.strokeStyle = r.color;
      ctx.globalAlpha = 1 - k;
      ctx.lineWidth = 4 * (1 - k) + 1;
      ctx.beginPath(); ctx.arc(r.x, r.y, 18 + e * 30, 0, 7); ctx.stroke();
    }
    ctx.globalAlpha = 1;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const n of this.numbers) {
      const k = n.age / NUMBER_LIFE;
      const rise = reducedMotion.matches ? 0 : easeOut(k) * NUMBER_RISE;
      const alpha = k < 0.6 ? 1 : 1 - (k - 0.6) / 0.4;
      const big = n.value >= 50;
      const x = n.x + (reducedMotion.matches ? 0 : n.drift * easeOut(k));
      const y = n.y - 34 - rise;
      ctx.globalAlpha = alpha;
      ctx.font = `700 ${big ? 22 : 16}px Rubik,sans-serif`;
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,.75)';
      ctx.strokeText(String(n.value), x, y);
      ctx.fillStyle = big ? '#ff7b3a' : '#ffe27a';
      ctx.fillText(String(n.value), x, y);
    }
    ctx.globalAlpha = 1;
  }

  /** Screen-space overlay: damage flash and low-health warning. */
  drawScreen(ctx, view, hp, alive, now) {
    let a = this.hurt * 0.5;
    if (alive && hp > 0 && hp <= 30) {
      const pulse = reducedMotion.matches ? 0.5 : 0.5 + 0.5 * Math.sin(now / 260);
      a = Math.max(a, 0.16 + 0.14 * pulse);
    }
    if (a <= 0.01) return;
    const { width: W, height: H } = view;
    const g = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.32, W / 2, H / 2, Math.hypot(W, H) / 2);
    g.addColorStop(0, 'rgba(255,40,40,0)');
    g.addColorStop(1, `rgba(255,40,40,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }
}
