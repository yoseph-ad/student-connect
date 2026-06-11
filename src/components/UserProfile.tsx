import { useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, Plus, X, ShieldAlert } from 'lucide-react';

interface UserProfileProps {
  currentUser: {
    id: string;
    username: string;
    interests: string[];
    contactType: string;
    contactValue: string;
    agreedToShareInChat: string[];
  };
  onProfileUpdate: (updatedUser: any) => void;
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

export default function UserProfile({ currentUser, onProfileUpdate }: UserProfileProps) {
  const [interests, setInterests] = useState<string[]>(currentUser.interests);
  const [customInterest, setCustomInterest] = useState('');
  const [contactType, setContactType] = useState(currentUser.contactType || 'Discord');
  const [contactValue, setContactValue] = useState(currentUser.contactValue || '');
  
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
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
    if (interests.length === 0) {
      setError('Please choose or create at least one interest tag');
      return;
    }
    if (!contactValue.trim()) {
      setError('Please provide a contact handle');
      return;
    }

    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const res = await fetch('/api/profile', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUser.id,
        },
        body: JSON.stringify({
          interests,
          contactType,
          contactValue: contactValue.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to update profile');
      }

      onProfileUpdate(data);
      setSuccess('Profile configuration updated successfully');
      
      // Clear success message after 3 seconds
      setTimeout(() => setSuccess(''), 3000);
    } catch (err: any) {
      setError(err.message || 'An error occurred while saving profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="profile-container animate-fade-in">
      <div className="profile-header">
        <h1>Profile Portal</h1>
        <p>Fine-tune your anonymous matchmaking parameters and interests.</p>
      </div>

      {error && (
        <div className="error-alert">
          <AlertCircle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="success-alert">
          <CheckCircle2 size={18} />
          <span>{success}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="profile-grid">
        {/* Left Column - ID and Contacts */}
        <div className="profile-section-card">
          <div className="profile-banner">
            <div className="large-avatar">S</div>
            <div className="profile-badge-id">{currentUser.id}</div>
            <p className="profile-creation-date">Security Username: {currentUser.username}</p>
          </div>

          <hr className="profile-divider" />

          <h3 className="section-title">Contact Information</h3>
          <p className="section-description">These details are kept locked and are only shown to a matched peer once both parties mutually click "Share Contact Handle" in a chat room.</p>
          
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
            <label htmlFor="contactValue">Contact Handle</label>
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
            <span>Encrypted in storage. Safe from unauthorized searches or public discovery.</span>
          </div>
        </div>

        {/* Right Column - Interest Matrices */}
        <div className="profile-section-card">
          <h3 className="section-title">Subject & Interests Selection</h3>
          <p className="section-description">Select from subjects or create custom tags. Matches are calculated based on overlapping selections.</p>
          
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
            <label>Add Custom Interest Tag</label>
            <div className="custom-tag-input-wrapper">
              <input
                type="text"
                placeholder="e.g. Cybernetics, Philosophy"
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
            <span className="tray-label font-semibold">Active Interest Tag Array ({interests.length}):</span>
            <div className="tags-flex">
              {interests.length === 0 ? (
                <span className="no-tags-placeholder">No interests selected. You won't get matches.</span>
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

        <div className="form-actions-full text-right">
          <button type="submit" className="submit-btn save-profile-btn" disabled={loading}>
            {loading ? (
              <>
                <Loader2 size={18} className="spin-icon" />
                <span>Saving Profile...</span>
              </>
            ) : (
              <span>Save Profile Changes</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
