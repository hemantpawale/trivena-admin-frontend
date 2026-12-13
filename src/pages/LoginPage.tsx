import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';

export const LoginPage: React.FC = () => {
  const { signIn, isConfigured } = useAuth();
  const [email, setEmail] = useState('admin@trivena.com');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage('');
    const { error } = await signIn(email.trim() || 'admin@trivena.com');
    if (error) {
      setMessage(error.message || 'Could not sign in.');
    } else if (isConfigured) {
      setMessage('Check your email for the sign-in link.');
    }
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen bg-[var(--trivena-cream)] flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-[var(--trivena-border)] rounded-[12px] p-6 sm:p-8 shadow-[0_1px_2px_rgba(43,26,18,0.06)] space-y-6">
        <div className="bg-[var(--trivena-maroon)] rounded-[10px] p-5 text-center">
          <img
            src="/trivena-menu-logo.png"
            alt="Trivena — Timeless. Elegant. Yours."
            className="h-14 w-auto mx-auto object-contain"
          />
        </div>

        <div className="space-y-1 text-center">
          <h1 className="font-serif text-[22px] font-medium text-[var(--trivena-text-primary)]">
            Sign in to Trivena
          </h1>
          <p className="text-[13px] text-[var(--trivena-text-muted-aa)]">
            Access your boutique saree inventory, sales, and exhibition console
          </p>
        </div>

        {message && (
          <div className="p-3 rounded-[8px] bg-[#fbf3e4] border border-[#ecd5ae] text-[13px] text-[#854f0b]">
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="login-email"
              className="block text-[12px] font-medium text-[var(--trivena-text-muted-aa)]"
            >
              Admin email
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full h-11 px-3.5 rounded-[8px] border border-[var(--trivena-border)] bg-[#fdfbf7] text-[13px] text-[var(--trivena-text-primary)]"
              placeholder="admin@trivena.com"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 rounded-[8px] bg-[var(--trivena-maroon)] hover:bg-[var(--trivena-maroon-hover)] text-white text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-50"
          >
            <span>{submitting ? 'Signing in...' : 'Continue to dashboard'}</span>
            <ArrowRight className="w-4 h-4 text-[var(--trivena-gold-light)]" aria-hidden="true" />
          </button>
        </form>
      </div>
    </div>
  );
};
