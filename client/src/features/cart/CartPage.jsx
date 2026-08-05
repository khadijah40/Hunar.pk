import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import { Trash2, ShoppingBag, Minus, Plus, ArrowLeft, ChevronRight, Store } from 'lucide-react';
import { fetchCart, removeFromCart, updateQuantity, clearCart } from './cartSlice';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';
import Reveal from '../../components/common/Reveal';

const CartPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, loading, error, itemCount, subtotal } = useSelector(
    (state) => state.cart
  );
  const { isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    dispatch(fetchCart());
  }, [dispatch, isAuthenticated, navigate]);

  // Group items by vendor
  const groupedItems = items.reduce((groups, item) => {
    const vendorKey = item.vendor?._id || item.vendor;
    const vendorName = item.vendorName || 'Vendor';
    if (!groups[vendorKey]) {
      groups[vendorKey] = { vendorId: vendorKey, vendorName, items: [] };
    }
    groups[vendorKey].items.push(item);
    return groups;
  }, {});

  const deliveryFee = subtotal >= 1000 ? 0 : 99;
  const grandTotal = subtotal + deliveryFee;

  const handleQuantityChange = (productId, newQty) => {
    if (newQty < 1) return;
    dispatch(updateQuantity({ productId, quantity: newQty }));
  };

  const handleRemove = (productId) => {
    dispatch(removeFromCart(productId));
  };

  const handleClear = () => {
    if (window.confirm('Are you sure you want to clear your cart?')) {
      dispatch(clearCart());
    }
  };

  // ── Loading State ──────────────────────────────────────────
  if (loading && items.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading cart..." />
      </div>
    );
  }

  // ── Error State ────────────────────────────────────────────
  if (error && items.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 mx-auto bg-red-100 rounded-full flex items-center justify-center mb-4">
            <ShoppingBag size={32} className="text-red-500" />
          </div>
          <h3 className="text-xl font-bold text-gray-900 mb-2">Could not load cart</h3>
          <p className="text-gray-500 mb-6">{error}</p>
          <Button onClick={() => dispatch(fetchCart())}>Try Again</Button>
        </div>
      </div>
    );
  }

  // ── Empty State ────────────────────────────────────────────
  if (!loading && items.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="w-20 h-20 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-6">
            <ShoppingBag size={40} className="text-gray-400" />
          </div>
          <h2 className="font-heading text-2xl font-bold text-gray-900 mb-2">
            Your cart is empty
          </h2>
          <p className="text-gray-500 mb-8">
            Looks like you haven't added anything yet. Browse our vendors and
            discover homemade goodies!
          </p>
          <Link to="/products" className="btn-primary btn-lg">
            <ShoppingBag size={18} />
            Start Shopping
          </Link>
        </div>
      </div>
    );
  }

  // ── Cart Content ───────────────────────────────────────────
  return (
    <div className="min-h-screen bg-gray-50/60">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div>
              <Link
                to="/products"
                className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-600 mb-2 transition-colors"
              >
                <ArrowLeft size={16} />
                Continue Shopping
              </Link>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-gray-900">
                Shopping Cart
              </h1>
              <p className="mt-1 text-gray-500 text-sm">
                {itemCount} {itemCount === 1 ? 'item' : 'items'} in your cart
              </p>
            </div>
            <button
              onClick={handleClear}
              className="hidden sm:flex items-center gap-1.5 px-3 py-2 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
            >
              <Trash2 size={16} />
              Clear Cart
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* ── Cart Items ──────────────────────────────────────── */}
          <Reveal className="flex-1 space-y-4">
            {Object.entries(groupedItems).map(([vendorId, group]) => (
              <div
                key={vendorId}
                className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden"
              >
                {/* Vendor header */}
                <div className="px-4 sm:px-6 py-3 bg-gray-50/80 border-b border-gray-100 flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full bg-primary-100 flex items-center justify-center">
                    <Store size={14} className="text-primary-600" />
                  </div>
                  <Link
                    to={`/vendors/${vendorId}`}
                    className="text-sm font-semibold text-gray-900 hover:text-primary-600 transition-colors"
                  >
                    {group.vendorName}
                  </Link>
                </div>

                {/* Items */}
                <div className="divide-y divide-gray-100">
                  {group.items.map((item) => {
                    const productId =
                      item.product?._id || item.product;
                    const imageUrl = item.image || item.product?.images?.[0];
                    const itemTotal = item.price * item.quantity;

                    return (
                      <div
                        key={productId}
                        className="flex items-center gap-4 px-4 sm:px-6 py-4 hover:bg-gray-50/50 transition-colors"
                      >
                        {/* Product image */}
                        <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden bg-gray-100 shrink-0 border border-gray-200">
                          {imageUrl ? (
                            <img
                              src={imageUrl}
                              alt={item.productName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <div className="w-full h-full flex items-center justify-center">
                              <ShoppingBag size={24} className="text-gray-300" />
                            </div>
                          )}
                        </div>

                        {/* Details */}
                        <div className="flex-1 min-w-0">
                          <Link
                            to={`/products/${productId}`}
                            className="text-sm font-semibold text-gray-900 hover:text-primary-600 transition-colors line-clamp-1"
                          >
                            {item.productName}
                          </Link>
                          <p className="text-sm font-medium text-primary-600 mt-1">
                            Rs. {item.price.toLocaleString()}
                          </p>

                          {/* Quantity controls */}
                          <div className="flex items-center gap-2 mt-3">
                            <div className="flex items-center border border-gray-200 rounded-lg">
                              <button
                                onClick={() =>
                                  handleQuantityChange(
                                    productId,
                                    item.quantity - 1
                                  )
                                }
                                disabled={item.quantity <= 1}
                                className="p-1.5 hover:bg-gray-100 disabled:opacity-40 disabled:cursor-not-allowed transition-colors rounded-l-lg"
                              >
                                <Minus size={14} />
                              </button>
                              <span className="px-3 py-1.5 text-sm font-medium text-gray-900 min-w-[2rem] text-center border-x border-gray-200">
                                {item.quantity}
                              </span>
                              <button
                                onClick={() =>
                                  handleQuantityChange(
                                    productId,
                                    item.quantity + 1
                                  )
                                }
                                className="p-1.5 hover:bg-gray-100 transition-colors rounded-r-lg"
                              >
                                <Plus size={14} />
                              </button>
                            </div>

                            <span className="text-sm font-medium text-gray-500 ml-auto sm:ml-4">
                              Rs. {itemTotal.toLocaleString()}
                            </span>
                          </div>
                        </div>

                        {/* Remove button */}
                        <button
                          onClick={() => handleRemove(productId)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                          title="Remove item"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}

            {/* Mobile clear button */}
            <div className="sm:hidden">
              <button
                onClick={handleClear}
                className="w-full flex items-center justify-center gap-1.5 px-3 py-2.5 text-sm text-red-600 hover:bg-red-50 rounded-lg border border-red-200 transition-colors"
              >
                <Trash2 size={16} />
                Clear Cart
              </button>
            </div>
          </Reveal>

          {/* ── Order Summary ──────────────────────────────────── */}
          <Reveal className="lg:w-96 shrink-0">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sticky top-28">
              <h2 className="font-heading text-lg font-bold text-gray-900 mb-4">
                Order Summary
              </h2>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>Subtotal ({itemCount} items)</span>
                  <span className="font-medium text-gray-900">
                    Rs. {subtotal.toLocaleString()}
                  </span>
                </div>
                <div className="flex justify-between text-gray-600">
                  <span>Delivery Fee</span>
                  <span className="font-medium">
                    {deliveryFee === 0 ? (
                      <span className="text-green-600">Free</span>
                    ) : (
                      `Rs. ${deliveryFee.toLocaleString()}`
                    )}
                  </span>
                </div>
                {deliveryFee > 0 && (
                  <p className="text-xs text-gray-400">
                    Free delivery on orders over Rs. 1,000
                  </p>
                )}
                <div className="border-t border-gray-200 pt-3">
                  <div className="flex justify-between text-base font-bold text-gray-900">
                    <span>Total</span>
                    <span>Rs. {grandTotal.toLocaleString()}</span>
                  </div>
                </div>
              </div>

              <Button
                fullWidth
                size="lg"
                className="mt-6 !rounded-full"
                onClick={() => navigate('/checkout')}
              >
                Proceed to Checkout
                <ChevronRight size={18} className="ml-1" />
              </Button>

              <Link
                to="/products"
                className="block text-center text-sm text-gray-500 hover:text-primary-600 mt-4 transition-colors"
              >
                Continue Shopping
              </Link>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
