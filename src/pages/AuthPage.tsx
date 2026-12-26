import { useState, type FormEvent } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import { useRouter } from '../context/RouterContext.tsx';

interface AuthPageProps {
  mode: 'login' | 'register';
}

export function AuthPage({ mode }: AuthPageProps) {
  const { navigate } = useRouter();
  const { loginWithEmail, registerWithEmail, loginWithGoogle } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (mode === 'register' && name.trim().length < 2) {
      setError('Please enter your full name.');
      return;
    }
    if (password.length < 8 && mode === 'register') {
      setError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        const user = await loginWithEmail(email, password);
        navigate(user.role === 'admin' || user.role === 'agent' ? '/admin' : '/saved');
      } else {
        await registerWithEmail({
          name: name.trim(),
          email: email.trim(),
          phone: phone.trim() || undefined,
          password,
        });
        navigate('/saved');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError(null);
    setSubmitting(true);
    try {
      const user = await loginWithGoogle();
      navigate(user.role === 'admin' || user.role === 'agent' ? '/admin' : '/saved');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in was cancelled.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-14rem)] max-w-md items-center px-4 py-14 sm:px-6">
      <div className="w-full rounded-lg border border-[#E4E5E0] bg-[#FFFFFF] p-7 sm:p-8">
        <h1 className="font-display text-3xl font-medium tracking-tight text-[#14181F]">
          {mode === 'login' ? 'Sign in' : 'Create account'}
        </h1>
        <p className="mt-2 text-sm text-[#525B68]">
          {mode === 'login'
            ? 'Access your saved properties, comparisons, and advisor dashboard.'
            : 'Bookmark listings, compare pricing side-by-side, and track inquiries.'}
        </p>

        {error && (
          <div className="mt-5 rounded-md border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-800">
            {error}
          </div>
        )}

        <button
          type="button"
          onClick={handleGoogle}
          disabled={submitting}
          className="mt-6 flex h-11 w-full items-center justify-center gap-2.5 rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-4 text-sm font-medium text-[#14181F] transition-colors hover:bg-[#F7F7F4] disabled:opacity-60"
        >
          <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
            />
            <path
              fill="#34A853"
              d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
            />
            <path
              fill="#FBBC05"
              d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
            />
            <path
              fill="#EA4335"
              d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
            />
          </svg>
          Continue with Google
        </button>

        <div className="my-5 flex items-center gap-3 text-xs text-[#525B68]">
          <div className="h-px flex-1 bg-[#E4E5E0]" />
          <span>or use email</span>
          <div className="h-px flex-1 bg-[#E4E5E0]" />
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label htmlFor="auth-name" className="block text-xs font-medium text-[#14181F]">
                Full Name
              </label>
              <input
                id="auth-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-email" className="block text-xs font-medium text-[#14181F]">
              Email Address
            </label>
            <input
              id="auth-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
            />
          </div>

          {mode === 'register' && (
            <div>
              <label htmlFor="auth-phone" className="block text-xs font-medium text-[#14181F]">
                Phone Number (Optional)
              </label>
              <input
                id="auth-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98200 00000"
                className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] tabular-nums focus:border-[#065F46] focus:outline-none"
              />
            </div>
          )}

          <div>
            <label htmlFor="auth-password" className="block text-xs font-medium text-[#14181F]">
              Password
            </label>
            <input
              id="auth-password"
              type="password"
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="mt-1 h-10 w-full rounded-md border border-[#E4E5E0] bg-[#FFFFFF] px-3 text-sm text-[#14181F] focus:border-[#065F46] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="h-11 w-full rounded-md bg-[#065F46] px-4 text-sm font-medium text-white transition-colors hover:bg-[#047857] disabled:opacity-60"
          >
            {submitting
              ? mode === 'login'
                ? 'Signing in…'
                : 'Creating account…'
              : mode === 'login'
                ? 'Sign In'
                : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-[#525B68]">
          {mode === 'login' ? (
            <>
              New to Sikar Real-Estaters?{' '}
              <a
                href="/register"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/register');
                }}
                className="font-medium text-[#065F46] underline"
              >
                Create an account
              </a>
            </>
          ) : (
            <>
              Already have an account?{' '}
              <a
                href="/login"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/login');
                }}
                className="font-medium text-[#065F46] underline"
              >
                Sign in
              </a>
            </>
          )}
        </p>
      </div>
    </div>
  );
}
