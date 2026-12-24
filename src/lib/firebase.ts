import {initializeApp, getApps, getApp} from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile as firebaseUpdateProfile,
  sendEmailVerification,
  sendPasswordResetEmail,
  deleteUser,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  type User as FirebaseUser,
} from 'firebase/auth';

// Client Firebase web config provided by the owner in /firebeas.js
export const FIREBASE_PROJECT_ID = 'shikder-shop1';
const firebaseConfig = {
  apiKey: 'AIzaSyBaHpS59-69CIYeKtrXm6-sI-EYIvzv9F4',
  authDomain: 'shikder-shop1.firebaseapp.com',
  projectId: FIREBASE_PROJECT_ID,
  storageBucket: 'shikder-shop1.firebasestorage.app',
  messagingSenderId: '693904658080',
  appId: '1:693904658080:web:b097eaa274db4d47d383c5',
  measurementId: 'G-5ZP92WXBHF',
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
export const firebaseAuth = getAuth(app);

const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({prompt: 'select_account'});

export async function signInWithGooglePopup(): Promise<FirebaseUser> {
  const result = await signInWithPopup(firebaseAuth, googleProvider);
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<FirebaseUser> {
  const result = await signInWithEmailAndPassword(firebaseAuth, email.trim(), password);
  return result.user;
}

export async function registerWithEmail(name: string, email: string, password: string): Promise<FirebaseUser> {
  const result = await createUserWithEmailAndPassword(firebaseAuth, email.trim(), password);
  if (name.trim()) {
    await firebaseUpdateProfile(result.user, {displayName: name.trim()});
  }
  await sendEmailVerification(result.user).catch(() => {
    // User can resend verification from Profile if mail delivery is throttled
  });
  return result.user;
}

export async function sendPasswordReset(email: string): Promise<void> {
  await sendPasswordResetEmail(firebaseAuth, email.trim());
}

export async function sendVerificationEmailCurrent(): Promise<void> {
  const current = firebaseAuth.currentUser;
  if (!current) throw new Error('Please sign in first.');
  await sendEmailVerification(current);
}

export async function deleteCurrentFirebaseUser(): Promise<void> {
  const current = firebaseAuth.currentUser;
  if (!current) throw new Error('Please sign in first.');
  await deleteUser(current);
}

export async function getCurrentIdToken(forceRefresh = false): Promise<string | null> {
  const current = firebaseAuth.currentUser;
  if (!current) return null;
  try {
    return await current.getIdToken(forceRefresh);
  } catch {
    return null;
  }
}

export async function signOutFirebase(): Promise<void> {
  await firebaseSignOut(firebaseAuth);
}

export {onAuthStateChanged, type FirebaseUser};

export function formatFirebaseAuthError(error: unknown): string {
  const code = (error as {code?: string})?.code || '';
  switch (code) {
    case 'auth/popup-closed-by-user':
      return 'Google sign-in popup was closed before completing.';
    case 'auth/popup-blocked':
      return 'Popup was blocked by your browser. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return `Add "${window.location.hostname}" to Firebase Console → Authentication → Settings → Authorized domains.`;
    case 'auth/operation-not-allowed':
      return 'Enable this sign-in method in Firebase Console → Authentication → Sign-in method.';
    case 'auth/cancelled-popup-request':
      return 'Another sign-in window is already open.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Invalid email or password. Please check your credentials and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Try signing in instead.';
    case 'auth/weak-password':
      return 'Please choose a stronger password (at least 6 characters).';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment and try again.';
    case 'auth/requires-recent-login':
      return 'For security, please sign out and sign back in before deleting your account.';
    case 'auth/network-request-failed':
      return 'Network error during authentication. Check your connection and try again.';
    default:
      return error instanceof Error ? error.message : 'Authentication failed. Please try again.';
  }
}
