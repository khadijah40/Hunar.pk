import { Link } from 'react-router-dom';
import { Store } from 'lucide-react';
import StarRating from '../common/StarRating';
import Badge from '../common/Badge';

const gradients = [
  'from-primary-500 to-amber-600',
  'from-secondary-500 to-emerald-600',
  'from-amber-500 to-primary-600',
  'from-primary-600 to-secondary-600',
  'from-emerald-500 to-secondary-600',
  'from-primary-400 to-amber-500',
];

const VendorCard = ({ vendor, index = 0 }) => {
  const {
    _id,
    businessName,
    slug,
    description,
    logo,
    location,
    rating,
    ratingCount,
    totalOrders,
    deliveryFee,
    minOrder,
    isOpen,
  } = vendor;

  const gradient = gradients[index % gradients.length];

  return (
    <Link
      to={`/vendors/${slug || _id}`}
      className="group block bg-white rounded-2xl border border-gray-100 hover:border-gray-200 shadow-sm card-lift overflow-hidden active:scale-[0.99]"
    >
      {/* Header area */}
      <div className={`relative h-28 sm:h-32 bg-gradient-to-br ${gradient}`}>
        {/* Logo */}
        <div className="absolute -bottom-10 left-5 w-20 h-20 rounded-xl bg-white shadow-lg border-2 border-white flex items-center justify-center overflow-hidden">
          {logo ? (
            <img src={logo} alt={businessName} className="w-full h-full object-cover" />
          ) : (
            <Store size={28} className="text-primary-500" />
          )}
        </div>

        {/* Status badge */}
        <div className="absolute top-3 right-3">
          {isOpen ? (
            <Badge variant="success" size="xs" dot>Open</Badge>
          ) : (
            <Badge variant="gray" size="xs" dot>Closed</Badge>
          )}
        </div>
      </div>

      {/* Content */}
      <div className="pt-12 pb-4 px-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
              {businessName}
            </h3>
            <p className="text-xs text-gray-400 mt-0.5">
              {totalOrders || 0} orders
            </p>
          </div>
        </div>

        {/* Location */}
        {location && (
          <p className="text-xs text-gray-500 mt-1 flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            {location}
          </p>
        )}

        {/* Description */}
        <p className="text-sm text-gray-500 mt-2 line-clamp-2 leading-relaxed">
          {description || 'No description yet.'}
        </p>

        {/* Rating */}
        <div className="flex items-center gap-1.5 mt-3">
          {rating > 0 ? (
            <>
              <StarRating rating={rating} size="xs" />
              <span className="text-xs text-gray-500 font-medium">
                {rating.toFixed(1)}
              </span>
              <span className="text-xs text-gray-400">
                ({ratingCount} reviews)
              </span>
            </>
          ) : (
            <span className="text-xs text-gray-400">No ratings yet</span>
          )}
        </div>

        {/* Delivery info */}
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-gray-100 text-xs text-gray-500">
          {deliveryFee > 0 ? (
            <span className="flex items-center gap-1">
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 17h8m0 0V9m0 8l-8-8-4 4-6-6" />
              </svg>
              Del. fee: Rs. {deliveryFee}
            </span>
          ) : (
            <span className="flex items-center gap-1 text-green-600">
              Free delivery
            </span>
          )}
          {minOrder > 0 && (
            <span>Min: Rs. {minOrder}</span>
          )}
        </div>
      </div>
    </Link>
  );
};

export default VendorCard;
