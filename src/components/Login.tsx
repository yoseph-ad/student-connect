import React, { useState } from 'react';
import { KeyRound, User, AlertCircle, Loader2 } from 'lucide-react';

interface LoginProps {
  onLoginSuccess: (user: { id: string; username: string; interests: string[]; contactType: string; contactValue: string; agreedToShareInChat: string[] }) => void;
  onSwitchToRegister: () => void;
}

export default function Login({ onLoginSuccess, onSwitchToRegister }: LoginProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all fields');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: username.trim(), password: password.trim() }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Login failed');
      }

      onLoginSuccess(data);
    } catch (err: any) {
      setError(err.message || 'An error occurred during login');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card-wrapper">
      <div className="auth-card">
        <div className="auth-header">
          <div className="brand-logo-large">🔗</div>
          <h2>Welcome back</h2>
          <p className="subtitle">Enter your details to log in to your anonymous account</p>
        </div>

        {error && (
          <div className="error-alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="input-group">
            <label htmlFor="username">Username</label>
            <div className="input-with-icon">
              <User size={18} className="input-icon" />
              <input
                id="username"
                type="text"
                placeholder="Enter registration username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                disabled={loading}
              />
            </div>
            <span className="input-help">This is kept completely confidential and never shown to others.</span>
          </div>

          <div className="input-group">
            <label htmlFor="password">Passcode</label>
            <div className="input-with-icon">
              <KeyRound size={18} className="input-icon" />
              <input
                id="password"
                type="password"
                placeholder="Enter registration passcode"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={loading}
              />
            </div>
          </div>

          <button type="submit" className="submit-btn" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={18} className="spin-icon" />
                <span>Logging in...</span>
              </>
            ) : (
              <span>Access Portal</span>
            )}
          </button>
        </form>

        <div className="auth-footer">
          <span>New to Student Connect? </span>
          <button onClick={onSwitchToRegister} className="switch-auth-btn">
            Create an Account
          </button>
        </div>
      </div>
    </div>
  );
}
