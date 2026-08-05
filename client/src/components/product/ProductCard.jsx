import { Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import { ShoppingCart, Heart } from 'lucide-react';
import toast from 'react-hot-toast';
import { useWishlist } from '../../features/wishlist/WishlistContext';
import StarRating from '../common/StarRating';
import Badge from '../common/Badge';

const ProductCard = ({ product }) => {
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { toggle, isWishlisted } = useWishlist();
  const isCustomer = isAuthenticated && user?.role === 'customer';
  const wishlisted = isWishlisted(product._id);

  const handleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isCustomer) {
      navigate('/login');
      return;
    }
    const ok = await toggle(product._id);
    toast.success(ok ? (wishlisted ? 'Removed from wishlist' : 'Added to wishlist') : 'Could not update wishlist');
  };

  const {
    _id,
    name,
    slug,
    price,
    compareAtPrice,
    images,
    category,
    vendor,
    rating,
    ratingCount,
    unit,
    isAvailable,
  } = product;

  const discount = compareAtPrice
    ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    : 0;

  const productSlug = slug || _id;
  const vendorName = vendor?.name || vendor || 'Vendor';
  const vendorId = vendor?._id || vendor;
  const imageUrl = images?.length > 0 ? images[0] : null;
  const categoryName = category?.name || category || 'General';

  return (
    <div className="group bg-white rounded-2xl border border-gray-100 hover:border-gray-200 shadow-sm card-lift overflow-hidden flex flex-col active:scale-[0.99]">
      {/* Image area */}
      <Link to={`/products/${productSlug}`} className="relative block overflow-hidden aspect-[4/3]">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
            <ShoppingCart size={48} className="text-primary-300" />
          </div>
        )}

        {/* Badges */}
        <div className="absolute top-3 left-3 flex flex-col gap-2">
          {discount > 0 && <Badge variant="danger" size="xs">-{discount}%</Badge>}
          {!isAvailable && <Badge variant="gray" size="xs">Unavailable</Badge>}
        </div>

        {/* Category badge + wishlist heart */}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-2">
          <Badge variant="gray" size="xs">{categoryName}</Badge>
          <button
            onClick={handleWishlist}
            aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`w-8 h-8 rounded-full flex items-center justify-center shadow-sm transition-colors ${
              wishlisted
                ? 'bg-primary-500 text-white'
                : 'bg-white/90 backdrop-blur-sm text-gray-500 hover:text-primary-600 hover:bg-white'
            }`}
          >
            <Heart size={15} className={wishlisted ? 'fill-current' : ''} />
          </button>
        </div>
      </Link>

      {/* Content */}
      <div className="p-4 flex flex-col flex-1">
        {/* Vendor name */}
        {vendorId && (
          <Link
            to={`/vendors/${vendorId}`}
            className="text-xs font-medium text-primary-600 hover:text-primary-700 mb-1"
          >
            {vendorName}
          </Link>
        )}

        {/* Product name */}
        <Link to={`/products/${productSlug}`}>
          <h3 className="text-sm sm:text-base font-semibold text-gray-900 group-hover:text-primary-600 transition-colors leading-snug">
            {name}
          </h3>
        </Link>

        {/* Rating */}
        {(rating > 0) && (
          <div className="flex items-center gap-1.5 mt-1.5">
            <StarRating rating={rating} size="xs" />
            <span className="text-xs text-gray-500">
              {rating.toFixed(1)} ({ratingCount || 0})
            </span>
          </div>
        )}

        <div className="flex-1" />

        {/* Price & unit */}
        <div className="mt-3 flex items-baseline gap-2">
          <span className="text-lg font-bold text-gray-900">
            Rs. {price?.toLocaleString()}
          </span>
          {compareAtPrice && (
            <span className="text-sm text-gray-400 line-through">
              Rs. {compareAtPrice?.toLocaleString()}
            </span>
          )}
          {unit && <span className="text-xs text-gray-400">/{unit}</span>}
        </div>

        {/* Add to cart button */}
        <button className="mt-3 w-full bg-primary-50 hover:bg-primary-500 text-primary-600 hover:text-white font-medium text-sm py-2.5 rounded-lg border border-primary-200 hover:border-primary-500 transition-all duration-200">
          <span className="flex items-center justify-center gap-2">
            <ShoppingCart size={16} />
            Add to Cart
          </span>
        </button>
      </div>
    </div>
  );
};

export default ProductCard;
