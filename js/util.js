// Shared timing helpers. ?speed=4 speeds up every animation (for testing);
// ?idle=5 shortens the idle-hint timer.
const params = new URLSearchParams(location.search);
export const SPEED = Number(params.get('speed')) || 1;
export const IDLE_SECONDS = Number(params.get('idle')) || 40;
export const MISSES_FOR_HINT = 6;

export const lerp = (a, b, t) => a + (b - a) * t;
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms / SPEED));

export const ease = {
  linear: (t) => t,
  inOut: (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  out: (t) => 1 - Math.pow(1 - t, 3),
  back: (t) => {
    const c1 = 1.4;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

// requestAnimationFrame stalls in hidden tabs, so fall back to timers there.
function nextFrame(cb) {
  if (document.hidden) setTimeout(() => cb(performance.now()), 16);
  else requestAnimationFrame(cb);
}

export function tween(ms, fn, easing = ease.inOut) {
  const dur = Math.max(1, ms / SPEED);
  return new Promise((resolve) => {
    const start = performance.now();
    const frame = (now) => {
      const t = Math.min(1, (now - start) / dur);
      fn(easing(t), t);
      if (t < 1) nextFrame(frame);
      else resolve();
    };
    nextFrame(frame);
  });
}

// Web Animations API wrapper that respects SPEED.
export function anim(el, frames, ms, opts = {}) {
  return el.animate(frames, { easing: 'ease-in-out', ...opts, duration: ms / SPEED }).finished;
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
