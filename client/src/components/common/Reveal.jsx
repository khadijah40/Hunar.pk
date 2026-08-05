import { useRef, useEffect, useState } from 'react';

// Variants map to CSS classes defined in index.css (.reveal-*).
const variants = {
  up: 'reveal-up',
  zoom: 'reveal-zoom',
  left: 'reveal-left',
  none: '',
};

/**
 * Fades/slides its children in the first time they scroll into view.
 *
 *   <Reveal as="section" variant="up" delay={120} className="...">
 *
 * Props:
 *   as       — HTML tag to render (default 'div')
 *   variant  — 'up' | 'zoom' | 'left' | 'none'
 *   delay    — transition-delay in ms (used to stagger grid items)
 *   className/...rest — forwarded to the element
 *
 * Respects prefers-reduced-motion (index.css also forces `.reveal` visible),
 * and falls back to showing content if IntersectionObserver is unavailable.
 */
const Reveal = ({
  as: Tag = 'div',
  variant = 'up',
  delay = 0,
  className = '',
  children,
  ...rest
}) => {
  const ref = useRef(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || typeof IntersectionObserver === 'undefined') {
      setVisible(true);
      return;
    }

    const obs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setVisible(true);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.15, rootMargin: '0px 0px -40px 0px' }
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, []);

  return (
    <Tag
      ref={ref}
      className={`reveal ${variants[variant] || ''} ${
        visible ? 'is-visible' : ''
      } ${className}`}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
      {...rest}
    >
      {children}
    </Tag>
  );
};

export default Reveal;
