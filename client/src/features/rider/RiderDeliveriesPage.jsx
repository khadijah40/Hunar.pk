import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import {
  Package,
  MapPin,
  Phone,
  ArrowRight,
  PackageCheck,
  Bike,
  CheckCircle2,
  Image as ImageIcon,
} from 'lucide-react';
import Button from '../../components/common/Button';
import Badge from '../../components/common/Badge';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  getAvailableDeliveriesApi,
  getMyDeliveriesApi,
  claimDeliveryApi,
  markPickedUpDeliveryApi,
  markDeliveredDeliveryApi,
} from '../../api/riderApi';

const formatPrice = (n) => (n == null ? '—' : `Rs. ${Number(n).toLocaleString()}`);

const STATUS_META = {
  pending: { label: 'Available', badge: 'warning' },
  assigned: { label: 'Assigned to you', badge: 'info' },
  picked_up: { label: 'Picked up', badge: 'primary' },
  in_transit: { label: 'In transit', badge: 'info' },
  delivered: { label: 'Delivered', badge: 'success' },
};

const TABS = [
  { key: 'available', label: 'Available' },
  { key: 'mine', label: 'My deliveries' },
];

const RiderDeliveriesPage = () => {
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [tab, setTab] = useState('available');
  const [busyId, setBusyId] = useState(null);

  const load = async (which = tab) => {
    setLoading(true);
    setError('');
    try {
      const data =
        which === 'available'
          ? await getAvailableDeliveriesApi({ limit: 100 })
          : await getMyDeliveriesApi({ limit: 100 });
      setDeliveries(data.deliveries);
    } catch (e) {
      setError(e.response?.data?.message || 'Could not load deliveries.');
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

  const handleClaim = (d) => run(claimDeliveryApi, 'Delivery claimed', d._id);
  const handlePickedUp = (d) => run(markPickedUpDeliveryApi, 'Marked as picked up', d._id);
  const handleDelivered = (d) => run(markDeliveredDeliveryApi, 'Delivery completed', d._id);

  const actionsFor = (d) => {
    if (busyId === d._id) return <LoadingSpinner size="sm" />;
    switch (d.status) {
      case 'pending':
        return (
          <Button size="sm" onClick={() => handleClaim(d)}>
            <PackageCheck className="w-3.5 h-3.5 mr-1" /> Claim delivery
          </Button>
        );
      case 'assigned':
        return (
          <Button size="sm" onClick={() => handlePickedUp(d)}>
            <Bike className="w-3.5 h-3.5 mr-1" /> Picked up
          </Button>
        );
      case 'picked_up':
        return (
          <Button size="sm" onClick={() => handleDelivered(d)}>
            <CheckCircle2 className="w-3.5 h-3.5 mr-1" /> Delivered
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
            <Package className="w-6 h-6 text-amber-600" /> Deliveries
          </h1>
          <p className="text-gray-500 mt-1">
            Claim ready orders, pick them up from the vendor, and complete the delivery.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              tab === t.key
                ? 'bg-amber-600 text-white'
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
        <LoadingSpinner text="Loading deliveries..." />
      ) : deliveries.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-amber-50 flex items-center justify-center mb-3">
            <Package className="w-7 h-7 text-amber-600" />
          </div>
          <h3 className="font-semibold text-gray-900">
            {tab === 'available' ? 'No deliveries available right now' : 'No deliveries yet'}
          </h3>
          <p className="text-gray-500 mt-1 text-sm">
            {tab === 'available'
              ? 'Orders vendors mark as ready for pickup will appear here.'
              : 'Deliveries you claim will appear here.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {deliveries.map((d) => {
            const meta = STATUS_META[d.status] || STATUS_META.pending;
            const vo = d.vendorOrder || {};
            const order = vo.order || {};
            return (
              <div
                key={d._id}
                className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5"
              >
                {/* Top row */}
                <div className="flex flex-wrap items-center gap-3 justify-between border-b border-gray-100 pb-3 mb-3">
                  <div>
                    <p className="font-semibold text-gray-900">
                      Order #{order.orderNumber || vo._id?.slice(-6).toUpperCase()}
                    </p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      Ready {new Date(d.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <Badge variant={meta.badge} dot>{meta.label}</Badge>
                </div>

                {/* Route: pickup → delivery */}
                <div className="grid sm:grid-cols-[1fr_auto_1fr] gap-3 items-center mb-4 text-sm">
                  <div className="flex items-start gap-2 text-gray-600">
                    <MapPin className="w-4 h-4 text-green-600 mt-0.5 shrink-0" />
                    <span>
                      <span className="text-xs text-gray-400 block">Pickup</span>
                      {d.pickupLocation?.address}, {d.pickupLocation?.city}
                    </span>
                  </div>
                  <ArrowRight className="w-4 h-4 text-gray-300 mx-auto shrink-0" />
                  <div className="flex items-start gap-2 text-gray-600">
                    <MapPin className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                    <span>
                      <span className="text-xs text-gray-400 block">Deliver to</span>
                      {d.deliveryLocation?.address}, {d.deliveryLocation?.city}
                    </span>
                  </div>
                </div>

                {/* Customer contact */}
                {order.customer && (
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                    <Phone className="w-4 h-4 text-gray-400 shrink-0" />
                    <span>
                      {order.customer.name} — {order.deliveryAddress?.phone || order.customer.phone || '—'}
                    </span>
                  </div>
                )}

                {/* Items */}
                <div className="space-y-2 mb-4">
                  {(vo.items || []).map((item, idx) => (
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
                  <p className="text-sm text-gray-600">
                    Your earnings: <strong className="text-gray-900">{formatPrice(d.riderEarnings)}</strong>
                  </p>
                  <div className="flex items-center gap-2">{actionsFor(d)}</div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RiderDeliveriesPage;
