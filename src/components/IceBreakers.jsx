import { useState, useEffect } from 'react';
import { useAuthState } from 'react-firebase-hooks/auth';
import { auth, db } from '../lib/firebase.js';
import { doc, getDoc, updateDoc, arrayUnion, increment } from 'firebase/firestore';
import { checkEntitlements } from '../lib/revenuecat.js';

const IceBreakers = ({ onBack }) => {
  const [user] = useAuthState(auth);
  const [isPro, setIsPro] = useState(false);
  const [dailyUsage, setDailyUsage] = useState(0);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState('general');
  const [currentPrompts, setCurrentPrompts] = useState([]);
  const [usedPrompts, setUsedPrompts] = useState([]);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);

  const categories = {
    general: { name: 'General', emoji: '💬', color: 'coral' },
    fitness: { name: 'Fitness Goals', emoji: '🎯', color: 'lime' },
    workout: { name: 'Workout Style', emoji: '🏋️', color: 'coral' },
    motivation: { name: 'Motivation', emoji: '🔥', color: 'lime' },
    lifestyle: { name: 'Lifestyle', emoji: '🌟', color: 'coral', pro: true },
    challenges: { name: 'Challenges', emoji: '⚡', color: 'lime', pro: true }
  };

  const prompts = {
    general: [
      "What's your favorite workout playlist song right now?",
      "Do you prefer morning or evening workouts, and why?",
      "What's the best fitness advice you've ever received?",
      "How do you stay motivated on difficult days?",
      "What's your go-to post-workout snack?"
    ],
    fitness: [
      "What fitness goal are you working toward this year?",
      "How has your relationship with fitness changed over time?",
      "What achievement are you most proud of in your fitness journey?",
      "What's a fitness milestone you're excited to reach?",
      "How do you track your progress?"
    ],
    workout: [
      "What's your favorite exercise and why?",
      "Do you prefer strength training or cardio?",
      "What's a new exercise you'd like to try?",
      "How do you structure your workout week?",
      "What's your favorite gym equipment?"
    ],
    motivation: [
      "What motivates you to keep showing up?",
      "How do you push through plateaus?",
      "What's your why for staying active?",
      "Who inspires your fitness journey?",
      "How do you celebrate fitness wins?"
    ],
    lifestyle: [
      "How do you balance fitness with a busy schedule?",
      "What role does nutrition play in your routine?",
      "How do you recover and take care of your body?",
      "What's your sleep routine like?",
      "How has fitness impacted other areas of your life?"
    ],
    challenges: [
      "What's the biggest challenge you've overcome in fitness?",
      "How do you deal with workout setbacks?",
      "What would you tell someone just starting their journey?",
      "How do you handle comparison with others?",
      "What's a fear you've conquered through fitness?"
    ]
  };

  useEffect(() => {
    if (user) {
      checkProStatus();
      loadUserData();
      generatePrompts();
    }
  }, [user, selectedCategory]);

  const checkProStatus = async () => {
    const proStatus = await checkEntitlements();
    setIsPro(proStatus);
  };

  const loadUserData = async () => {
    try {
      const userDoc = await getDoc(doc(db, 'users', user.uid));
      if (userDoc.exists()) {
        const data = userDoc.data();
        setDailyUsage(data.dailyIcebreakerUsage || 0);
        setUsedPrompts(data.usedPrompts || []);
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generatePrompts = () => {
    const categoryPrompts = prompts[selectedCategory] || [];
    const availablePrompts = categoryPrompts.filter(prompt => !usedPrompts.includes(prompt));
    
    // If all prompts used, reset for this category
    const finalPrompts = availablePrompts.length > 0 ? availablePrompts : categoryPrompts;
    
    // Shuffle and take 3
    const shuffled = [...finalPrompts].sort(() => 0.5 - Math.random());
    setCurrentPrompts(shuffled.slice(0, 3));
  };

  const usePrompt = async (prompt) => {
    if (!isPro && dailyUsage >= 3) {
      setShowUpgradeModal(true);
      return;
    }

    try {
      // Update usage and used prompts
      await updateDoc(doc(db, 'users', user.uid), {
        dailyIcebreakerUsage: increment(1),
        usedPrompts: arrayUnion(prompt),
        lastPromptUsed: new Date()
      });
      
      // Update local state
      setDailyUsage(prev => prev + 1);
      setUsedPrompts(prev => [...prev, prompt]);
      
      // Remove used prompt from current prompts
      setCurrentPrompts(prev => prev.filter(p => p !== prompt));
      
      // Show success message or navigate to chat
      alert('Great choice! This ice-breaker has been added to your conversation starters.');
    } catch (error) {
      console.error('Error using prompt:', error);
    }
  };

  const handleCategoryChange = (category) => {
    if (categories[category].pro && !isPro) {
      setShowUpgradeModal(true);
      return;
    }
    setSelectedCategory(category);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-kira flex items-center justify-center">
        <div className="text-kira-text-secondary font-mono text-xs uppercase tracking-wide">
          Crafting conversation starters...
        </div>
      </div>
    );
  }

  const currentCategory = categories[selectedCategory];
  const remainingUsage = isPro ? '∞' : Math.max(0, 3 - dailyUsage);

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
            Daily Conversation Starters
          </div>
          <h1 className="font-display text-5xl font-light text-kira-text-primary mb-4">
            Break the{' '}
            <span className="italic text-lime">Ice</span>
          </h1>
          <p className="text-kira-text-secondary text-lg leading-relaxed mb-6">
            自然な会話のきっかけを見つけよう
          </p>
          
          {/* Usage Counter */}
          <div className="bg-surface border border-coral-border rounded-2xl p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-3 h-3 bg-lime rounded-full animate-pulse" />
                <span className="font-mono text-xs text-kira-text-hint uppercase tracking-wide">
                  Today's Usage
                </span>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-display text-2xl font-light text-lime">
                  {remainingUsage}
                </span>
                <span className="font-mono text-xs text-kira-text-hint uppercase tracking-wide">
                  {isPro ? 'Unlimited' : 'remaining'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Categories */}
        <div className="mb-12 animate-fade-in-delay-1">
          <div className="font-mono text-xs text-lime uppercase tracking-widest mb-6 opacity-70">
            Conversation Topics
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {Object.entries(categories).map(([key, category]) => {
              const isActive = selectedCategory === key;
              const isLocked = category.pro && !isPro;
              
              return (
                <button
                  key={key}
                  onClick={() => handleCategoryChange(key)}
                  disabled={isLocked}
                  className={`relative p-4 rounded-xl border transition-all duration-200 ${
                    isActive
                      ? `bg-${category.color}-primary border-${category.color}-border-focus`
                      : `bg-surface border-${category.color}-border hover:border-${category.color}-border-focus hover:bg-surface-hover`
                  } ${isLocked ? 'opacity-50' : 'hover:-translate-y-0.5 active:scale-95'}`}
                >
                  {isLocked && (
                    <div className="absolute top-2 right-2">
                      <span className="text-xs">🔒</span>
                    </div>
                  )}
                  <div className="text-2xl mb-2">{category.emoji}</div>
                  <div className="font-mono text-xs text-kira-text-primary uppercase tracking-wide">
                    {category.name}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Current Prompts */}
        <div className="mb-12 animate-fade-in-delay-2">
          <div className="flex items-center justify-between mb-6">
            <div className="font-mono text-xs text-coral uppercase tracking-widest opacity-70">
              {currentCategory.name} Ice-breakers
            </div>
            <button
              onClick={generatePrompts}
              className="font-mono text-xs text-lime uppercase tracking-wide hover:text-lime-bright transition-colors duration-200"
            >
              Refresh ↻
            </button>
          </div>
          
          {currentPrompts.length === 0 ? (
            <div className="bg-surface border border-coral-border rounded-2xl p-8 text-center">
              <div className="text-6xl mb-4">🔄</div>
              <h3 className="font-display text-xl font-light text-kira-text-primary mb-3">
                Generating new prompts...
              </h3>
              <button
                onClick={generatePrompts}
                className="bg-coral-primary border border-coral-border-focus rounded-full px-6 py-3 transition-all duration-200 hover:bg-coral-primary-hover hover:-translate-y-0.5 active:scale-95"
              >
                <span className="font-mono text-xs text-kira-text-primary uppercase tracking-wide">
                  Refresh Prompts
                </span>
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {currentPrompts.map((prompt, index) => (
                <div
                  key={prompt}
                  className="relative bg-surface border border-coral-border rounded-2xl p-6 transition-all duration-300 hover:border-coral-border-focus hover:bg-surface-hover overflow-hidden animate-fade-in"
                  style={{ animationDelay: `${index * 0.1}s` }}
                >
                  {/* Left Border Accent */}
                  <div className="absolute top-0 left-0 w-0.5 h-full bg-gradient-to-b from-coral to-lime opacity-40" />
                  
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-coral-glow rounded-full flex items-center justify-center flex-shrink-0 mt-1">
                      <span className="text-coral text-lg">{currentCategory.emoji}</span>
                    </div>
                    
                    <div className="flex-1">
                      <p className="font-display text-lg font-light text-kira-text-primary leading-relaxed mb-4">
                        "{prompt}"
                      </p>
                      
                      <div className="flex items-center justify-between">
                        <div className="font-mono text-xs text-kira-text-hint uppercase tracking-wide">
                          Ice-breaker #{index + 1}
                        </div>
                        
                        <button
                          onClick={() => usePrompt(prompt)}
                          disabled={!isPro && dailyUsage >= 3}
                          className={`bg-coral-primary border border-coral-border-focus rounded-full px-4 py-2 transition-all duration-200 ${
                            !isPro && dailyUsage >= 3
                              ? 'opacity-50 cursor-not-allowed'
                              : 'hover:bg-coral-primary-hover hover:-translate-y-0.5 active:scale-95'
                          }`}
                        >
                          <span className="font-mono text-xs text-kira-text-primary uppercase tracking-wide">
                            {!isPro && dailyUsage >= 3 ? 'Upgrade' : 'Use This'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Challenge System */}
        <div className="mb-12 animate-fade-in-delay-3">
          <div className="bg-gradient-to-r from-coral-glow to-lime-glow p-0.5 rounded-2xl">
            <div className="bg-kira rounded-2xl p-6">
              <div className="flex items-center gap-3 mb-4">
                <span className="text-2xl">⚡</span>
                <div>
                  <div className="font-display text-xl font-light text-kira-text-primary">
                    Conversation Challenge
                  </div>
                  <div className="font-mono text-xs text-kira-text-hint uppercase tracking-wide">
                    Weekly Goal: Start 3 New Conversations
                  </div>
                </div>
              </div>
              
              <div className="flex items-center gap-4 mb-4">
                <div className="flex-1 bg-surface rounded-full h-2 overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-coral to-lime transition-all duration-500"
                    style={{ width: `${Math.min(100, (dailyUsage / 3) * 100)}%` }}
                  />
                </div>
                <div className="font-mono text-xs text-lime uppercase tracking-wide">
                  {Math.min(dailyUsage, 3)}/3
                </div>
              </div>
              
              <p className="text-kira-text-secondary text-sm">
                Each conversation you start brings you closer to building meaningful gym connections
              </p>
            </div>
          </div>
        </div>

        {/* Pro Upgrade Modal */}
        {showUpgradeModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-surface border border-coral-border rounded-2xl p-8 m-6 max-w-md">
              <div className="text-center">
                <div className="text-6xl mb-4">🚀</div>
                <h3 className="font-display text-2xl font-light text-kira-text-primary mb-4">
                  <span className="italic text-coral">Unlimited</span> Ice-breakers
                </h3>
                <p className="text-kira-text-secondary mb-6">
                  Get unlimited daily prompts, premium categories, and exclusive conversation challenges
                </p>
                <div className="space-y-3">
                  <div className="flex items-center gap-3 text-sm text-kira-text-secondary">
                    <span className="text-lime">✓</span>
                    Unlimited daily ice-breakers
                  </div>
                  <div className="flex items-center gap-3 text-sm text-kira-text-secondary">
                    <span className="text-lime">✓</span>
                    Premium conversation categories
                  </div>
                  <div className="flex items-center gap-3 text-sm text-kira-text-secondary">
                    <span className="text-lime">✓</span>
                    Exclusive challenge modes
                  </div>
                </div>
                <div className="flex gap-3 mt-8">
                  <button
                    onClick={() => setShowUpgradeModal(false)}
                    className="flex-1 bg-surface border border-coral-border rounded-full px-4 py-3 transition-all duration-200 hover:bg-surface-hover"
                  >
                    <span className="font-mono text-xs text-kira-text-secondary uppercase tracking-wide">
                      Maybe Later
                    </span>
                  </button>
                  <button className="flex-1 bg-coral-primary border border-coral-border-focus rounded-full px-4 py-3 transition-all duration-200 hover:bg-coral-primary-hover">
                    <span className="font-mono text-xs text-kira-text-primary uppercase tracking-wide">
                      Upgrade - $4.99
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
        .text-lime-bright { color: #c4f095; }
        
        .border-coral-border { border-color: rgba(240, 122, 106, 0.18); }
        .border-coral-border-focus { border-color: rgba(240, 122, 106, 0.45); }
        .border-lime-border { border-color: rgba(170, 220, 120, 0.18); }
        .border-lime-border-focus { border-color: rgba(170, 220, 120, 0.45); }
        
        .bg-coral-glow { background: rgba(240, 122, 106, 0.1); }
        .bg-lime-glow { background: rgba(170, 220, 120, 0.1); }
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
        
        @keyframes pulse {
          0%, 100% { opacity: 0.3; }
          50% { opacity: 0.8; }
        }
        
        .animate-fade-in { animation: fadeInUp 0.6s ease both; }
        .animate-fade-in-delay-1 { animation: fadeInUp 0.6s ease 0.15s both; }
        .animate-fade-in-delay-2 { animation: fadeInUp 0.6s ease 0.3s both; }
        .animate-fade-in-delay-3 { animation: fadeInUp 0.6s ease 0.45s both; }
        .animate-pulse { animation: pulse 2s infinite; }
      `}</style>
    </div>
  );
};

export default IceBreakers;