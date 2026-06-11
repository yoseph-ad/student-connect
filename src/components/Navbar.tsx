import { User, LogOut, Compass, UserCircle } from 'lucide-react';

interface NavbarProps {
  currentUser: { id: string; username: string } | null;
  activeTab: 'matches' | 'profile' | 'chat';
  setActiveTab: (tab: 'matches' | 'profile' | 'chat') => void;
  onLogout: () => void;
}

export default function Navbar({ currentUser, activeTab, setActiveTab, onLogout }: NavbarProps) {
  if (!currentUser) return null;

  return (
    <nav className="navbar-container">
      <div className="navbar-content">
        <div className="navbar-logo" onClick={() => setActiveTab('matches')}>
          <span className="logo-icon">🔗</span>
          <span className="logo-text">Student<span className="logo-highlight">Connect</span></span>
        </div>

        <div className="navbar-actions">
          <button 
            className={`nav-link-btn ${activeTab === 'matches' ? 'active' : ''}`}
            onClick={() => setActiveTab('matches')}
            title="Match Board"
          >
            <Compass size={18} />
            <span>Match Board</span>
          </button>
          
          <button 
            className={`nav-link-btn ${activeTab === 'profile' ? 'active' : ''}`}
            onClick={() => setActiveTab('profile')}
            title="My Profile"
          >
            <UserCircle size={18} />
            <span>Profile</span>
          </button>

          <div className="user-badge" title={`Logged in anonymously as ${currentUser.id}`}>
            <User size={14} className="badge-icon" />
            <span className="badge-text">{currentUser.id}</span>
          </div>

          <button className="logout-btn" onClick={onLogout} title="Logout">
            <LogOut size={16} />
            <span>Logout</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
