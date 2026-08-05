import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bike,
  Clock,
  CheckCircle2,
  XCircle,
  Ban,
  Settings2,
  UploadCloud,
} from 'lucide-react';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import { getMyRiderProfileApi } from '../../api/riderApi';

const STATUS_UI = {
  pending: {
    label: 'Application under review',
    color: 'bg-amber-50 text-amber-800 border-amber-200',
    dot: 'bg-amber-500',
    icon: Clock,
    blurb:
      'Admin is reviewing your delivery details and documents. You’ll be able to accept deliveries once approved.',
    cta: 'Edit details',
    to: '/rider/setup',
  },
  approved: {
    label: 'Approved — welcome to the road!',
    color: 'bg-green-50 text-green-800 border-green-200',
    dot: 'bg-green-500',
    icon: CheckCircle2,
    blurb:
      'You can now accept deliveries from the Deliveries page and earn per order.',
    cta: 'Browse deliveries',
    to: '/rider/deliveries',
  },
  rejected: {
    label: 'Application not approved',
    color: 'bg-red-50 text-red-800 border-red-200',
    dot: 'bg-red-500',
    icon: XCircle,
    blurb: '',
    cta: 'Edit & resubmit',
    to: '/rider/setup',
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

const VEHICLE_LABELS = { bike: 'Bike', car: 'Car', van: 'Van' };

const RiderDashboardPage = () => {
  const [profile, setProfile] = useState(undefined); // undefined = loading, null = none yet
  const [loadErr, setLoadErr] = useState('');

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const { profile: p } = await getMyRiderProfileApi();
        if (!cancelled) setProfile(p);
      } catch {
        if (!cancelled) setLoadErr('Could not load your rider status.');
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
    return <LoadingSpinner fullScreen text="Loading your rider status..." />;
  }

  // ── No rider profile yet → onboarding ────────────────────────────
  if (profile === null) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center">
          <div className="mx-auto w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-500 to-amber-700 flex items-center justify-center mb-4">
            <Bike className="w-8 h-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">Welcome to the rider side!</h1>
          <p className="text-gray-500 mt-2 max-w-md mx-auto">
            Set up your delivery details and upload verification documents to get started. An
            admin will review your application.
          </p>
          <Link
            to="/rider/setup"
            className="mt-6 inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-gradient-to-r from-amber-500 to-amber-700 hover:from-amber-600 hover:to-amber-800 rounded-lg shadow-sm"
          >
            <UploadCloud className="w-4 h-4" />
            Complete rider profile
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
        <h1 className="text-2xl font-bold text-gray-900">Rider dashboard</h1>
        <Link
          to="/rider/setup"
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-primary-600 border border-primary-200 rounded-lg hover:bg-primary-50 transition-colors"
        >
          <Settings2 className="w-4 h-4" />
          Edit details
        </Link>
      </div>

      {/* Status banner */}
      <div className={`flex items-start gap-3 border rounded-2xl p-5 ${status.color}`}>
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
      </div>

      {/* Rider summary */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mt-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Your delivery profile</h3>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt className="text-gray-500">Phone</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{profile.phone || '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Vehicle</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {VEHICLE_LABELS[profile.vehicleType] || profile.vehicleType || '—'}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">License number</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{profile.licenseNumber || '—'}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Deliveries completed</dt>
            <dd className="font-medium text-gray-900 mt-0.5">{profile.totalDeliveries || 0}</dd>
          </div>
          <div>
            <dt className="text-gray-500">Earnings</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              Rs. {(profile.earnings || 0).toLocaleString()}
            </dd>
          </div>
          <div>
            <dt className="text-gray-500">Verification documents</dt>
            <dd className="font-medium text-gray-900 mt-0.5">
              {profile.documents?.length || 0} uploaded
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
};

export default RiderDashboardPage;
