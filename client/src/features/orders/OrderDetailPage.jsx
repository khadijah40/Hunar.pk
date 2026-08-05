import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import {
  Package,
  ChevronLeft,
  Clock,
  MapPin,
  CreditCard,
  Store,
  CheckCircle,
  XCircle,
  Truck,
  AlertCircle,
  MessageSquare,
  Trash2,
} from 'lucide-react';
import { getOrderApi, cancelOrderApi } from '../../api/orderApi';
import {
  getProductReviewsApi,
  createReviewApi,
  updateReviewApi,
  deleteReviewApi,
} from '../../api/reviewApi';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Button from '../../components/common/Button';
import StarRating from '../../components/common/StarRating';
import { VENDOR_ORDER_STATUS } from '../../utils/constants';

const STATUS_FLOW = [
  VENDOR_ORDER_STATUS.PENDING,
  VENDOR_ORDER_STATUS.ACCEPTED,
  VENDOR_ORDER_STATUS.PREPARING,
  VENDOR_ORDER_STATUS.READY_FOR_PICKUP,
  VENDOR_ORDER_STATUS.ASSIGNED,
  VENDOR_ORDER_STATUS.OUT_FOR_DELIVERY,
  VENDOR_ORDER_STATUS.DELIVERED,
];

const STATUS_ICONS = {
  [VENDOR_ORDER_STATUS.PENDING]: Clock,
  [VENDOR_ORDER_STATUS.ACCEPTED]: CheckCircle,
  [VENDOR_ORDER_STATUS.PREPARING]: Package,
  [VENDOR_ORDER_STATUS.READY_FOR_PICKUP]: Package,
  [VENDOR_ORDER_STATUS.ASSIGNED]: Truck,
  [VENDOR_ORDER_STATUS.OUT_FOR_DELIVERY]: Truck,
  [VENDOR_ORDER_STATUS.DELIVERED]: CheckCircle,
  [VENDOR_ORDER_STATUS.CANCELLED]: XCircle,
  [VENDOR_ORDER_STATUS.REJECTED]: XCircle,
};

const STATUS_COLORS = {
  [VENDOR_ORDER_STATUS.PENDING]: 'bg-yellow-500',
  [VENDOR_ORDER_STATUS.ACCEPTED]: 'bg-blue-500',
  [VENDOR_ORDER_STATUS.PREPARING]: 'bg-indigo-500',
  [VENDOR_ORDER_STATUS.READY_FOR_PICKUP]: 'bg-purple-500',
  [VENDOR_ORDER_STATUS.ASSIGNED]: 'bg-orange-500',
  [VENDOR_ORDER_STATUS.OUT_FOR_DELIVERY]: 'bg-amber-500',
  [VENDOR_ORDER_STATUS.DELIVERED]: 'bg-green-500',
  [VENDOR_ORDER_STATUS.CANCELLED]: 'bg-red-500',
  [VENDOR_ORDER_STATUS.REJECTED]: 'bg-red-500',
};

const statusLabel = {
  pending: 'Pending',
  accepted: 'Accepted',
  preparing: 'Preparing',
  ready_for_pickup: 'Ready for Pickup',
  assigned: 'Rider Assigned',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  rejected: 'Rejected',
};

// One delivered item → a small "rate this product" card. Loads any existing
// review by the current customer, and lets them submit / edit / delete it.
const DeliveredReviewCard = ({ orderId, item, userId }) => {
  const [review, setReview] = useState(null); // existing review, if any
  const [loaded, setLoaded] = useState(false);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let mounted = true;
    getProductReviewsApi(item.product)
      .then((data) => {
        if (!mounted) return;
        const mine = (data.reviews || []).find(
          (r) => r.customer && String(r.customer._id) === String(userId)
        );
        if (mine) {
          setReview(mine);
          setRating(mine.rating);
          setComment(mine.comment || '');
        }
      })
      .catch(() => {})
      .finally(() => {
        if (mounted) setLoaded(true);
      });
    return () => {
      mounted = false;
    };
  }, [item.product, userId]);

  const handleSubmit = async () => {
    if (rating < 1) {
      toast.error('Please select a star rating first');
      return;
    }
    setSubmitting(true);
    try {
      if (review) {
        const updated = await updateReviewApi(review._id, { rating, comment });
        setReview(updated);
        toast.success('Review updated');
      } else {
        const created = await createReviewApi({
          product: item.product,
          order: orderId,
          rating,
          comment,
        });
        setReview(created);
        toast.success('Thanks for your review!');
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not submit review');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete your review for this product?')) return;
    setDeleting(true);
    try {
      await deleteReviewApi(review._id);
      setReview(null);
      setRating(0);
      setComment('');
      toast.success('Review deleted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete review');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="bg-gray-50 border border-gray-100 rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2 min-w-0">
          {item.image ? (
            <img
              src={item.image}
              alt={item.name}
              className="w-10 h-10 rounded-lg object-cover shrink-0"
            />
          ) : (
            <span className="w-10 h-10 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
              <Package size={18} />
            </span>
          )}
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 truncate">
              {item.name}
            </p>
            <p className="text-xs text-gray-500">Qty {item.quantity}</p>
          </div>
        </div>
        {review && (
          <span className="flex items-center gap-1 text-xs text-green-600 shrink-0">
            <CheckCircle size={13} /> Reviewed
          </span>
        )}
      </div>

      {!loaded ? (
        <div className="mt-3 flex items-center gap-2 text-xs text-gray-400">
          <Clock size={13} /> Checking your review...
        </div>
      ) : (
        <div className="mt-3">
          <div className="flex items-center gap-2">
            <StarRating
              rating={rating}
              size="md"
              interactive
              onChange={setRating}
            />
            <span className="text-xs text-gray-500">
              {rating > 0 ? `${rating} star${rating === 1 ? '' : 's'}` : 'Tap to rate'}
            </span>
          </div>

          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={2}
            maxLength={1000}
            placeholder="Tell others what you liked (optional)..."
            className="mt-2 w-full px-3 py-2 bg-white border border-gray-200 rounded-lg text-sm focus:border-primary-300 focus:ring-2 focus:ring-primary-100 outline-none transition-all resize-none"
          />

          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button size="sm" loading={submitting} onClick={handleSubmit}>
              {review ? 'Update Review' : 'Submit Review'}
            </Button>
            {review && (
              <button
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex items-center gap-1 px-3 py-2 text-sm font-medium text-red-500 hover:text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50 transition-colors"
              >
                <Trash2 size={14} />
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

const OrderDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const fetchOrder = async () => {
      setLoading(true);
      try {
        const data = await getOrderApi(id);
        setOrder(data);
      } catch {
        toast.error('Order not found');
        navigate('/orders');
      } finally {
        setLoading(false);
      }
    };
    fetchOrder();
  }, [id, navigate]);

  const handleCancel = async () => {
    if (!window.confirm('Are you sure you want to cancel this order?')) return;
    setCancelling(true);
    try {
      const updated = await cancelOrderApi(id);
      setOrder(updated);
      toast.success('Order cancelled');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to cancel order');
    } finally {
      setCancelling(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <LoadingSpinner size="lg" text="Loading order details..." />
      </div>
    );
  }

  if (!order) return null;

  const isCancellable = order.status === 'pending';
  const totalItems = order.vendorOrders?.reduce(
    (sum, vo) => sum + (vo.items || []).reduce((s, i) => s + i.quantity, 0),
    0
  );

  return (
    <div className="min-h-screen bg-gray-50/60">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <Link
            to="/orders"
            className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-primary-600 mb-2 transition-colors"
          >
            <ChevronLeft size={16} />
            Back to Orders
          </Link>
          <div className="flex items-center justify-between">
            <div>
              <h1 className="font-heading text-2xl font-bold text-gray-900">
                {order.orderNumber}
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Placed on{' '}
                {new Date(order.createdAt).toLocaleDateString('en-PK', {
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </p>
            </div>
            <div className="text-right">
              <p className="text-2xl font-bold text-gray-900">
                Rs. {order.grandTotal?.toLocaleString()}
              </p>
              <p className="text-sm text-gray-500">{totalItems} items</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8 space-y-6">
        {/* Cancel button */}
        {isCancellable && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm text-gray-600">
              <AlertCircle size={16} className="text-yellow-500" />
              <span>You can cancel this order while it's pending</span>
            </div>
            <Button
              variant="danger"
              size="sm"
              loading={cancelling}
              onClick={handleCancel}
            >
              Cancel Order
            </Button>
          </div>
        )}

        {/* Status Timeline */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <h2 className="font-heading text-lg font-bold text-gray-900 mb-6">
            Order Status
          </h2>
          <div className="space-y-6">
            {order.vendorOrders?.map((vo) => {
              const currentIdx = STATUS_FLOW.indexOf(vo.status);
              const isDelivered = vo.status === VENDOR_ORDER_STATUS.DELIVERED;
              const isCancelled =
                vo.status === VENDOR_ORDER_STATUS.CANCELLED ||
                vo.status === VENDOR_ORDER_STATUS.REJECTED;

              return (
                <div key={vo._id}>
                  <div className="flex items-center gap-2 mb-3">
                    <Store size={16} className="text-gray-500" />
                    <span className="text-sm font-semibold text-gray-700">
                      {vo.vendor?.name || 'Vendor'}
                    </span>
                    {vo.rider && (
                      <span className="text-xs text-gray-400">
                        · Rider: {vo.rider.name}
                      </span>
                    )}
                    {vo.vendor?._id && (
                      <button
                        type="button"
                        onClick={() =>
                          navigate(
                            `/messages?order=${order._id}&with=${vo.vendor._id}&name=${encodeURIComponent(
                              vo.vendor.name || 'Vendor'
                            )}`
                          )
                        }
                        className="ml-auto inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition-colors shrink-0"
                      >
                        <MessageSquare size={13} /> Chat with vendor
                      </button>
                    )}
                  </div>

                  <div className="flex items-start gap-3">
                    {/* Timeline */}
                    <div className="flex flex-col items-center gap-1">
                      {STATUS_FLOW.slice(0, isCancelled ? currentIdx + 1 : STATUS_FLOW.length).map(
                        (s, idx) => {
                          const isActive = idx <= currentIdx && !isCancelled;
                          const isLast = idx === currentIdx;
                          return (
                            <div key={s} className="flex flex-col items-center">
                              <div
                                className={`w-3 h-3 rounded-full ${
                                  isActive
                                    ? STATUS_COLORS[s]
                                    : isCancelled && idx === currentIdx
                                    ? 'bg-red-500'
                                    : 'bg-gray-200'
                                } ${isLast ? 'ring-2 ring-offset-1 ring-primary-200' : ''}`}
                              />
                              {idx < STATUS_FLOW.length - 1 && (
                                <div
                                  className={`w-0.5 h-6 ${
                                    idx < currentIdx ? 'bg-green-400' : 'bg-gray-200'
                                  }`}
                                />
                              )}
                            </div>
                          );
                        }
                      )}
                    </div>

                    {/* Status labels */}
                    <div className="flex-1 space-y-4 pt-0.5">
                      {STATUS_FLOW.slice(
                        0,
                        isCancelled ? currentIdx + 1 : STATUS_FLOW.length
                      ).map((s, idx) => {
                        const isActive = idx <= currentIdx && !isCancelled;
                        return (
                          <div
                            key={s}
                            className={`text-sm ${
                              isActive ? 'text-gray-900 font-medium' : 'text-gray-400'
                            }`}
                          >
                            {statusLabel[s]}
                          </div>
                        );
                      })}

                      {isCancelled && (
                        <div className="text-sm text-red-600 font-medium flex items-center gap-1">
                          <XCircle size={14} />
                          {vo.status === VENDOR_ORDER_STATUS.CANCELLED
                            ? 'Cancelled'
                            : 'Rejected'}
                          {vo.rejectionReason && (
                            <span className="text-gray-500 font-normal">
                              — {vo.rejectionReason}
                            </span>
                          )}
                        </div>
                      )}

                      {isDelivered && vo.deliveredAt && (
                        <p className="text-xs text-green-600">
                          Delivered at{' '}
                          {new Date(vo.deliveredAt).toLocaleTimeString('en-PK', {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Vendor order items */}
                  <div className="ml-6 mt-2 space-y-1">
                    {vo.items?.map((item, idx) => (
                      <div
                        key={idx}
                        className="flex items-center gap-2 text-sm text-gray-500"
                      >
                        <span className="text-gray-300">·</span>
                        <span>
                          {item.name} × {item.quantity}
                        </span>
                        <span className="text-gray-400">
                          — Rs. {(item.price * item.quantity).toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Rate your purchases */}
                  {isDelivered && vo.items?.length > 0 && (
                    <div className="ml-6 mt-4 space-y-3">
                      <h3 className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
                        <MessageSquare size={15} className="text-primary-600" />
                        Rate your purchases
                      </h3>
                      {vo.items.map((item, idx) => (
                        <DeliveredReviewCard
                          key={`${vo._id}-${idx}`}
                          orderId={order._id}
                          item={item}
                          userId={user?._id}
                        />
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Delivery Address */}
        {order.deliveryAddress && (
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
            <div className="flex items-center gap-2 mb-4">
              <MapPin size={18} className="text-primary-600" />
              <h2 className="font-heading text-lg font-bold text-gray-900">
                Delivery Address
              </h2>
            </div>
            <div className="text-sm text-gray-600 space-y-1">
              <p className="font-semibold text-gray-900">
                {order.deliveryAddress.fullName}
              </p>
              <p>{order.deliveryAddress.phone}</p>
              <p>{order.deliveryAddress.street}</p>
              <p>
                {order.deliveryAddress.city}
                {order.deliveryAddress.province && `, ${order.deliveryAddress.province}`}
                {order.deliveryAddress.postalCode && ` - ${order.deliveryAddress.postalCode}`}
              </p>
              {order.deliveryAddress.instructions && (
                <p className="text-gray-400 italic mt-1">
                  Note: {order.deliveryAddress.instructions}
                </p>
              )}
            </div>
          </div>
        )}

        {/* Payment Info */}
        <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard size={18} className="text-primary-600" />
            <h2 className="font-heading text-lg font-bold text-gray-900">
              Payment Details
            </h2>
          </div>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Method</span>
              <p className="font-medium text-gray-900 capitalize">
                Cash on Delivery
              </p>
            </div>
            <div>
              <span className="text-gray-500">Status</span>
              <p
                className={`font-medium capitalize ${
                  order.paymentStatus === 'paid'
                    ? 'text-green-600'
                    : 'text-yellow-600'
                }`}
              >
                {order.paymentStatus === 'paid'
                  ? 'Paid'
                  : 'Pending (cash on delivery)'}
              </p>
            </div>
            <div>
              <span className="text-gray-500">Subtotal</span>
              <p className="font-medium text-gray-900">
                Rs. {order.itemsTotal?.toLocaleString()}
              </p>
            </div>
            <div>
              <span className="text-gray-500">Delivery Fee</span>
              <p className="font-medium text-gray-900">
                Rs. {order.deliveryFee?.toLocaleString()}
              </p>
            </div>
          </div>
          <div className="border-t border-gray-100 mt-4 pt-4 flex justify-between">
            <span className="font-bold text-gray-900">Total</span>
            <span className="font-bold text-gray-900 text-lg">
              Rs. {order.grandTotal?.toLocaleString()}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OrderDetailPage;
