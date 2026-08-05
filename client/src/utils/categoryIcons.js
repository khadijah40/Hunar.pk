import {
  Cookie,
  Gem,
  Heart,
  Croissant,
  ChefHat,
  Paintbrush,
  Scissors,
  Sofa,
  Sparkles,
  Package,
} from 'lucide-react';

/**
 * Maps category slugs to Lucide icons and gradient colors.
 * Used across the app to render category icons without emojis.
 *
 * - `gradient`/`iconColor` — pastel tile styling (small icon tiles on white).
 * - `cardGradient` — full-bleed saturated gradient for bold category cards
 *   (darkest stop anchored top-left, under the white text). Must remain a
 *   complete Tailwind literal so the JIT compiler emits it.
 */
export const categoryConfig = {
  desserts: {
    icon: Cookie,
    gradient: 'from-amber-100 to-amber-200',
    iconColor: 'text-amber-600',
    cardGradient: 'from-rose-700 via-orange-600 to-amber-500',
  },
  jewellery: {
    icon: Gem,
    gradient: 'from-pink-100 to-pink-200',
    iconColor: 'text-pink-600',
    cardGradient: 'from-blue-800 via-indigo-600 to-purple-500',
  },
  crochet: {
    icon: Heart,
    gradient: 'from-purple-100 to-purple-200',
    iconColor: 'text-purple-600',
    cardGradient: 'from-rose-700 via-pink-600 to-purple-500',
  },
  bakery: {
    icon: Croissant,
    gradient: 'from-orange-100 to-orange-200',
    iconColor: 'text-orange-600',
    cardGradient: 'from-orange-700 via-amber-600 to-yellow-500',
  },
  'home-cooking': {
    icon: ChefHat,
    gradient: 'from-green-100 to-green-200',
    iconColor: 'text-green-600',
    cardGradient: 'from-emerald-800 via-green-600 to-teal-500',
  },
  crafts: {
    icon: Paintbrush,
    gradient: 'from-primary-100 to-primary-200',
    iconColor: 'text-primary-600',
    cardGradient: 'from-primary-800 via-primary-600 to-amber-500',
  },
  sewing: {
    icon: Scissors,
    gradient: 'from-teal-100 to-teal-200',
    iconColor: 'text-teal-600',
    cardGradient: 'from-sky-800 via-cyan-600 to-teal-500',
  },
  'home-decor': {
    icon: Sofa,
    gradient: 'from-rose-100 to-rose-200',
    iconColor: 'text-rose-600',
    cardGradient: 'from-red-700 via-rose-600 to-orange-500',
  },
  beauty: {
    icon: Sparkles,
    gradient: 'from-blue-100 to-blue-200',
    iconColor: 'text-blue-600',
    cardGradient: 'from-indigo-800 via-blue-600 to-purple-500',
  },
};

/**
 * Returns the icon component and gradients for a given category slug or name.
 * Falls back to a default Package icon.
 */
export const getCategoryIcon = (slug) => {
  const key = (slug || '').toLowerCase().replace(/\s+/g, '-');
  return (
    categoryConfig[key] || {
      icon: Package,
      gradient: 'from-gray-100 to-gray-200',
      iconColor: 'text-gray-500',
      cardGradient: 'from-gray-600 to-gray-800',
    }
  );
};
