import { useState } from 'react';
import { KeyRound, User, AlertCircle, Loader2, Plus, X, ShieldAlert } from 'lucide-react';

interface RegisterProps {
  onRegisterSuccess: (user: any) => void;
  onSwitchToLogin: () => void;
}

const PREDEFINED_INTERESTS = [
  'Programming',
  'Artificial Intelligence',
  'Physics',
  'Music',
  'Language Learning',
  'Mathematics',
  'Literature',
  'Gaming',
  'Digital Art',
  'Sports & Fitness',
  'Cooking',
  'Creative Writing'
];

export default function Register({ onRegisterSuccess, onSwitchToLogin }: RegisterProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [interests, setInterests] = useState<string[]>([]);
  const [customInterest, setCustomInterest] = useState('');
  const [contactType, setContactType] = useState('Discord');
  const [contactValue, setContactValue] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const toggleInterest = (interest: string) => {
    if (interests.includes(interest)) {
      setInterests(interests.filter((i) => i !== interest));
    } else {
      setInterests([...interests, interest]);
    }
  };

  const handleAddCustomInterest = (e: React.FormEvent) => {
    e.preventDefault();
    const formatted = customInterest.trim();
    if (!formatted) return;
    
    // Prevent duplicates case-insensitively
    if (interests.some(i => i.toLowerCase() === formatted.toLowerCase())) {
      setCustomInterest('');
      return;
    }

    setInterests([...interests, formatted]);
    setCustomInterest('');
  };

  const removeInterest = (interest: string) => {
    setInterests(interests.filter((i) => i !== interest));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password.trim()) {
      setError('Please fill in all security credentials');
      return;
    }
    if (interests.length === 0) {
      setError('Please choose or create at least one interest tag to help with matchmaking');
      return;
    }
    if (!contactValue.trim()) {
      setError('Please provide a contact handle (it will remain locked and anonymous initially)');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: username.trim(),
          password: password.trim(),
          interests,
          contactType,
          contactValue: contactValue.trim()
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Registration failed');
      }

      onRegisterSuccess(data);
    } catch (err: any) {
      setError(err.message || 'An error occurred during registration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-card-wrapper">
      <div className="auth-card register-card">
        <div className="auth-header">
          <div className="brand-logo-large">🔗</div>
          <h2>Create Anonymous Profile</h2>
          <p className="subtitle">Connect with peers based on shared interests without revealing your identity</p>
        </div>

        {error && (
          <div className="error-alert">
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form-grid">
          {/* Left Column: Credentials & Security */}
          <div className="form-column">
            <h3 className="section-title">1. Security Credentials</h3>
            
            <div className="input-group">
              <label htmlFor="username">Username</label>
              <div className="input-with-icon">
                <User size={18} className="input-icon" />
                <input
                  id="username"
                  type="text"
                  placeholder="For logging in only"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  disabled={loading}
                />
              </div>
              <span className="input-help">This is purely for login and is NEVER shown to other users.</span>
            </div>

            <div className="input-group">
              <label htmlFor="password">Passcode</label>
              <div className="input-with-icon">
                <KeyRound size={18} className="input-icon" />
                <input
                  id="password"
                  type="password"
                  placeholder="Self-selected passcode"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={loading}
                />
              </div>
            </div>

            <h3 className="section-title mt-6">2. Contact Gateway</h3>
            <div className="contact-setup-box">
              <div className="input-group">
                <label htmlFor="contactType">Platform</label>
                <select
                  id="contactType"
                  value={contactType}
                  onChange={(e) => setContactType(e.target.value)}
                  disabled={loading}
                  className="select-input"
                >
                  <option value="Discord">Discord</option>
                  <option value="Telegram">Telegram</option>
                  <option value="Email">Email</option>
                  <option value="Matrix">Matrix / Other</option>
                </select>
              </div>

              <div className="input-group">
                <label htmlFor="contactValue">Handle / Address</label>
                <input
                  id="contactValue"
                  type="text"
                  placeholder="e.g. username#1234 or @handle"
                  value={contactValue}
                  onChange={(e) => setContactValue(e.target.value)}
                  disabled={loading}
                  className="text-input"
                />
              </div>
              
              <div className="privacy-warning">
                <ShieldAlert size={14} className="privacy-warning-icon" />
                <span>Locked & encrypted. Only revealed when you mutually trade details inside a chat.</span>
              </div>
            </div>
          </div>

          {/* Right Column: Interest Selector & Custom Tags */}
          <div className="form-column">
            <h3 className="section-title">3. Selection Matrix & Topics</h3>
            <p className="section-subtitle">Select interests to align with similar peers. Strong matches share 3+ tags.</p>
            
            <div className="predefined-matrix">
              {PREDEFINED_INTERESTS.map((interest) => {
                const isSelected = interests.includes(interest);
                return (
                  <button
                    key={interest}
                    type="button"
                    className={`tag-toggle-btn ${isSelected ? 'selected' : ''}`}
                    onClick={() => toggleInterest(interest)}
                    disabled={loading}
                  >
                    {interest}
                  </button>
                );
              })}
            </div>

            <div className="custom-tag-creator">
              <label>Custom Tag Creator</label>
              <div className="custom-tag-input-wrapper">
                <input
                  type="text"
                  placeholder="Add custom topic (e.g. Rust, Astrophotography)"
                  value={customInterest}
                  onChange={(e) => setCustomInterest(e.target.value)}
                  disabled={loading}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomInterest(e);
                    }
                  }}
                />
                <button 
                  type="button" 
                  className="add-tag-btn" 
                  onClick={handleAddCustomInterest}
                  disabled={loading}
                >
                  <Plus size={16} />
                  <span>Add</span>
                </button>
              </div>
            </div>

            <div className="selected-tags-tray">
              <span className="tray-label">Your Interest Array ({interests.length}):</span>
              <div className="tags-flex">
                {interests.length === 0 ? (
                  <span className="no-tags-placeholder">No interests selected yet</span>
                ) : (
                  interests.map((interest) => (
                    <span key={interest} className="active-interest-tag animate-tag">
                      <span>{interest}</span>
                      <button 
                        type="button" 
                        className="remove-tag-btn" 
                        onClick={() => removeInterest(interest)}
                        disabled={loading}
                      >
                        <X size={12} />
                      </button>
                    </span>
                  ))
                )}
              </div>
            </div>
          </div>

          <div className="form-actions-full">
            <button type="submit" className="submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={18} className="spin-icon" />
                  <span>Creating Account...</span>
                </>
              ) : (
                <span>Register & Connect</span>
              )}
            </button>
          </div>
        </form>

        <div className="auth-footer">
          <span>Already registered? </span>
          <button onClick={onSwitchToLogin} className="switch-auth-btn">
            Log In Here
          </button>
        </div>
      </div>
    </div>
  );
}
