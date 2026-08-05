import { useState, useEffect } from 'react';
import { Shield, CheckCircle2, XCircle, Ban } from 'lucide-react';
import Button from '../../components/common/Button';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Reveal from '../../components/common/Reveal';
import {
  getVendorApplicationsApi,
  approveVendorApi,
  rejectVendorApi,
  suspendVendorApi,
  getRiderApplicationsApi,
  approveRiderApi,
  rejectRiderApi,
  suspendRiderApi,
} from '../../api/adminApi';

const API = {
  vendor: {
    get: getVendorApplicationsApi,
    approve: approveVendorApi,
    reject: rejectVendorApi,
    suspend: suspendVendorApi,
    noun: 'vendor',
    title: 'Admin — Vendor verification',
    subtitle: 'Approve, reject, or suspend vendor applications.',
    primaryField: 'businessName',
    detail: (v) => `${v.businessCategory} · ${v.city || 'City not set'}`,
  },
  rider: {
    get: getRiderApplicationsApi,
    approve: approveRiderApi,
    reject: rejectRiderApi,
    suspend: suspendRiderApi,
    noun: 'rider',
    title: 'Admin — Rider verification',
    subtitle: 'Approve, reject, or suspend rider applications.',
    primaryField: '',
    detail: (v) =>
      `Vehicle: ${v.vehicleType || '—'}${
        v.licenseNumber ? ` · License: ${v.licenseNumber}` : ''
      }`,
  },
};

const LIST_TYPES = [
  { key: 'vendor', label: 'Vendors' },
  { key: 'rider', label: 'Riders' },
];

const TABS = [
  { key: 'pending', label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'suspended', label: 'Suspended' },
  { key: 'all', label: 'All' },
];

const STATUS_BADGE = {
  pending: 'bg-amber-100 text-amber-800',
  approved: 'bg-green-100 text-green-800',
  rejected: 'bg-red-100 text-red-800',
  suspended: 'bg-gray-200 text-gray-700',
};

const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const AdminDashboardPage = () => {
  const [type, setType] = useState('vendor');
  const [tab, setTab] = useState('pending');
  const [vendors, setVendors] = useState([]);
  const [counts, setCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionId, setActionId] = useState(null);
  const [rejectFor, setRejectFor] = useState(null);
  const [rejectReason, setRejectReason] = useState('');

  const api = API[type];

  const load = async (status, t = type) => {
    setLoading(true);
    setError('');
    try {
      const data = await API[t].get({ status, limit: 50 });
      setVendors(data[API[t].noun === 'vendor' ? 'vendors' : 'riders']);
      setCounts(data.counts);
    } catch (e) {
      setError(
        e.response?.data?.message || `Could not load ${API[t].noun} applications.`
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(tab, type);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, type]);

  const runAction = async (fn, id, successMsg) => {
    setActionId(id);
    try {
      await fn(id);
      setRejectFor(null);
      setRejectReason('');
      load(tab, type);
    } catch (e) {
      setError(e.response?.data?.message || 'Action failed.');
    } finally {
      setActionId(null);
    }
  };

  const handleApprove = (v) =>
    window.confirm(`Approve this ${api.noun}?`) &&
    runAction(api.approve, v._id, 'Approved');
  const handleSuspend = (v) =>
    window.confirm(`Suspend this ${api.noun}?`) &&
    runAction(api.suspend, v._id, 'Suspended');

  const handleReject = (v) => {
    if (rejectFor !== v._id) {
      setRejectFor(v._id);
      setRejectReason('');
      return;
    }
    if (!rejectReason.trim()) {
      setError('A rejection reason is required.');
      return;
    }
    runAction((id) => api.reject(id, rejectReason), v._id, 'Rejected');
  };

  const primaryLabel = (v) =>
    api.primaryField ? (v[api.primaryField] || 'Unnamed') : (v.user?.name || 'Rider');

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Shield className="w-6 h-6 text-primary-600" /> {api.title}
        </h1>
        <p className="text-gray-500 mt-1">{api.subtitle}</p>

        {/* Vendor / Rider switcher */}
        <div className="inline-flex rounded-lg border border-gray-200 bg-white p-1 mt-4">
          {LIST_TYPES.map((t) => (
            <button
              key={t.key}
              onClick={() => {
                setType(t.key);
                setRejectFor(null);
              }}
              className={`px-4 py-1.5 text-sm font-medium rounded-md transition-colors ${
                type === t.key
                  ? 'bg-primary-500 text-white'
                  : 'text-gray-600 hover:bg-gray-50'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Status tabs */}
      <div className="flex flex-wrap gap-2 mb-6">
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            className={`px-4 py-2 text-sm font-medium rounded-full border transition-colors ${
              tab === t.key
                ? 'bg-primary-500 text-white border-primary-500'
                : 'bg-white text-gray-600 border-gray-200 hover:border-primary-300'
            }`}
          >
            {t.label}
            {counts[t.key] !== undefined && t.key !== 'all' && (
              <span className="ml-1.5 text-xs opacity-80">({counts[t.key]})</span>
            )}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 text-sm rounded-lg px-4 py-3">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSpinner text="Loading applications..." />
      ) : vendors.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-10 text-center text-gray-500">
          No {tab !== 'all' ? tab : ''} {api.noun} applications.
        </div>
      ) : (
        <Reveal className="space-y-4">
          {vendors.map((v) => (
            <div key={v._id} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 card-lift">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="font-semibold text-gray-900">{primaryLabel(v)}</h3>
                    <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${STATUS_BADGE[v.approvalStatus] || 'bg-gray-100 text-gray-600'}`}>
                      {v.approvalStatus}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500 mt-0.5">
                    {v.user?.name} · {v.user?.email}
                  </p>
                  <p className="text-sm text-gray-500">
                    {api.detail(v)} · Applied {formatDate(v.createdAt)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {v.documents?.length || 0} verification document(s)
                    {v.rejectionReason ? ` · Rejected: ${v.rejectionReason}` : ''}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {(v.approvalStatus === 'pending' || v.approvalStatus === 'rejected') && (
                    <Button
                      size="sm"
                      variant="primary"
                      loading={actionId === v._id}
                      onClick={() => handleApprove(v)}
                    >
                      <CheckCircle2 className="w-4 h-4 mr-1" /> Approve
                    </Button>
                  )}
                  {v.approvalStatus === 'pending' && (
                    <Button size="sm" variant="outline" onClick={() => handleReject(v)}>
                      <XCircle className="w-4 h-4 mr-1" /> Reject
                    </Button>
                  )}
                  {v.approvalStatus === 'approved' && (
                    <Button size="sm" variant="danger" onClick={() => handleSuspend(v)}>
                      <Ban className="w-4 h-4 mr-1" /> Suspend
                    </Button>
                  )}
                </div>
              </div>

              {rejectFor === v._id && (
                <div className="mt-4 flex items-start gap-2">
                  <input
                    type="text"
                    value={rejectReason}
                    onChange={(e) => setRejectReason(e.target.value)}
                    placeholder="Reason for rejection (required)"
                    className="input-field flex-1"
                    autoFocus
                  />
                  <Button size="sm" variant="danger" loading={actionId === v._id} onClick={() => handleReject(v)}>
                    Confirm reject
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setRejectFor(null)}>
                    Cancel
                  </Button>
                </div>
              )}
            </div>
          ))}
        </Reveal>
      )}
    </div>
  );
};

export default AdminDashboardPage;
