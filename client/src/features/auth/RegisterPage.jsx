import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { ShoppingBag, Store, Bike } from 'lucide-react';
import { register, clearError } from './authSlice';
import Button from '../../components/common/Button';
import Input from '../../components/common/Input';
import Reveal from '../../components/common/Reveal';

const ROLES = [
  {
    value: 'customer',
    label: 'Customer',
    description: 'Browse and buy from local home businesses',
    icon: ShoppingBag,
    gradient: 'from-primary-100 to-primary-200',
    iconColor: 'text-primary-600',
  },
  {
    value: 'vendor',
    label: 'Vendor',
    description: 'Sell your homemade products',
    icon: Store,
    gradient: 'from-secondary-100 to-secondary-200',
    iconColor: 'text-secondary-600',
  },
  {
    value: 'rider',
    label: 'Rider',
    description: 'Deliver orders and earn money',
    icon: Bike,
    gradient: 'from-amber-100 to-amber-200',
    iconColor: 'text-amber-600',
  },
];

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'customer',
  });
  const [step, setStep] = useState('role'); // 'role' | 'form'
  const [formError, setFormError] = useState('');

  const dispatch = useDispatch();
  const navigate = useNavigate();

  const { loading, error, isAuthenticated, user } = useSelector(
    (state) => state.auth
  );

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated) {
      navigate(
        user?.role === 'vendor'
          ? '/vendor/setup'
          : user?.role === 'rider'
          ? '/rider/setup'
          : '/',
        { replace: true }
      );
    }
  }, [isAuthenticated, user, navigate]);

  // Show error toast
  useEffect(() => {
    if (error) {
      toast.error(error);
      dispatch(clearError());
    }
  }, [error, dispatch]);

  const handleChange = (e) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setFormError('');
  };

  const selectRole = (role) => {
    setFormData((prev) => ({ ...prev, role }));
    setStep('form');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (formData.password !== formData.confirmPassword) {
      setFormError('Passwords do not match');
      return;
    }

    const result = await dispatch(
      register({
        name: formData.name,
        email: formData.email,
        password: formData.password,
        role: formData.role,
      })
    );

    if (register.fulfilled.match(result)) {
      toast.success('Account created successfully!');
    }
  };

  // ── Role selection step ──────────────────────────────────────────
  if (step === 'role') {
    return (
      <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-2xl">
          <div className="text-center mb-8 animate-fade-up">
            <h1 className="text-2xl font-bold text-gray-900">
              Join Hunar.pk
            </h1>
            <p className="text-gray-500 mt-2">
              Choose how you want to use Hunar.pk
            </p>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            {ROLES.map((role, i) => (
              <Reveal key={role.value} delay={i * 80} className="h-full">
                <button
                  onClick={() => selectRole(role.value)}
                  className="w-full bg-white rounded-2xl p-6 shadow-sm border-2 border-transparent hover:border-primary-500 hover:shadow-md hover:-translate-y-1 active:scale-[0.97] transition-all text-center group"
                >
                  <div className={`inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br ${role.gradient} mb-3`}>
                    <role.icon className={`w-7 h-7 ${role.iconColor}`} />
                  </div>
                  <h3 className="font-semibold text-gray-900 group-hover:text-primary-600">
                    {role.label}
                  </h3>
                  <p className="text-sm text-gray-500 mt-2">
                    {role.description}
                  </p>
                </button>
              </Reveal>
            ))}
          </div>

          <p className="text-center mt-6 text-sm text-gray-500">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-primary-600 hover:text-primary-700 font-medium"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    );
  }

  // ── Registration form step ───────────────────────────────────────
  const selectedRole = ROLES.find((r) => r.value === formData.role);

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4 py-8">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-lg p-8 animate-fade-up">
          {/* Back button */}
          <button
            onClick={() => setStep('role')}
            className="text-sm text-gray-500 hover:text-gray-700 mb-4 flex items-center gap-1 transition-colors"
          >
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M15 19l-7-7 7-7"
              />
            </svg>
            Back to role selection
          </button>

          {/* Header */}
          <div className="text-center mb-6">
            <div className={`inline-flex items-center justify-center w-14 h-14 rounded-xl bg-gradient-to-br ${selectedRole?.gradient} mb-2`}>
              {selectedRole?.icon && <selectedRole.icon className={`w-7 h-7 ${selectedRole?.iconColor}`} />}
            </div>
            <h1 className="text-2xl font-bold text-gray-900">
              Create account
            </h1>
            <p className="text-gray-500 mt-1">
              as {selectedRole?.label}
            </p>
          </div>

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              label="Full Name"
              type="text"
              name="name"
              value={formData.name}
              onChange={handleChange}
              placeholder="John Doe"
              required
            />

            <Input
              label="Email"
              type="email"
              name="email"
              value={formData.email}
              onChange={handleChange}
              placeholder="you@example.com"
              required
            />

            <Input
              label="Password"
              type="password"
              name="password"
              value={formData.password}
              onChange={handleChange}
              placeholder="Min. 8 characters"
              required
            />
            <p className="text-xs text-gray-500 -mt-2">
              At least 8 characters, with an uppercase letter, a lowercase letter, and a number.
            </p>

            <Input
              label="Confirm Password"
              type="password"
              name="confirmPassword"
              value={formData.confirmPassword}
              onChange={handleChange}
              placeholder="Repeat your password"
              error={formError}
              required
            />

            <Button type="submit" fullWidth loading={loading}>
              Create account
            </Button>
          </form>

          {/* Footer */}
          <p className="text-center mt-6 text-sm text-gray-500">
            Already have an account?{' '}
            <Link
              to="/login"
              className="text-primary-600 hover:text-primary-700 font-medium"
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};

export default RegisterPage;
