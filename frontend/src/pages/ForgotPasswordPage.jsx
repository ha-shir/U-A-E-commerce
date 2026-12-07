import { useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../services/api';
import { usePageMeta } from '../hooks/usePageMeta';

export default function ForgotPasswordPage() {
  usePageMeta('Reset Password', 'Recover access to your U & A Creations account.');
  const [step, setStep] = useState('request');
  const [email, setEmail] = useState('');
  const [token, setToken] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleRequest = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });
      setMessage('If an account exists for that email, reset instructions have been sent.');
      setStep('reset');
    } catch (err) {
      setError(err.message || 'Unable to process request.');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    if (password.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      await apiRequest('/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ token: token.trim(), password }),
      });
      setMessage('Your password has been updated. You may now sign in.');
    } catch (err) {
      setError(err.message || 'Invalid or expired reset token.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-md mx-auto px-4 py-14 sm:py-20">
      <div className="border border-[#282521]/12 bg-[#E4D7C5]/20 p-7 sm:p-10 space-y-6">
        <div className="text-center space-y-1.5">
          <p className="text-[11px] uppercase tracking-[0.24em] text-[#AD9065]">Account Recovery</p>
          <h1 className="font-serif text-3xl text-[#282521] font-normal">Reset Password</h1>
        </div>

        {message && (
          <div className="p-3.5 bg-[#AD9065]/12 border border-[#AD9065]/35 text-xs text-[#282521]">
            {message}
          </div>
        )}
        {error && (
          <div role="alert" className="p-3.5 bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        )}

        {step === 'request' ? (
          <form onSubmit={handleRequest} noValidate className="space-y-4 text-xs">
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm focus:outline-none focus:border-[#AD9065]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 min-h-[46px] bg-[#292622] text-[#FCFAF7] uppercase tracking-[0.2em] hover:bg-[#651728] disabled:opacity-50 transition-all"
            >
              {loading ? 'Sending...' : 'Send Reset Token'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleReset} noValidate className="space-y-4 text-xs">
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5">
                Reset Token
              </label>
              <input
                type="text"
                required
                value={token}
                onChange={(e) => setToken(e.target.value)}
                placeholder="Paste reset token from email"
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm focus:outline-none focus:border-[#AD9065]"
              />
            </div>
            <div>
              <label className="block uppercase tracking-[0.16em] text-[#282521]/75 mb-1.5">
                New Password
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 8 characters"
                className="w-full min-h-[44px] px-3.5 py-2.5 bg-[#F8F5EF] border border-[#282521]/20 text-sm focus:outline-none focus:border-[#AD9065]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 min-h-[46px] bg-[#292622] text-[#FCFAF7] uppercase tracking-[0.2em] hover:bg-[#651728] disabled:opacity-50 transition-all"
            >
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}

        <div className="pt-4 border-t border-[#282521]/10 text-center text-xs">
          <Link to="/login" className="text-[#282521]/80 hover:text-[#AD9065] underline underline-offset-4">
            Back to Sign In
          </Link>
        </div>
      </div>
    </main>
  );
}
