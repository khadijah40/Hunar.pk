import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  ShoppingCart,
  Heart,
  Share2,
  ChevronLeft,
  ChevronRight,
  Package,
  Star,
  Store,
  ShieldCheck,
  Truck,
  Clock,
  CheckCircle,
} from 'lucide-react';
import { getProductApi, getProductsApi } from '../../api/productApi';
import { getProductReviewsApi } from '../../api/reviewApi';
import { useWishlist } from '../wishlist/WishlistContext';
import StarRating from '../../components/common/StarRating';
import Badge from '../../components/common/Badge';
import ProductCard from '../../components/product/ProductCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Reveal from '../../components/common/Reveal';

const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { toggle, isWishlisted } = useWishlist();
  const isCustomer = isAuthenticated && user?.role === 'customer';
  const wishlisted = isWishlisted(id);

  const [product, setProduct] = useState(null);
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [reviews, setReviews] = useState({ reviews: [], average: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedImage, setSelectedImage] = useState(0);
  const [quantity, setQuantity] = useState(1);

  const handleWishlist = async () => {
    if (!isCustomer) {
      navigate('/login');
      return;
    }
    const ok = await toggle(id);
    toast.success(
      ok
        ? wishlisted
          ? 'Removed from wishlist'
          : 'Added to wishlist'
        : 'Could not update wishlist'
    );
  };

  useEffect(() => {
    const fetchProduct = async () => {
      setLoading(true);
      setError(null);
      setSelectedImage(0);
      setQuantity(1);
      try {
        const data = await getProductApi(id);
        setProduct(data);

        // Fetch related products from same category
        if (data.category?._id) {
          const related = await getProductsApi({
            category: data.category.slug || data.category._id,
            limit: 4,
          });
          setRelatedProducts(
            (related.products || []).filter((p) => p._id !== data._id)
          );
        }

        // Fetch reviews for this product
        getProductReviewsApi(data._id)
          .then(setReviews)
          .catch(() => {});
      } catch {
        setError('Product not found');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50/60">
        <LoadingSpinner size="lg" text="Loading product..." />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50/60">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center max-w-md">
          <Package size={48} className="text-gray-300 mx-auto mb-4" />
          <h2 className="font-heading text-2xl font-bold text-gray-900 mb-2">
            Product Not Found
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            The product you're looking for doesn't exist or has been removed.
          </p>
          <Link to="/products" className="btn-primary">
            <ChevronLeft size={16} /> Back to Products
          </Link>
        </div>
      </div>
    );
  }

  const {
    name,
    price,
    compareAtPrice,
    description,
    images,
    category,
    vendor,
    rating,
    ratingCount,
    unit,
    isAvailable,
    stock,
    tags,
  } = product;

  const discount = compareAtPrice
    ? Math.round(((compareAtPrice - price) / compareAtPrice) * 100)
    : 0;

  const productImages = images?.length > 0 ? images : [];
  const currentImage = productImages[selectedImage];
  const vendorName = vendor?.name || 'Vendor';
  const categoryName = category?.name || category;

  return (
    <div className="min-h-screen bg-gray-50/60">
      {/* ─── Breadcrumb ────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link to="/" className="hover:text-primary-600 transition-colors">Home</Link>
            <span>/</span>
            <Link to="/products" className="hover:text-primary-600 transition-colors">Products</Link>
            {categoryName && (
              <>
                <span>/</span>
                <Link
                  to={`/products?category=${category?.slug || ''}`}
                  className="hover:text-primary-600 transition-colors"
                >
                  {categoryName}
                </Link>
              </>
            )}
            <span>/</span>
            <span className="text-gray-900 font-medium truncate max-w-[200px]">
              {name}
            </span>
          </nav>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10">
        {/* ─── Main Product Section ────────────────────────────────── */}
        <Reveal className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-0">
            {/* ── Images ──────────────────────────────────────────── */}
            <div className="p-4 sm:p-6 lg:p-8">
              {/* Main image */}
              <div className="relative aspect-square rounded-xl bg-gray-100 overflow-hidden mb-4">
                {currentImage ? (
                  <img
                    src={currentImage}
                    alt={name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
                    <Package size={80} className="text-primary-300" />
                  </div>
                )}

                {/* Badges */}
                <div className="absolute top-4 left-4 flex flex-col gap-2">
                  {discount > 0 && (
                    <Badge variant="danger" size="sm">-{discount}%</Badge>
                  )}
                  {!isAvailable && (
                    <Badge variant="gray" size="sm">Unavailable</Badge>
                  )}
                </div>

                {/* Action buttons */}
                <div className="absolute top-4 right-4 flex flex-col gap-2">
                  <button
                    onClick={handleWishlist}
                    aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
                    className={`w-9 h-9 rounded-full flex items-center justify-center shadow-sm transition-colors ${
                      wishlisted
                        ? 'bg-primary-500 text-white'
                        : 'bg-white/90 backdrop-blur-sm text-gray-600 hover:bg-white'
                    }`}
                  >
                    <Heart size={18} className={wishlisted ? 'fill-current' : ''} />
                  </button>
                  <button className="w-9 h-9 bg-white/90 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white shadow-sm transition-colors">
                    <Share2 size={18} className="text-gray-600" />
                  </button>
                </div>

                {/* Nav arrows */}
                {productImages.length > 1 && (
                  <>
                    <button
                      onClick={() => setSelectedImage((i) => (i - 1 + productImages.length) % productImages.length)}
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center hover:bg-white shadow-sm"
                    >
                      <ChevronLeft size={18} className="text-gray-600" />
                    </button>
                    <button
                      onClick={() => setSelectedImage((i) => (i + 1) % productImages.length)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 bg-white/80 rounded-full flex items-center justify-center hover:bg-white shadow-sm"
                    >
                      <ChevronRight size={18} className="text-gray-600" />
                    </button>
                  </>
                )}
              </div>

              {/* Thumbnails */}
              {productImages.length > 1 && (
                <div className="flex gap-3 overflow-x-auto pb-1">
                  {productImages.map((img, i) => (
                    <button
                      key={i}
                      onClick={() => setSelectedImage(i)}
                      className={`shrink-0 w-16 h-16 rounded-lg overflow-hidden border-2 transition-colors ${
                        i === selectedImage
                          ? 'border-primary-500'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <img
                        src={img}
                        alt={`${name} ${i + 1}`}
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}

              {/* Tags */}
              {tags?.length > 0 && (
                <div className="flex flex-wrap gap-2 mt-6">
                  {tags.map((tag) => (
                    <Badge key={tag} variant="gray" size="xs">{tag}</Badge>
                  ))}
                </div>
              )}
            </div>

            {/* ── Product Info ────────────────────────────────────── */}
            <div className="p-4 sm:p-6 lg:p-8 flex flex-col border-t lg:border-t-0 lg:border-l border-gray-100">
              {/* Category */}
              {categoryName && (
                <Link
                  to={`/products?category=${category?.slug || ''}`}
                  className="text-xs font-semibold text-primary-600 uppercase tracking-wider hover:text-primary-700"
                >
                  {categoryName}
                </Link>
              )}

              {/* Name */}
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-gray-900 mt-2 leading-tight">
                {name}
              </h1>

              {/* Rating */}
              {rating > 0 && (
                <div className="flex items-center gap-2 mt-3">
                  <StarRating rating={rating} size="sm" />
                  <span className="text-sm text-gray-500">
                    {rating.toFixed(1)} ({ratingCount || 0} reviews)
                  </span>
                </div>
              )}

              {/* Price */}
              <div className="flex items-baseline gap-3 mt-4">
                <span className="text-3xl font-bold text-gray-900">
                  Rs. {price?.toLocaleString()}
                </span>
                {compareAtPrice && (
                  <span className="text-lg text-gray-400 line-through">
                    Rs. {compareAtPrice?.toLocaleString()}
                  </span>
                )}
                {unit && <span className="text-sm text-gray-400">per {unit}</span>}
              </div>

              {/* Stock status */}
              <div className="flex items-center gap-2 mt-4">
                {isAvailable ? (
                  <>
                    {stock === -1 ? (
                      <span className="flex items-center gap-1.5 text-sm text-green-600">
                        <CheckCircle size={16} /> In Stock
                      </span>
                    ) : stock > 0 ? (
                      <span className="flex items-center gap-1.5 text-sm text-green-600">
                        <CheckCircle size={16} /> {stock} in stock
                      </span>
                    ) : (
                      <span className="flex items-center gap-1.5 text-sm text-red-500">
                        <Clock size={16} /> Out of stock
                      </span>
                    )}
                  </>
                ) : (
                  <span className="flex items-center gap-1.5 text-sm text-red-500">
                    <Clock size={16} /> Currently unavailable
                  </span>
                )}
              </div>

              {/* Quantity selector */}
              {isAvailable && (
                <div className="flex items-center gap-4 mt-6">
                  <span className="text-sm font-medium text-gray-700">Quantity:</span>
                  <div className="flex items-center border border-gray-200 rounded-lg">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      className="w-9 h-9 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors text-lg"
                    >
                      -
                    </button>
                    <span className="w-12 text-center text-sm font-medium text-gray-900">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity((q) => q + 1)}
                      className="w-9 h-9 flex items-center justify-center text-gray-600 hover:bg-gray-50 transition-colors text-lg"
                    >
                      +
                    </button>
                  </div>
                </div>
              )}

              {/* Action buttons */}
              <div className="flex flex-col sm:flex-row gap-3 mt-6">
                <button disabled={!isAvailable} className="flex-1 btn-primary btn-lg">
                  <ShoppingCart size={20} />
                  Add to Cart
                </button>
                <button
                  onClick={handleWishlist}
                  className={`inline-flex items-center justify-center gap-2 px-6 py-3 font-medium rounded-xl transition-colors ${
                    wishlisted
                      ? 'bg-primary-500 text-white border border-primary-500'
                      : 'border border-primary-200 text-primary-600 hover:bg-primary-50'
                  }`}
                >
                  <Heart size={20} className={wishlisted ? 'fill-current' : ''} />
                  {wishlisted ? 'In Wishlist' : 'Wishlist'}
                </button>
              </div>

              {/* Delivery info */}
              <div className="mt-6 p-4 bg-gray-50 rounded-xl space-y-3">
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Truck size={18} className="text-primary-500 shrink-0" />
                  <span>Delivery within 2-4 business days</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <ShieldCheck size={18} className="text-primary-500 shrink-0" />
                  <span>Cash on Delivery available — pay when you receive</span>
                </div>
                <div className="flex items-center gap-3 text-sm text-gray-600">
                  <Store size={18} className="text-primary-500 shrink-0" />
                  <span>Made fresh by home-based vendors</span>
                </div>
              </div>
            </div>
          </div>

          {/* ─── Description ────────────────────────────────────────── */}
          <div className="border-t border-gray-100 px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
            <h2 className="font-heading text-xl font-bold text-gray-900 mb-4">
              Description
            </h2>
            <div className="prose prose-sm max-w-none text-gray-600 leading-relaxed">
              {description ? (
                <p>{description}</p>
              ) : (
                <p className="text-gray-400 italic">No description provided for this product.</p>
              )}
            </div>
          </div>
        </Reveal>

        {/* ─── Vendor Info ─────────────────────────────────────────── */}
        {vendor && (
          <Reveal className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 mt-6">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 bg-primary-100 rounded-full flex items-center justify-center">
                <Store size={28} className="text-primary-600" />
              </div>
              <div className="flex-1">
                <h3 className="font-heading text-lg font-bold text-gray-900">
                  {vendorName}
                </h3>
                <p className="text-sm text-gray-500">Home-based vendor</p>
              </div>
              <Link
                to={`/vendors/${vendor._id}`}
                className="px-4 py-2 text-sm font-medium text-primary-600 border border-primary-200 rounded-full hover:bg-primary-50 transition-colors"
              >
                View Store
              </Link>
            </div>
          </Reveal>
        )}

        {/* ─── Reviews ──────────────────────────────────────────────── */}
        <Reveal className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 mt-6">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <h2 className="font-heading text-lg font-bold text-gray-900">
              Customer Reviews
            </h2>
            {reviews.count > 0 && (
              <span className="ml-auto flex items-center gap-1.5 text-sm text-gray-500">
                <StarRating rating={reviews.average} size="sm" />
                <strong className="text-gray-900">{reviews.average.toFixed(1)}</strong>
                ({reviews.count} review{reviews.count === 1 ? '' : 's'})
              </span>
            )}
          </div>

          {reviews.count === 0 ? (
            <p className="text-sm text-gray-500">No reviews yet.</p>
          ) : (
            <div className="space-y-4">
              {reviews.reviews.map((r) => (
                <div key={r._id} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-full bg-primary-100 text-primary-700 text-xs font-semibold flex items-center justify-center">
                        {(r.customer?.name || 'U')[0]?.toUpperCase()}
                      </span>
                      <span className="font-medium text-gray-900">
                        {r.customer?.name || 'Customer'}
                      </span>
                      {r.isVerified && (
                        <span className="flex items-center gap-0.5 text-xs text-green-600">
                          <ShieldCheck size={13} /> Verified purchase
                        </span>
                      )}
                    </div>
                    <StarRating rating={r.rating} size="xs" />
                  </div>
                  <p className="text-sm text-gray-600 mt-2 leading-relaxed">
                    {r.comment || 'No comment.'}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    {new Date(r.createdAt).toLocaleDateString(undefined, {
                      day: 'numeric',
                      month: 'short',
                      year: 'numeric',
                    })}
                  </p>
                </div>
              ))}
            </div>
          )}
        </Reveal>

        {/* ─── Related Products ─────────────────────────────────────── */}
        {relatedProducts.length > 0 && (
          <Reveal as="section" className="mt-10">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="font-heading text-xl sm:text-2xl font-bold text-gray-900">
                  Related Products
                </h2>
                <p className="text-sm text-gray-500 mt-1">
                  More items from the same category
                </p>
              </div>
              <Link
                to="/products"
                className="text-sm font-medium text-primary-600 hover:text-primary-700"
              >
                View All
              </Link>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {relatedProducts.slice(0, 4).map((p) => (
                <ProductCard key={p._id} product={p} />
              ))}
            </div>
          </Reveal>
        )}
      </div>
    </div>
  );
};

export default ProductDetailPage;
