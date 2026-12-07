import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff, Lock, ArrowLeft } from 'lucide-react';
import { useStore, getSafeRedirectPath } from '../context/StoreContext';
import { usePageMeta } from '../hooks/usePageMeta';

const ADMIN_URL = '/admin';

export default function LoginPage() {
  usePageMeta('Sign In', 'Sign in to your U & A Creations account.');
  const { user, authLoading, loginCustomer } = useStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();

  const rawRedirect = searchParams.get('redirect') || location.state?.from || '';
  const safeRedirect = getSafeRedirectPath(rawRedirect, '/account');
  const checkoutNotice =
    location.state?.message ||
    (searchParams.get('reason') === 'checkout'
      ? 'Please log in to continue with your purchase.'
      : '');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading || !user) return;
    if (['staff', 'super_admin'].includes(user.role)) {
      window.location.href = ADMIN_URL;
    } else {
      navigate(safeRedirect, { replace: true });
    }
  }, [user, authLoading, navigate, safeRedirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmedEmail = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    try {
      const loggedIn = await loginCustomer(trimmedEmail, password, rememberMe);
      if (['staff', 'super_admin'].includes(loggedIn.role)) {
        window.location.href = ADMIN_URL;
      } else {
        navigate(safeRedirect, { replace: true });
      }
    } catch (err) {
      setError(err.message || 'Invalid email or password.');
    } finally {
      setSubmitting(false);
    }
  };

  const registerLink = rawRedirect
    ? `/register?redirect=${encodeURIComponent(safeRedirect)}`
    : '/register';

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
          <h1 className="font-serif text-3xl sm:text-4xl text-[#282521] font-normal">Sign In</h1>
          <p className="text-xs text-[#282521]/65">
            Access your account profile, saved pieces, and orders.
          </p>
        </div>

        {checkoutNotice && (
          <div className="p-3.5 bg-[#AD9065]/12 border border-[#AD9065]/40 text-xs text-[#282521] flex items-center gap-2.5">
            <Lock className="w-4 h-4 text-[#AD9065] shrink-0" />
            <span>{checkoutNotice}</span>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-800"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4 text-xs">
          <div>
            <label
              htmlFor="login-email"
              className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5"
            >
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm text-[#282521] focus:outline-none focus:border-[#AD9065]"
            />
          </div>

          <div>
            <label
              htmlFor="login-password"
              className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5"
            >
              Password
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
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

          <div className="flex items-center justify-between pt-0.5">
            <label className="inline-flex items-center gap-2 cursor-pointer text-[#282521]/80">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="accent-[#282521] w-3.5 h-3.5"
              />
              <span>Remember me</span>
            </label>
            <Link
              to="/forgot-password"
              className="text-[#282521]/75 hover:text-[#AD9065] underline underline-offset-4 transition-colors"
            >
              Forgot password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 min-h-[46px] bg-[#292622] text-[#FCFAF7] uppercase tracking-[0.2em] hover:bg-[#651728] active:scale-[0.99] disabled:opacity-50 transition-all"
          >
            {submitting ? 'Signing In...' : 'Login'}
          </button>
        </form>

        <div className="pt-4 border-t border-[#282521]/10 text-center text-xs text-[#282521]/75">
          New to U &amp; A Creations?{' '}
          <Link
            to={registerLink}
            className="text-[#282521] font-medium underline underline-offset-4 hover:text-[#AD9065]"
          >
            Create an account
          </Link>
        </div>
      </div>
    </main>
  );
}
