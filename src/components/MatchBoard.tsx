import { useState, useEffect } from 'react';
import { Search, Flame, MessageSquare, Sparkles, RefreshCw } from 'lucide-react';
import { MatchRating } from '../types';

interface MatchBoardProps {
  currentUserId: string;
  onSelectUserForChat: (userId: string) => void;
}

export default function MatchBoard({ currentUserId, onSelectUserForChat }: MatchBoardProps) {
  const [matches, setMatches] = useState<MatchRating[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchMatches = async (isSilent = false) => {
    if (!isSilent) setLoading(true);
    else setRefreshing(true);
    
    setError('');
    try {
      const res = await fetch('/api/matches', {
        headers: {
          'x-user-id': currentUserId,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch matches');
      }
      setMatches(data);
    } catch (err: any) {
      setError(err.message || 'An error occurred while loading the matchboard');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchMatches();
  }, [currentUserId]);

  const filteredMatches = matches.filter((m) => {
    const term = searchTerm.toLowerCase();
    const matchesId = m.user.id.toLowerCase().includes(term);
    const matchesInterests = m.user.interests.some((interest) =>
      interest.toLowerCase().includes(term)
    );
    return matchesId || matchesInterests;
  });

  return (
    <div className="matchboard-container animate-fade-in">
      <div className="matchboard-header">
        <div className="header-info">
          <h1>Match Arena</h1>
          <p>Explore peers matching your profile. The more tags you share, the stronger the connection!</p>
        </div>
        <button 
          className="refresh-btn" 
          onClick={() => fetchMatches(true)} 
          disabled={loading || refreshing}
        >
          <RefreshCw size={16} className={refreshing ? 'spin-icon' : ''} />
          <span>Sync Board</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="search-bar-wrapper">
        <Search size={20} className="search-icon" />
        <input
          type="text"
          placeholder="Search matches by anonymous ID or interest tag (e.g. AI, Programming, Student_1002)..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="search-input"
        />
        {searchTerm && (
          <button className="clear-search-btn" onClick={() => setSearchTerm('')}>
            ✕
          </button>
        )}
      </div>

      {loading ? (
        <div className="board-loading">
          <div className="pulse-loader"></div>
          <p>Evaluating compatibility profiles...</p>
        </div>
      ) : error ? (
        <div className="board-error">
          <p>{error}</p>
          <button onClick={() => fetchMatches()} className="retry-btn">
            Try Again
          </button>
        </div>
      ) : filteredMatches.length === 0 ? (
        <div className="empty-board">
          <Sparkles size={48} className="empty-icon" />
          {searchTerm ? (
            <>
              <h3>No matches match "{searchTerm}"</h3>
              <p>Try searching for a different keyword or custom tag</p>
            </>
          ) : (
            <>
              <h3>Alone in the dark... for now!</h3>
              <p>No other students have registered yet, or you don't share any interests. Expand your profile interests to connect!</p>
            </>
          )}
        </div>
      ) : (
        <div className="matches-grid">
          {filteredMatches.map(({ user, overlapCount, overlappingInterests, rating }) => {
            const isStrong = rating === 'Strong';
            
            return (
              <div 
                key={user.id} 
                className={`match-card ${isStrong ? 'strong-match-card' : ''} animate-card`}
              >
                {/* Match Rating Indicator */}
                <div className="match-card-header">
                  <span className={`match-badge ${isStrong ? 'badge-strong' : 'badge-normal'}`}>
                    {isStrong ? (
                      <>
                        <Flame size={14} className="badge-icon-fire" />
                        <span>Strong Match (🔥)</span>
                      </>
                    ) : (
                      <span>Normal Match</span>
                    )}
                  </span>
                  
                  <span className="overlap-count">
                    {overlapCount} {overlapCount === 1 ? 'tag' : 'tags'} shared
                  </span>
                </div>

                <div className="match-card-body">
                  <div className="match-avatar">
                    <span className="avatar-letter">S</span>
                    <div className="online-indicator"></div>
                  </div>
                  
                  <div className="match-details">
                    <h3 className="match-id">{user.id}</h3>
                    <p className="joined-date">Joined {new Date(user.createdAt).toLocaleDateString()}</p>
                  </div>
                </div>

                {/* Overlapping Interests */}
                {overlapCount > 0 && (
                  <div className="interest-section">
                    <span className="section-label">Overlapping Interests:</span>
                    <div className="interest-tags-row">
                      {overlappingInterests.map((interest) => (
                        <span key={interest} className="tag overlap-tag">
                          {interest}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {/* Other Interests */}
                {user.interests.length > overlapCount && (
                  <div className="interest-section mt-3">
                    <span className="section-label">Other Interests:</span>
                    <div className="interest-tags-row">
                      {user.interests
                        .filter((i) => !overlappingInterests.includes(i))
                        .map((interest) => (
                          <span key={interest} className="tag other-tag">
                            {interest}
                          </span>
                        ))}
                    </div>
                  </div>
                )}

                {/* Action Footer */}
                <div className="match-card-footer">
                  {user.contactValue !== 'Locked' ? (
                    <div className="contact-revealed-pill animate-pulse">
                      <span>Mutual reveal: <strong>{user.contactType}:</strong> {user.contactValue}</span>
                    </div>
                  ) : (
                    <span className="contact-status-locked">🔒 Contact hidden until mutual trade</span>
                  )}
                  
                  <button 
                    className="start-chat-btn"
                    onClick={() => onSelectUserForChat(user.id)}
                  >
                    <MessageSquare size={16} />
                    <span>Open Chat</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
