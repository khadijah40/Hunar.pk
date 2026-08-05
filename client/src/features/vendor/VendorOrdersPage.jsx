import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  ClipboardList,
  Check,
  X,
  ChefHat,
  PackageCheck,
  MapPin,
  Phone,
  Truck,
  Image as ImageIcon,
  MessageSquare,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  getVendorOrdersApi,
  acceptVendorOrderApi,
  rejectVendorOrderApi,
  markPreparingVendorOrderApi,
  markReadyVendorOrderApi,
} from '../../api/vendorOrderApi';

const formatPrice = (n) => (n == null ? '—' : `Rs. ${Number(n).toLocaleString()}`);

// Status → badge style + the next action available to the vendor.
const STATUS_META = {
  pending: { label: 'Pending', badge: 'warning' },
  accepted: { label: 'Accepted', badge: 'info' },
  preparing: { label: 'Preparing', badge: 'primary' },
  ready_for_pickup: { label: 'Ready for pickup', badge: 'success' },
  out_for_delivery: { label: 'Out for delivery', badge: 'info' },
  delivered: { label: 'Delivered', badge: 'success' },
  cancelled: { label: 'Cancelled', badge: 'gray' },
  rejected: { label: 'Rejected', badge: 'danger' },
};

const TABS = [
  { key: '', label: 'All' },
  { key: 'pending', label: 'Pending' },
  { key: 'accepted', label: 'Accepted' },
  { key: 'preparing', label: 'Preparing' },
  { key: 'ready_for_pickup', label: 'Ready' },
  { key: 'rejected', label: 'Rejected' },
];

const VendorOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('');
  const [busyId, setBusyId] = useState(null);

  const load = async (status = tab) => {
    setLoading(true);
    setError('');
    try {
      const data = await getVendorOrdersApi({ status, limit: 100 });
      setOrders(data.vendorOrders);
    } catch (e) {
      setError(e.response?.data?.message || 'Could not load your orders.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(tab);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);

  const run = async (fn, successMsg, id) => {
    setBusyId(id);
    try {
      await fn(id);
      toast.success(successMsg);
      await load();
    } catch (e) {
      toast.error(e.response?.data?.message || 'Action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleAccept = (vo) => run(acceptVendorOrderApi, 'Order accepted', vo._id);
  const handlePreparing = (vo) => run(markPreparingVendorOrderApi, 'Order marked as preparing', vo._id);
  const handleReady = (vo) => run(markReadyVendorOrderApi, 'Order marked ready', vo._id);

  const handleReject = (vo) => {
    const reason = window.prompt('Reason for rejecting this order (optional):');
    if (reason === null) return; // cancelled prompt
    run((id) => rejectVendorOrderApi(id, reason.trim()), 'Order rejected', vo._id);
  };

  const actionsFor = (vo) => {
    if (busyId === vo._id) return <LoadingSpinner size="sm" />;
    switch (vo.status) {
      case 'pending':
        return (
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => handleAccept(vo)}>
              <Check className="w-3.5 h-3.5 mr-1" /> Accept
            </Button>
            <Button size="sm" variant="danger" onClick={() => handleReject(vo)}>
              <X className="w-3.5 h-3.5 mr-1" /> Reject
            </Button>
          </div>
        );
      case 'accepted':
        return (
          <Button size="sm" onClick={() => handlePreparing(vo)}>
            <ChefHat className="w-3.5 h-3.5 mr-1" /> Start preparing
          </Button>
        );
      case 'preparing':
        return (
          <Button size="sm" onClick={() => handleReady(vo)}>
            <PackageCheck className="w-3.5 h-3.5 mr-1" /> Mark ready
          </Button>
        );
      default:
        return null;
    }
  };

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-primary-600" /> Orders
          </h1>
          <p className="text-gray-500 mt-1">
            Review incoming orders, accept or reject them, and keep customers posted.
          </p>
        </div>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.key || 'all'}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              tab === t.key
                ? 'bg-primary-600 text-white'
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner text="Loading orders..." />
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary-50 flex items-center justify-center mb-3">
            <ClipboardList className="w-7 h-7 text-primary-600" />
          </div>
          <h3 className="font-semibold text-gray-900">No orders here</h3>
          <p className="text-gray-500 mt-1 text-sm">
            Orders customers place for your products will appear here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((vo) => {
            const meta = STATUS_META[vo.status] || STATUS_META.pending;
            const order = vo.order || {};
            return (
              <div
                key={vo._id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5"
              >
                {/* Top row: order number, status, dates */}
                <div className="flex flex-wrap items-center gap-3 justify-between border-b border-gray-100 pb-3 mb-3">
                  <div>
                    <p className="font-semibold text-gray-900">
                      Order #{order.orderNumber || vo._id.slice(-6).toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Placed {new Date(vo.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant={meta.badge} dot>{meta.label}</Badge>
                </div>

                {/* Customer + delivery */}
                <div className="grid sm:grid-cols-2 gap-3 mb-4 text-sm">
                  <div className="flex items-center gap-2 text-gray-600">
                    <MapPin className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>
                      {order.deliveryAddress?.street}, {order.deliveryAddress?.city}
                      {order.deliveryAddress?.province ? `, ${order.deliveryAddress.province}` : ''}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-gray-600">
                    <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>
                      {order.customer?.name} — {order.deliveryAddress?.phone || order.customer?.phone || '—'}
                    </span>
                  </div>
                </div>

                {vo.rejectionReason && (
                  <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">
                    Reason: {vo.rejectionReason}
                  </p>
                )}

                {/* Items */}
                <div className="space-y-2 mb-4">
                  {vo.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-lg bg-gray-100 flex items-center justify-center">
                          <ImageIcon className="w-4 h-4 text-gray-400" />
                        </div>
                      )}
                      <span className="text-sm text-gray-700 flex-1">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="text-sm text-gray-900 font-medium">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Totals + actions */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-3">
                  <div className="text-sm">
                    <p className="text-gray-600">
                      Vendor total: <strong className="text-gray-900">{formatPrice(vo.vendorTotal)}</strong>
                    </p>
                    <p className="text-gray-500 text-xs mt-0.5 flex items-center gap-1">
                      <Truck className="w-3 h-3" /> You earn {formatPrice(vo.vendorEarnings)}{' '}
                      (after {formatPrice(vo.commission)} commission)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {order._id && order.customer?._id && (
                      <Link
                        to={`/vendor/messages?order=${order._id}&with=${order.customer._id}&name=${encodeURIComponent(
                          order.customer.name || 'Customer'
                        )}`}
                        className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-primary-600 hover:text-primary-700 hover:bg-primary-50 rounded-lg transition-colors"
                      >
                        <MessageSquare className="w-3.5 h-3.5" /> Chat
                      </Link>
                    )}
                    {actionsFor(vo)}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default VendorOrdersPage;
