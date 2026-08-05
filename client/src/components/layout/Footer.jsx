import { Link } from 'react-router-dom';
import { Store, Wallet, ShieldCheck } from 'lucide-react';
import Reveal from '../common/Reveal';
import SOCIAL_PATHS from '../../utils/socialIcons';

const Footer = () => {
  const year = new Date().getFullYear();

  return (
    <footer className="bg-gray-900 text-gray-400">
      {/* Top section */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 lg:gap-12">
          {/* Brand — spans 2 cols */}
          <Reveal delay={0} className="sm:col-span-2 lg:col-span-2">
            <Link to="/" className="flex items-center gap-2.5 mb-4 group">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center group-hover:scale-110 transition-transform duration-300 shadow-sm">
                <Store className="w-4 h-4 text-white" />
              </div>
              <span className="text-xl font-bold bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent">
                Hunar.pk
              </span>
            </Link>
            <p className="text-sm leading-relaxed max-w-sm mb-6">
              Empowering local home-based businesses. Fresh homemade products, delivered to your doorstep by trusted riders.
            </p>

            {/* Social links */}
            <div className="flex items-center gap-3">
              {Object.entries(SOCIAL_PATHS).map(([key, path]) => (
                <a
                  key={key}
                  href="#"
                  className="w-9 h-9 rounded-lg bg-gray-800 hover:bg-primary-600 flex items-center justify-center text-gray-300 hover:text-white transition-all"
                  aria-label={key}
                >
                  <svg viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4" aria-hidden="true">
                    <path d={path} />
                  </svg>
                </a>
              ))}
            </div>
          </Reveal>

          {/* Quick Links */}
          <Reveal delay={90}>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Quick Links</h3>
            <ul className="space-y-3 text-sm">
              {[
                { to: '/vendors', label: 'Browse Vendors' },
                { to: '/products', label: 'All Products' },
                { to: '/register', label: 'Become a Vendor' },
                { to: '/register', label: 'Become a Rider' },
              ].map((link) => (
                <li key={link.label}>
                  <Link to={link.to} className="hover:text-white transition-colors">{link.label}</Link>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Support */}
          <Reveal delay={180}>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Support</h3>
            <ul className="space-y-3 text-sm">
              {['Help Center', 'Privacy Policy', 'Terms of Service', 'Contact Us'].map((item) => (
                <li key={item}>
                  <a href="#" className="hover:text-white transition-colors">{item}</a>
                </li>
              ))}
            </ul>
          </Reveal>

          {/* Payment methods */}
          <Reveal delay={270}>
            <h3 className="text-white font-semibold mb-4 text-sm uppercase tracking-wider">Payment Methods</h3>
            <div className="flex flex-wrap gap-2 mb-4">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 rounded-full text-xs font-medium text-gray-200">
                <Wallet className="w-3.5 h-3.5 text-primary-400" /> Cash on Delivery
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 rounded-full text-xs font-medium text-gray-200">
                <ShieldCheck className="w-3.5 h-3.5 text-primary-400" /> Verified Riders
              </span>
            </div>
            <p className="text-xs text-gray-400 leading-relaxed">
              Pay in cash when your order arrives. No card details or online payment needed.
            </p>
          </Reveal>
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-gray-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row items-center justify-between gap-4 text-sm">
          <p>&copy; {year} Hunar.pk. All rights reserved.</p>
          <div className="flex items-center gap-4 text-gray-400">
            <a href="#" className="hover:text-gray-300 transition-colors">Privacy</a>
            <a href="#" className="hover:text-gray-300 transition-colors">Terms</a>
            <a href="#" className="hover:text-gray-300 transition-colors">Cookies</a>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
