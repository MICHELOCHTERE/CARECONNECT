import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import AdminDashboard from './AdminDashboard';
import AgencyRegister from './AgencyRegister';
import AgencyLogin from './AgencyLogin';
import AgencyDashboard from './AgencyDashboard';
import LandingPage from './LandingPage';
import Demo from './Demo';
import DBSForm from './DBSForm';
import ReferenceForm from './ReferenceForm';
import TrainingMatrix from './TrainingMatrix';
import { auth, db } from './firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import './index.css';
import { AuthShell, fs, QK, PasswordInput } from './qkTheme';

const ADMIN_PASSWORD = 'Quikcare123';

const s = {
  wrap: { minHeight: '100vh', background: '#f8f5ff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: "'DM Sans', sans-serif" },
  box: { background: '#ffffff', border: '1px solid #e8e0f5', borderRadius: 16, padding: 40, width: '100%', maxWidth: 380, textAlign: 'center' },
  icon: { fontSize: 40, marginBottom: 16 },
  title: { fontFamily: "'DM Serif Display', serif", fontSize: 26, color: '#6C3FC5', marginBottom: 8 },
  sub: { color: '#9b7fd4', fontSize: 13, marginBottom: 28 },
  input: { width: '100%', background: '#f8f5ff', border: '1px solid #c5b3e8', borderRadius: 8, padding: '12px 16px', color: '#1a1a2e', fontSize: 14, outline: 'none', boxSizing: 'border-box', marginBottom: 12 },
  btn: { width: '100%', padding: '12px', background: '#6C3FC5', border: 'none', borderRadius: 8, color: 'white', fontSize: 14, fontWeight: 700, cursor: 'pointer' },
  error: { color: '#cc0000', fontSize: 13, marginTop: 12 },
  showPw: { textAlign: 'left', marginBottom: 16 },
  showPwLabel: { color: '#9b7fd4', fontSize: 12, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 },
};

function go(path) {
  window.history.pushState({}, '', path);
  window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
}

function AdminLogin({ onLogin }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [showing, setShowing] = useState(false);
  const handleLogin = () => {
    if (password === ADMIN_PASSWORD) { sessionStorage.setItem('cc_admin', 'true'); onLogin(); }
    else { setError('Incorrect password.'); setPassword(''); }
  };
  return (
    <div style={s.wrap}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
      <div style={s.box}>
        <div style={s.icon}>🔒</div>
        <div style={s.title}>Admin Access</div>
        <div style={s.sub}>Enter your password to access the dashboard</div>
        <input style={s.input} type={showing ? 'text' : 'password'} placeholder="Enter password" value={password}
          onChange={e => { setPassword(e.target.value); setError(''); }} onKeyDown={e => e.key === 'Enter' && handleLogin()} />
        <div style={s.showPw}><label style={s.showPwLabel}><input type="checkbox" checked={showing} onChange={() => setShowing(!showing)} /> Show password</label></div>
        <button style={s.btn} onClick={handleLogin}>Sign In</button>
        {error && <div style={s.error}>{error}</div>}
      </div>
    </div>
  );
}

function LoadingScreen() {
  return (
    <div style={s.wrap}>
      <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
      <div style={{ color: '#6C3FC5', fontSize: 16 }}>Loading...</div>
    </div>
  );
}

function Router() {
  const [path, setPath] = useState(window.location.pathname);
  const [adminAuthed, setAdminAuthed] = useState(sessionStorage.getItem('cc_admin') === 'true');
  const [user, setUser] = useState(null);
  const [agencyProfile, setAgencyProfile] = useState(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [agencyLoading, setAgencyLoading] = useState(true);

  useEffect(() => {
    const handleNav = () => setPath(window.location.pathname);
    window.addEventListener('popstate', handleNav);
    return () => window.removeEventListener('popstate', handleNav);
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (u) => {
      setUser(u);
      if (u) {
        try {
          setAgencyLoading(true);
          const agencyDoc = await getDoc(doc(db, 'agencies', u.uid));
          if (agencyDoc.exists()) setAgencyProfile(agencyDoc.data());
          else setAgencyProfile(null);
        } catch (e) {
          console.error('Failed to load agency profile:', e);
          setAgencyProfile(null);
        } finally {
          setAgencyLoading(false);
        }
      } else {
        setAgencyProfile(null);
        setAgencyLoading(false);
      }
      setAuthChecked(true);
    });
    return () => unsub();
  }, []);

  // Super admin route
  if (path === '/admin') {
    if (!adminAuthed) return <AdminLogin onLogin={() => setAdminAuthed(true)} />;
    return <AdminDashboard onLogout={() => { sessionStorage.removeItem('cc_admin'); setAdminAuthed(false); }} />;
  }

  if (!authChecked) return <LoadingScreen />;

  // Agency register
  if (path === '/agency/register') {
    if (user && agencyProfile) { go('/agency/dashboard'); return null; }
    return <AgencyRegister onAuth={(u, slug) => { setUser(u); go('/agency/dashboard'); }} onBack={() => go('/')} onLogin={() => go('/agency/login')} />;
  }

  // Agency login
  if (path === '/agency/login') {
    if (user && agencyProfile) { go('/agency/dashboard'); return null; }
    return <AgencyLogin onAuth={async (u) => {
      setUser(u);
      const { doc, getDoc } = await import('firebase/firestore');
      const agencyDoc = await getDoc(doc(db, 'agencies', u.uid));
      if (agencyDoc.exists()) {
        setAgencyProfile(agencyDoc.data());
        go('/agency/dashboard');
      } else {
        go('/agency/register');
      }
    }} onBack={() => go('/')} onRegister={() => go('/agency/register')} />;
  }

  // Agency training matrix
  if (path === '/training') {
    if (!user) { go('/agency/login'); return null; }
    if (agencyLoading || !agencyProfile) {
      if (authChecked && !agencyLoading && !agencyProfile) { go('/agency/dashboard'); return null; }
      return <LoadingScreen />;
    }
    return <TrainingMatrix agency={agencyProfile} onBack={() => go('/agency/dashboard')} />;
  }

  // Agency dashboard
  if (path === '/agency/dashboard') {
    if (!user) { go('/agency/login'); return null; }
    if (agencyLoading) return <LoadingScreen />;
    if (!agencyProfile && authChecked) {
      return (
        <div style={s.wrap}>
          <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display&family=DM+Sans:wght@300;400;500;600&display=swap" rel="stylesheet" />
          <div style={{ color: '#6C3FC5', fontSize: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>⚠️</div>
            <div style={{ fontFamily: "'DM Serif Display', serif", fontSize: 22, marginBottom: 8 }}>No agency account found</div>
            <div style={{ color: '#9b7fd4', fontSize: 14, marginBottom: 24 }}>Your account is not linked to an agency.</div>
            <button style={{ padding: '12px 24px', background: '#6C3FC5', border: 'none', borderRadius: 8, color: 'white', cursor: 'pointer' }} onClick={() => { signOut(auth); go('/'); }}>Back to home</button>
          </div>
        </div>
      );
    }
    if (!agencyProfile) return <LoadingScreen />;
    return <AgencyDashboard agency={agencyProfile} onLogout={() => { signOut(auth); setAgencyProfile(null); go('/agency/login'); }} />;
  }

  // Carer apply route — /apply/agencyslug
  if (path.startsWith('/apply/')) {
    const slug = path.replace('/apply/', '');
    // If logged in as agency admin, sign them out and show carer welcome
    if (user && agencyProfile) {
      signOut(auth);
      return null;
    }
    if (!user) {
      return (
        <AuthShell
          headline={<>Join the<br /><span style={{ color: QK.lime }}>care team.</span></>}
          sub="Apply in about 10 minutes from your phone. Save your progress and come back anytime."
          points={[
            { icon: "📝", text: "Simple step-by-step form" },
            { icon: "💾", text: "Auto-saves as you go" },
            { icon: "📱", text: "Works on any phone" },
          ]}
        >
          <button onClick={() => go('/')} style={fs.back}>← Back to home</button>
          <div className="qk-in">
            <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: QK.soft, color: QK.purple, fontWeight: 800, fontSize: 13, padding: '8px 14px', borderRadius: 999, marginBottom: 18 }}>👋 Carer application</div>
            <h2 style={fs.title}>Apply to join the team</h2>
            <div style={fs.sub}>Create a free account to start your application. You can save your progress and come back anytime.</div>
            <button style={{ ...fs.btnLime, marginBottom: 14 }} onClick={() => go(`/register?agency=${slug}`)}>Create account &amp; apply →</button>
            <button style={fs.btnGhost} onClick={() => go(`/login?agency=${slug}`)}>I already have an account — log in</button>
          </div>
        </AuthShell>
      );
    }
    return <App user={user} agencySlug={slug} onLogout={() => { signOut(auth); go(`/apply/${slug}`); }} />;
  }

  // Carer register
  if (path === '/register') {
    const params = new URLSearchParams(window.location.search);
    const agency = params.get('agency');
    if (user) { go(agency ? `/apply/${agency}` : '/'); return null; }
    return (
      <AuthShell
        headline={<>Start your<br /><span style={{ color: QK.lime }}>application.</span></>}
        sub="Create a free account so you can save your progress and come back anytime."
        points={[
            { icon: "📝", text: "Simple step-by-step form" },
            { icon: "💾", text: "Auto-saves as you go" },
            { icon: "📱", text: "Works on any phone" },
          ]}
      >
        <button onClick={() => agency ? go(`/apply/${agency}`) : go('/')} style={fs.back}>← Back</button>
        <div className="qk-in">
          <h2 style={fs.title}>Create account</h2>
          <div style={fs.sub}>Register to start your application.</div>
          <CarerRegisterForm agencySlug={agency} onAuth={(u) => { setUser(u); go(agency ? `/apply/${agency}` : '/'); }} />
        </div>
      </AuthShell>
    );
  }

  // Carer login
  if (path === '/login') {
    const loginParams = new URLSearchParams(window.location.search);
    const loginAgency = loginParams.get('agency');
    if (user) { go(loginAgency ? `/apply/${loginAgency}` : '/'); return null; }
    return (
      <AuthShell
        headline={<>Welcome<br /><span style={{ color: QK.lime }}>back.</span></>}
        sub="Log in to pick up your application right where you left off."
        points={[
            { icon: "📝", text: "Simple step-by-step form" },
            { icon: "💾", text: "Auto-saves as you go" },
            { icon: "📱", text: "Works on any phone" },
          ]}
      >
        <button onClick={() => loginAgency ? go(`/apply/${loginAgency}`) : go('/')} style={fs.back}>← Back</button>
        <div className="qk-in">
          <h2 style={fs.title}>Welcome back</h2>
          <div style={fs.sub}>Log in to continue your application.</div>
          <CarerLoginForm agencySlug={loginAgency} onAuth={(u) => { setUser(u); go(loginAgency ? `/apply/${loginAgency}` : '/'); }} />
        </div>
      </AuthShell>
    );
  }

  // DBS form — public, no login needed
  if (path.startsWith('/dbs/')) {
    const dbsSlug = path.replace('/dbs/', '');
    return <DBSForm agencySlug={dbsSlug} />;
  }

  // Reference form — public, no login needed
  if (path.startsWith('/reference/')) {
    const refToken = path.replace('/reference/', '');
    return <ReferenceForm token={refToken} />;
  }

  // Demo page
  if (path === '/demo') {
    return <Demo />;
  }

  // Landing page
  return <LandingPage
    onGetStarted={() => go('/agency/register')}
    onLogin={() => go('/agency/login')}
  />;
}

// Simple inline carer forms
function CarerRegisterForm({ onAuth, agencySlug }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errKey, setErrKey] = useState(0);
  const [loading, setLoading] = useState(false);
  const fail = (m) => { setError(m); setErrKey(k => k + 1); };
  const handleSubmit = async () => {
    if (!email || !password) return fail('Please fill in all fields.');
    if (password.length < 6) return fail('Password must be at least 6 characters.');
    setLoading(true); setError('');
    try {
      const { createUserWithEmailAndPassword } = await import('firebase/auth');
      const result = await createUserWithEmailAndPassword(auth, email, password);
      onAuth(result.user);
    } catch (err) {
      fail(err.code === 'auth/email-already-in-use' ? 'Account already exists. Please log in.' : 'Registration failed.');
    }
    setLoading(false);
  };
  return (
    <>
      {error && <div key={errKey} className="qk-shake" style={fs.error}>⚠️ {error}</div>}
      <label style={fs.label}>Email address</label>
      <input style={fs.input} type="email" autoComplete="email" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)} />
      <label style={fs.label}>Choose a password</label>
      <PasswordInput placeholder="At least 6 characters" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSubmit()} style={{ marginBottom: 8 }} />
      <div style={{ fontSize: 12, fontWeight: 700, marginBottom: 18, color: password.length >= 6 ? QK.green : QK.muted, transition: 'color .2s' }}>
        {password.length >= 6 ? '✓ Looks good' : `${Math.max(0, 6 - password.length)} more character${6 - password.length === 1 ? '' : 's'} needed`}
      </div>
      <button style={{ ...fs.btnLime, opacity: loading ? 0.8 : 1 }} disabled={loading} onClick={handleSubmit}>
        {loading ? <><span className="qk-spin" /> &nbsp;Creating account…</> : 'Create account & start →'}
      </button>
      <div style={{ marginTop: 22, textAlign: 'center', fontSize: 14, color: QK.muted }}>
        Already have an account? <button style={fs.link} onClick={() => go(agencySlug ? `/login?agency=${agencySlug}` : '/login')}>Log in</button>
      </div>
    </>
  );
}

function CarerLoginForm({ onAuth, agencySlug }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [errKey, setErrKey] = useState(0);
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const fail = (m) => { setError(m); setErrKey(k => k + 1); };
  const handleSubmit = async () => {
    if (!email || !password) return fail('Please fill in all fields.');
    setLoading(true); setError(''); setSuccess('');
    try {
      const { signInWithEmailAndPassword } = await import('firebase/auth');
      const result = await signInWithEmailAndPassword(auth, email, password);
      onAuth(result.user);
    } catch (err) {
      fail('Incorrect email or password.');
    }
    setLoading(false);
  };
  const handleReset = async () => {
    if (!email) return fail('Enter your email address above, then tap "Forgot password?" again.');
    setLoading(true); setError('');
    try {
      const { sendPasswordResetEmail } = await import('firebase/auth');
      await sendPasswordResetEmail(auth, email, { url: 'https://quikcare.co.uk', handleCodeInApp: false });
      setSuccess('Password reset email sent! Check your inbox.');
    } catch (err) {
      fail('Could not send reset email. Please check your email address.');
    }
    setLoading(false);
  };
  return (
    <>
      {error && <div key={errKey} className="qk-shake" style={fs.error}>⚠️ {error}</div>}
      {success && <div className="qk-pop" style={fs.success}>✅ {success}</div>}
      <label style={fs.label}>Email address</label>
      <input style={fs.input} type="email" autoComplete="email" placeholder="your@email.com" value={email} onChange={e => setEmail(e.target.value)} />
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
        <label style={fs.label}>Password</label>
        <button style={{ ...fs.link, fontSize: 13 }} onClick={handleReset}>Forgot password?</button>
      </div>
      <PasswordInput placeholder="Your password" value={password} onChange={e => setPassword(e.target.value)} onKeyDown={e => e.key === 'Enter' && handleSubmit()} />
      <button style={{ ...fs.btn, marginTop: 6, opacity: loading ? 0.8 : 1 }} disabled={loading} onClick={handleSubmit}>
        {loading ? <><span className="qk-spin" /> &nbsp;Logging in…</> : 'Log in →'}
      </button>
      <div style={{ marginTop: 22, textAlign: 'center', fontSize: 14, color: QK.muted }}>
        New here? <button style={fs.link} onClick={() => go(agencySlug ? `/register?agency=${agencySlug}` : '/register')}>Create account</button>
      </div>
    </>
  );
}

const root = ReactDOM.createRoot(document.getElementById('root'));
root.render(<React.StrictMode><Router /></React.StrictMode>);
