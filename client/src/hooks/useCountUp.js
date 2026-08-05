import { useEffect, useRef, useState } from 'react';

const easeOut = (t) => 1 - Math.pow(1 - t, 3);

/**
 * Animates a number from 0 up to `target` once on mount.
 * Used by the admin analytics KPI cards.
 *
 *   const value = useCountUp(totals.orders);
 *   value // 0 → 47 over ~700ms
 */
const useCountUp = (target, { duration = 700 } = {}) => {
  const [value, setValue] = useState(0);
  const rafRef = useRef(null);

  useEffect(() => {
    const to = Number(target) || 0;
    if (to <= 0) {
      setValue(0);
      return;
    }
    const start = performance.now();
    const tick = (now) => {
      const t = Math.min((now - start) / duration, 1);
      setValue(Math.round(to * easeOut(t)));
      if (t < 1) rafRef.current = requestAnimationFrame(tick);
    };
    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [target, duration]);

  return value;
};

export default useCountUp;
