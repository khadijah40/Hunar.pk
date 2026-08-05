import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Heart, HeartOff, ShoppingBag } from 'lucide-react';
import { getWishlistApi } from '../../api/wishlistApi';
import { useWishlist } from './WishlistContext';
import StarRating from '../../components/common/StarRating';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const WishlistPage = () => {
  const { toggle } = useWishlist();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [removing, setRemoving] = useState(null);

  const load = () => {
    setLoading(true);
    getWishlistApi()
      .then((data) => setProducts(data.products || []))
      .catch(() => toast.error('Could not load your wishlist.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleRemove = async (id) => {
    setRemoving(id);
    const ok = await toggle(id);
    setRemoving(null);
    if (ok) {
      setProducts((prev) => prev.filter((p) => p._id !== id));
      toast.success('Removed from wishlist');
    } else {
      toast.error('Could not remove item');
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/60">
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
            <Heart className="w-7 h-7 text-primary-600" /> My Wishlist
          </h1>
          <p className="text-gray-500 mt-1">Products you've saved for later.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {loading ? (
          <LoadingSpinner text="Loading your wishlist..." />
        ) : products.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
            <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <HeartOff className="w-7 h-7 text-gray-400" />
            </div>
            <h2 className="font-semibold text-gray-900 mb-2">Your wishlist is empty</h2>
            <p className="text-gray-500 text-sm mb-6">
              Tap the ♥ on any product to save it here for later.
            </p>
            <Link to="/products" className="btn-primary">
              <ShoppingBag size={16} /> Browse Products
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
            {products.map((p) => (
              <div
                key={p._id}
                className="bg-white rounded-2xl border border-gray-100 hover:border-gray-200 shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden flex flex-col"
              >
                <Link to={`/products/${p.slug || p._id}`} className="relative block aspect-[4/3] overflow-hidden">
                  {p.images?.[0] ? (
                    <img
                      src={p.images[0]}
                      alt={p.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-primary-100 to-primary-200 flex items-center justify-center">
                      <ShoppingBag size={40} className="text-primary-300" />
                    </div>
                  )}
                </Link>
                <div className="p-4 flex flex-col flex-1">
                  <Link
                    to={`/products/${p.slug || p._id}`}
                    className="text-sm font-semibold text-gray-900 hover:text-primary-600 leading-snug"
                  >
                    {p.name}
                  </Link>
                  {p.rating > 0 && (
                    <div className="flex items-center gap-1.5 mt-1.5">
                      <StarRating rating={p.rating} size="xs" />
                      <span className="text-xs text-gray-500">
                        {p.rating.toFixed(1)} ({p.ratingCount || 0})
                      </span>
                    </div>
                  )}
                  <div className="flex-1" />
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-lg font-bold text-gray-900">
                      Rs. {p.price?.toLocaleString()}
                    </span>
                    <button
                      onClick={() => handleRemove(p._id)}
                      disabled={removing === p._id}
                      className="flex items-center gap-1 text-xs font-medium text-red-500 hover:text-red-600 disabled:opacity-50"
                    >
                      <Heart className="w-4 h-4 fill-red-500 text-red-500" />
                      {removing === p._id ? 'Removing...' : 'Remove'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default WishlistPage;
