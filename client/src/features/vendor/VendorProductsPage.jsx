import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  Package,
  Plus,
  Pencil,
  Trash2,
  Image as ImageIcon,
  Eye,
  EyeOff,
} from 'lucide-react';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getMyProductsApi } from '../../api/vendorApi';
import { updateProductApi, deleteProductApi } from '../../api/productApi';

const formatPrice = (n) => (n == null ? '—' : `Rs. ${Number(n).toLocaleString()}`);

const UnitBadge = ({ unit }) =>
  unit && unit !== 'piece' ? (
    <span className="text-xs text-gray-400"> / {unit}</span>
  ) : null;

const VendorProductsPage = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [togglingId, setTogglingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await getMyProductsApi({ limit: 100 });
      setProducts(data.products);
    } catch (e) {
      setError(e.response?.data?.message || 'Could not load your products.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleAvailability = async (p) => {
    setTogglingId(p._id);
    try {
      await updateProductApi(p._id, { isAvailable: !p.isAvailable });
      toast.success(p.isAvailable ? 'Product hidden from storefront' : 'Product is live on storefront');
      setProducts((prev) =>
        prev.map((x) => (x._id === p._id ? { ...x, isAvailable: !p.isAvailable } : x))
      );
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not update availability.');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async (p) => {
    if (!window.confirm(`Delete "${p.name}"? This cannot be undone.`)) return;
    setDeletingId(p._id);
    try {
      await deleteProductApi(p._id);
      toast.success('Product deleted');
      setProducts((prev) => prev.filter((x) => x._id !== p._id));
    } catch (e) {
      toast.error(e.response?.data?.message || 'Could not delete product.');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="max-w-5xl">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Package className="w-6 h-6 text-primary-600" /> My products
          </h1>
          <p className="text-gray-500 mt-1">
            Manage your catalog — pricing, stock, and availability.
          </p>
        </div>
        <Link to="/vendor/products/new" className="btn-primary">
          <Plus className="w-4 h-4" /> Add product
        </Link>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner text="Loading your products..." />
      ) : products.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center">
          <div className="mx-auto w-14 h-14 rounded-2xl bg-primary-50 flex items-center justify-center mb-3">
            <Package className="w-7 h-7 text-primary-600" />
          </div>
          <h3 className="font-semibold text-gray-900">No products yet</h3>
          <p className="text-gray-500 mt-1 text-sm">
            Add your first product to start selling on Hunar.pk.
          </p>
          <Link to="/vendor/products/new" className="mt-4 btn-primary">
            <Plus className="w-4 h-4" /> Add your first product
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {products.map((p) => (
            <div
              key={p._id}
              className="bg-white rounded-2xl shadow-sm border border-gray-100 p-4 flex flex-wrap items-center gap-4"
            >
              {/* Thumbnail */}
              <Link to={`/vendor/products/${p._id}/edit`} className="shrink-0">
                {p.images?.[0] ? (
                  <img
                    src={p.images[0]}
                    alt={p.name}
                    className="w-16 h-16 rounded-xl object-cover"
                  />
                ) : (
                  <div className="w-16 h-16 rounded-xl bg-gray-100 flex items-center justify-center">
                    <ImageIcon className="w-6 h-6 text-gray-400" />
                  </div>
                )}
              </Link>

              {/* Details */}
              <div className="flex-1 min-w-[180px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <Link
                    to={`/vendor/products/${p._id}/edit`}
                    className="font-semibold text-gray-900 hover:text-primary-600"
                  >
                    {p.name}
                  </Link>
                  <span
                    className={`text-xs font-medium px-2 py-0.5 rounded-full ${
                      p.isActive
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {p.isActive ? 'Active' : 'Hidden'}
                  </span>
                  {!p.isAvailable && (
                    <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-amber-100 text-amber-700">
                      Unavailable
                    </span>
                  )}
                </div>
                <p className="text-sm text-gray-500 mt-0.5">
                  {p.category?.name || 'Uncategorized'}
                </p>
                <p className="text-sm text-gray-900 mt-1">
                  <strong>{formatPrice(p.price)}</strong>
                  {p.compareAtPrice && p.compareAtPrice > p.price && (
                    <span className="text-gray-400 line-through ml-2 text-xs">
                      {formatPrice(p.compareAtPrice)}
                    </span>
                  )}
                  <UnitBadge unit={p.unit} />
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {p.stock === -1 ? 'Unlimited stock' : `${p.stock} in stock`}
                </p>
              </div>

              {/* Actions */}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  onClick={() => toggleAvailability(p)}
                  disabled={togglingId === p._id}
                  title={p.isAvailable ? 'Hide from storefront' : 'Make available on storefront'}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-50 ${
                    p.isAvailable
                      ? 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                      : 'bg-green-50 text-green-700 hover:bg-green-100'
                  }`}
                >
                  {p.isAvailable ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {togglingId === p._id ? '...' : p.isAvailable ? 'Hide' : 'Make live'}
                </button>

                <Link
                  to={`/vendor/products/${p._id}/edit`}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold text-gray-600 bg-gray-100 hover:bg-gray-200 transition-colors"
                >
                  <Pencil className="w-3.5 h-3.5" /> Edit
                </Link>

                <Button
                  size="sm"
                  variant="danger"
                  loading={deletingId === p._id}
                  onClick={() => handleDelete(p)}
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default VendorProductsPage;
