// auth.js - handles basic auth flows (mock + optional Firebase)
const firebaseConfig = {
  apiKey: "AIzaSyAFrF2ndPtEHeh1mDVAPASi2otz2jkk8lA",
  authDomain: "naughtychess-238c9.firebaseapp.com",
  projectId: "naughtychess-238c9",
  storageBucket: "naughtychess-238c9.firebasestorage.app",
  messagingSenderId: "327958104274",
  appId: "1:327958104274:web:6ec059199bec9c0c2bc50b",
  measurementId: "G-X9P371CB9Z"
};

let firebaseApp = null;
let firebaseAuth = null;

async function initFirebase() {
  if (firebaseApp) return { app: firebaseApp, auth: firebaseAuth };
  try {
    const [{ initializeApp }, { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail }] = await Promise.all([
      import('https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js'),
      import('https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js')
    ]);
    firebaseApp = initializeApp(firebaseConfig);
    firebaseAuth = getAuth(firebaseApp);
    window.__firebaseAuth = {
      onAuthStateChanged,
      signInWithEmailAndPassword,
      createUserWithEmailAndPassword,
      sendPasswordResetEmail,
      getAuth
    };
    return { app: firebaseApp, auth: firebaseAuth };
  } catch (err) {
    console.warn('Firebase optional init failed; using local demo auth.', err);
    return null;
  }
}

// Local mock storage helpers
const LOCAL_USER_KEY = 'nc_users';

function loadUsers() {
  const raw = localStorage.getItem(LOCAL_USER_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveUsers(users) {
  localStorage.setItem(LOCAL_USER_KEY, JSON.stringify(users));
}

function persistSession(user) {
  localStorage.setItem('nc_session', JSON.stringify(user));
}

function clearSession() {
  localStorage.removeItem('nc_session');
}

function getSession() {
  const raw = localStorage.getItem('nc_session');
  return raw ? JSON.parse(raw) : null;
}

// Auth flows
async function handleRegister(email, password, username) {
  const fb = await initFirebase();
  if (fb && firebaseAuth) {
    const { createUserWithEmailAndPassword } = window.__firebaseAuth;
    await createUserWithEmailAndPassword(firebaseAuth, email, password);
    persistSession({ email, username: username || email.split('@')[0] });
    return { ok: true, provider: 'firebase' };
  }
  const users = loadUsers();
  if (users.find(u => u.email === email)) {
    return { ok: false, message: 'Email already registered' };
  }
  const user = { email, password, username: username || email.split('@')[0], createdAt: Date.now() };
  users.push(user);
  saveUsers(users);
  persistSession(user);
  return { ok: true, provider: 'local' };
}

async function handleLogin(email, password) {
  const fb = await initFirebase();
  if (fb && firebaseAuth) {
    const { signInWithEmailAndPassword } = window.__firebaseAuth;
    await signInWithEmailAndPassword(firebaseAuth, email, password);
    persistSession({ email });
    return { ok: true, provider: 'firebase' };
  }
  const users = loadUsers();
  const user = users.find(u => u.email === email && u.password === password);
  if (!user) return { ok: false, message: 'Invalid credentials' };
  persistSession(user);
  return { ok: true, provider: 'local' };
}

async function handleReset(email) {
  const fb = await initFirebase();
  if (fb && firebaseAuth) {
    const { sendPasswordResetEmail } = window.__firebaseAuth;
    await sendPasswordResetEmail(firebaseAuth, email);
    return { ok: true, provider: 'firebase' };
  }
  return { ok: true, provider: 'local', message: 'If this email exists, a reset link has been queued.' };
}

function wireAuthForms() {
  const registerForm = document.querySelector('#register-form');
  if (registerForm) {
    registerForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(registerForm);
      const email = fd.get('email');
      const password = fd.get('password');
      const username = fd.get('username');
      const res = await handleRegister(email, password, username);
      alert(res.ok ? 'Registered! Redirecting to dashboard.' : res.message || 'Registration failed.');
      if (res.ok) window.location.href = 'dashboard.html';
    });
  }

  const loginForm = document.querySelector('#login-form');
  if (loginForm) {
    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(loginForm);
      const email = fd.get('email');
      const password = fd.get('password');
      const res = await handleLogin(email, password);
      alert(res.ok ? 'Logged in! Redirecting to dashboard.' : res.message || 'Login failed.');
      if (res.ok) window.location.href = 'dashboard.html';
    });
  }

  const forgotForm = document.querySelector('#forgot-form');
  if (forgotForm) {
    forgotForm.addEventListener('submit', async e => {
      e.preventDefault();
      const fd = new FormData(forgotForm);
      const email = fd.get('email');
      const res = await handleReset(email);
      alert(res.ok ? 'Reset link sent (or queued in demo).' : res.message || 'Reset failed.');
    });
  }
}

// Protect pages that require auth
function requireAuth() {
  const session = getSession();
  if (!session && !window.location.pathname.endsWith('login.html')) {
    // In demo mode we still allow viewing, but prompt
    console.info('Demo mode: not signed in.');
  }
  return session;
}

// Auto-wire on DOM ready
window.addEventListener('DOMContentLoaded', () => {
  wireAuthForms();
});

export { initFirebase, handleLogin, handleRegister, handleReset, requireAuth, getSession, clearSession };
