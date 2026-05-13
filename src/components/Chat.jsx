import React, { useState, useEffect, useRef } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../lib/firebase';
import { collection, addDoc, query, where, orderBy, onSnapshot, doc, getDoc } from 'firebase/firestore';
import { checkEntitlements } from '../lib/revenuecat';

const Chat = ({ matchId, onBack }) => {
  const [user] = useAuthState(auth);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [partner, setPartner] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isPro, setIsPro] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [language, setLanguage] = useState('en');
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const checkProStatus = async () => {
      const proStatus = await checkEntitlements();
      setIsPro(proStatus);
    };
    checkProStatus();
  }, []);

  useEffect(() => {
    if (!matchId || !user) return;

    // Load partner info
    const loadPartner = async () => {
      try {
        const matchDoc = await getDoc(doc(db, 'matches', matchId));
        if (matchDoc.exists()) {
          const matchData = matchDoc.data();
          const partnerId = matchData.users.find(id => id !== user.uid);
          
          const partnerDoc = await getDoc(doc(db, 'users', partnerId));
          if (partnerDoc.exists()) {
            setPartner({ id: partnerId, ...partnerDoc.data() });
          }
        }
      } catch (error) {
        console.error('Error loading partner:', error);
      } finally {
        setIsLoading(false);
      }
    };

    loadPartner();

    // Listen for messages
    const q = query(
      collection(db, 'messages'),
      where('matchId', '==', matchId),
      orderBy('createdAt', 'asc')
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const messageList = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate()
      }));
      setMessages(messageList);
    });

    return () => unsubscribe();
  }, [matchId, user]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !user || !matchId) return;

    try {
      await addDoc(collection(db, 'messages'), {
        text: newMessage.trim(),
        senderId: user.uid,
        matchId,
        createdAt: new Date(),
        isPriority: isPro
      });
      setNewMessage('');
      inputRef.current?.focus();
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const iceBreakers = [
    { en: "What's your favorite workout playlist?", ja: "好きなワークアウトプレイリストは？" },
    { en: "How long have you been training?", ja: "トレーニング歴はどのくらい？" },
    { en: "What's your fitness goal this year?", ja: "今年のフィットネス目標は？" },
    { en: "Morning or evening workouts?", ja: "朝派？夜派？" },
    { en: "Favorite exercise equipment?", ja: "好きなトレーニング器具は？" }
  ];

  const sendIceBreaker = (prompt) => {
    setNewMessage(prompt);
    inputRef.current?.focus();
  };

  const formatTime = (date) => {
    if (!date) return '';
    return new Intl.DateTimeFormat(language === 'ja' ? 'ja-JP' : 'en-US', {
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  const content = {
    en: {
      title: 'Workout Chat',
      subtitle: 'Connect through fitness',
      typing: 'Type your message...',
      send: 'Send',
      iceBreakers: 'Ice Breakers',
      priority: 'Priority Message',
      feedback: 'Feedback',
      back: 'Back to matches'
    },
    ja: {
      title: 'ワークアウトチャット',
      subtitle: 'フィットネスを通じてつながる',
      typing: 'メッセージを入力...',
      send: '送信',
      iceBreakers: 'アイスブレイカー',
      priority: '優先メッセージ',
      feedback: 'フィードバック',
      back: 'マッチ一覧に戻る'
    }
  };

  const t = content[language];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-kira-bg flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-coral"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-kira-bg text-kira-text-primary overflow-hidden">
      {/* Background Glow */}
      <div 
        className="fixed top-[-120px] left-1/2 transform -translate-x-1/2 w-[600px] h-[600px] pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse, rgba(240, 122, 106, 0.08) 0%, transparent 70%)'
        }}
      />
      
      <div 
        className="fixed bottom-[-120px] right-[-120px] w-[400px] h-[400px] pointer-events-none"
        style={{
          background: 'radial-gradient(ellipse, rgba(170, 220, 120, 0.06) 0%, transparent 70%)'
        }}
      />

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-8">
        {/* Header */}
        <div className="flex items-center justify-between mb-8 animate-fadeInUp">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <button
                onClick={onBack}
                className="text-kira-text-secondary hover:text-coral transition-colors"
              >
                ← {t.back}
              </button>
              <button
                onClick={() => setLanguage(language === 'en' ? 'ja' : 'en')}
                className="px-3 py-1 rounded-full bg-surface border border-coral/20 text-xs font-mono uppercase tracking-wider text-coral/70 hover:bg-coral/10 transition-all"
              >
                {language === 'en' ? 'JA' : 'EN'}
              </button>
            </div>
            
            <h1 className="text-3xl font-light font-serif text-coral mb-1">
              {t.title}
            </h1>
            <p className="text-kira-text-secondary text-sm">
              {t.subtitle}
            </p>
            
            {partner && (
              <div className="mt-4 flex items-center gap-3">
                <div className="w-10 h-10 bg-coral/20 rounded-full flex items-center justify-center">
                  <span className="text-coral font-medium">
                    {partner.displayName?.charAt(0) || '?'}
                  </span>
                </div>
                <div>
                  <p className="text-kira-text-primary font-medium">
                    {partner.displayName || 'Workout Buddy'}
                  </p>
                  <p className="text-xs text-kira-text-secondary font-mono uppercase tracking-wide">
                    {partner.fitnessLevel || 'Beginner'} • {partner.goals?.join(', ')}
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Ice Breakers */}
        <div className="mb-6 animate-fadeInUp" style={{ animationDelay: '0.15s' }}>
          <div className="flex items-center gap-3 mb-3">
            <span className="text-xs font-mono uppercase tracking-wider text-lime opacity-70">
              {t.iceBreakers}
            </span>
            <div className="w-px h-8 bg-gradient-to-b from-transparent via-lime/25 to-transparent"></div>
          </div>
          
          <div className="flex gap-2 flex-wrap">
            {iceBreakers.slice(0, isPro ? iceBreakers.length : 3).map((prompt, index) => (
              <button
                key={index}
                onClick={() => sendIceBreaker(prompt[language])}
                className="px-4 py-2 bg-lime/10 border border-lime/35 rounded-full text-xs text-lime hover:bg-lime/18 hover:border-lime/60 transition-all transform hover:-translate-y-0.5 active:scale-98"
              >
                {prompt[language]}
              </button>
            ))}
            
            {!isPro && (
              <div className="px-3 py-2 bg-coral/6 border border-coral/15 rounded-full flex items-center gap-2">
                <span className="text-xs font-mono text-coral/50 uppercase tracking-wide">Pro Only</span>
              </div>
            )}
          </div>
        </div>

        {/* Messages */}
        <div className="bg-surface/40 border border-coral/18 rounded-2xl p-6 mb-4 animate-fadeInUp" style={{ animationDelay: '0.3s' }}>
          <div className="h-96 overflow-y-auto mb-4 space-y-4">
            {messages.length === 0 ? (
              <div className="flex items-center justify-center h-full">
                <p className="text-kira-text-secondary text-sm">
                  {language === 'ja' ? '最初のメッセージを送ってみましょう' : 'Start the conversation!'}
                </p>
              </div>
            ) : (
              messages.map((message, index) => (
                <div
                  key={message.id}
                  className={`flex ${message.senderId === user?.uid ? 'justify-end' : 'justify-start'} animate-fadeIn`}
                >
                  <div
                    className={`max-w-xs px-4 py-3 rounded-2xl relative ${
                      message.senderId === user?.uid
                        ? 'bg-coral/15 border border-coral/25 text-coral'
                        : 'bg-lime/10 border border-lime/20 text-lime'
                    }`}
                  >
                    {message.isPriority && (
                      <div className="absolute -top-2 -right-2 w-4 h-4 bg-coral rounded-full flex items-center justify-center">
                        <span className="text-xs">⚡</span>
                      </div>
                    )}
                    
                    <div
                      className={`absolute top-0 left-0 w-0.5 h-full rounded-full ${
                        message.senderId === user?.uid ? 'bg-coral/40' : 'bg-lime/40'
                      }`}
                    />
                    
                    <p className="text-sm leading-relaxed ml-3">{message.text}</p>
                    <p className="text-xs font-mono opacity-50 mt-2 ml-3">
                      {formatTime(message.createdAt)}
                    </p>
                  </div>
                </div>
              ))
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form onSubmit={sendMessage} className="flex gap-3">
            <div className="flex-1 relative">
              <input
                ref={inputRef}
                type="text"
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder={t.typing}
                className="w-full bg-surface/60 border border-coral/20 rounded-full px-6 py-3 text-sm text-kira-text-primary placeholder-kira-text-hint focus:outline-none focus:border-coral/45 focus:bg-surface/80 transition-all"
              />
              
              {isPro && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <span className="text-xs font-mono uppercase tracking-wide text-coral/70 bg-coral/10 px-2 py-1 rounded-full">
                    ⚡ Pro
                  </span>
                </div>
              )}
            </div>
            
            <button
              type="submit"
              disabled={!newMessage.trim()}
              className="bg-coral/10 border border-coral/35 rounded-full px-6 py-3 font-mono text-xs uppercase tracking-wider text-coral hover:bg-coral/18 hover:border-coral/60 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:-translate-y-0.5 active:scale-98"
            >
              {t.send}
            </button>
          </form>
        </div>

        {/* Feedback Widget */}
        <div className="fixed bottom-6 right-6 z-20">
          <button
            onClick={() => setShowFeedback(true)}
            className="w-12 h-12 bg-coral/10 border border-coral/30 rounded-full flex items-center justify-center text-coral hover:bg-coral/20 hover:border-coral/50 transition-all transform hover:scale-105 active:scale-95"
          >
            <span className="text-sm">💭</span>
          </button>
        </div>

        {/* Feedback Modal */}
        {showFeedback && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-kira-bg border border-coral/30 rounded-2xl p-6 max-w-md w-full">
              <h3 className="text-lg font-serif text-coral mb-4">{t.feedback}</h3>
              <textarea
                className="w-full h-24 bg-surface/60 border border-coral/20 rounded-xl p-3 text-sm text-kira-text-primary placeholder-kira-text-hint resize-none focus:outline-none focus:border-coral/45"
                placeholder={language === 'ja' ? 'ご意見をお聞かせください...' : 'Share your thoughts...'}
              />
              <div className="flex gap-3 mt-4">
                <button
                  onClick={() => setShowFeedback(false)}
                  className="flex-1 py-2 border border-kira-text-hint/30 rounded-full text-xs font-mono uppercase tracking-wider text-kira-text-secondary hover:border-kira-text-hint/50 transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={() => setShowFeedback(false)}
                  className="flex-1 py-2 bg-coral/10 border border-coral/35 rounded-full text-xs font-mono uppercase tracking-wider text-coral hover:bg-coral/18 transition-all"
                >
                  Send
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx global>{`
        :root {
          --kira-bg: #0b0b0f;
          --surface: rgba(255, 255, 255, 0.03);
          --kira-text-primary: rgba(245, 240, 250, 0.92);
          --kira-text-secondary: rgba(245, 240, 250, 0.45);
          --kira-text-hint: rgba(245, 240, 250, 0.2);
          --coral: #f07a6a;
          --lime: #aadc78;
        }
        
        .bg-kira-bg { background: var(--kira-bg); }
        .text-kira-text-primary { color: var(--kira-text-primary); }
        .text-kira-text-secondary { color: var(--kira-text-secondary); }
        .placeholder-kira-text-hint::placeholder { color: var(--kira-text-hint); }
        .bg-surface { background: var(--surface); }
        .text-coral { color: var(--coral); }
        .text-lime { color: var(--lime); }
        .bg-coral\/6 { background: rgba(240, 122, 106, 0.06); }
        .bg-coral\/10 { background: rgba(240, 122, 106, 0.1); }
        .bg-coral\/15 { background: rgba(240, 122, 106, 0.15); }
        .bg-coral\/18 { background: rgba(240, 122, 106, 0.18); }
        .bg-coral\/20 { background: rgba(240, 122, 106, 0.2); }
        .bg-lime\/10 { background: rgba(170, 220, 120, 0.1); }
        .bg-lime\/18 { background: rgba(170, 220, 120, 0.18); }
        .bg-lime\/20 { background: rgba(170, 220, 120, 0.2); }
        .border-coral\/15 { border-color: rgba(240, 122, 106, 0.15); }
        .border-coral\/18 { border-color: rgba(240, 122, 106, 0.18); }
        .border-coral\/20 { border-color: rgba(240, 122, 106, 0.2); }
        .border-coral\/25 { border-color: rgba(240, 122, 106, 0.25); }
        .border-coral\/30 { border-color: rgba(240, 122, 106, 0.3); }
        .border-coral\/35 { border-color: rgba(240, 122, 106, 0.35); }
        .border-coral\/45 { border-color: rgba(240, 122, 106, 0.45); }
        .border-coral\/50 { border-color: rgba(240, 122, 106, 0.5); }
        .border-coral\/60 { border-color: rgba(240, 122, 106, 0.6); }
        .border-lime\/20 { border-color: rgba(170, 220, 120, 0.2); }
        .border-lime\/25 { border-color: rgba(170, 220, 120, 0.25); }
        .border-lime\/35 { border-color: rgba(170, 220, 120, 0.35); }
        .border-lime\/60 { border-color: rgba(170, 220, 120, 0.6); }
        .hover\:bg-coral\/10:hover { background: rgba(240, 122, 106, 0.1); }
        .hover\:bg-coral\/18:hover { background: rgba(240, 122, 106, 0.18); }
        .hover\:bg-coral\/20:hover { background: rgba(240, 122, 106, 0.2); }
        .hover\:bg-lime\/18:hover { background: rgba(170, 220, 120, 0.18); }
        .hover\:border-coral\/45:hover { border-color: rgba(240, 122, 106, 0.45); }
        .hover\:border-coral\/50:hover { border-color: rgba(240, 122, 106, 0.5); }
        .hover\:border-coral\/60:hover { border-color: rgba(240, 122, 106, 0.6); }
        .hover\:border-lime\/60:hover { border-color: rgba(170, 220, 120, 0.6); }
        .hover\:text-coral:hover { color: var(--coral); }
        .active\:scale-98:active { transform: scale(0.98); }
        .focus\:bg-surface\/80:focus { background: rgba(255, 255, 255, 0.08); }
        
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(8px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .animate-fadeInUp { animation: fadeInUp 0.6s ease both; }
        .animate-fadeIn { animation: fadeIn 0.4s ease; }
        .hover\:-translate-y-0\.5:hover { transform: translateY(-2px); }
        .hover\:scale-105:hover { transform: scale(1.05); }
        .active\:scale-95:active { transform: scale(0.95); }
        
        .font-serif { font-family: 'Cormorant Garamond', 'Noto Serif JP', Georgia, serif; }
        .font-mono { font-family: 'Space Mono', 'Courier New', monospace; }
      `}</style>
    </div>
  );
};

export default Chat;