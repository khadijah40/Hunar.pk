import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';

const slides = [
  {
    id: 1,
    title: 'Fresh Homemade Goodness',
    subtitle: 'Discover handcrafted baked goods, meals, and treats made with love in your neighborhood.',
    cta: 'Browse Products',
    ctaLink: '/products',
    gradient: 'from-primary-600 via-primary-700 to-amber-900',
    overlay: 'bg-black/40',
    video: '/videos/slide-1.mp4',
  },
  {
    id: 2,
    title: 'Support Local Home Businesses',
    subtitle: 'Every purchase helps a home-based entrepreneur grow their dream. Shop local, shop Hunar.pk.',
    cta: 'Join as Vendor',
    ctaLink: '/register',
    gradient: 'from-secondary-500 via-secondary-600 to-emerald-900',
    overlay: 'bg-black/40',
    video: '/videos/slide-2.mp4',
  },
  {
    id: 3,
    title: 'Handcrafted with Care',
    subtitle: 'From homemade soaps to custom tailoring — find unique products you won\'t see anywhere else.',
    cta: 'Explore Categories',
    ctaLink: '/products',
    gradient: 'from-amber-600 via-primary-600 to-primary-800',
    overlay: 'bg-black/40',
    video: '/videos/slide-3.mp4',
  },
  {
    id: 4,
    title: 'Fast Delivery to Your Doorstep',
    subtitle: 'Order from multiple home businesses and get everything delivered together by our trusted riders.',
    cta: 'Learn More',
    ctaLink: '#how-it-works',
    gradient: 'from-primary-500 via-secondary-600 to-primary-800',
    overlay: 'bg-black/40',
    video: '/videos/slide-4.mp4',
  },
];

export default function HeroSlider() {
  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const len = slides.length;
  const videoRefs = useRef([]);

  // Only the visible slide's video plays — pause the rest so 4 videos
  // aren't decoding at once (they're large background clips).
  useEffect(() => {
    slides.forEach((_, i) => {
      const v = videoRefs.current[i];
      if (!v) return;
      if (i === current) v.play().catch(() => {});
      else v.pause();
    });
  }, [current]);

  const goTo = useCallback((index) => {
    setCurrent((index + len) % len);
  }, [len]);

  const goNext = useCallback(() => goTo(current + 1), [current, goTo]);
  const goPrev = useCallback(() => goTo(current - 1), [current, goTo]);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(goNext, 5000);
    return () => clearInterval(timer);
  }, [isPaused, goNext]);

  return (
    <section
      className="relative w-full overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
    >
      <div
        className="flex transition-transform duration-700 ease-in-out"
        style={{ transform: `translateX(-${current * 100}%)` }}
      >
        {slides.map((slide, i) => (
          <div
            key={slide.id}
            className="relative w-full flex-shrink-0 min-h-[400px] sm:min-h-[480px] md:min-h-[560px] lg:min-h-[620px]"
          >
            <div className={`absolute inset-0 bg-gradient-to-br ${slide.gradient}`} />
            <video
              ref={(el) => (videoRefs.current[i] = el)}
              src={slide.video}
              // Slow ken-burns zoom, restarted each time a slide becomes active
              // (removing/re-adding the class re-triggers the CSS animation).
              className={`absolute inset-0 w-full h-full object-cover ${
                i === current ? 'animate-ken-burns' : ''
              }`}
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              aria-hidden="true"
            />
            <div className={`absolute inset-0 ${slide.overlay}`} />

            <div className="relative z-10 h-full flex items-center">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 w-full">
                {/* key={current} remounts this block on every slide change so the
                    staggered fade-up plays fresh each time */}
                <div key={current} className="max-w-2xl">
                  <h1 className="font-heading text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-white leading-tight animate-fade-up">
                    {slide.title}
                  </h1>
                  <p
                    className="mt-4 sm:mt-6 text-base sm:text-lg md:text-xl text-white/90 leading-relaxed max-w-xl animate-fade-up"
                    style={{ animationDelay: '120ms' }}
                  >
                    {slide.subtitle}
                  </p>
                  <div
                    className="mt-6 sm:mt-8 flex flex-wrap gap-4 animate-fade-up"
                    style={{ animationDelay: '240ms' }}
                  >
                    <Link
                      to={slide.ctaLink}
                      className="inline-flex items-center px-6 py-3 bg-white text-gray-900 font-semibold rounded-full hover:bg-gray-100 hover:shadow-xl active:scale-[0.98] transition-all shadow-lg"
                    >
                      {slide.cta}
                      <svg className="ml-2 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                      </svg>
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Arrows */}
      <button
        onClick={goPrev}
        className="absolute left-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/40 flex items-center justify-center text-white transition-all"
        aria-label="Previous slide"
      >
        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
        </svg>
      </button>
      <button
        onClick={goNext}
        className="absolute right-3 top-1/2 -translate-y-1/2 z-20 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/20 backdrop-blur-sm hover:bg-white/40 flex items-center justify-center text-white transition-all"
        aria-label="Next slide"
      >
        <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>

      {/* Dots */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-20 flex gap-2.5">
        {slides.map((_, i) => (
          <button
            key={i}
            onClick={() => goTo(i)}
            className={`transition-all duration-300 rounded-full ${
              i === current
                ? 'w-8 h-2.5 bg-white'
                : 'w-2.5 h-2.5 bg-white/50 hover:bg-white/80'
            }`}
            aria-label={`Go to slide ${i + 1}`}
          />
        ))}
      </div>
    </section>
  );
}
