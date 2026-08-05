import { Link } from 'react-router-dom';
import { ShoppingBag, Store } from 'lucide-react';
import Reveal from '../common/Reveal';

const CTASection = () => {
  return (
    <section className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid sm:grid-cols-2 gap-6 sm:gap-8">
          {/* Customer CTA */}
          <Reveal
            delay={0}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary-500 via-primary-600 to-primary-800 p-8 sm:p-10 lg:p-12 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="absolute inset-0 opacity-10" style={{
              backgroundImage: `radial-gradient(circle at 30% 70%, white 2px, transparent 2px)`,
              backgroundSize: '30px 30px',
            }} />
            <div className="relative z-10">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4">
                <ShoppingBag className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                Start Shopping
              </h3>
              <p className="text-white/80 max-w-sm mb-6 leading-relaxed">
                Discover fresh homemade products from local businesses in your neighborhood.
              </p>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 bg-white text-gray-900 font-semibold px-6 py-3 rounded-lg hover:bg-gray-100 transition-colors shadow-lg"
              >
                Create Account
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
          </Reveal>

          {/* Vendor CTA */}
          <Reveal
            delay={120}
            className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-secondary-500 via-secondary-600 to-primary-700 p-8 sm:p-10 lg:p-12 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="absolute inset-0 opacity-10" style={{
              backgroundImage: `radial-gradient(circle at 70% 30%, white 2px, transparent 2px)`,
              backgroundSize: '30px 30px',
            }} />
            <div className="relative z-10">
              <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-4">
                <Store className="w-6 h-6 sm:w-7 sm:h-7 text-white" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-white mb-3">
                Become a Vendor
              </h3>
              <p className="text-white/80 max-w-sm mb-6 leading-relaxed">
                Turn your home-based business online. Reach more customers and grow your sales.
              </p>
              <Link
                to="/register"
                className="inline-flex items-center gap-2 bg-white text-gray-900 font-semibold px-6 py-3 rounded-lg hover:bg-gray-100 transition-colors shadow-lg"
              >
                Join as Vendor
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
                </svg>
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
};

export default CTASection;
