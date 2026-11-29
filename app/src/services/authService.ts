/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Auth Service
 * ══════════════════════════════════════════════════
 * Handles Google Sign-In + backend JWT authentication.
 *
 * Flow:
 *   1. User taps "Sign in with Google"
 *   2. Google returns user profile + idToken
 *   3. We send idToken to our backend: POST /api/auth/google
 *   4. Backend verifies with Google, creates/finds user, returns JWT
 *   5. We store JWT for future API calls
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import { API_CONFIG, getApiBaseCandidates } from '../config/api';

const SESSION_STORAGE_KEY = '@ghibligossip:auth_session_v1';

interface StoredAuthSession {
  token: string;
  user: GhibliUser;
  savedAt: string;
}

let storageWarningLogged = false;

const safeStorageGet = async (key: string): Promise<string | null> => {
  try {
    return await AsyncStorage.getItem(key);
  } catch (err: any) {
    if (!storageWarningLogged) {
      console.warn('  ⚠️ AsyncStorage unavailable (rebuild native app to enable persistent login):', err?.message);
      storageWarningLogged = true;
    }
    return null;
  }
};

const safeStorageSet = async (key: string, value: string): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, value);
  } catch (err: any) {
    if (!storageWarningLogged) {
      console.warn('  ⚠️ AsyncStorage unavailable (rebuild native app to enable persistent login):', err?.message);
      storageWarningLogged = true;
    }
  }
};

const safeStorageRemove = async (key: string): Promise<void> => {
  try {
    await AsyncStorage.removeItem(key);
  } catch {
    // ignore storage errors on cleanup
  }
};

const persistSession = async (token: string | null, user: GhibliUser | null): Promise<void> => {
  if (!token || !user) return;
  const payload: StoredAuthSession = {
    token,
    user,
    savedAt: new Date().toISOString(),
  };
  await safeStorageSet(SESSION_STORAGE_KEY, JSON.stringify(payload));
};

const clearStoredSession = async (): Promise<void> => {
  await safeStorageRemove(SESSION_STORAGE_KEY);
};

// ── Types ──
export interface GhibliUser {
  _id: string;
  googleId: string;
  email: string;
  name: string;
  avatar: string;
  username?: string;
  bio?: string;
  coins: number;
  vipTier: string;
  isVip: boolean;
  selectedCharacter: string;
  hasSelectedCharacter: boolean;
  unlockedCharacters: string[];
  followersCount: number;
  followingCount: number;
  xp: number;
  level: number;
  levelTier: string;
  roomsHosted: number;
  roomsJoined: number;
  giftsReceived: number;
  giftsSent: number;
  createdAt: string;
}

export interface AuthResponse {
  success: boolean;
  isNewUser: boolean;
  token: string;
  user: GhibliUser;
}

// ── Session token & user cache (persisted via AsyncStorage) ──
let authToken: string | null = null;
let currentUser: GhibliUser | null = null;
const userListeners = new Set<(user: GhibliUser) => void>();

const notifyUserListeners = (user: GhibliUser) => {
  userListeners.forEach(cb => {
    try {
      cb(user);
    } catch {}
  });
};

export const subscribeCurrentUser = (cb: (user: GhibliUser) => void): (() => void) => {
  userListeners.add(cb);
  return () => {
    userListeners.delete(cb);
  };
};

// ── Configure Google Sign-In ──
export const configureGoogleSignIn = () => {
  GoogleSignin.configure({
    webClientId: API_CONFIG.GOOGLE_WEB_CLIENT_ID,
    offlineAccess: true,
  });
};

// ── Sign In with Google ──
export const signInWithGoogle = async (): Promise<AuthResponse> => {
  try {
    // Check if Google Play Services are available
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });

    // Trigger Google Sign-In popup
    const response = await GoogleSignin.signIn();

    // Extract user info
    const userInfo = response.data;

    if (!userInfo || !userInfo.user) {
      throw new Error('Google Sign-In returned no user data');
    }

    const { user, idToken } = userInfo;

    console.log('  ✅ Google Sign-In Success:', user.name);

    // Send to our backend for JWT
    const backendResponse = await fetch(
      `${API_CONFIG.BASE_URL}/api/auth/google`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          idToken: idToken || null,
          googleId: user.id,
          email: user.email,
          name: user.name,
          avatar: user.photo || '',
        }),
      },
    );

    const data: AuthResponse = await backendResponse.json();

    if (!data.success) {
      throw new Error('Backend authentication failed');
    }

    // Store token & user in memory and AsyncStorage
    authToken = data.token;
    currentUser = data.user;
    await persistSession(data.token, data.user);

    console.log(
      `  🎉 Logged in as: ${data.user.name} (${data.isNewUser ? 'NEW' : 'RETURNING'} user)`,
    );

    return data;
  } catch (error: any) {
    if (error.code === statusCodes.SIGN_IN_CANCELLED) {
      console.log('  ℹ️ User cancelled Google Sign-In');
      throw new Error('Sign-in cancelled');
    } else if (error.code === statusCodes.IN_PROGRESS) {
      console.log('  ℹ️ Sign-in already in progress');
      throw new Error('Sign-in in progress');
    } else if (error.code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
      console.log('  ❌ Google Play Services not available');
      throw new Error('Google Play Services not available');
    } else {
      console.error('  ❌ Google Sign-In Error:', error.message);
      throw error;
    }
  }
};

// ── Guest Sign-In (instant access for testing & hosting) ──
export const signInAsGuest = async (customName?: string): Promise<AuthResponse> => {
  const guestName = customName || 'Ghibli Host ' + Math.floor(100 + Math.random() * 900);
  const guestUser: GhibliUser = {
    _id: 'guest_' + Date.now(),
    googleId: 'guest_' + Date.now(),
    email: `${guestName.toLowerCase().replace(/\s+/g, '')}@ghibligossip.com`,
    name: guestName,
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
    coins: 500,
    vipTier: 'VIP',
    isVip: true,
    selectedCharacter: '',
    hasSelectedCharacter: false,
    unlockedCharacters: ['casual_boy', 'casual_girl', 'street_dancer', 'indie_singer', 'comic'],
    followersCount: 0,
    followingCount: 0,
    xp: 0,
    level: 1,
    levelTier: 'BRONZE',
    roomsHosted: 1,
    roomsJoined: 3,
    giftsReceived: 12,
    giftsSent: 5,
    createdAt: new Date().toISOString(),
  };

  authToken = 'guest_jwt_token_' + Date.now();
  currentUser = guestUser;
  await persistSession(authToken, guestUser);

  console.log(`  🎉 Logged in as Guest: ${guestName}`);
  return {
    success: true,
    isNewUser: false,
    token: authToken,
    user: guestUser,
  };
};

// ── Sign Out ──
export const signOut = async () => {
  authToken = null;
  currentUser = null;
  await clearStoredSession();
  try {
    await GoogleSignin.signOut();
    console.log('  👋 Signed out');
  } catch (error: any) {
    console.log('  👋 Local session cleared (Google sign-out skipped):', error?.message || '');
  }
};

// ── Restore Persisted Session on App Launch ──
export interface RestoreSessionResult {
  restored: boolean;
  user: GhibliUser | null;
  isGuest: boolean;
}

const verifyTokenWithBackend = async (
  token: string,
): Promise<{ status: 'valid'; user: GhibliUser } | { status: 'invalid' } | { status: 'unreachable' }> => {
  const candidates = getApiBaseCandidates();
  for (const baseUrl of candidates) {
    const controller = new AbortController();
    const isLocal = baseUrl.includes('localhost') || baseUrl.includes('10.0.2.2');
    const timer = setTimeout(() => controller.abort(), isLocal ? 1500 : 3500);
    try {
      const response = await fetch(`${baseUrl}/api/auth/me`, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${token}`,
        },
      });
      if (response.status === 401 || response.status === 403) {
        return { status: 'invalid' };
      }
      if (response.status === 404 && baseUrl !== candidates[candidates.length - 1]) {
        continue;
      }
      if (!response.ok) {
        continue;
      }
      const data = await response.json();
      if (data?.success && data?.user) {
        return { status: 'valid', user: data.user };
      }
    } catch {
      // try next candidate
    } finally {
      clearTimeout(timer);
    }
  }
  return { status: 'unreachable' };
};

export const restoreSession = async (): Promise<RestoreSessionResult> => {
  try {
    const raw = await safeStorageGet(SESSION_STORAGE_KEY);
    if (!raw) {
      return { restored: false, user: null, isGuest: false };
    }

    const parsed = JSON.parse(raw) as Partial<StoredAuthSession>;
    if (!parsed?.token || !parsed?.user?._id) {
      await clearStoredSession();
      return { restored: false, user: null, isGuest: false };
    }

    authToken = parsed.token;
    currentUser = parsed.user;

    const isGuestSession =
      parsed.token.startsWith('guest_') ||
      parsed.user._id.startsWith('guest_') ||
      parsed.user.googleId?.startsWith('guest_');

    return { restored: true, user: currentUser, isGuest: isGuestSession };
  } catch {
    return { restored: false, user: null, isGuest: false };
  }
};

export const refreshSessionFromBackend = async (): Promise<{
  status: 'valid' | 'invalid' | 'unreachable';
  user?: GhibliUser;
}> => {
  if (!authToken || !currentUser || authToken.startsWith('guest_')) {
    return { status: 'unreachable' };
  }
  const verified = await verifyTokenWithBackend(authToken);
  if (verified.status === 'invalid') {
    authToken = null;
    currentUser = null;
    await clearStoredSession();
    return { status: 'invalid' };
  }
  if (verified.status === 'valid') {
    currentUser = { ...currentUser, ...verified.user };
    await persistSession(authToken, currentUser);
    notifyUserListeners(currentUser);
    return { status: 'valid', user: currentUser };
  }
  return { status: 'unreachable' };
};

export const hasActiveSession = (): boolean => Boolean(authToken && currentUser);

// ── Check if already signed in ──
export const checkExistingSignIn = async (): Promise<GhibliUser | null> => {
  if (authToken && currentUser) {
    return currentUser;
  }
  const res = await restoreSession();
  return res.restored ? res.user : null;
};

// ── Getters ──
export const getAuthToken = () => authToken || 'guest_token';
export const getCurrentUser = (): GhibliUser => {
  if (!currentUser) {
    currentUser = {
      _id: 'host_' + Math.floor(1000 + Math.random() * 9000),
      googleId: 'guest_default',
      email: 'host@ghibligossip.com',
      name: 'Anime Host',
      avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150',
      coins: 300,
      vipTier: 'VIP',
      isVip: true,
      selectedCharacter: '',
      hasSelectedCharacter: false,
      unlockedCharacters: ['casual_boy', 'casual_girl', 'street_dancer', 'indie_singer', 'comic'],
      followersCount: 0,
      followingCount: 0,
      xp: 0,
      level: 1,
      levelTier: 'BRONZE',
      roomsHosted: 1,
      roomsJoined: 4,
      giftsReceived: 10,
      giftsSent: 2,
      createdAt: new Date().toISOString(),
    };
  }
  return currentUser;
};
export const setCurrentUser = (user: GhibliUser) => {
  currentUser = user;
  notifyUserListeners(user);
  if (authToken) {
    persistSession(authToken, user).catch(() => {});
  }
};

// ── Authenticated API call helper (with local dev fallback in __DEV__) ──
export const authFetch = async (
  endpoint: string,
  options: RequestInit = {},
): Promise<any> => {
  if (!authToken) {
    throw new Error('Not authenticated');
  }

  const candidates = getApiBaseCandidates();
  let lastError: any = null;

  for (const baseUrl of candidates) {
    const controller = new AbortController();
    const isLocal = baseUrl.includes('localhost') || baseUrl.includes('10.0.2.2');
    const timer = setTimeout(() => controller.abort(), isLocal ? 2000 : 8000);
    try {
      const response = await fetch(`${baseUrl}${endpoint}`, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authToken}`,
          ...options.headers,
        },
      });
      if (response.status === 404 && baseUrl !== candidates[candidates.length - 1]) {
        continue;
      }
      return response.json();
    } catch (err) {
      lastError = err;
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error('Network request failed');
};
