import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import {
  MapPin,
  Plus,
  Home,
  Briefcase,
  Pencil,
  Trash2,
  CheckCircle,
  X,
} from 'lucide-react';
import {
  getAddressesApi,
  createAddressApi,
  updateAddressApi,
  deleteAddressApi,
} from '../../api/addressApi';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';

const EMPTY_FORM = {
  label: 'Home',
  fullName: '',
  phone: '',
  street: '',
  city: '',
  province: '',
  postalCode: '',
  instructions: '',
  isDefault: false,
};

const labelIcon = (label) => {
  const l = String(label || '').toLowerCase();
  return l.includes('office') ? Briefcase : Home;
};

const AddressBookPage = () => {
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null); // address being edited, or 'new'
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(null);

  const load = () => {
    setLoading(true);
    getAddressesApi()
      .then(setAddresses)
      .catch(() => toast.error('Could not load your addresses.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const startNew = () => {
    setForm(EMPTY_FORM);
    setEditing('new');
  };

  const startEdit = (addr) => {
    setForm({
      label: addr.label,
      fullName: addr.fullName,
      phone: addr.phone,
      street: addr.street,
      city: addr.city,
      province: addr.province || '',
      postalCode: addr.postalCode || '',
      instructions: addr.instructions || '',
      isDefault: addr.isDefault,
    });
    setEditing(addr._id);
  };

  const cancelEdit = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
  };

  const handleField = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = async () => {
    if (!form.fullName.trim() || !form.phone.trim() || !form.street.trim() || !form.city.trim()) {
      toast.error('Full name, phone, street, and city are required');
      return;
    }
    setSaving(true);
    try {
      if (editing === 'new') {
        await createAddressApi(form);
        toast.success('Address saved');
      } else {
        await updateAddressApi(editing, form);
        toast.success('Address updated');
      }
      cancelEdit();
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save address');
    } finally {
      setSaving(false);
    }
  };

  const handleSetDefault = async (addr) => {
    if (addr.isDefault) return;
    try {
      await updateAddressApi(addr._id, { isDefault: true });
      toast.success('Default address updated');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not update address');
    }
  };

  const handleDelete = async (addr) => {
    if (!window.confirm('Delete this address?')) return;
    setDeleting(addr._id);
    try {
      await deleteAddressApi(addr._id);
      toast.success('Address deleted');
      load();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not delete address');
    } finally {
      setDeleting(null);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50/60">
      {/* Header */}
      <div className="bg-white border-b border-gray-100">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="font-heading text-2xl sm:text-3xl font-bold text-gray-900 flex items-center gap-2">
                <MapPin className="w-7 h-7 text-primary-600" /> My Addresses
              </h1>
              <p className="text-gray-500 mt-1">
                Save delivery addresses to use them at checkout.
              </p>
            </div>
            {!editing && (
              <Button onClick={startNew}>
                <Plus size={16} className="mr-1" /> Add Address
              </Button>
            )}
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {loading ? (
          <LoadingSpinner text="Loading your addresses..." />
        ) : editing ? (
          /* ── Address form ─────────────────────────────────────── */
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-heading text-lg font-bold text-gray-900">
                {editing === 'new' ? 'Add a new address' : 'Edit address'}
              </h2>
              <button
                onClick={cancelEdit}
                className="text-gray-400 hover:text-gray-600"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Label"
                name="label"
                value={form.label}
                onChange={(e) => handleField('label', e.target.value)}
                placeholder="Home / Office"
              />
              <div className="hidden" />

              <div className="sm:col-span-2">
                <Input
                  label="Full Name"
                  name="fullName"
                  value={form.fullName}
                  onChange={(e) => handleField('fullName', e.target.value)}
                  placeholder="John Doe"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="Phone Number"
                  name="phone"
                  value={form.phone}
                  onChange={(e) => handleField('phone', e.target.value)}
                  placeholder="03XX-XXXXXXX"
                  required
                />
              </div>
              <div className="sm:col-span-2">
                <Input
                  label="Street Address"
                  name="street"
                  value={form.street}
                  onChange={(e) => handleField('street', e.target.value)}
                  placeholder="House #, Street, Area"
                  required
                />
              </div>
              <Input
                label="City"
                name="city"
                value={form.city}
                onChange={(e) => handleField('city', e.target.value)}
                placeholder="Lahore"
                required
              />
              <Input
                label="Province"
                name="province"
                value={form.province}
                onChange={(e) => handleField('province', e.target.value)}
                placeholder="Punjab"
              />
              <Input
                label="Postal Code"
                name="postalCode"
                value={form.postalCode}
                onChange={(e) => handleField('postalCode', e.target.value)}
                placeholder="54000"
              />
              <div className="sm:col-span-2">
                <Input
                  label="Delivery Instructions (optional)"
                  name="instructions"
                  value={form.instructions}
                  onChange={(e) => handleField('instructions', e.target.value)}
                  placeholder="Gate code, landmarks, etc."
                />
              </div>
            </div>

            <label className="flex items-center gap-2 mt-4 text-sm text-gray-700">
              <input
                type="checkbox"
                checked={form.isDefault}
                onChange={(e) => handleField('isDefault', e.target.checked)}
                className="w-4 h-4 text-primary-600 focus:ring-primary-500 rounded"
              />
              Set as my default address
            </label>

            <div className="flex gap-3 mt-6">
              <Button loading={saving} onClick={handleSubmit}>
                {editing === 'new' ? 'Save Address' : 'Update Address'}
              </Button>
              <Button variant="ghost" onClick={cancelEdit}>
                Cancel
              </Button>
            </div>
          </div>
        ) : addresses.length === 0 ? (
          /* ── Empty state ──────────────────────────────────────── */
          <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center">
            <div className="w-16 h-16 mx-auto bg-gray-100 rounded-full flex items-center justify-center mb-4">
              <MapPin className="w-7 h-7 text-gray-400" />
            </div>
            <h2 className="font-semibold text-gray-900 mb-2">No saved addresses</h2>
            <p className="text-gray-500 text-sm mb-6">
              Save your address once and pick it at checkout instead of typing it
              every time.
            </p>
            <Button onClick={startNew}>
              <Plus size={16} className="mr-1" /> Add your first address
            </Button>
          </div>
        ) : (
          /* ── Address cards ────────────────────────────────────── */
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {addresses.map((addr) => {
              const Icon = labelIcon(addr.label);
              return (
                <div
                  key={addr._id}
                  className={`bg-white rounded-2xl border shadow-sm p-5 flex flex-col ${
                    addr.isDefault ? 'border-primary-300 ring-1 ring-primary-100' : 'border-gray-100'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="w-9 h-9 rounded-lg bg-primary-50 text-primary-600 flex items-center justify-center shrink-0">
                        <Icon size={18} />
                      </span>
                      <div className="min-w-0">
                        <p className="font-semibold text-gray-900 capitalize truncate">
                          {addr.label || 'Home'}
                        </p>
                        {addr.isDefault && (
                          <span className="flex items-center gap-0.5 text-xs text-green-600">
                            <CheckCircle size={12} /> Default
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        onClick={() => startEdit(addr)}
                        className="p-1.5 text-gray-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors"
                        aria-label="Edit address"
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        onClick={() => handleDelete(addr)}
                        disabled={deleting === addr._id}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                        aria-label="Delete address"
                      >
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-3 text-sm text-gray-600 space-y-0.5">
                    <p className="font-medium text-gray-900">{addr.fullName}</p>
                    <p>{addr.phone}</p>
                    <p>{addr.street}</p>
                    <p>
                      {addr.city}
                      {addr.province && `, ${addr.province}`}
                      {addr.postalCode && ` - ${addr.postalCode}`}
                    </p>
                    {addr.instructions && (
                      <p className="text-gray-400 italic text-xs mt-1">
                        Note: {addr.instructions}
                      </p>
                    )}
                  </div>

                  {!addr.isDefault && (
                    <button
                      onClick={() => handleSetDefault(addr)}
                      className="mt-4 self-start text-sm font-medium text-primary-600 hover:text-primary-700"
                    >
                      Make default
                    </button>
                  )}
                </div>
              );
            })}

            {/* Add-new tile */}
            <button
              onClick={startNew}
              className="rounded-2xl border-2 border-dashed border-gray-200 hover:border-primary-300 hover:bg-primary-50/50 p-5 flex flex-col items-center justify-center text-gray-400 hover:text-primary-600 transition-colors min-h-[120px]"
            >
              <Plus size={24} />
              <span className="text-sm font-medium mt-1">Add address</span>
            </button>
          </div>
        )}

        <p className="text-center mt-8">
          <Link
            to="/checkout"
            className="text-sm text-primary-600 hover:text-primary-700"
          >
            Go back to checkout →
          </Link>
        </p>
      </div>
    </div>
  );
};

export default AddressBookPage;
