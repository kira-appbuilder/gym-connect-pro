import React, { useState, useEffect } from 'react';
import { signInAnonymousUser, createUser, signInUser, auth } from '../lib/firebase';
import { onAuthStateChanged } from 'firebase/auth';
import revenueCat from '../lib/revenuecat';

const Auth = ({ onAuthSuccess }) => {
  const [mode, setMode] = useState('welcome'); // welcome, signin, signup
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [language, setLanguage] = useState('en');

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      if (user) {
        try {
          await revenueCat.initialize(user.uid);
          onAuthSuccess(user);
        } catch (error) {
          console.error('RevenueCat initialization failed:', error);
          onAuthSuccess(user); // Continue without RevenueCat
        }
      }
    });

    return () => unsubscribe();
  }, [onAuthSuccess]);

  const handleAnonymousSignIn = async () => {
    setLoading(true);
    setError('');
    
    try {
      await signInAnonymousUser();
    } catch (error) {
      setError(language === 'ja' ? 'ログインに失敗しました' : 'Sign in failed. Please try again.');
      console.error('Anonymous sign in error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEmailAuth = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      if (mode === 'signup') {
        await createUser(formData.email, formData.password);
      } else {
        await signInUser(formData.email, formData.password);
      }
    } catch (error) {
      const errorMessage = language === 'ja' 
        ? (mode === 'signup' ? 'アカウント作成に失敗しました' : 'ログインに失敗しました')
        : (mode === 'signup' ? 'Account creation failed' : 'Sign in failed');
      setError(errorMessage);
      console.error('Email auth error:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const text = {
    en: {
      title: 'GymConnect Pro',
      subtitle: 'Connect naturally. Train together.',
      japanese: '自然に繋がる。共に鍛える。',
      welcomeText: 'The social fitness platform designed for introverted gym-goers who want meaningful workout connections.',
      anonymousBtn: 'Start Anonymously',
      emailBtn: 'Continue with Email',
      signinBtn: 'Sign In',
      signupBtn: 'Create Account',
      email: 'Email',
      password: 'Password',
      backBtn: 'Back',
      switchToSignup: 'Need an account? Sign up',
      switchToSignin: 'Have an account? Sign in',
      features: [
        'Anonymous ice-breaker prompts',
        'Smart workout buddy matching',
        'Gamified social challenges',
        'Real-time chat with matches'
      ]
    },
    ja: {
      title: 'GymConnect Pro',
      subtitle: '自然に繋がる。共に鍛える。',
      japanese: 'Connect naturally. Train together.',
      welcomeText: '内向的なジム通いの方のための、意味のあるワークアウトコネクションを築くソーシャルフィットネスプラットフォーム。',
      anonymousBtn: '匿名で開始',
      emailBtn: 'メールで続行',
      signinBtn: 'サインイン',
      signupBtn: 'アカウント作成',
      email: 'メールアドレス',
      password: 'パスワード',
      backBtn: '戻る',
      switchToSignup: 'アカウントが必要ですか？ 新規登録',
      switchToSignin: 'アカウントをお持ちですか？ サインイン',
      features: [
        '匿名アイスブレイカープロンプト',
         'スマートワークアウトバディマッチング',
        'ゲーミファイソーシャルチャレンジ',
        'マッチとのリアルタイムチャット'
      ]
    }
  };

  const t = text[language];

  return (
    <div className="auth-container">
      {/* Background Glow Effects */}
      <div className="bg-glow-top"></div>
      <div className="bg-glow-bottom"></div>
      
      {/* Language Toggle */}
      <div className="language-toggle">
        <button 
          className={`lang-btn ${language === 'en' ? 'active' : ''}`}
          onClick={() => setLanguage('en')}
        >
          EN
        </button>
        <div className="lang-divider"></div>
        <button 
          className={`lang-btn ${language === 'ja' ? 'active' : ''}`}
          onClick={() => setLanguage('ja')}
        >
          JA
        </button>
      </div>

      <div className="auth-content">
        {mode === 'welcome' && (
          <div className="welcome-screen">
            <div className="welcome-header">
              <h1 className="app-title">{t.title}</h1>
              <p className="app-subtitle">{t.subtitle}</p>
              <p className="app-subtitle-alt">{t.japanese}</p>
            </div>

            <div className="welcome-card">
              <p className="welcome-text">{t.welcomeText}</p>
              
              <div className="feature-list">
                {t.features.map((feature, index) => (
                  <div key={index} className="feature-item">
                    <div className="feature-accent"></div>
                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              {error && <div className="error-message">{error}</div>}

              <div className="auth-buttons">
                <button 
                  className="primary-btn"
                  onClick={handleAnonymousSignIn}
                  disabled={loading}
                >
                  {loading ? '...' : t.anonymousBtn}
                </button>
                
                <button 
                  className="secondary-btn"
                  onClick={() => setMode('signin')}
                  disabled={loading}
                >
                  {t.emailBtn}
                </button>
              </div>

              <div className="auth-meta">
                <span className="meta-badge">anonymous • secure • private</span>
              </div>
            </div>
          </div>
        )}

        {(mode === 'signin' || mode === 'signup') && (
          <div className="auth-form-screen">
            <div className="auth-form-header">
              <h2 className="auth-form-title">
                {mode === 'signup' ? t.signupBtn : t.signinBtn}
              </h2>
            </div>

            <div className="auth-form-card">
              <form onSubmit={handleEmailAuth}>
                <div className="input-group">
                  <label className="input-label">{t.email}</label>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleInputChange}
                    className="auth-input"
                    required
                    disabled={loading}
                  />
                </div>

                <div className="input-group">
                  <label className="input-label">{t.password}</label>
                  <input
                    type="password"
                    name="password"
                    value={formData.password}
                    onChange={handleInputChange}
                    className="auth-input"
                    required
                    disabled={loading}
                    minLength={6}
                  />
                </div>

                {error && <div className="error-message">{error}</div>}

                <button 
                  type="submit" 
                  className="primary-btn"
                  disabled={loading}
                >
                  {loading ? '...' : (mode === 'signup' ? t.signupBtn : t.signinBtn)}
                </button>
              </form>

              <div className="auth-switches">
                <button
                  type="button"
                  className="text-btn"
                  onClick={() => setMode(mode === 'signup' ? 'signin' : 'signup')}
                  disabled={loading}
                >
                  {mode === 'signup' ? t.switchToSignin : t.switchToSignup}
                </button>
              </div>

              <div className="auth-back">
                <button
                  type="button"
                  className="back-btn"
                  onClick={() => setMode('welcome')}
                  disabled={loading}
                >
                  ← {t.backBtn}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      <style jsx>{`
        .auth-container {
          min-height: 100vh;
          background: #0b0b0f;
          position: relative;
          overflow-x: hidden;
          padding: 24px;
          display: flex;
          flex-direction: column;
          justify-content: center;
          align-items: center;
        }

        .bg-glow-top {
          position: absolute;
          top: -120px;
          left: 50%;
          transform: translateX(-50%);
          width: 600px;
          height: 600px;
          background: radial-gradient(ellipse, rgba(240, 122, 106, 0.08) 0%, transparent 70%);
          pointer-events: none;
        }

        .bg-glow-bottom {
          position: absolute;
          bottom: -120px;
          right: 50%;
          transform: translateX(50%);
          width: 400px;
          height: 400px;
          background: radial-gradient(ellipse, rgba(170, 220, 120, 0.06) 0%, transparent 70%);
          pointer-events: none;
        }

        .language-toggle {
          position: absolute;
          top: 24px;
          right: 24px;
          display: flex;
          align-items: center;
          gap: 8px;
          z-index: 10;
        }

        .lang-btn {
          background: none;
          border: none;
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 0.15em;
          color: rgba(245, 240, 250, 0.45);
          text-transform: uppercase;
          cursor: pointer;
          padding: 6px 8px;
          transition: color 0.2s;
        }

        .lang-btn.active {
          color: #f07a6a;
        }

        .lang-btn:hover {
          color: rgba(245, 240, 250, 0.7);
        }

        .lang-divider {
          width: 1px;
          height: 12px;
          background: rgba(245, 240, 250, 0.2);
        }

        .auth-content {
          max-width: 560px;
          width: 100%;
          animation: fadeInUp 0.6s ease both;
        }

        .welcome-header {
          text-align: center;
          margin-bottom: 48px;
          animation: fadeInUp 0.6s ease 0.1s both;
        }

        .app-title {
          font-family: 'Cormorant Garamond', serif;
          font-size: 48px;
          font-weight: 300;
          color: rgba(245, 240, 250, 0.92);
          margin: 0 0 12px 0;
          letter-spacing: -0.02em;
        }

        .app-subtitle {
          font-family: 'Cormorant Garamond', serif;
          font-size: 24px;
          font-weight: 300;
          font-style: italic;
          color: #f07a6a;
          margin: 0 0 8px 0;
        }

        .app-subtitle-alt {
          font-family: 'Zen Kaku Gothic New', sans-serif;
          font-size: 16px;
          font-weight: 300;
          color: rgba(245, 240, 250, 0.45);
          margin: 0;
        }

        .welcome-card, .auth-form-card {
          background: rgba(240, 122, 106, 0.04);
          border: 0.5px solid rgba(240, 122, 106, 0.18);
          border-radius: 16px;
          padding: 32px;
          transition: border-color 0.3s, background 0.3s;
          animation: fadeInUp 0.6s ease 0.2s both;
        }

        .welcome-text {
          font-family: 'Zen Kaku Gothic New', sans-serif;
          font-size: 17px;
          font-weight: 300;
          line-height: 1.65;
          color: rgba(245, 240, 250, 0.92);
          margin: 0 0 32px 0;
        }

        .feature-list {
          margin-bottom: 32px;
        }

        .feature-item {
          display: flex;
          align-items: center;
          gap: 12px;
          margin-bottom: 16px;
          position: relative;
          overflow: hidden;
          padding: 12px 0;
        }

        .feature-item::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 2px;
          height: 100%;
          background: linear-gradient(to bottom, #f07a6a, #aadc78);
          opacity: 0.4;
        }

        .feature-accent {
          width: 4px;
          height: 4px;
          border-radius: 50%;
          background: #aadc78;
          opacity: 0.6;
        }

        .feature-item span {
          font-family: 'Zen Kaku Gothic New', sans-serif;
          font-size: 15px;
          font-weight: 300;
          color: rgba(245, 240, 250, 0.7);
        }

        .auth-buttons {
          display: flex;
          flex-direction: column;
          gap: 16px;
          margin-bottom: 24px;
        }

        .primary-btn {
          background: rgba(240, 122, 106, 0.1);
          border: 0.5px solid rgba(240, 122, 106, 0.35);
          border-radius: 40px;
          padding: 14px 32px;
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.15em;
          color: #f07a6a;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.2s;
        }

        .primary-btn:hover:not(:disabled) {
          background: rgba(240, 122, 106, 0.18);
          border-color: rgba(240, 122, 106, 0.6);
          transform: translateY(-1px);
        }

        .primary-btn:active {
          transform: translateY(0) scale(0.98);
        }

        .primary-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .secondary-btn {
          background: rgba(170, 220, 120, 0.08);
          border: 0.5px solid rgba(170, 220, 120, 0.25);
          border-radius: 40px;
          padding: 14px 32px;
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.15em;
          color: #aadc78;
          text-transform: uppercase;
          cursor: pointer;
          transition: all 0.2s;
        }

        .secondary-btn:hover:not(:disabled) {
          background: rgba(170, 220, 120, 0.15);
          border-color: rgba(170, 220, 120, 0.5);
          transform: translateY(-1px);
        }

        .auth-meta {
          text-align: center;
        }

        .meta-badge {
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 0.25em;
          color: rgba(245, 240, 250, 0.2);
          text-transform: uppercase;
        }

        .auth-form-header {
          text-align: center;
          margin-bottom: 32px;
          animation: fadeInUp 0.6s ease 0.1s both;
        }

        .auth-form-title {
          font-family: 'Cormorant Garamond', serif;
          font-size: 32px;
          font-weight: 300;
          color: rgba(245, 240, 250, 0.92);
          margin: 0;
        }

        .input-group {
          margin-bottom: 24px;
        }

        .input-label {
          display: block;
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 0.15em;
          color: rgba(245, 240, 250, 0.45);
          text-transform: uppercase;
          margin-bottom: 8px;
        }

        .auth-input {
          width: 100%;
          background: rgba(245, 240, 250, 0.03);
          border: 0.5px solid rgba(240, 122, 106, 0.18);
          border-radius: 12px;
          padding: 16px 20px;
          font-family: 'Zen Kaku Gothic New', sans-serif;
          font-size: 15px;
          font-weight: 300;
          color: rgba(245, 240, 250, 0.92);
          transition: border-color 0.3s, background 0.3s;
          box-sizing: border-box;
        }

        .auth-input:focus {
          outline: none;
          border-color: rgba(240, 122, 106, 0.45);
          background: rgba(240, 122, 106, 0.06);
        }

        .auth-input::placeholder {
          color: rgba(245, 240, 250, 0.2);
        }

        .error-message {
          background: rgba(220, 60, 60, 0.1);
          border: 0.5px solid rgba(220, 60, 60, 0.3);
          border-radius: 8px;
          padding: 12px 16px;
          font-family: 'Zen Kaku Gothic New', sans-serif;
          font-size: 14px;
          color: #dc6c6c;
          margin-bottom: 20px;
        }

        .auth-switches {
          text-align: center;
          margin: 24px 0;
        }

        .text-btn {
          background: none;
          border: none;
          font-family: 'Zen Kaku Gothic New', sans-serif;
          font-size: 14px;
          color: rgba(245, 240, 250, 0.45);
          cursor: pointer;
          transition: color 0.2s;
          text-decoration: underline;
          text-underline-offset: 4px;
        }

        .text-btn:hover:not(:disabled) {
          color: #aadc78;
        }

        .auth-back {
          text-align: center;
        }

        .back-btn {
          background: none;
          border: none;
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: 0.15em;
          color: rgba(245, 240, 250, 0.2);
          text-transform: uppercase;
          cursor: pointer;
          transition: color 0.2s;
        }

        .back-btn:hover:not(:disabled) {
          color: rgba(245, 240, 250, 0.45);
        }

        @keyframes fadeInUp {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        @media (max-width: 640px) {
          .auth-container {
            padding: 16px;
          }

          .app-title {
            font-size: 36px;
          }

          .app-subtitle {
            font-size: 20px;
          }

          .welcome-card, .auth-form-card {
            padding: 24px;
          }

          .language-toggle {
            top: 16px;
            right: 16px;
          }
        }
      `}</style>
    </div>
  );
};

export default Auth;