'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SuryaLogo } from '../../../components/SuryaLogo';
import { FloralCornerOrnament } from '../../../components/Ornaments';

export default function AdminLoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [authConfigured, setAuthConfigured] = useState(true);

  useEffect(() => {
    fetch('/api/login', { cache: 'no-store' })
      .then((r) => r.json())
      .then((data) => {
        if (data.authenticated) {
          router.replace('/admin');
        }
        if (data.authConfigured === false) {
          setAuthConfigured(false);
        }
      })
      .catch(() => {});
  }, [router]);

  async function handleSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Sign in failed');
      }
      router.push('/admin');
      router.refresh();
    } catch (err) {
      setError(err.message || 'Unable to sign in');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="sb-login-page">
      <div className="sb-silk-overlay" aria-hidden="true" />
      <FloralCornerOrnament side="left" className="sb-login-floral sb-login-floral-tl" />
      <FloralCornerOrnament side="right" className="sb-login-floral sb-login-floral-tr" />
      <FloralCornerOrnament side="left" className="sb-login-floral sb-login-floral-bl" />
      <FloralCornerOrnament side="right" className="sb-login-floral sb-login-floral-br" />

      <div className="sb-login-container">
        <div className="sb-login-brand">
          <Link href="/" aria-label="Return to Surya Boutique Homepage">
            <SuryaLogo size="md" />
          </Link>
        </div>

        <form className="sb-login-card" onSubmit={handleSubmit}>
          <div className="sb-login-card-head">
            <small>BOUTIQUE STUDIO PORTAL</small>
            <h1>Admin Sign In</h1>
          </div>

          {!authConfigured && (
            <div className="sb-alert sb-alert-warn" role="alert">
              Server authentication environment variables (`ADMIN_PASSWORD`, `SESSION_SECRET`) are not configured yet.
            </div>
          )}

          {error && (
            <div className="sb-alert sb-alert-error" role="alert">
              {error}
            </div>
          )}

          <div className="sb-field">
            <label htmlFor="sb-username">Username</label>
            <input
              id="sb-username"
              name="username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Enter admin username"
              required
            />
          </div>

          <div className="sb-field">
            <label htmlFor="sb-password">Password</label>
            <div className="sb-password-wrap">
              <input
                id="sb-password"
                name="password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter admin password"
                required
              />
              <button
                type="button"
                className="sb-pw-toggle"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button type="submit" className="sb-gold-submit" disabled={loading}>
            {loading ? (
              <span className="sb-btn-loading">
                <span className="sb-spinner" aria-hidden="true" />
                Signing In...
              </span>
            ) : (
              'Sign In to Studio'
            )}
          </button>

          <Link href="/" className="sb-back-site-link">
            ← Back to Surya Boutique Website
          </Link>
        </form>
      </div>
    </div>
  );
}
