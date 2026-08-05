import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useSelector, useDispatch } from 'react-redux';
import toast from 'react-hot-toast';
import { ShoppingBag, CreditCard, Truck, ChevronRight, Store, ArrowLeft, MapPin, Check, ClipboardCheck } from 'lucide-react';
import { fetchCart } from '../cart/cartSlice';
import { placeOrder, updateAddress, setPaymentMethod, resetCheckout } from './checkoutSlice';
import { getAddressesApi } from '../../api/addressApi';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Reveal from '../../components/common/Reveal';
import { PAYMENT_METHODS } from '../../utils/constants';

// The checkout form shares field names with a saved Address, so prefilling
// is a plain copy of the relevant fields (label/isDefault stay out of the order).
const pickAddressFields = (addr) => ({
  fullName: addr.fullName || '',
  phone: addr.phone || '',
  street: addr.street || '',
  city: addr.city || '',
  province: addr.province || '',
  postalCode: addr.postalCode || '',
  instructions: addr.instructions || '',
});

const CheckoutPage = () => {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { items, loading: cartLoading, subtotal, itemCount } = useSelector(
    (state) => state.cart
  );
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const {
    address,
    paymentMethod,
    loading: orderLoading,
    error,
  } = useSelector((state) => state.checkout);

  const [formErrors, setFormErrors] = useState({});
  const [savedAddresses, setSavedAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState(null);
  const [addressesLoading, setAddressesLoading] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    dispatch(fetchCart());
    // Load saved addresses to offer at checkout
    setAddressesLoading(true);
    getAddressesApi()
      .then((addrs) => {
        setSavedAddresses(addrs || []);
        const def = (addrs || []).find((a) => a.isDefault);
        if (def) {
          setSelectedAddress(def._id);
          dispatch(
            updateAddress(pickAddressFields(def))
          );
        }
      })
      .catch(() => {})
      .finally(() => setAddressesLoading(false));
    return () => {
      dispatch(resetCheckout());
    };
  }, [dispatch, isAuthenticated, navigate]);

  // Redirect if cart is empty after loading
  useEffect(() => {
    if (!cartLoading && items.length === 0) {
      // Don't redirect immediately — allow for fresh load
    }
  }, [cartLoading, items]);

  // Show error toast
  useEffect(() => {
    if (error) {
      toast.error(error);
    }
  }, [error]);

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

  // ── Step indicator ─────────────────────────────────────────────
  // Single-page checkout, so "progress" is derived from the form state:
  // Delivery is complete once the address validates, Payment once a method
  // is chosen, and Review is where you land when both are done.
  const addressComplete = Boolean(
    address.fullName?.trim() &&
      address.phone?.trim() &&
      address.street?.trim() &&
      address.city?.trim() &&
      /^0[3-5]\d{2,3}[-\s]?\d{7}$/.test(address.phone.trim())
  );
  const paymentChosen = Boolean(paymentMethod);

  const STEPS = [
    { key: 'address', id: 'checkout-address', label: 'Delivery', icon: Truck },
    { key: 'payment', id: 'checkout-payment', label: 'Payment', icon: CreditCard },
    { key: 'review', id: 'checkout-review', label: 'Review', icon: ClipboardCheck },
  ];
  const stepStates = {
    address: addressComplete ? 'done' : 'current',
    payment: addressComplete && paymentChosen ? 'done' : addressComplete ? 'current' : 'todo',
    review: addressComplete && paymentChosen ? 'current' : 'todo',
  };

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAddressChange = (field, value) => {
    dispatch(updateAddress({ [field]: value }));
    if (formErrors[field]) {
      setFormErrors((prev) => {
        const next = { ...prev };
        delete next[field];
        return next;
      });
    }
  };

  const validateForm = () => {
    const errors = {};
    if (!address.fullName.trim()) errors.fullName = 'Full name is required';
    if (!address.phone.trim()) errors.phone = 'Phone number is required';
    else if (!/^0[3-5]\d{2,3}[-\s]?\d{7}$/.test(address.phone.trim())) {
      errors.phone = 'Enter a valid Pakistani phone number';
    }
    if (!address.street.trim()) errors.street = 'Street address is required';
    if (!address.city.trim()) errors.city = 'City is required';
    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handlePlaceOrder = async () => {
    if (!validateForm()) {
      toast.error('Please fix the form errors');
      return;
    }

    if (items.length === 0) {
      toast.error('Your cart is empty');
      return;
    }

    const result = await dispatch(
      placeOrder({
        deliveryAddress: address,
        paymentMethod,
      })
    );

    if (result.meta.requestStatus === 'fulfilled') {
      const order = result.payload;
      toast.success('Order placed successfully!');
      navigate(`/orders/${order._id}`);
    }
  };

  // ── Loading ────────────────────────────────────────────────
  if (cartLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" text="Preparing checkout..." />
      </div>
    );
  }

  // ── Empty cart ─────────────────────────────────────────────
  if (!cartLoading && items.length === 0) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-4">
          <div className="w-20 h-20 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-6">
            <ShoppingBag size={40} className="text-gray-400" />
          </div>
          <h2 className="font-heading text-2xl font-bold text-gray-900 mb-2">
            Nothing to checkout
          </h2>
          <p className="text-gray-500 mb-8">
            Your cart is empty. Add some products before checking out.
          </p>
          <Button onClick={() => navigate('/products')}>
            Browse Products
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50/60">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <button
            onClick={() => navigate('/cart')}
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-600 mb-2 transition-colors"
          >
            <ArrowLeft size={16} />
            Back to Cart
          </button>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold text-gray-900">
            Checkout
          </h1>

          {/* Step progress — reflects how far along the single-page flow you are */}
          <ol className="mt-6 flex items-center gap-2 sm:gap-3">
            {STEPS.map((step, i) => {
              const st = stepStates[step.key];
              const isDone = st === 'done';
              const isCurrent = st === 'current';
              const Icon = step.icon;
              const lineDone = i < STEPS.length - 1 && stepStates[STEPS[i + 1].key] !== 'todo';
              return (
                <li key={step.key} className="flex items-center gap-2 sm:gap-3 flex-1 last:flex-none min-w-0">
                  <button
                    type="button"
                    onClick={() => scrollToSection(step.id)}
                    disabled={!isDone && !isCurrent}
                    className={`flex items-center gap-2 sm:gap-3 min-w-0 ${
                      isDone || isCurrent ? 'cursor-pointer' : 'cursor-default'
                    }`}
                  >
                    <span
                      className={`relative w-8 h-8 sm:w-9 sm:h-9 rounded-full flex items-center justify-center shrink-0 transition-all duration-300 ${
                        isDone
                          ? 'bg-gradient-to-br from-primary-500 to-primary-700 text-white'
                          : isCurrent
                          ? 'bg-primary-50 ring-2 ring-primary-500 text-primary-600'
                          : 'bg-gray-100 text-gray-400'
                      }`}
                    >
                      {isDone ? <Check size={16} strokeWidth={2.5} /> : <Icon size={16} />}
                      {isCurrent && (
                        <span className="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-primary-500 animate-pulse-soft" />
                      )}
                    </span>
                    <span
                      className={`text-xs sm:text-sm font-medium truncate ${
                        isCurrent
                          ? 'text-gray-900'
                          : isDone
                          ? 'text-gray-700'
                          : 'text-gray-400'
                      }`}
                    >
                      {step.label}
                    </span>
                  </button>
                  {i < STEPS.length - 1 && (
                    <div className="flex-1 min-w-4" aria-hidden>
                      <div
                        className={`h-0.5 rounded-full transition-colors duration-500 ${
                          lineDone ? 'bg-primary-400' : 'bg-gray-200'
                        }`}
                      />
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        <div className="flex flex-col lg:flex-row gap-8">
          {/* ── Left Column: Forms ──────────────────────────────── */}
          <Reveal className="flex-1 space-y-6">
            {/* Delivery Address */}
            <div id="checkout-address" className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 scroll-mt-28">
              <div className="flex items-center gap-2 mb-6">
                <Truck size={20} className="text-primary-600" />
                <h2 className="font-heading text-lg font-bold text-gray-900">
                  Delivery Address
                </h2>
                <Link
                  to="/account/addresses"
                  className="ml-auto text-sm font-medium text-primary-600 hover:text-primary-700"
                >
                  Manage addresses
                </Link>
              </div>

              {/* Saved addresses */}
              {addressesLoading ? (
                <p className="text-sm text-gray-400 mb-4">Loading saved addresses...</p>
              ) : savedAddresses.length > 0 ? (
                <div className="mb-5">
                  <p className="text-sm text-gray-500 mb-2">
                    Choose a saved address or type below:
                  </p>
                  <div className="space-y-2">
                    {savedAddresses.map((addr) => (
                      <label
                        key={addr._id}
                        className={`flex items-start gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                          selectedAddress === addr._id
                            ? 'border-primary-500 bg-primary-50/50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name="savedAddress"
                          checked={selectedAddress === addr._id}
                          onChange={() => {
                            setSelectedAddress(addr._id);
                            dispatch(updateAddress(pickAddressFields(addr)));
                          }}
                          className="mt-1 w-4 h-4 text-primary-600 focus:ring-primary-500"
                        />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <MapPin size={14} className="text-primary-600 shrink-0" />
                            <p className="text-sm font-semibold text-gray-900 capitalize">
                              {addr.label || 'Home'}
                              {addr.isDefault && (
                                <span className="ml-2 text-xs font-normal text-green-600">
                                  Default
                                </span>
                              )}
                            </p>
                          </div>
                          <p className="text-sm text-gray-600 mt-0.5">
                            {addr.fullName} · {addr.phone}
                          </p>
                          <p className="text-sm text-gray-500 truncate">
                            {addr.street}, {addr.city}
                          </p>
                        </div>
                      </label>
                    ))}
                  </div>
                  <div className="my-4 flex items-center gap-3">
                    <div className="flex-1 border-t border-gray-100" />
                    <span className="text-xs text-gray-400">OR type a new one</span>
                    <div className="flex-1 border-t border-gray-100" />
                  </div>
                </div>
              ) : null}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <Input
                    label="Full Name"
                    name="fullName"
                    value={address.fullName}
                    onChange={(e) => handleAddressChange('fullName', e.target.value)}
                    placeholder="John Doe"
                    required
                    error={formErrors.fullName}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Phone Number"
                    name="phone"
                    value={address.phone}
                    onChange={(e) => handleAddressChange('phone', e.target.value)}
                    placeholder="03XX-XXXXXXX"
                    required
                    error={formErrors.phone}
                  />
                </div>
                <div className="sm:col-span-2">
                  <Input
                    label="Street Address"
                    name="street"
                    value={address.street}
                    onChange={(e) => handleAddressChange('street', e.target.value)}
                    placeholder="House #, Street, Area"
                    required
                    error={formErrors.street}
                  />
                </div>
                <Input
                  label="City"
                  name="city"
                  value={address.city}
                  onChange={(e) => handleAddressChange('city', e.target.value)}
                  placeholder="Lahore"
                  required
                  error={formErrors.city}
                />
                <Input
                  label="Province"
                  name="province"
                  value={address.province}
                  onChange={(e) => handleAddressChange('province', e.target.value)}
                  placeholder="Punjab"
                />
                <Input
                  label="Postal Code"
                  name="postalCode"
                  value={address.postalCode}
                  onChange={(e) => handleAddressChange('postalCode', e.target.value)}
                  placeholder="54000"
                />
                <div className="sm:col-span-2">
                  <Input
                    label="Delivery Instructions (optional)"
                    name="instructions"
                    value={address.instructions}
                    onChange={(e) => handleAddressChange('instructions', e.target.value)}
                    placeholder="Gate code, landmarks, etc."
                  />
                </div>
              </div>
            </div>

            {/* Payment Method */}
            <div id="checkout-payment" className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 scroll-mt-28">
              <div className="flex items-center gap-2 mb-6">
                <CreditCard size={20} className="text-primary-600" />
                <h2 className="font-heading text-lg font-bold text-gray-900">
                  Payment Method
                </h2>
              </div>

              <div className="space-y-3">
                <label
                  className={`flex items-center gap-4 p-4 rounded-xl border-2 cursor-pointer transition-all ${
                    paymentMethod === PAYMENT_METHODS.COD
                      ? 'border-primary-500 bg-primary-50/50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="paymentMethod"
                    value={PAYMENT_METHODS.COD}
                    checked={paymentMethod === PAYMENT_METHODS.COD}
                    onChange={() => dispatch(setPaymentMethod(PAYMENT_METHODS.COD))}
                    className="w-4 h-4 text-primary-600 focus:ring-primary-500"
                  />
                  <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center">
                    <Truck size={20} className="text-green-600" />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">Cash on Delivery</p>
                    <p className="text-sm text-gray-500">Pay when you receive</p>
                  </div>
                </label>

              <div>
                <p className="text-sm text-gray-500">
                  Cash on Delivery only — no online payment needed. Free & simple.
                </p>
              </div>
            </div>
            </div>
          </Reveal>

          {/* ── Right Column: Order Summary ──────────────────────── */}
          <Reveal className="lg:w-96 shrink-0">
            <div id="checkout-review" className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sticky top-28 scroll-mt-28">
              <h2 className="font-heading text-lg font-bold text-gray-900 mb-4">
                Order Summary
              </h2>

              {/* Items by vendor */}
              <div className="space-y-4 mb-4">
                {Object.entries(groupedItems).map(([vendorId, group]) => (
                  <div key={vendorId} className="border-b border-gray-100 pb-4 last:border-0 last:pb-0">
                    <div className="flex items-center gap-1.5 mb-2">
                      <Store size={14} className="text-primary-600" />
                      <span className="text-sm font-semibold text-gray-700">
                        {group.vendorName}
                      </span>
                    </div>
                    <div className="space-y-2">
                      {group.items.map((item) => (
                        <div key={item.product?._id || item.product} className="flex justify-between text-sm">
                          <span className="text-gray-600 flex-1 truncate">
                            {item.productName} × {item.quantity}
                          </span>
                          <span className="text-gray-900 font-medium ml-2">
                            Rs. {(item.price * item.quantity).toLocaleString()}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-sm font-semibold text-gray-700 text-right mt-1">
                      Vendor total: Rs. {group.items.reduce((sum, i) => sum + i.price * i.quantity, 0).toLocaleString()}
                    </p>
                  </div>
                ))}
              </div>

              {/* Totals */}
              <div className="space-y-3 text-sm border-t border-gray-200 pt-4">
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
                className="mt-6"
                loading={orderLoading}
                onClick={handlePlaceOrder}
              >
                {orderLoading ? 'Placing Order...' : 'Place Order'}
                <ChevronRight size={18} className="ml-1" />
              </Button>

              <p className="text-xs text-gray-400 text-center mt-3">
                By placing this order, you agree to our Terms of Service
              </p>
            </div>
          </Reveal>
        </div>
      </div>
    </div>
  );
};

export default CheckoutPage;
