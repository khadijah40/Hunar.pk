import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag, ArrowRight } from 'lucide-react';
import { getProductsApi } from '../../api/productApi';
import ProductCard from '../product/ProductCard';
import Reveal from '../common/Reveal';
import { ProductCardSkeleton } from '../common/Skeleton';

const FeaturedProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const data = await getProductsApi({ limit: 8, sort: 'popular' });
        if (data?.products) {
          setProducts(data.products);
        }
      } catch {
        // No products yet
      } finally {
        setLoading(false);
      }
    };
    fetchProducts();
  }, []);

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-gray-50/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal as="div" className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div>
            <span className="text-sm font-semibold text-primary-600 uppercase tracking-wider">
              Featured
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mt-2">
              Popular Products
            </h2>
            <p className="mt-2 text-gray-500 max-w-lg">
              Handpicked favorites from our home-based vendors
            </p>
          </div>
          {products.length > 0 && (
            <Link
              to="/products"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors shrink-0"
            >
              View All Products <ArrowRight size={16} />
            </Link>
          )}
        </Reveal>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : products.length > 0 ? (
          <Reveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5 sm:gap-6">
            {products.map((product) => (
              <ProductCard key={product._id} product={product} />
            ))}
          </Reveal>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
            <ShoppingBag size={48} className="text-gray-300 mb-4" />
            <h3 className="font-heading text-xl font-bold text-gray-900 mb-2">
              Products Coming Soon
            </h3>
            <p className="text-gray-500 text-sm max-w-md text-center">
              Our vendors are adding their products. Check back soon to discover
              fresh homemade goods from local home businesses.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default FeaturedProducts;
