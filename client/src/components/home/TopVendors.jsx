import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Store, ArrowRight } from 'lucide-react';
import { getTopVendorsApi } from '../../api/vendorApi';
import VendorCard from '../vendor/VendorCard';
import Reveal from '../common/Reveal';
import { ProductCardSkeleton } from '../common/Skeleton';

const TopVendors = () => {
  const [vendors, setVendors] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchVendors = async () => {
      try {
        const data = await getTopVendorsApi();
        setVendors(Array.isArray(data) ? data : data.vendors || []);
      } catch {
        // No vendors yet
      } finally {
        setLoading(false);
      }
    };
    fetchVendors();
  }, []);

  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal as="div" className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-10">
          <div>
            <span className="text-sm font-semibold text-primary-600 uppercase tracking-wider">
              Vendors
            </span>
            <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mt-2">
              Top-Rated Vendors
            </h2>
            <p className="mt-2 text-gray-500 max-w-lg">
              Our highest-rated home-based businesses
            </p>
          </div>
          {vendors.length > 0 && (
            <Link
              to="/vendors"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-primary-600 hover:text-primary-700 transition-colors shrink-0"
            >
              View All Vendors <ArrowRight size={16} />
            </Link>
          )}
        </Reveal>

        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <ProductCardSkeleton key={i} />
            ))}
          </div>
        ) : vendors.length > 0 ? (
          <Reveal className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6">
            {vendors.map((vendor, i) => (
              <VendorCard key={vendor._id} vendor={vendor} index={i} />
            ))}
          </Reveal>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 bg-gray-50/50 rounded-2xl border border-gray-100">
            <Store size={48} className="text-gray-300 mb-4" />
            <h3 className="font-heading text-xl font-bold text-gray-900 mb-2">
              Vendors Joining Soon
            </h3>
            <p className="text-gray-500 text-sm max-w-md text-center">
              Home-based businesses are signing up. Vendor profiles will appear
              here once they&apos;re approved and ready to serve you.
            </p>
          </div>
        )}
      </div>
    </section>
  );
};

export default TopVendors;
