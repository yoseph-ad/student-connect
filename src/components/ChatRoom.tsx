import { useState, useEffect, useRef } from 'react';
import { Send, ArrowLeft, Shield, Lock, Unlock, Loader2, Sparkles } from 'lucide-react';
import { Message } from '../types';

interface ChatRoomProps {
  currentUserId: string;
  peerId: string;
  onBack: () => void;
}

export default function ChatRoom({ currentUserId, peerId, onBack }: ChatRoomProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [inputText, setInputText] = useState('');
  const [sharingStatus, setSharingStatus] = useState({
    iAgreed: false,
    theyAgreed: false,
    mutualReveal: false,
    peerContactType: 'Locked',
    peerContactValue: 'Locked',
  });
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Auto scroll to bottom
  const scrollToBottom = (behavior: 'smooth' | 'auto' = 'smooth') => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  const fetchChatData = async (isSilent = false) => {
    try {
      const res = await fetch(`/api/chat/${peerId}`, {
        headers: {
          'x-user-id': currentUserId,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to fetch chat log');
      }
      
      // Update state
      setMessages(data.messages);
      setSharingStatus(data.sharingStatus);
      
      if (!isSilent) setLoading(false);
    } catch (err: any) {
      console.error('Error fetching chat:', err);
      if (!isSilent) {
        setError(err.message || 'Could not load chat');
        setLoading(false);
      }
    }
  };

  // Setup Polling (2.5 seconds)
  useEffect(() => {
    fetchChatData(false);

    const pollInterval = setInterval(() => {
      fetchChatData(true);
    }, 2500);

    return () => clearInterval(pollInterval);
  }, [currentUserId, peerId]);

  // Scroll to bottom when messages load or change
  useEffect(() => {
    scrollToBottom(loading ? 'auto' : 'smooth');
  }, [messages, loading]);

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text || sending) return;

    setSending(true);
    setInputText('');

    try {
      const res = await fetch(`/api/chat/${peerId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-id': currentUserId,
        },
        body: JSON.stringify({ content: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to send message');
      }

      setMessages((prev) => [...prev, data]);
      scrollToBottom('smooth');
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Error sending message');
      setInputText(text); // Restore text
    } finally {
      setSending(false);
    }
  };

  const toggleShareHandle = async () => {
    const action = sharingStatus.iAgreed ? 'retract' : 'share';
    try {
      const res = await fetch(`/api/chat/${peerId}/${action}`, {
        method: 'POST',
        headers: {
          'x-user-id': currentUserId,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Action failed');
      }
      setSharingStatus(data.sharingStatus);
    } catch (err: any) {
      console.error(err);
      alert(err.message || 'Failed to toggle contact sharing');
    }
  };

  return (
    <div className="chatroom-container animate-fade-in">
      {/* Top Header */}
      <div className="chatroom-header">
        <button className="back-btn" onClick={onBack} title="Back to Arena">
          <ArrowLeft size={20} />
          <span>Arena</span>
        </button>
        <div className="header-peer-info">
          <h2>{peerId}</h2>
          <span className="online-status-pill">
            <span className="pulse-dot"></span>
            <span>Anonymous Session</span>
          </span>
        </div>
        <div className="header-security-badge">
          <Shield size={16} />
          <span>Encrypted</span>
        </div>
      </div>

      {/* Mutual Contact Share Utilities */}
      <div className="contact-reveal-utility">
        <div className="utility-badge-icon">
          {sharingStatus.mutualReveal ? (
            <Unlock size={24} className="unlock-icon animate-pulse" />
          ) : (
            <Lock size={24} className="lock-icon" />
          )}
        </div>
        <div className="utility-details">
          <h4>Mutual Contact Trade Gateway</h4>
          
          {sharingStatus.mutualReveal ? (
            <div className="revealed-details animate-pulse">
              <Sparkles size={16} className="sparkle-icon" />
              <span>
                Mutual Reveal Unlocked! <strong>{sharingStatus.peerContactType}:</strong> {sharingStatus.peerContactValue}
              </span>
            </div>
          ) : (
            <p className="utility-explanation">
              {sharingStatus.theyAgreed ? (
                <span className="status-highlight">{peerId} agreed to share their contact handle. Share yours to reveal!</span>
              ) : sharingStatus.iAgreed ? (
                <span>You offered to trade handles. Waiting for {peerId} to click Share...</span>
              ) : (
                <span>Trade your handle (Discord/Telegram) securely. Requires mutual agreement to unlock.</span>
              )}
            </p>
          )}
        </div>

        <button 
          className={`share-action-btn ${sharingStatus.iAgreed ? 'retract-mode' : 'share-mode'}`}
          onClick={toggleShareHandle}
        >
          {sharingStatus.iAgreed ? 'Retract Handle' : 'Share Contact Handle'}
        </button>
      </div>

      {/* Messages Stream */}
      <div className="messages-stream">
        {loading ? (
          <div className="stream-loading">
            <Loader2 size={32} className="spin-icon" />
            <p>Syncing secure channel history...</p>
          </div>
        ) : error ? (
          <div className="stream-error">
            <p>{error}</p>
          </div>
        ) : messages.length === 0 ? (
          <div className="empty-stream">
            <div className="speech-bubble-icon">💬</div>
            <h3>Anonymous Chat Channel Established</h3>
            <p>Send a message to break the ice! No personal details are exposed.</p>
          </div>
        ) : (
          <div className="messages-list">
            {messages.map((msg) => {
              const isMe = msg.senderId === currentUserId;
              return (
                <div key={msg.id} className={`message-bubble-wrapper ${isMe ? 'outgoing' : 'incoming'}`}>
                  <div className="message-bubble">
                    <p className="message-text">{msg.content}</p>
                    <span className="message-time">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                </div>
              );
            })}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input Form */}
      <form onSubmit={handleSendMessage} className="chat-input-form">
        <input
          type="text"
          placeholder={`Send anonymous message to ${peerId}...`}
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          disabled={loading || sending}
        />
        <button type="submit" className="send-btn" disabled={loading || !inputText.trim() || sending}>
          {sending ? <Loader2 size={18} className="spin-icon" /> : <Send size={18} />}
        </button>
      </form>
    </div>
  );
}
