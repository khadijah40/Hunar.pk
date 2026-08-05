import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Store,
  MapPin,
  Phone,
  Star,
  Package,
  Truck,
  Clock,
  BadgeCheck,
  ChevronLeft,
  MessageCircle,
} from 'lucide-react';
import { getVendorApi } from '../../api/vendorApi';
import { startConversationApi } from '../../api/chatApi';
import StarRating from '../../components/common/StarRating';
import Badge from '../../components/common/Badge';
import ProductCard from '../../components/product/ProductCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const gradients = [
  'from-primary-500 to-amber-600',
  'from-secondary-500 to-emerald-600',
  'from-amber-500 to-primary-600',
  'from-primary-600 to-secondary-600',
  'from-emerald-500 to-secondary-600',
  'from-primary-400 to-amber-500',
];

const VendorProfilePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useSelector((state) => state.auth);
  const isCustomer = user?.role === 'customer';

  const [vendorData, setVendorData] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [startingChat, setStartingChat] = useState(false);

  useEffect(() => {
    const fetchVendor = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await getVendorApi(id);
        setVendorData(data.vendor);
        setProducts(data.products || []);
      } catch {
        setError('Vendor not found');
      } finally {
        setLoading(false);
      }
    };
    fetchVendor();
  }, [id]);

  // Open (or create) a pre-order conversation with this vendor, then jump
  // straight into the chat thread.
  const handleMessageVendor = async () => {
    const vendorUserId = vendorData?.user?._id;
    if (!vendorUserId) return;
    setStartingChat(true);
    try {
      const { conversationId, counterparty } = await startConversationApi(vendorUserId);
      navigate(
        `/messages?conv=${conversationId}&with=${counterparty.id}&name=${encodeURIComponent(counterparty.name)}`
      );
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not open a chat. Please try again.');
      setStartingChat(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50/60">
        <LoadingSpinner size="lg" text="Loading vendor..." />
      </div>
    );
  }

  if (error || !vendorData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50/60">
        <div className="bg-white p-8 rounded-2xl shadow-sm border border-gray-100 text-center max-w-md">
          <Store size={48} className="text-gray-300 mx-auto mb-4" />
          <h2 className="font-heading text-2xl font-bold text-gray-900 mb-2">
            Vendor Not Found
          </h2>
          <p className="text-gray-500 text-sm mb-6">
            This vendor doesn't exist or hasn't been approved yet.
          </p>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary-500 text-white text-sm font-medium rounded-full hover:bg-primary-600 transition-colors shadow-sm"
          >
            <ChevronLeft size={16} /> Back to Home
          </Link>
        </div>
      </div>
    );
  }

  const {
    businessName,
    description,
    logo,
    banner,
    location,
    city,
    phone,
    rating,
    ratingCount,
    totalOrders,
    deliveryFee,
    minOrder,
    isOpen,
    approvalStatus,
  } = vendorData;

  // Use _id to pick a deterministic gradient
  const gradientIndex = vendorData._id
    ? vendorData._id.split('').reduce((a, c) => a + c.charCodeAt(0), 0) % gradients.length
    : 0;

  return (
    <div className="min-h-screen bg-gray-50/60">
      {/* ─── Breadcrumb ────────────────────────────────────────────── */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <nav className="flex items-center gap-2 text-sm text-gray-500">
            <Link to="/" className="hover:text-primary-600 transition-colors">Home</Link>
            <span>/</span>
            <Link to="/vendors" className="hover:text-primary-600 transition-colors">Vendors</Link>
            <span>/</span>
            <span className="text-gray-900 font-medium truncate max-w-[200px]">
              {businessName}
            </span>
          </nav>
        </div>
      </div>

      {/* ─── Banner ────────────────────────────────────────────────── */}
      <div className={`relative h-40 sm:h-56 lg:h-64 bg-gradient-to-br ${gradients[gradientIndex]}`}>
        {banner && (
          <img
            src={banner}
            alt={businessName}
            className="w-full h-full object-cover opacity-40"
          />
        )}
      </div>

      {/* ─── Profile Section ───────────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="relative -mt-16 sm:-mt-20 bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-6 lg:p-8">
          <div className="flex flex-col sm:flex-row items-start gap-4 sm:gap-6">
            {/* Logo */}
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl bg-white shadow-lg border-2 border-white flex items-center justify-center overflow-hidden shrink-0 -mt-12 sm:-mt-16">
              {logo ? (
                <img src={logo} alt={businessName} className="w-full h-full object-cover" />
              ) : (
                <Store size={36} className="text-primary-500" />
              )}
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
                <h1 className="font-heading text-2xl sm:text-3xl font-bold text-gray-900 truncate">
                  {businessName}
                </h1>
                <div className="flex items-center gap-2">
                  {isOpen ? (
                    <Badge variant="success" size="sm" dot>Open</Badge>
                  ) : (
                    <Badge variant="gray" size="sm" dot>Closed</Badge>
                  )}
                  {approvalStatus === 'approved' && (
                    <Badge variant="primary" size="sm" dot>Verified</Badge>
                  )}
                </div>
              </div>

              {/* Rating */}
              <div className="flex items-center gap-2 mt-2">
                {rating > 0 ? (
                  <>
                    <StarRating rating={rating} size="sm" />
                    <span className="text-sm font-medium text-gray-700">
                      {rating.toFixed(1)}
                    </span>
                    <span className="text-sm text-gray-400">
                      ({ratingCount} reviews)
                    </span>
                  </>
                ) : (
                  <span className="text-sm text-gray-400">No ratings yet</span>
                )}
                <span className="text-sm text-gray-300 mx-1">|</span>
                <span className="text-sm text-gray-500">
                  {totalOrders || 0} orders
                </span>
              </div>

              {/* Info chips */}
              <div className="flex flex-wrap gap-3 mt-3">
                {location && (
                  <span className="inline-flex items-center gap-1.5 text-sm text-gray-500">
                    <MapPin size={15} className="text-gray-400" />
                    {location}{city ? `, ${city}` : ''}
                  </span>
                )}
                {phone && (
                  <span className="inline-flex items-center gap-1.5 text-sm text-gray-500">
                    <Phone size={15} className="text-gray-400" />
                    {phone}
                  </span>
                )}
                {deliveryFee > 0 ? (
                  <span className="inline-flex items-center gap-1.5 text-sm text-gray-500">
                    <Truck size={15} className="text-gray-400" />
                    Delivery fee: Rs. {deliveryFee}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 text-sm text-green-600">
                    <Truck size={15} />
                    Free delivery
                  </span>
                )}
                {minOrder > 0 && (
                  <span className="inline-flex items-center gap-1.5 text-sm text-gray-500">
                    <Package size={15} className="text-gray-400" />
                    Min. order: Rs. {minOrder}
                  </span>
                )}
              </div>

              {isCustomer && (
                <button
                  type="button"
                  onClick={handleMessageVendor}
                  disabled={startingChat}
                  className="mt-4 inline-flex items-center gap-2 px-4 py-2 bg-primary-500 text-white text-sm font-medium rounded-full hover:bg-primary-600 disabled:opacity-60 disabled:cursor-not-allowed transition-colors shadow-sm"
                >
                  {startingChat ? (
                    <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  ) : (
                    <MessageCircle size={16} />
                  )}
                  {startingChat ? 'Opening chat…' : 'Message this vendor'}
                </button>
              )}
            </div>
          </div>

          {/* Description */}
          {description && (
            <div className="mt-6 pt-6 border-t border-gray-100">
              <h2 className="font-heading text-lg font-bold text-gray-900 mb-3">
                About
              </h2>
              <p className="text-gray-600 leading-relaxed">{description}</p>
            </div>
          )}
        </div>

        {/* ─── Products ────────────────────────────────────────────── */}
        <section className="mt-8 mb-10">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="font-heading text-xl sm:text-2xl font-bold text-gray-900">
                Products
              </h2>
              <p className="text-sm text-gray-500 mt-1">
                {products.length} product{products.length !== 1 ? 's' : ''} available
              </p>
            </div>
          </div>

          {products.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {products.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
              <Package size={48} className="text-gray-300 mb-4" />
              <h3 className="font-heading text-xl font-bold text-gray-900 mb-2">
                No Products Yet
              </h3>
              <p className="text-gray-500 text-sm max-w-md text-center">
                This vendor hasn't added any products yet. Check back soon!
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default VendorProfilePage;
