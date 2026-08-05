import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Store, UploadCloud, ShieldCheck } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  getMyVendorProfileApi,
  createVendorProfileApi,
  updateVendorProfileApi,
  uploadVendorDocumentsApi,
} from '../../api/vendorApi';
import { getCategoriesApi } from '../../api/categoryApi';

// Max verification documents a vendor may upload (must match the backend
// limit in routes/vendorMeRoutes.js: upload.array('documents', 2)).
const MAX_DOCS = 2;

const emptyForm = {
  businessName: '',
  businessCategory: '',
  description: '',
  city: '',
  phone: '',
  deliveryFee: '',
  minOrder: '',
};

const VendorSetupPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [categories, setCategories] = useState([]);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [docFiles, setDocFiles] = useState(null);

  // Cap document selection at MAX_DOCS — the backend rejects more anyway.
  const handleDocFiles = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length > MAX_DOCS) {
      toast.error(`Please select up to ${MAX_DOCS} verification documents.`);
      setDocFiles(files.slice(0, MAX_DOCS));
      e.target.value = '';
    } else {
      setDocFiles(files.length ? files : null);
    }
  };

  useEffect(() => {
    let cancelled = false;
    (async () => {
      let cats = [];
      try {
        cats = (await getCategoriesApi()) || [];
        if (!cancelled) setCategories(cats);
      } catch {
        /* categories are optional here — leave empty */
      }

      try {
        const { profile: p } = await getMyVendorProfileApi();
        if (!cancelled && p) {
          setProfile(p);
          setForm({
            businessName: p.businessName || '',
            businessCategory: p.businessCategory || '',
            description: p.description || '',
            city: p.city || '',
            phone: p.phone || '',
            deliveryFee: p.deliveryFee ?? '',
            minOrder: p.minOrder ?? '',
          });
        }
      } catch {
        toast.error('Could not load your business profile.');
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        businessName: form.businessName,
        businessCategory: form.businessCategory,
        description: form.description,
        city: form.city,
        phone: form.phone,
        deliveryFee: form.deliveryFee ? Number(form.deliveryFee) : undefined,
        minOrder: form.minOrder ? Number(form.minOrder) : undefined,
      };

      if (profile) {
        const updated = await updateVendorProfileApi(payload);
        setProfile(updated);
        toast.success(
          updated.approvalStatus === 'pending'
            ? 'Changes saved — your application was re-submitted for review.'
            : 'Business details updated.'
        );
      } else {
        const created = await createVendorProfileApi(payload);
        setProfile(created);
        toast.success('Business profile submitted for review.');
      }

      if (docFiles) {
        setUploading(true);
        try {
          const res = await uploadVendorDocumentsApi(docFiles);
          setProfile(res.profile);
          setDocFiles(null);
          toast.success(`Uploaded ${res.uploaded.length} verification document(s).`);
        } catch (uploadErr) {
          toast.error(uploadErr.response?.data?.message || 'Document upload failed.');
        } finally {
          setUploading(false);
        }
      }

      navigate('/vendor/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save your business profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen text="Loading your vendor profile..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Set up your business</h1>
        <p className="text-gray-500 mt-1">
          Tell buyers about your home business. Once submitted, it goes to admin review.
        </p>
      </div>

      {profile?.approvalStatus === 'approved' && (
        <div className="mb-6 flex items-start gap-3 bg-green-50 border border-green-200 rounded-xl p-4">
          <ShieldCheck className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />
          <p className="text-sm text-green-800">
            Your business is <strong>approved</strong>. Changes here save directly without a re-review.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Store className="w-5 h-5 text-primary-600" /> Business details
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Business name"
              name="businessName"
              value={form.businessName}
              onChange={handleChange}
              placeholder="e.g. Fatima's Home Bakes"
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Business category <span className="text-red-500 ml-0.5">*</span>
              </label>
              <select
                name="businessCategory"
                value={form.businessCategory}
                onChange={handleChange}
                required
                className="input-field"
              >
                <option value="">Select a category</option>
                {!categories.some((c) => c.name === form.businessCategory) &&
                  form.businessCategory && (
                    <option value={form.businessCategory}>{form.businessCategory}</option>
                  )}
                {categories.map((c) => (
                  <option key={c._id} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="City"
              name="city"
              value={form.city}
              onChange={handleChange}
              placeholder="e.g. Lahore"
            />
            <Input
              label="Phone"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="03XX-XXXXXXX"
            />
            <Input
              label="Delivery fee (Rs)"
              name="deliveryFee"
              type="number"
              min="0"
              value={form.deliveryFee}
              onChange={handleChange}
              placeholder="0"
            />
            <Input
              label="Minimum order (Rs)"
              name="minOrder"
              type="number"
              min="0"
              value={form.minOrder}
              onChange={handleChange}
              placeholder="0"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">
              Description
            </label>
            <textarea
              name="description"
              value={form.description}
              onChange={handleChange}
              rows={3}
              maxLength={1000}
              placeholder="What do you sell? What makes it special?"
              className="input-field resize-none"
            />
          </div>
        </div>

        {/* Verification documents */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Verification documents</h2>
          <p className="text-sm text-gray-500">
            Upload up to 2 images or PDFs (e.g. CNIC, business proof). These help admin verify your
            business — and stay private.
          </p>
          <input
            type="file"
            name="documents"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
            onChange={handleDocFiles}
            className="block w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-primary-50 file:text-primary-700 file:text-sm file:font-medium hover:file:bg-primary-100 cursor-pointer"
          />
          {profile?.documents?.length > 0 && (
            <p className="text-sm text-gray-500">
              {profile.documents.length} document(s) already on file.
            </p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <Button type="submit" fullWidth loading={saving || uploading}>
            {uploading
              ? 'Uploading documents...'
              : profile
              ? 'Save changes'
              : 'Submit for review'}
          </Button>
        </div>

        <p className="text-sm text-center text-gray-500">
          <Link to="/vendor/dashboard" className="text-primary-600 hover:text-primary-700">
            Back to my dashboard
          </Link>
        </p>
      </form>
    </div>
  );
};

export default VendorSetupPage;
