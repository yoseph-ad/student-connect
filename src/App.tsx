import { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Login from './components/Login';
import Register from './components/Register';
import MatchBoard from './components/MatchBoard';
import ChatRoom from './components/ChatRoom';
import UserProfile from './components/UserProfile';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [authView, setAuthView] = useState<'login' | 'register'>('login');
  const [activeTab, setActiveTab] = useState<'matches' | 'profile' | 'chat'>('matches');
  const [chatPeerId, setChatPeerId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  // Load user session on mount
  useEffect(() => {
    const savedUser = localStorage.getItem('sc_user');
    if (savedUser) {
      try {
        const userObj = JSON.parse(savedUser);
        setCurrentUser(userObj);
      } catch (err) {
        localStorage.removeItem('sc_user');
      }
    }
    setLoading(false);
  }, []);

  const handleLoginSuccess = (user: any) => {
    localStorage.setItem('sc_user', JSON.stringify(user));
    setCurrentUser(user);
    setActiveTab('matches');
    setChatPeerId(null);
  };

  const handleRegisterSuccess = (user: any) => {
    localStorage.setItem('sc_user', JSON.stringify(user));
    setCurrentUser(user);
    setActiveTab('matches');
    setChatPeerId(null);
  };

  const handleProfileUpdate = (updatedUser: any) => {
    localStorage.setItem('sc_user', JSON.stringify(updatedUser));
    setCurrentUser(updatedUser);
  };

  const handleLogout = () => {
    localStorage.removeItem('sc_user');
    setCurrentUser(null);
    setAuthView('login');
    setChatPeerId(null);
  };

  const handleSelectUserForChat = (peerId: string) => {
    setChatPeerId(peerId);
    setActiveTab('chat');
  };

  if (loading) {
    return (
      <div className="full-screen-loader">
        <div className="pulse-loader"></div>
        <p>Connecting to portal...</p>
      </div>
    );
  }

  // Not Authenticated
  if (!currentUser) {
    return (
      <main className="auth-layout">
        {authView === 'login' ? (
          <Login 
            onLoginSuccess={handleLoginSuccess} 
            onSwitchToRegister={() => setAuthView('register')} 
          />
        ) : (
          <Register 
            onRegisterSuccess={handleRegisterSuccess} 
            onSwitchToLogin={() => setAuthView('login')} 
          />
        )}
      </main>
    );
  }

  // Authenticated
  return (
    <div className="app-layout">
      <Navbar 
        currentUser={currentUser} 
        activeTab={activeTab} 
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab !== 'chat') setChatPeerId(null);
        }}
        onLogout={handleLogout}
      />

      <main className="main-content-area">
        {activeTab === 'matches' && (
          <MatchBoard 
            currentUserId={currentUser.id} 
            onSelectUserForChat={handleSelectUserForChat} 
          />
        )}
        
        {activeTab === 'profile' && (
          <UserProfile 
            currentUser={currentUser} 
            onProfileUpdate={handleProfileUpdate} 
          />
        )}

        {activeTab === 'chat' && chatPeerId && (
          <ChatRoom 
            currentUserId={currentUser.id} 
            peerId={chatPeerId} 
            onBack={() => {
              setActiveTab('matches');
              setChatPeerId(null);
            }} 
          />
        )}
      </main>
    </div>
  );
}
