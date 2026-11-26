import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff, Loader2, Lock } from 'lucide-react';

interface PasswordGateProps {
  onAuthenticated: (token: string) => void;
}

export const PasswordGate: React.FC<PasswordGateProps> = ({
  onAuthenticated,
}) => {
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password || isSubmitting) return;

    setErrorMessage(null);
    setIsSubmitting(true);
    try {
      const response = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const payload = (await response.json()) as {
        ok?: boolean;
        token?: string;
        error?: string;
      };
      if (!response.ok || !payload.ok || !payload.token) {
        setErrorMessage(payload.error || 'パスワードが正しくありません。');
        return;
      }
      onAuthenticated(payload.token);
    } catch {
      setErrorMessage('サーバーとの通信に失敗しました。再度お試しください。');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--bg-canvas)] text-[var(--text-primary)] px-4 py-8">
      <div className="w-full max-w-md rounded-2xl border border-[var(--border-hairline)] bg-[var(--bg-surface)] p-7 sm:p-8 shadow-2xl space-y-6">
        {/* Brand Emblem & Title */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--accent-gold)]/40 bg-[var(--accent-gold-soft)] text-[var(--accent-gold)]">
              <svg
                viewBox="0 0 24 24"
                className="h-5 w-5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M4 17L10.5 6.5C11.1 5.6 12.4 5.6 13 6.5L19.5 17" />
                <path d="M7.5 17H20" />
              </svg>
            </div>
            <div>
              <p className="text-[11px] font-mono tracking-wider uppercase text-[var(--accent-gold)]">
                Private Shared Dashboard
              </p>
              <h1 className="text-lg font-semibold text-[var(--text-primary)]">
                LEXUS GEO Tracker
              </h1>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-[var(--text-secondary)]">
            このダッシュボードはパスワードで保護されています。共有されたアクセス用パスワードを入力して開いてください。
          </p>
        </div>

        {/* Password Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="dashboard-password"
              className="block text-xs font-medium text-[var(--text-secondary)]"
            >
              アクセスパスワード
            </label>
            <div className="relative">
              <Lock className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                id="dashboard-password"
                type={showPassword ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoFocus
                autoComplete="current-password"
                placeholder="パスワードを入力"
                className="w-full h-11 pl-10 pr-10 rounded-lg border border-[var(--border-hairline)] bg-[var(--bg-canvas)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1.5 rounded text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                aria-label={showPassword ? 'パスワードを隠す' : 'パスワードを表示'}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div
              role="alert"
              className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3.5 py-2.5 flex items-center gap-2 text-xs text-rose-500 dark:text-rose-300"
            >
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={!password || isSubmitting}
            className="w-full h-11 rounded-lg bg-[#C5A572] text-[#090A0D] text-sm font-semibold hover:bg-[#d2b587] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 transition-colors"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                <span>認証中...</span>
              </>
            ) : (
              <span>ダッシュボードを開く</span>
            )}
          </button>
        </form>
      </div>
    </div>
  );
};
