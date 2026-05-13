import { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../lib/firebase.js';
import { doc, getDoc, collection, query, where, limit, getDocs } from 'firebase/firestore';
import { checkEntitlements } from '../lib/revenuecat.js';

const Dashboard = ({ onNavigate }) => {
  const [user] = useAuthState(auth);
  const [userData, setUserData] = useState(null);
  const [stats, setStats] = useState({ connections: 0, challenges: 0, icebreakers: 0 });
  const [recentMatches, setRecentMatches] = useState([]);
  const [isPro, setIsPro] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user) {
      loadUserData();
      loadStats();
      loadRecentMatches();
      checkProStatus();
    }
  }, [user]);

  const loadUserData = async () => {
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        setUserData(userDoc.data());
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  const loadStats = async () => {
    try {
      // Load user stats from Firestore
      const statsDoc = await getDoc(doc(db, 'userStats', user.uid));
      if (statsDoc.exists()) {
        setStats(statsDoc.data());
      }
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  };

  const loadRecentMatches = async () => {
    try {
      const matchesQuery = query(
        collection(db, 'matches'),
        where('participants', 'array-contains', user.uid),
        limit(3)
      );
      const matchesSnapshot = await getDocs(matchesQuery);
      setRecentMatches(matchesSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    } catch (error) {
      console.error('Error loading matches:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkProStatus = async () => {
    const proStatus = await checkEntitlements();
    setIsPro(proStatus);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-kira flex items-center justify-center">
        <div className="text-kira-text-secondary font-mono text-xs uppercase tracking-wide">
          Loading your fitness journey...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-kira relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-[-120px] left-1/2 transform -translate-x-1/2 w-[600px] h-[600px] bg-gradient-radial from-coral-glow to-transparent pointer-events-none" />
      <div className="absolute bottom-[-200px] right-[-100px] w-[400px] h-[400px] bg-gradient-radial from-lime-glow to-transparent pointer-events-none" />

      <div className="relative z-10 max-w-2xl mx-auto px-6 py-12">
        {/* Header */}
        <div className="mb-12 animate-fade-in">
          <div className="font-mono text-xs text-coral uppercase tracking-widest mb-3 opacity-70">
            Fitness Connection Hub
          </div>
          <h1 className="font-display text-5xl font-light text-kira-text-primary mb-4">
            Welcome back,{' '}
            <span className="italic text-coral">{userData?.name || 'Athlete'}</span>
          </h1>
          <p className="text-kira-text-secondary text-lg leading-relaxed">
            つながりを育てる。一緒に成長する。
          </p>
        </div>

        {/* Stats Overview */}
        <div className="mb-12 animate-fade-in-delay-1">
          <div className="bg-surface border border-coral-border rounded-2xl p-6 transition-all duration-300 hover:border-coral-border-focus hover:bg-surface-hover">
            <div className="grid grid-cols-3 gap-8">
              <div className="text-center">
                <div className="font-display text-3xl font-light text-coral mb-2">
                  {stats.connections}
                </div>
                <div className="font-mono text-xs uppercase tracking-wide text-kira-text-hint">
                  Connections
                </div>
              </div>
              <div className="text-center">
                <div className="font-display text-3xl font-light text-lime mb-2">
                  {stats.challenges}
                </div>
                <div className="font-mono text-xs uppercase tracking-wide text-kira-text-hint">
                  Challenges
                </div>
              </div>
              <div className="text-center">
                <div className="font-display text-3xl font-light text-coral mb-2">
                  {stats.icebreakers}
                </div>
                <div className="font-mono text-xs uppercase tracking-wide text-kira-text-hint">
                  Ice-breakers
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="mb-12 animate-fade-in-delay-2">
          <div className="font-mono text-xs text-lime uppercase tracking-widest mb-6 opacity-70">
            Quick Actions
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => onNavigate('buddy-matcher')}
              className="group bg-surface border border-coral-border rounded-2xl p-6 text-left transition-all duration-300 hover:border-coral-border-focus hover:bg-surface-hover hover:-translate-y-1"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-coral-glow rounded-full flex items-center justify-center">
                  <span className="text-coral text-xl">🤝</span>
                </div>
                <div className="bg-coral-badge border border-coral-border-subtle rounded-full px-3 py-1">
                  <span className="font-mono text-xs text-coral-muted uppercase tracking-wide">
                    Match
                  </span>
                </div>
              </div>
              <h3 className="font-display text-xl font-light text-kira-text-primary mb-2">
                Find Workout Buddy
              </h3>
              <p className="text-kira-text-secondary text-sm">
                Connect with gym-goers who share your schedule and goals
              </p>
            </button>

            <button
              onClick={() => onNavigate('ice-breakers')}
              className="group bg-surface border border-lime-border rounded-2xl p-6 text-left transition-all duration-300 hover:border-lime-border-focus hover:bg-surface-hover hover:-translate-y-1"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="w-12 h-12 bg-lime-glow rounded-full flex items-center justify-center">
                  <span className="text-lime text-xl">💬</span>
                </div>
                <div className="bg-lime-badge border border-lime-border-subtle rounded-full px-3 py-1">
                  <span className="font-mono text-xs text-lime-muted uppercase tracking-wide">
                    {isPro ? 'Unlimited' : '3 left'}
                  </span>
                </div>
              </div>
              <h3 className="font-display text-xl font-light text-kira-text-primary mb-2">
                Ice-breaker Prompts
              </h3>
              <p className="text-kira-text-secondary text-sm">
                Start conversations naturally with daily conversation starters
              </p>
            </button>
          </div>
        </div>

        {/* Recent Matches */}
        {recentMatches.length > 0 && (
          <div className="mb-12 animate-fade-in-delay-3">
            <div className="font-mono text-xs text-coral uppercase tracking-widest mb-6 opacity-70">
              Recent Connections
            </div>
            <div className="space-y-4">
              {recentMatches.map((match, index) => (
                <div
                  key={match.id}
                  className="relative bg-surface border border-coral-border rounded-2xl p-6 transition-all duration-300 hover:border-coral-border-focus hover:bg-surface-hover overflow-hidden"
                >
                  {/* Left Border Accent */}
                  <div className="absolute top-0 left-0 w-0.5 h-full bg-gradient-to-b from-coral to-lime opacity-40" />
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 bg-coral-glow rounded-full flex items-center justify-center">
                        <span className="text-coral text-lg">🏋️</span>
                      </div>
                      <div>
                        <div className="font-display text-lg font-light text-kira-text-primary">
                          {match.partnerName || 'Workout Partner'}
                        </div>
                        <div className="font-mono text-xs text-kira-text-hint uppercase tracking-wide">
                          {match.matchDate?.toDate?.()?.toLocaleDateString() || 'Recently matched'}
                        </div>
                      </div>
                    </div>
                    <button
                      onClick={() => onNavigate('chat', match.id)}
                      className="bg-coral-badge border border-coral-border rounded-full px-4 py-2 transition-all duration-200 hover:bg-coral-badge-hover hover:border-coral-border-focus hover:-translate-y-0.5 active:scale-95"
                    >
                      <span className="font-mono text-xs text-coral uppercase tracking-wide">
                        Chat
                      </span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Pro Status */}
        {!isPro && (
          <div className="animate-fade-in-delay-4">
            <div className="bg-gradient-to-r from-coral-glow to-lime-glow p-0.5 rounded-2xl">
              <div className="bg-kira rounded-2xl p-6 text-center">
                <div className="font-mono text-xs text-coral uppercase tracking-widest mb-3 opacity-70">
                  Upgrade Available
                </div>
                <h3 className="font-display text-2xl font-light text-kira-text-primary mb-3">
                  Unlock <span className="italic text-coral">unlimited</span> connections
                </h3>
                <p className="text-kira-text-secondary mb-6">
                  Get unlimited ice-breakers, advanced matching, and exclusive challenges
                </p>
                <button className="bg-coral-primary border border-coral-border-focus rounded-full px-8 py-3 transition-all duration-200 hover:bg-coral-primary-hover hover:-translate-y-0.5 active:scale-95">
                  <span className="font-mono text-xs text-kira-text-primary uppercase tracking-wide">
                    Upgrade to Pro - $4.99/mo
                  </span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Divider */}
        <div className="w-px h-8 bg-gradient-to-b from-transparent via-coral to-transparent mx-auto my-12 opacity-25" />

        {/* Footer */}
        <div className="text-center animate-fade-in-delay-5">
          <p className="font-mono text-xs text-kira-text-hint uppercase tracking-widest">
            Building connections, one workout at a time
          </p>
        </div>
      </div>

      <style jsx>{`
        .bg-kira { background: #0b0b0f; }
        .bg-surface { background: rgba(240, 122, 106, 0.04); }
        .bg-surface-hover { background: rgba(240, 122, 106, 0.06); }
        
        .text-kira-text-primary { color: rgba(245, 240, 250, 0.92); }
        .text-kira-text-secondary { color: rgba(245, 240, 250, 0.45); }
        .text-kira-text-hint { color: rgba(245, 240, 250, 0.2); }
        
        .text-coral { color: #f07a6a; }
        .text-lime { color: #aadc78; }
        .text-coral-muted { color: rgba(240, 122, 106, 0.5); }
        .text-lime-muted { color: rgba(170, 220, 120, 0.5); }
        
        .border-coral-border { border-color: rgba(240, 122, 106, 0.18); }
        .border-coral-border-focus { border-color: rgba(240, 122, 106, 0.45); }
        .border-coral-border-subtle { border-color: rgba(240, 122, 106, 0.15); }
        .border-lime-border { border-color: rgba(170, 220, 120, 0.18); }
        .border-lime-border-focus { border-color: rgba(170, 220, 120, 0.45); }
        .border-lime-border-subtle { border-color: rgba(170, 220, 120, 0.15); }
        
        .bg-coral-glow { background: rgba(240, 122, 106, 0.1); }
        .bg-lime-glow { background: rgba(170, 220, 120, 0.1); }
        .bg-coral-badge { background: rgba(240, 122, 106, 0.06); }
        .bg-coral-badge-hover { background: rgba(240, 122, 106, 0.12); }
        .bg-lime-badge { background: rgba(170, 220, 120, 0.06); }
        .bg-coral-primary { background: rgba(240, 122, 106, 0.15); }
        .bg-coral-primary-hover { background: rgba(240, 122, 106, 0.25); }
        
        .bg-gradient-radial { background: radial-gradient(ellipse, var(--tw-gradient-from), var(--tw-gradient-to)); }
        .from-coral-glow { --tw-gradient-from: rgba(240, 122, 106, 0.08); }
        .from-lime-glow { --tw-gradient-from: rgba(170, 220, 120, 0.05); }
        .to-transparent { --tw-gradient-to: transparent; }
        
        .font-display { font-family: 'Cormorant Garamond', 'Noto Serif JP', Georgia, serif; }
        .font-mono { font-family: 'Space Mono', 'Courier New', monospace; }
        
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(12px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        .animate-fade-in { animation: fadeInUp 0.6s ease both; }
        .animate-fade-in-delay-1 { animation: fadeInUp 0.6s ease 0.15s both; }
        .animate-fade-in-delay-2 { animation: fadeInUp 0.6s ease 0.3s both; }
        .animate-fade-in-delay-3 { animation: fadeInUp 0.6s ease 0.45s both; }
        .animate-fade-in-delay-4 { animation: fadeInUp 0.6s ease 0.6s both; }
        .animate-fade-in-delay-5 { animation: fadeInUp 0.6s ease 0.75s both; }
      `}</style>
    </div>
  );
};

export default Dashboard;