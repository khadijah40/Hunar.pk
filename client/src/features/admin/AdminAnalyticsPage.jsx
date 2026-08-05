import { useState, useEffect } from 'react';
import {
  Users,
  Store,
  Bike,
  Package,
  ShoppingCart,
  Wallet,
  Clock,
  Star,
  TrendingUp,
  ReceiptText,
  UserCheck,
  BarChart3,
} from 'lucide-react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Reveal from '../../components/common/Reveal';
import useCountUp from '../../hooks/useCountUp';
import { getAnalyticsApi } from '../../api/adminApi';
import { chart } from '../../theme/palette';

// Chart colors — single-sourced from src/theme/palette.js (same file that
// feeds tailwind.config.js), so the charts always follow the brand theme.
const PRIMARY = chart.primary;
const PRIMARY_DARK = chart.primaryDark;
const SLATE = chart.slate;

const STATUS_META = Object.fromEntries(
  Object.entries(chart.status).map(([key, s]) => [key, { label: s.label, color: s.color }])
);

const STATUS_BADGE = Object.fromEntries(
  Object.entries(chart.status).map(([key, s]) => [key, s.badge])
);

const fmtRs = (n) => 'Rs. ' + (n || 0).toLocaleString();

// Animated KPI value — counts up from 0 to the real number on mount.
const CountUpValue = ({ value, money }) => {
  const count = useCountUp(value || 0, { duration: 700 });
  return money ? fmtRs(count) : count.toLocaleString();
};

const formatDate = (d) =>
  d
    ? new Date(d).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

const shortDate = (iso) => {
  const d = new Date(iso + 'T00:00:00Z');
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

// Build a continuous 30-day series, filling days with no orders as zeros.
const buildSeries = (rows) => {
  const map = new Map((rows || []).map((r) => [r.date, r]));
  const today = new Date();
  const out = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date(
      Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate() - i)
    );
    const key = d.toISOString().slice(0, 10);
    const row = map.get(key);
    out.push({ date: key, count: row?.count || 0, revenue: row?.revenue || 0 });
  }
  return out;
};

const ChartTooltip = ({ active, payload, label }) => {
  if (!active || !payload || !payload.length) return null;
  return (
    <div className="bg-white border border-gray-200 rounded-lg shadow-md px-3 py-2 text-sm">
      <p className="font-semibold text-gray-900 mb-1">{label}</p>
      {payload.map((entry) => (
        <p key={entry.dataKey} className="text-gray-600">
          {entry.dataKey === 'count'
            ? `Orders: ${entry.value}`
            : `Revenue: ${fmtRs(entry.value)}`}
        </p>
      ))}
    </div>
  );
};

const KPI_CARDS = [
  { key: 'customers', label: 'Customers', icon: Users, iconClass: 'bg-primary-50 text-primary-600' },
  { key: 'approvedVendors', label: 'Approved vendors', icon: Store, iconClass: 'bg-primary-50 text-primary-600' },
  { key: 'approvedRiders', label: 'Approved riders', icon: Bike, iconClass: 'bg-primary-50 text-primary-600' },
  { key: 'products', label: 'Products', icon: Package, iconClass: 'bg-primary-50 text-primary-600' },
  { key: 'orders', label: 'Total orders', icon: ShoppingCart, iconClass: 'bg-primary-50 text-primary-600' },
  { key: 'revenueCollected', label: 'Revenue collected', icon: Wallet, iconClass: 'bg-green-50 text-green-600', money: true },
  { key: 'pendingVendors', label: 'Pending vendors', icon: UserCheck, iconClass: 'bg-amber-50 text-amber-600' },
  { key: 'pendingRiders', label: 'Pending riders', icon: Clock, iconClass: 'bg-amber-50 text-amber-600' },
];

const AdminAnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let cancelled = false;
    getAnalyticsApi()
      .then((res) => {
        if (!cancelled) setData(res);
      })
      .catch((e) => {
        if (!cancelled) setError(e.response?.data?.message || 'Could not load analytics.');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto">
        <LoadingSpinner text="Crunching the numbers..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto">
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      </div>
    );
  }

  const totals = data.totals;
  const series = buildSeries(data.ordersLast30Days);
  const hasOrders = totals.orders > 0;

  const kpiValues = {
    customers: totals.customers,
    approvedVendors: totals.vendors.approved,
    approvedRiders: totals.riders.approved,
    products: totals.products,
    orders: totals.orders,
    revenueCollected: totals.revenueCollected,
    pendingVendors: totals.vendors.pending,
    pendingRiders: totals.riders.pending,
  };

  const pieData = Object.entries(totals.ordersByStatus || {})
    .filter(([, n]) => n > 0)
    .map(([status, count]) => ({
      name: STATUS_META[status]?.label || status,
      value: count,
      color: STATUS_META[status]?.color || SLATE,
      status,
    }));

  return (
    <div className="max-w-7xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <BarChart3 className="w-6 h-6 text-primary-600" /> Analytics
        </h1>
        <p className="text-gray-500 mt-1">A live look at your marketplace — all numbers from real orders.</p>
      </div>

      {/* KPI cards */}
      <Reveal className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 mb-8">
        {KPI_CARDS.map((card) => {
          const Icon = card.icon;
          const value = kpiValues[card.key];
          return (
            <div
              key={card.key}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5"
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-3 ${card.iconClass}`}>
                <Icon className="w-5 h-5" />
              </div>
              <p className="text-2xl font-bold text-gray-900 leading-tight">
                <CountUpValue value={value} money={card.money} />
              </p>
              <p className="text-sm text-gray-500 mt-1">{card.label}</p>
            </div>
          );
        })}
      </Reveal>

      {!hasOrders ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">
          No orders yet. Once customers place orders, your charts and revenue will show up here.
        </div>
      ) : (
        <>
          {/* 30-day chart */}
          <Reveal className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="w-5 h-5 text-primary-600" />
              <h2 className="font-semibold text-gray-900">Orders & revenue — last 30 days</h2>
            </div>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={series} margin={{ top: 5, right: 5, bottom: 0, left: -15 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={chart.grid} />
                  <XAxis
                    dataKey="date"
                    tickFormatter={shortDate}
                    tick={{ fontSize: 12, fill: chart.tick }}
                    minTickGap={28}
                  />
                  <YAxis
                    yAxisId="orders"
                    allowDecimals={false}
                    tick={{ fontSize: 12, fill: chart.tick }}
                  />
                  <YAxis
                    yAxisId="revenue"
                    orientation="right"
                    tickFormatter={(v) => (v >= 1000 ? `${(v / 1000).toFixed(0)}k` : v)}
                    tick={{ fontSize: 12, fill: chart.tick }}
                  />
                  <Tooltip content={<ChartTooltip />} />
                  <Bar yAxisId="orders" dataKey="count" name="Orders" fill={PRIMARY} radius={[4, 4, 0, 0]} maxBarSize={18} />
                  <Line yAxisId="revenue" dataKey="revenue" name="Revenue" stroke={PRIMARY_DARK} strokeWidth={2} dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
            <p className="text-xs text-gray-400 mt-2">Bars = orders placed. Line = order value (Rs.), excluding cancelled orders.</p>
          </Reveal>

          <div className="grid lg:grid-cols-2 gap-6 mb-6">
            {/* Orders by status */}
            <Reveal className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-semibold text-gray-900 mb-4">Orders by status</h2>
              {pieData.length === 0 ? (
                <p className="text-sm text-gray-500">No orders yet.</p>
              ) : (
                <div className="flex flex-wrap items-center gap-6">
                  <div className="w-44 h-44 shrink-0">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={pieData}
                          dataKey="value"
                          nameKey="name"
                          innerRadius={50}
                          outerRadius={80}
                          paddingAngle={2}
                        >
                          {pieData.map((entry) => (
                            <Cell key={entry.status} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(v) => `${v} order${v === 1 ? '' : 's'}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                  <ul className="space-y-2 text-sm flex-1 min-w-[160px]">
                    {pieData.map((entry) => (
                      <li key={entry.status} className="flex items-center justify-between gap-3">
                        <span className="flex items-center gap-2 text-gray-600">
                          <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                          {entry.name}
                        </span>
                        <span className="font-semibold text-gray-900">{entry.value}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </Reveal>

            {/* Top vendors */}
            <Reveal className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
              <h2 className="font-semibold text-gray-900 mb-4">Top vendors</h2>
              {data.topVendors.length === 0 ? (
                <p className="text-sm text-gray-500">No approved vendors yet.</p>
              ) : (
                <ol className="space-y-3">
                  {data.topVendors.map((v, i) => (
                    <li key={v._id} className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-6 h-6 shrink-0 rounded-full bg-primary-100 text-primary-700 text-xs font-bold flex items-center justify-center">
                          {i + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="font-medium text-gray-900 truncate">{v.businessName}</p>
                          <p className="text-xs text-gray-500">
                            {v.city || '—'}
                            {v.rating > 0 ? ` · ${v.rating.toFixed(1)}` : ''}
                            {v.rating > 0 ? <Star className="inline w-3 h-3 text-amber-400 ml-0.5 -mt-0.5" /> : null}
                          </p>
                        </div>
                      </div>
                      <span className="text-sm font-semibold text-gray-900 shrink-0">
                        {v.totalOrders} order{v.totalOrders === 1 ? '' : 's'}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </Reveal>
          </div>

          {/* Recent orders */}
          <Reveal className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5">
            <div className="flex items-center gap-2 mb-4">
              <ReceiptText className="w-5 h-5 text-primary-600" />
              <h2 className="font-semibold text-gray-900">Recent orders</h2>
            </div>
            {data.recentOrders.length === 0 ? (
              <p className="text-sm text-gray-500">No orders yet.</p>
            ) : (
              <div className="divide-y divide-gray-100">
                {data.recentOrders.map((o) => (
                  <div key={o._id} className="py-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-medium text-gray-900 truncate">
                        {o.orderNumber || 'Order'} · {o.customer?.name || 'Customer'}
                      </p>
                      <p className="text-xs text-gray-500">{formatDate(o.createdAt)}</p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-gray-900">{fmtRs(o.grandTotal)}</span>
                      <span
                        className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                          STATUS_BADGE[o.status] || 'bg-gray-100 text-gray-600'
                        }`}
                      >
                        {o.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Reveal>
        </>
      )}
    </div>
  );
};

export default AdminAnalyticsPage;
