import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { ArrowUp } from 'lucide-react';

/**
 * Mount once (in App.jsx):
 *  - scrolls the window to the top whenever the route pathname changes
 *  - shows a back-to-top button after the user scrolls down 400px+
 */
const ScrollManager = () => {
  const { pathname } = useLocation();
  const [showTop, setShowTop] = useState(false);

  // Reset scroll on navigation (instant — overrides html { scroll-behavior: smooth })
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  // Track scroll depth for the FAB
  useEffect(() => {
    const onScroll = () => setShowTop(window.scrollY > 400);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
      aria-label="Back to top"
      className={`fixed bottom-6 right-6 z-50 w-11 h-11 rounded-full bg-primary-500 text-white shadow-lg hover:bg-primary-600 hover:shadow-xl flex items-center justify-center transition-all duration-300 ${
        showTop
          ? 'opacity-100 translate-y-0 scale-100'
          : 'opacity-0 translate-y-3 scale-90 pointer-events-none'
      }`}
    >
      <ArrowUp className="w-5 h-5" />
    </button>
  );
};

export default ScrollManager;
