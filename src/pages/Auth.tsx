import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useAuthStore } from '../store/useAuthStore';
import { Logo } from '../components/shared/Logo';
import { LoadingSpinner } from '../components/shared/LoadingSpinner';

const schema = z.object({
  firstName: z.string().optional(),
  email: z.string().email('Enter a valid email'),
  password: z.string().min(6, 'At least 6 characters'),
});
type FormValues = z.infer<typeof schema>;

type Mode = 'signin' | 'signup';

export function Auth() {
  const session = useAuthStore((s) => s.session);
  const user = useAuthStore((s) => s.user);
  const signInWithPassword = useAuthStore((s) => s.signInWithPassword);
  const signUp = useAuthStore((s) => s.signUp);
  const signInWithGoogle = useAuthStore((s) => s.signInWithGoogle);

  const [searchParams] = useSearchParams();
  const [mode, setMode] = useState<Mode>(
    searchParams.get('mode') === 'signup' ? 'signup' : 'signin',
  );
  const [isStudent, setIsStudent] = useState(true);
  const [authError, setAuthError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { firstName: '', email: '', password: '' },
  });

  // Already authenticated — bounce to the right place.
  if (session) {
    return (
      <Navigate
        to={user && !user.onboarding_complete ? '/onboarding' : '/home'}
        replace
      />
    );
  }

  const onSubmit = handleSubmit(async (values) => {
    setAuthError(null);
    setNotice(null);
    try {
      if (mode === 'signup') {
        if (!values.firstName?.trim()) {
          setError('firstName', { message: 'Tell us your first name' });
          return;
        }
        const { needsConfirmation } = await signUp(
          values.email,
          values.password,
          values.firstName.trim(),
        );
        if (needsConfirmation) {
          setNotice('Almost there — check your email to confirm your account.');
        }
      } else {
        await signInWithPassword(values.email, values.password);
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Something went wrong');
    }
  });

  const onGoogle = async () => {
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const message = err instanceof Error ? err.message : '';
      setAuthError(
        /not enabled|unsupported provider/i.test(message)
          ? "Google sign-in isn't enabled for this project yet — enable the Google provider in Supabase (Authentication → Providers)."
          : message || 'Could not start Google sign-in',
      );
    }
  };

  return (
    <div className="flex min-h-svh flex-col items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <div className="mb-8 flex justify-center">
          <Logo size="lg" />
        </div>

        <div className="rounded-3xl border border-hairline bg-surface p-6">
          <h1 className="text-xl font-bold text-white">
            {mode === 'signin' ? 'Welcome back' : 'Create your account'}
          </h1>
          <p className="mt-1 text-[15px] text-muted">
            {mode === 'signin'
              ? 'One number. Total clarity.'
              : 'Spend with confidence, starting today.'}
          </p>

          <form onSubmit={onSubmit} className="mt-6 space-y-3">
            {mode === 'signup' && (
              <div>
                <input
                  {...register('firstName')}
                  placeholder="First name"
                  autoComplete="given-name"
                  className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
                />
                {errors.firstName && (
                  <p className="mt-1 text-[13px] text-danger">
                    {errors.firstName.message}
                  </p>
                )}
              </div>
            )}

            <div>
              <input
                {...register('email')}
                type="email"
                placeholder="Email"
                autoComplete="email"
                className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
              />
              {errors.email && (
                <p className="mt-1 text-[13px] text-danger">
                  {errors.email.message}
                </p>
              )}
            </div>

            <div>
              <input
                {...register('password')}
                type="password"
                placeholder="Password"
                autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                className="w-full rounded-xl border border-hairline bg-surface-3 px-4 py-3 text-[15px] text-white placeholder:text-faint focus:border-accent focus:outline-none"
              />
              {errors.password && (
                <p className="mt-1 text-[13px] text-danger">
                  {errors.password.message}
                </p>
              )}
            </div>

            {mode === 'signup' && (
              <label className="flex items-center gap-2.5 py-1 text-[15px] text-muted">
                <input
                  type="checkbox"
                  checked={isStudent}
                  onChange={(e) => setIsStudent(e.target.checked)}
                  className="h-4 w-4 accent-[#22c55e]"
                />
                I'm a college student
              </label>
            )}

            {authError && (
              <p className="rounded-lg bg-danger/10 px-3 py-2 text-[13px] text-danger">
                {authError}
              </p>
            )}
            {notice && (
              <p className="rounded-lg bg-accent-soft px-3 py-2 text-[13px] text-accent">
                {notice}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-accent py-3.5 text-[15px] font-semibold text-ink transition active:scale-[0.99] disabled:opacity-60"
            >
              {isSubmitting && <LoadingSpinner size={16} />}
              Continue
            </button>
          </form>

          <div className="my-4 flex items-center gap-3 text-[13px] text-faint">
            <span className="h-px flex-1 bg-hairline" />
            or
            <span className="h-px flex-1 bg-hairline" />
          </div>

          <button
            type="button"
            onClick={onGoogle}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-hairline bg-surface-3 py-3.5 text-[15px] font-medium text-white transition active:scale-[0.99]"
          >
            <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
              <path
                fill="#EA4335"
                d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
              />
              <path
                fill="#4285F4"
                d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
              />
              <path
                fill="#FBBC05"
                d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
              />
              <path
                fill="#34A853"
                d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
              />
            </svg>
            Continue with Google
          </button>
        </div>

        <p className="mt-5 text-center text-[15px] text-muted">
          {mode === 'signin' ? "New to Stackd?" : 'Already have an account?'}{' '}
          <button
            type="button"
            onClick={() => {
              setMode(mode === 'signin' ? 'signup' : 'signin');
              setAuthError(null);
              setNotice(null);
            }}
            className="font-semibold text-accent"
          >
            {mode === 'signin' ? 'Create one' : 'Sign in'}
          </button>
        </p>
      </div>
    </div>
  );
}
