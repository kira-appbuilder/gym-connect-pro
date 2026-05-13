import { useState, useEffect } from 'react'
import { auth } from './lib/firebase'
import { signInAnonymously, onAuthStateChanged, signOut } from 'firebase/auth'
import { checkEntitlements } from './lib/revenuecat'
import Auth from './components/Auth'
import Dashboard from './components/Dashboard'

function App() {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isPro, setIsPro] = useState(false)
  const [language, setLanguage] = useState('en')
  const [error, setError] = useState('')
  const [feedback, setFeedback] = useState('')
  const [showFeedback, setShowFeedback] = useState(false)

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setUser(user)
      if (user) {
        // Check subscription status
        const proStatus = await checkEntitlements()
        setIsPro(proStatus)
      }
      setLoading(false)
    })

    return () => unsubscribe()
  }, [])

  const handleAnonymousAuth = async () => {
    try {
      await signInAnonymously(auth)
    } catch (error) {
      setError('認証に失敗しました / Authentication failed')
    }
  }

  const handleSignOut = async () => {
    try {
      await signOut(auth)
    } catch (error) {
      setError('サインアウトに失敗しました / Sign out failed')
    }
  }

  const submitFeedback = () => {
    // Send feedback to analytics/support system
    console.log('Feedback submitted:', feedback)
    setFeedback('')
    setShowFeedback(false)
    // Show success message
    setTimeout(() => setError(''), 3000)
  }

  const reportError = (errorMsg) => {
    // Send error report
    console.error('Error reported:', errorMsg)
    setError(language === 'ja' ? 'エラーが報告されました' : 'Error reported')
    setTimeout(() => setError(''), 3000)
  }

  if (loading) {
    return (
      <div className="app">
        <div className="background-glow top" />
        <div className="loading-container">
          <div className="loading-spinner" />
          <p className="loading-text">
            {language === 'ja' ? '読み込み中...' : 'Loading...'}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="app">
      <div className="background-glow top" />
      <div className="background-glow bottom" />
      
      {/* Language Toggle */}
      <div className="language-toggle">
        <button 
          className={`lang-btn ${language === 'en' ? 'active' : ''}`}
          onClick={() => setLanguage('en')}
        >
          EN
        </button>
        <button 
          className={`lang-btn ${language === 'ja' ? 'active' : ''}`}
          onClick={() => setLanguage('ja')}
        >
          JA
        </button>
      </div>

      {/* Error Display */}
      {error && (
        <div className="error-banner fade-in">
          <span>{error}</span>
          <button onClick={() => setError('')}>×</button>
        </div>
      )}

      {/* Main Content */}
      {!user ? (
        <Auth 
          onAnonymousAuth={handleAnonymousAuth} 
          language={language}
          onError={reportError}
        />
      ) : (
        <Dashboard 
          user={user}
          isPro={isPro}
          language={language}
          onSignOut={handleSignOut}
          onError={reportError}
          onUpgrade={() => setIsPro(true)}
        />
      )}

      {/* Feedback Widget */}
      <div className="feedback-widget">
        {!showFeedback ? (
          <button 
            className="feedback-trigger pill-btn"
            onClick={() => setShowFeedback(true)}
          >
            <span className="feedback-icon">💭</span>
            {language === 'ja' ? 'フィードバック' : 'Feedback'}
          </button>
        ) : (
          <div className="feedback-form card fade-in">
            <div className="feedback-header">
              <h4>{language === 'ja' ? 'フィードバック' : 'Feedback'}</h4>
              <button 
                className="close-btn"
                onClick={() => setShowFeedback(false)}
              >
                ×
              </button>
            </div>
            <textarea
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder={language === 'ja' ? 'ご意見をお聞かせください...' : 'Share your thoughts...'}
              className="feedback-input"
            />
            <div className="feedback-actions">
              <button 
                className="pill-btn secondary"
                onClick={() => setShowFeedback(false)}
              >
                {language === 'ja' ? 'キャンセル' : 'Cancel'}
              </button>
              <button 
                className="pill-btn primary"
                onClick={submitFeedback}
                disabled={!feedback.trim()}
              >
                {language === 'ja' ? '送信' : 'Send'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Footer */}
      <footer className="app-footer">
        <div className="footer-divider" />
        <p className="footer-text">
          {language === 'ja' 
            ? 'つながる力。共に成長する。' 
            : 'Connect naturally. Grow together.'
          }
        </p>
        <div className="footer-meta">
          <span className="app-version">GymConnect Pro v1.0</span>
          <span className="status-dot" />
          <span className="user-status">
            {isPro ? 'PRO' : 'FREE'}
          </span>
        </div>
      </footer>
    </div>
  )
}

export default App