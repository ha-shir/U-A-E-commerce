import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useStore, getSafeRedirectPath } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';

export default function RegisterPage() {
  usePageMeta('Create Account', 'Create your U & A Creations customer account.');
  const { user, authLoading, registerCustomer } = useStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const rawRedirect = searchParams.get('redirect') || '';
  const safeRedirect = getSafeRedirectPath(rawRedirect, '/account');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!authLoading && user) {
      navigate(safeRedirect, { replace: true });
    }
  }, [user, authLoading, navigate, safeRedirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    const phoneDigits = form.phone.replace(/[^0-9]/g, '');
    if (phoneDigits.length < 10 || phoneDigits.length > 15) {
      setError('Please enter a valid phone number (at least 10 digits).');
      return;
    }
    if (form.password.length < 8) {
      setError('Password must be at least 8 characters long.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await registerCustomer({
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
      });
      navigate(safeRedirect, { replace: true });
    } catch (err) {
      setError(err.message || 'Could not create account. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const loginLink = rawRedirect
    ? `/login?redirect=${encodeURIComponent(safeRedirect)}`
    : '/login';

  return (
    <main className="max-w-md mx-auto px-4 py-12 sm:py-16">
      <div className="mb-4">
        <Link
          to="/"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#651728]/30 bg-[#FCFAF7] text-xs uppercase tracking-[0.14em] text-[#651728] font-medium hover:bg-[#651728] hover:text-[#FCFAF7] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5 stroke-[1.75]" />
          <span>Back to Home</span>
        </Link>
      </div>
      <div className="border border-[#282521]/12 bg-[#E4D7C5]/20 p-7 sm:p-10 space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#AD9065]">
            U &amp; A Creations
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl text-[#282521] font-normal">
            Create Account
          </h1>
          <p className="text-xs text-[#282521]/65">
            Register for bespoke fabric sourcing and seamless WhatsApp ordering.
          </p>
        </div>

        {error && (
          <div role="alert" className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
          <div>
            <label
              htmlFor="reg-name"
              className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5"
            >
              Full Name
            </label>
            <input
              id="reg-name"
              type="text"
              required
              autoComplete="name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Your full name"
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm text-[#282521] focus:outline-none focus:border-[#AD9065]"
            />
          </div>

          <div>
            <label
              htmlFor="reg-email"
              className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5"
            >
              Email Address
            </label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@example.com"
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm text-[#282521] focus:outline-none focus:border-[#AD9065]"
            />
          </div>

          <div>
            <label
              htmlFor="reg-phone"
              className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5"
            >
              Phone Number
            </label>
            <input
              id="reg-phone"
              type="tel"
              required
              autoComplete="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+91 98765 43210"
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm text-[#282521] focus:outline-none focus:border-[#AD9065]"
            />
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 8 characters"
                className="w-full min-h-[44px] px-3.5 py-2.5 pr-11 bg-[#F8F5EF] border border-[#282521]/20 text-sm text-[#282521] focus:outline-none focus:border-[#AD9065]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-0 top-0 bottom-0 px-3 flex items-center text-[#282521]/60 hover:text-[#282521]"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="reg-confirm"
              className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5"
            >
              Confirm Password
            </label>
            <div className="relative">
              <input
                id="reg-confirm"
                type={showConfirm ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter your password"
                className="w-full min-h-[44px] px-3.5 py-2.5 pr-11 bg-[#F8F5EF] border border-[#282521]/20 text-sm text-[#282521] focus:outline-none focus:border-[#AD9065]"
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                aria-label={showConfirm ? 'Hide confirm password' : 'Show confirm password'}
                className="absolute right-0 top-0 bottom-0 px-3 flex items-center text-[#282521]/60 hover:text-[#282521]"
              >
                {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 min-h-[46px] bg-[#292622] text-[#FCFAF7] uppercase tracking-[0.2em] hover:bg-[#651728] active:scale-[0.99] disabled:opacity-50 transition-all"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#282521]/10 text-center text-xs text-[#282521]/75">
          Already have an account?{' '}
          <Link
            to={loginLink}
            className="text-[#282521] font-medium underline underline-offset-4 hover:text-[#AD9065]"
          >
            Sign in
          </Link>
        </div>
      </div>
    </main>
  );
}
