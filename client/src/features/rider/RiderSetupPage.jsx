import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Bike, UploadCloud, ShieldCheck } from 'lucide-react';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import {
  getMyRiderProfileApi,
  createRiderProfileApi,
  updateRiderProfileApi,
  uploadRiderDocumentsApi,
} from '../../api/riderApi';

const VEHICLES = [
  { value: 'bike', label: 'Bike / Motorcycle' },
  { value: 'car', label: 'Car' },
  { value: 'van', label: 'Van' },
];

const emptyForm = {
  phone: '',
  vehicleType: '',
  licenseNumber: '',
  vehicleNumber: '',
};

const RiderSetupPage = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profile, setProfile] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [docFiles, setDocFiles] = useState(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { profile: p } = await getMyRiderProfileApi();
        if (!cancelled && p) {
          setProfile(p);
          setForm({
            phone: p.phone || '',
            vehicleType: p.vehicleType || '',
            licenseNumber: p.licenseNumber || '',
            vehicleNumber: p.vehicleNumber || '',
          });
        }
      } catch {
        toast.error('Could not load your rider profile.');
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
        phone: form.phone,
        vehicleType: form.vehicleType,
        licenseNumber: form.licenseNumber,
        vehicleNumber: form.vehicleNumber,
      };

      if (profile) {
        const updated = await updateRiderProfileApi(payload);
        setProfile(updated);
        toast.success(
          updated.approvalStatus === 'pending'
            ? 'Changes saved — your application was re-submitted for review.'
            : 'Rider details updated.'
        );
      } else {
        const created = await createRiderProfileApi(payload);
        setProfile(created);
        toast.success('Rider profile submitted for review.');
      }

      if (docFiles) {
        setUploading(true);
        try {
          const res = await uploadRiderDocumentsApi(docFiles);
          setProfile(res.profile);
          setDocFiles(null);
          toast.success(`Uploaded ${res.uploaded.length} verification document(s).`);
        } catch (uploadErr) {
          toast.error(uploadErr.response?.data?.message || 'Document upload failed.');
        } finally {
          setUploading(false);
        }
      }

      navigate('/rider/dashboard', { replace: true });
    } catch (err) {
      toast.error(err.response?.data?.message || 'Could not save your rider profile.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner fullScreen text="Loading your rider profile..." />;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Set up your rider profile</h1>
        <p className="text-gray-500 mt-1">
          Tell us how you deliver. Once submitted, it goes to admin review.
        </p>
      </div>

      {profile?.approvalStatus === 'approved' && (
        <div className="mb-6 flex items-start gap-3 bg-green-50 border border-green-200 rounded-xl p-4">
          <ShieldCheck className="w-5 h-5 text-green-600 mt-0.5 shrink-0" />
          <p className="text-sm text-green-800">
            Your rider account is <strong>approved</strong>. Changes here save directly without a re-review.
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
            <Bike className="w-5 h-5 text-amber-600" /> Delivery details
          </h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <Input
              label="Phone number"
              name="phone"
              value={form.phone}
              onChange={handleChange}
              placeholder="03XX-XXXXXXX"
              required
            />

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Vehicle type <span className="text-red-500 ml-0.5">*</span>
              </label>
              <select
                name="vehicleType"
                value={form.vehicleType}
                onChange={handleChange}
                required
                className="input-field"
              >
                <option value="">Select a vehicle</option>
                {VEHICLES.map((v) => (
                  <option key={v.value} value={v.value}>
                    {v.label}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="License number"
              name="licenseNumber"
              value={form.licenseNumber}
              onChange={handleChange}
              placeholder="e.g. LHR-12-3456789"
            />
            <Input
              label="Vehicle registration number"
              name="vehicleNumber"
              value={form.vehicleNumber}
              onChange={handleChange}
              placeholder="e.g. LEH-1234"
            />
          </div>
        </div>

        {/* Verification documents */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 space-y-4">
          <h2 className="text-lg font-semibold text-gray-900">Verification documents</h2>
          <p className="text-sm text-gray-500">
            Upload up to 5 images or PDFs (e.g. CNIC, driving license). These help admin verify
            you — and stay private.
          </p>
          <input
            type="file"
            name="documents"
            multiple
            accept="image/jpeg,image/png,image/webp,image/gif,application/pdf"
            onChange={(e) => setDocFiles(e.target.files)}
            className="block w-full text-sm text-gray-600 file:mr-3 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-amber-50 file:text-amber-700 file:text-sm file:font-medium hover:file:bg-amber-100 cursor-pointer"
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
          <Link to="/rider/dashboard" className="text-primary-600 hover:text-primary-700">
            Back to my dashboard
          </Link>
        </p>
      </form>
    </div>
  );
};

export default RiderSetupPage;
