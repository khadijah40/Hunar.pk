import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { getCategoriesApi } from '../../api/categoryApi';
import { getCategoryIcon } from '../../utils/categoryIcons';
import { CategoryCardSkeleton } from '../common/Skeleton';
import Reveal from '../common/Reveal';

// Mirrors the live category set (see server/seed.js) in seed order so the
// fallback matches the API sort with no reorder flash.
const fallbackCategories = [
  { _id: '1', name: 'Desserts', slug: 'desserts', description: 'Sweet treats and desserts', image: '/images/deserts.jpeg' },
  { _id: '2', name: 'Jewellery', slug: 'jewellery', description: 'Handmade jewellery and accessories', image: '/images/jeweleryy.jpeg' },
  { _id: '3', name: 'Crochet', slug: 'crochet', description: 'Hand-crocheted items and gifts', image: '/images/crochet.jpeg' },
  { _id: '4', name: 'Bakery & Bread', slug: 'bakery', description: 'Fresh bread, cakes, pastries', image: '/images/bakery and bred.jpeg' },
  { _id: '5', name: 'Home Cooking', slug: 'home-cooking', description: 'Daily meals and special dishes', image: '/images/homecooking.jpeg' },
  { _id: '6', name: 'Handmade Crafts', slug: 'crafts', description: 'Jewelry, decor, gifts', image: '/images/handmadecrafts.jpeg' },
  { _id: '7', name: 'Sewing & Tailoring', slug: 'sewing', description: 'Custom clothing, alterations', image: '/images/sewing and tailoring.jpeg' },
  { _id: '8', name: 'Home & Decor', slug: 'home-decor', description: 'Candles, art, home accessories', image: '/images/homeanddecor.jpeg' },
  { _id: '9', name: 'Beauty & Care', slug: 'beauty', description: 'Soaps, skincare, handmade cosmetics', image: '/images/beautyandcare.jpeg' },
];

const CategoryShowcase = () => {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const data = await getCategoriesApi({ active: true });
        setCategories(data && data.length > 0 ? data : fallbackCategories);
      } catch {
        // Silently use fallback
        setCategories(fallbackCategories);
      } finally {
        setLoading(false);
      }
    };
    fetchCategories();
  }, []);

  if (!loading && categories.length === 0) return null;

  return (
    <section className="py-12 sm:py-16 lg:py-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal
          as="div"
          className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10 sm:mb-14"
        >
          <div>
            <span className="text-sm font-semibold text-primary-600 uppercase tracking-wider">
              Categories
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mt-2">
              Browse by Category
            </h2>
            <p className="mt-2 text-gray-500 max-w-lg text-base sm:text-lg">
              Find exactly what you&apos;re looking for from local home businesses
            </p>
          </div>
          {!loading && categories.length > 0 && (
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors shrink-0"
            >
              View All Categories <ArrowRight size={16} />
            </Link>
          )}
        </Reveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 lg:gap-6">
          {loading
            ? Array.from({ length: 9 }).map((_, i) => <CategoryCardSkeleton key={i} />)
            : categories.map((cat, i) => {
                const slug = cat.slug || cat.name.toLowerCase().replace(/\s+/g, '-');
                const { icon: Icon } = getCategoryIcon(slug);
                const bgImage =
                  cat.image ||
                  fallbackCategories.find((f) => f.slug === slug)?.image;

                return (
                  <Reveal key={cat._id} delay={i * 60} className="h-full">
                    <Link
                      to={`/products?category=${slug}`}
                      aria-label={`Browse ${cat.name} products`}
                      className="group relative block h-full min-h-[200px] rounded-2xl p-6 sm:p-8 overflow-hidden text-white bg-gray-800 transition-all duration-300 hover:-translate-y-1.5 hover:shadow-2xl active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400 focus-visible:ring-offset-2"
                    >
                      {/* Blurred photo layer — scaled up slightly so the blur
                          doesn't reveal soft/transparent edges at the border */}
                      {bgImage && (
                        <span
                          aria-hidden="true"
                          style={{
                            backgroundImage: `url("${encodeURI(bgImage)}")`,
                            backgroundSize: 'cover',
                            backgroundPosition: 'center',
                          }}
                          className="absolute inset-0 scale-110 blur-sm transition-transform duration-300 group-hover:scale-125"
                        />
                      )}
                      {/* Dark gradient for text contrast, sits above the blur */}
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/45 to-black/25"
                      />

                      <Icon
                        aria-hidden="true"
                        className="absolute right-4 bottom-4 w-20 h-20 sm:w-24 sm:h-24 text-white/25 transition-transform duration-300 group-hover:scale-110"
                      />

                      <div className="relative">
                        <h3 className="font-heading text-xl sm:text-2xl font-bold text-white drop-shadow-sm">
                          {cat.name}
                        </h3>
                        <p className="mt-2 text-sm text-white/85 line-clamp-2 leading-relaxed">
                          {cat.description || ''}
                        </p>
                        <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-white/90 group-hover:text-white">
                          Explore
                          <ArrowRight
                            size={16}
                            className="transition-transform duration-300 group-hover:translate-x-1"
                          />
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                );
              })}
        </div>
      </div>
    </section>
  );
};

export default CategoryShowcase;