import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, ArrowLeft } from 'lucide-react';
import { useAdminAuth } from '../context/AdminAuthContext';

export default function LoginPage() {
  const { login } = useAdminAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const {
    register,
    handleSubmit,
    formState: { isSubmitting },
  } = useForm();

  const onSubmit = async (data) => {
    setError('');
    try {
      await login(data.email, data.password);
      navigate('/admin');
    } catch (err) {
      setError(err.response?.data?.message || 'Sign in failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F6F3] px-4 py-10">
      <div className="w-full max-w-md space-y-4">
        <div>
          <Link
            to="/"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full border border-[#651728]/30 bg-[#FFFFFF] text-xs uppercase tracking-[0.14em] text-[#651728] font-medium hover:bg-[#651728] hover:text-[#FCFAF7] transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5 stroke-[1.75]" />
            <span>Back to Home</span>
          </Link>
        </div>
        <div className="w-full bg-[#FFFFFF] border border-[#282521]/12 p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2.5">
          <div className="inline-flex items-center justify-center gap-3">
            <img
              src="/images/logo-emblem.png"
              alt=""
              className="h-14 sm:h-16 w-auto object-contain"
            />
            <img
              src="/images/logo-text.png"
              alt="U & A CREATIONS by Angel Rose"
              className="h-9 sm:h-10 w-auto object-contain"
            />
          </div>
          <p className="text-[11px] uppercase tracking-[0.22em] text-[#B89A68]">
            Management Console
          </p>
        </div>

        {error && (
          <div className="p-3 bg-red-50 border border-red-200 text-xs text-red-800">{error}</div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">
              Administrator Email
            </label>
            <input
              type="email"
              required
              {...register('email')}
              className="w-full px-3.5 py-2.5 border border-[#282521]/20 text-sm focus:outline-none focus:border-[#AD9065]"
            />
          </div>

          <div>
            <label className="block text-[11px] uppercase tracking-[0.16em] text-[#282521]/70 mb-1.5">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                {...register('password')}
                className="w-full px-3.5 py-2.5 pr-10 border border-[#282521]/20 text-sm focus:outline-none focus:border-[#651728]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#282521]/60 hover:text-[#651728] transition-colors cursor-pointer"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 bg-[#292622] text-[#FCFAF7] text-xs uppercase tracking-[0.2em] hover:bg-[#651728] disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isSubmitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>
        </div>
      </div>
    </div>
  );
}
