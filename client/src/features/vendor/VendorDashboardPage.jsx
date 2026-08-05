import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Store,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Settings2,
  UploadCloud,
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Reveal from '../../components/common/Reveal';
import { getMyVendorProfileApi } from '../../api/vendorApi';

const STATUS_UI = {
  pending: {
    label: 'Application under review',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    icon: Clock,
    blurb:
      'Admin is reviewing your business details and documents. You’ll be able to add products and manage orders once approved.',
    cta: 'Edit details',
    to: '/vendor/setup',
  },
  approved: {
    label: 'Approved — welcome to Hunar.pk!',
    color: 'bg-green-50 text-green-800 border-green-200',
    dot: 'bg-green-500',
    icon: CheckCircle2,
    blurb:
      'Your business is live on the marketplace. Add products to your catalog and manage availability from the product manager.',
    cta: 'Manage products',
    to: '/vendor/products',
  },
  rejected: {
    label: 'Application not approved',
    color: 'bg-red-50 text-red-800 border-red-200',
    dot: 'bg-red-500',
    icon: XCircle,
    blurb: '',
    cta: 'Edit & resubmit',
    to: '/vendor/setup',
  },
  suspended: {
    label: 'Account suspended',
    color: 'bg-red-50 text-red-800 border-red-200',
    dot: 'bg-red-500',
    icon: Ban,
    blurb: 'Your account is suspended. Contact support to resolve this.',
    cta: null,
    to: null,
  },
};

const VendorDashboardPage = () => {
  const [profile, setProfile] = useState(undefined); // undefined = loading, null = none yet
  const [loadErr, setLoadErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { profile: p } = await getMyVendorProfileApi();
        if (!cancelled) setProfile(p);
      } catch {
        if (!cancelled) setLoadErr('Could not load your vendor status.');
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (loadErr) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16 text-center">
        <p className="text-red-600">{loadErr}</p>
        <Link to="/" className="text-primary-600 mt-2 inline-block">
          Back to home
        </Link>
      </div>
    );
  }

  if (profile === undefined) {
    return <LoadingSpinner fullScreen text="Loading your vendor status..." />;
  }

  // ── No business profile yet → onboarding ──────────────────────────
  if (profile === null) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-700 flex items-center justify-center mb-4">
            <Store className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome to the seller side!</h1>
          <p className="text-gray-500 mt-2 max-w-md mx-auto">
            Set up your business details and upload verification documents to get started. An
            admin will review your application.
          </p>
          <Link to="/vendor/setup" className="mt-6 btn-primary btn-lg">
            <UploadCloud className="w-4 h-4" />
            Complete business profile
          </Link>
        </div>
      </div>
    );
  }

  const status = STATUS_UI[profile.approvalStatus] || STATUS_UI.pending;
  const StatusIcon = status.icon;

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-2xl font-bold text-gray-900">Vendor dashboard</h1>
        <Link
          to="/vendor/setup"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary-600 border border-primary-200 rounded-lg hover:bg-primary-50 transition-colors"
        >
          <Settings2 className="w-4 h-4" />
          Edit details
        </Link>
      </div>

      {/* Status banner */}
      <Reveal className={`flex items-start gap-3 border rounded-2xl p-5 ${status.color}`}>
        <StatusIcon className="w-6 h-6 shrink-0 mt-0.5" />
        <div className="flex-1">
          <h2 className="font-semibold">{status.label}</h2>
          {profile.approvalStatus === 'rejected' && (
            <p className="mt-1 text-sm">
              Reason: <strong>{profile.rejectionReason || 'Not specified by admin.'}</strong>
            </p>
          )}
          <p className="mt-1 text-sm opacity-90">{status.blurb}</p>
          {status.cta && (
            <Link
              to={status.to}
              className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold bg-white/70 border border-current rounded-lg hover:bg-white transition-colors"
            >
              {status.cta}
            </Link>
          )}
        </div>
      </Reveal>

      {/* Business summary */}
      <Reveal delay={100} className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mt-6 card-lift">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">{profile.businessName}</h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Category</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{profile.businessCategory || '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">City</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{profile.city || '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Phone</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{profile.phone || '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Verification documents</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {profile.documents?.length || 0} uploaded
            </dd>
          </div>
        </dl>
      </Reveal>
    </div>
  );
};

export default VendorDashboardPage;
