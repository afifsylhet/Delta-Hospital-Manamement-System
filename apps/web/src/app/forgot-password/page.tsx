'use client';

import Link from 'next/link';
import { useState } from 'react';
import { forgotPasswordRequest } from '@/lib/api';
import { ApiRequestError } from '@/lib/auth-context';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    try {
      const result = await forgotPasswordRequest(email);
      setMessage(result.message);
    } catch (err) {
      setError(err instanceof ApiRequestError ? err.message : 'Request failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center p-8">
      <div className="w-full max-w-md rounded-xl border border-[var(--border)] p-8">
        <h1 className="text-2xl font-bold">Forgot password</h1>
        <p className="mt-2 text-sm text-slate-600">
          Enter your email to receive a reset OTP (stub — check API logs in dev).
        </p>
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {message && <p className="text-sm text-green-700">{message}</p>}
          {error && <p className="text-sm text-red-600">{error}</p>}
          <input
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-[var(--border)] px-3 py-2"
            placeholder="admin@hospital.com"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-[var(--primary)] py-2.5 text-sm font-medium text-white disabled:opacity-60"
          >
            {loading ? 'Sending…' : 'Send reset OTP'}
          </button>
        </form>
        <p className="mt-4 text-center text-sm">
          <Link href="/login" className="text-[var(--primary)] hover:underline">
            Back to sign in
          </Link>
        </p>
      </div>
    </main>
  );
}
