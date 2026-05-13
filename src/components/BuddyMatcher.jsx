import { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../lib/firebase.js';
import { collection, query, where, getDocs, addDoc, doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { checkEntitlements } from '../lib/revenuecat.js';

const BuddyMatcher = ({ onBack }) => {
  const [user] = useAuthState(auth);
  const [isPro, setIsPro] = useState(false);
  const [loading, setLoading] = useState(true);
  const [potentialMatches, setPotentialMatches] = useState([]);
  const [filters, setFilters] = useState({
    gymLocation: '',
    experienceLevel: '',
    workoutStyle: '',
    timePreference: '',
    fitnessGoals: []
  });
  const [showProModal, setShowProModal] = useState(false);

  useEffect(() => {
    if (user) {
      checkProStatus();
      loadMatches();
    }
  }, [user]);

  const checkProStatus = async () => {
    const proStatus = await checkEntitlements();
    setIsPro(proStatus);
  };

  const loadMatches = async () => {
    try {
      setLoading(true);
      
      // Get current user's profile
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      const userData = userDoc.data();
      
      // Query for potential matches based on basic criteria
      let matchQuery = query(collection(db, 'users'));
      
      if (filters.gymLocation) {
        matchQuery = query(matchQuery, where('gymLocation', '==', filters.gymLocation));
      }
      
      const matchesSnapshot = await getDocs(matchQuery);
      const matches = matchesSnapshot.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(match => match.id !== user.uid); // Exclude self
      
      // Apply additional filtering logic
      const filteredMatches = matches.filter(match => {
        if (filters.experienceLevel && match.experienceLevel !== filters.experienceLevel) {
          return false;
        }
        if (filters.workoutStyle && !match.workoutStyles?.includes(filters.workoutStyle)) {
          return false;
        }
        return true;
      });
      
      setPotentialMatches(filteredMatches);
    } catch (error) {
      console.error('Error loading matches:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFilterChange = (filterType, value) => {
    if (!isPro && (filterType === 'experienceLevel' || filterType === 'workoutStyle' || filterType === 'timePreference')) {
      setShowProModal(true);
      return;
    }
    
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }));
  };

  const sendMatchRequest = async (targetUserId) => {
    try {
      await addDoc(collection(db, 'matchRequests'), {
        from: user.uid,
        to: targetUserId,
        timestamp: new Date(),
        status: 'pending'
      });
      
      // Update UI to show request sent
      setPotentialMatches(prev => 
        prev.map(match => 
          match.id === targetUserId 
            ? { ...match, requestSent: true }
            : match
        )
      );
    } catch (error) {
      console.error('Error sending match request:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-kira flex items-center justify-center">
        <div className="text-kira-text-secondary font-mono text-xs uppercase tracking-wide">
          Finding your perfect workout buddy...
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
          <button
            onClick={onBack}
            className="mb-6 text-coral hover:text-coral-bright transition-colors duration-200"
          >
            <span className="font-mono text-xs uppercase tracking-widest">← Back</span>
          </button>
          
          <div className="font-mono text-xs text-coral uppercase tracking-widest mb-3 opacity-70">
            Smart Matching System
          </div>
          <h1 className="font-display text-5xl font-light text-kira-text-primary mb-4">
            Find Your Perfect{' '}
            <span className="italic text-lime">Workout Buddy</span>
          </h1>
          <p className="text-kira-text-secondary text-lg leading-relaxed">
            運命のトレーニングパートナーを見つけよう
          </p>
        </div>

        {/* Filters */}
        <div className="mb-12 animate-fade-in-delay-1">
          <div className="bg-surface border border-coral-border rounded-2xl p-6">
            <div className="font-mono text-xs text-lime uppercase tracking-widest mb-4 opacity-70">
              Matching Preferences
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Gym Location (Free) */}
              <div>
                <label className="block font-mono text-xs text-kira-text-hint uppercase tracking-wide mb-2">
                  Gym Location
                </label>
                <select
                  value={filters.gymLocation}
                  onChange={(e) => handleFilterChange('gymLocation', e.target.value)}
                  className="w-full bg-surface border border-coral-border rounded-xl px-4 py-3 text-kira-text-primary transition-all duration-300 focus:border-coral-border-focus focus:bg-surface-hover focus:outline-none"
                >
                  <option value="">Any Location</option>
                  <option value="downtown">Downtown Fitness</option>
                  <option value="westside">Westside Gym</option>
                  <option value="university">University Recreation</option>
                  <option value="24hour">24 Hour Fitness</option>
                </select>
              </div>

              {/* Experience Level (Pro) */}
              <div className="relative">
                <label className="block font-mono text-xs text-kira-text-hint uppercase tracking-wide mb-2">
                  Experience Level
                  {!isPro && (
                    <span className="ml-2 bg-coral-badge border border-coral-border-subtle rounded-full px-2 py-0.5">
                      <span className="font-mono text-xs text-coral-muted uppercase tracking-wide">Pro</span>
                    </span>
                  )}
                </label>
                <select
                  value={filters.experienceLevel}
                  onChange={(e) => handleFilterChange('experienceLevel', e.target.value)}
                  disabled={!isPro}
                  className={`w-full bg-surface border border-coral-border rounded-xl px-4 py-3 text-kira-text-primary transition-all duration-300 focus:border-coral-border-focus focus:bg-surface-hover focus:outline-none ${!isPro ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <option value="">Any Level</option>
                  <option value="beginner">Beginner (0-1 year)</option>
                  <option value="intermediate">Intermediate (1-3 years)</option>
                  <option value="advanced">Advanced (3+ years)</option>
                </select>
              </div>

              {/* Workout Style (Pro) */}
              <div>
                <label className="block font-mono text-xs text-kira-text-hint uppercase tracking-wide mb-2">
                  Workout Style
                  {!isPro && (
                    <span className="ml-2 bg-coral-badge border border-coral-border-subtle rounded-full px-2 py-0.5">
                      <span className="font-mono text-xs text-coral-muted uppercase tracking-wide">Pro</span>
                    </span>
                  )}
                </label>
                <select
                  value={filters.workoutStyle}
                  onChange={(e) => handleFilterChange('workoutStyle', e.target.value)}
                  disabled={!isPro}
                  className={`w-full bg-surface border border-coral-border rounded-xl px-4 py-3 text-kira-text-primary transition-all duration-300 focus:border-coral-border-focus focus:bg-surface-hover focus:outline-none ${!isPro ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <option value="">Any Style</option>
                  <option value="strength">Strength Training</option>
                  <option value="cardio">Cardio Focus</option>
                  <option value="crossfit">CrossFit</option>
                  <option value="yoga">Yoga/Flexibility</option>
                  <option value="powerlifting">Powerlifting</option>
                </select>
              </div>

              {/* Time Preference (Pro) */}
              <div>
                <label className="block font-mono text-xs text-kira-text-hint uppercase tracking-wide mb-2">
                  Preferred Time
                  {!isPro && (
                    <span className="ml-2 bg-coral-badge border border-coral-border-subtle rounded-full px-2 py-0.5">
                      <span className="font-mono text-xs text-coral-muted uppercase tracking-wide">Pro</span>
                    </span>
                  )}
                </label>
                <select
                  value={filters.timePreference}
                  onChange={(e) => handleFilterChange('timePreference', e.target.value)}
                  disabled={!isPro}
                  className={`w-full bg-surface border border-coral-border rounded-xl px-4 py-3 text-kira-text-primary transition-all duration-300 focus:border-coral-border-focus focus:bg-surface-hover focus:outline-none ${!isPro ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <option value="">Any Time</option>
                  <option value="morning">Morning (6-9 AM)</option>
                  <option value="midday">Midday (12-2 PM)</option>
                  <option value="evening">Evening (6-9 PM)</option>
                  <option value="night">Night (9 PM+)</option>
                </select>
              </div>
            </div>
            
            <button
              onClick={loadMatches}
              className="mt-6 bg-coral-primary border border-coral-border-focus rounded-full px-6 py-3 transition-all duration-200 hover:bg-coral-primary-hover hover:-translate-y-0.5 active:scale-95"
            >
              <span className="font-mono text-xs text-kira-text-primary uppercase tracking-wide">
                Update Matches
              </span>
            </button>
          </div>
        </div>

        {/* Matches */}
        <div className="mb-12 animate-fade-in-delay-2">
          <div className="font-mono text-xs text-lime uppercase tracking-widest mb-6 opacity-70">
            {potentialMatches.length} Potential Matches
          </div>
          
          {potentialMatches.length === 0 ? (
            <div className="bg-surface border border-coral-border rounded-2xl p-8 text-center">
              <div className="text-6xl mb-4">🔍</div>
              <h3 className="font-display text-xl font-light text-kira-text-primary mb-3">
                No matches found
              </h3>
              <p className="text-kira-text-secondary">
                Try adjusting your filters or check back later for new members
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {potentialMatches.map((match, index) => (
                <div
                  key={match.id}
                  className="relative bg-surface border border-coral-border rounded-2xl p-6 transition-all duration-300 hover:border-coral-border-focus hover:bg-surface-hover overflow-hidden animate-fade-in"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  {/* Left Border Accent */}
                  <div className="absolute top-0 left-0 w-0.5 h-full bg-gradient-to-b from-coral to-lime opacity-40" />
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-start gap-4">
                      <div className="w-16 h-16 bg-coral-glow rounded-2xl flex items-center justify-center">
                        <span className="text-coral text-2xl">
                          {match.gender === 'female' ? '👩‍🏋️' : '👨‍🏋️'}
                        </span>
                      </div>
                      
                      <div className="flex-1">
                        <h3 className="font-display text-xl font-light text-kira-text-primary mb-1">
                          {match.name || 'Anonymous Athlete'}
                        </h3>
                        
                        <div className="flex flex-wrap gap-2 mb-3">
                          {match.experienceLevel && (
                            <span className="bg-lime-badge border border-lime-border-subtle rounded-full px-2 py-1">
                              <span className="font-mono text-xs text-lime-muted uppercase tracking-wide">
                                {match.experienceLevel}
                              </span>
                            </span>
                          )}
                          {match.primaryGoal && (
                            <span className="bg-coral-badge border border-coral-border-subtle rounded-full px-2 py-1">
                              <span className="font-mono text-xs text-coral-muted uppercase tracking-wide">
                                {match.primaryGoal}
                              </span>
                            </span>
                          )}
                        </div>
                        
                        <p className="text-kira-text-secondary text-sm mb-2">
                          {match.bio || 'Looking for a reliable workout partner to stay motivated!'}
                        </p>
                        
                        <div className="font-mono text-xs text-kira-text-hint uppercase tracking-wide">
                          📍 {match.gymLocation || 'Multiple locations'} • 
                          🕐 {match.preferredTime || 'Flexible schedule'}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex flex-col gap-2">
                      {match.requestSent ? (
                        <div className="bg-lime-badge border border-lime-border rounded-full px-4 py-2">
                          <span className="font-mono text-xs text-lime uppercase tracking-wide">
                            Request Sent
                          </span>
                        </div>
                      ) : (
                        <button
                          onClick={() => sendMatchRequest(match.id)}
                          className="bg-coral-primary border border-coral-border-focus rounded-full px-4 py-2 transition-all duration-200 hover:bg-coral-primary-hover hover:-translate-y-0.5 active:scale-95"
                        >
                          <span className="font-mono text-xs text-kira-text-primary uppercase tracking-wide">
                            Connect
                          </span>
                        </button>
                      )}
                      
                      <div className="text-center">
                        <div className="font-display text-lg font-light text-lime">
                          {Math.floor(Math.random() * 100)}%
                        </div>
                        <div className="font-mono text-xs text-kira-text-hint uppercase tracking-wide">
                          Match
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Pro Upgrade Modal */}
        {showProModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-surface border border-coral-border rounded-2xl p-8 m-6 max-w-md">
              <div className="text-center">
                <div className="text-6xl mb-4">🔒</div>
                <h3 className="font-display text-2xl font-light text-kira-text-primary mb-4">
                  <span className="italic text-coral">Advanced</span> Matching
                </h3>
                <p className="text-kira-text-secondary mb-6">
                  Unlock precision filtering by experience level, workout style, and schedule preferences
                </p>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowProModal(false)}
                    className="flex-1 bg-surface border border-coral-border rounded-full px-4 py-3 transition-all duration-200 hover:bg-surface-hover"
                  >
                    <span className="font-mono text-xs text-kira-text-secondary uppercase tracking-wide">
                      Maybe Later
                    </span>
                  </button>
                  <button className="flex-1 bg-coral-primary border border-coral-border-focus rounded-full px-4 py-3 transition-all duration-200 hover:bg-coral-primary-hover">
                    <span className="font-mono text-xs text-kira-text-primary uppercase tracking-wide">
                      Upgrade Pro
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .bg-kira { background: #0b0b0f; }
        .bg-surface { background: rgba(240, 122, 106, 0.04); }
        .bg-surface-hover { background: rgba(240, 122, 106, 0.06); }
        
        .text-kira-text-primary { color: rgba(245, 240, 250, 0.92); }
        .text-kira-text-secondary { color: rgba(245, 240, 250, 0.45); }
        .text-kira-text-hint { color: rgba(245, 240, 250, 0.2); }
        
        .text-coral { color: #f07a6a; }
        .text-coral-bright { color: #ff8a78; }
        .text-lime { color: #aadc78; }
        .text-coral-muted { color: rgba(240, 122, 106, 0.5); }
        .text-lime-muted { color: rgba(170, 220, 120, 0.5); }
        
        .border-coral-border { border-color: rgba(240, 122, 106, 0.18); }
        .border-coral-border-focus { border-color: rgba(240, 122, 106, 0.45); }
        .border-coral-border-subtle { border-color: rgba(240, 122, 106, 0.15); }
        .border-lime-border-subtle { border-color: rgba(170, 220, 120, 0.15); }
        
        .bg-coral-glow { background: rgba(240, 122, 106, 0.1); }
        .bg-lime-glow { background: rgba(170, 220, 120, 0.1); }
        .bg-coral-badge { background: rgba(240, 122, 106, 0.06); }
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
      `}</style>
    </div>
  );
};

export default BuddyMatcher;