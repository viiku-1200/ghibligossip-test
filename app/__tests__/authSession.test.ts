const mockStore = new Map<string, string>();

jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: jest.fn(async (key: string) =>
      mockStore.has(key) ? mockStore.get(key)! : null,
    ),
    setItem: jest.fn(async (key: string, value: string) => {
      mockStore.set(key, value);
    }),
    removeItem: jest.fn(async (key: string) => {
      mockStore.delete(key);
    }),
  },
}));

const mockGoogleSignOut = jest.fn(async () => {});
jest.mock('@react-native-google-signin/google-signin', () => ({
  GoogleSignin: {
    configure: jest.fn(),
    hasPlayServices: jest.fn(async () => true),
    signIn: jest.fn(),
    signOut: mockGoogleSignOut,
    getCurrentUser: jest.fn(async () => null),
  },
  statusCodes: {
    SIGN_IN_CANCELLED: 'SIGN_IN_CANCELLED',
    IN_PROGRESS: 'IN_PROGRESS',
    PLAY_SERVICES_NOT_AVAILABLE: 'PLAY_SERVICES_NOT_AVAILABLE',
  },
}));

describe('authService persistent AsyncStorage sessions', () => {
  beforeEach(() => {
    mockStore.clear();
    mockGoogleSignOut.mockReset();
    jest.resetModules();
  });

  test('persists guest sign-in and restores across fresh module load', async () => {
    const firstBoot = require('../src/services/authService');
    const loginRes = await firstBoot.signInAsGuest('Luna Guest');
    expect(loginRes.success).toBe(true);
    expect(mockStore.size).toBe(1);

    // Simulate cold app restart
    jest.resetModules();
    const secondBoot = require('../src/services/authService');
    const restored = await secondBoot.restoreSession();

    expect(restored.restored).toBe(true);
    expect(restored.isGuest).toBe(true);
    expect(restored.user?.name).toBe('Luna Guest');
    expect(secondBoot.getAuthToken()).toBe(loginRes.token);
  });

  test('setCurrentUser persists updated character and coins across restarts', async () => {
    const auth1 = require('../src/services/authService');
    const res = await auth1.signInAsGuest('Hero');
    auth1.setCurrentUser({
      ...res.user,
      selectedCharacter: 'indie_singer',
      hasSelectedCharacter: true,
      coins: 950,
    });

    await new Promise(resolve => setTimeout(resolve, 20));
    jest.resetModules();

    const auth2 = require('../src/services/authService');
    const restored = await auth2.restoreSession();
    expect(restored.user?.selectedCharacter).toBe('indie_singer');
    expect(restored.user?.hasSelectedCharacter).toBe(true);
    expect(restored.user?.coins).toBe(950);
  });

  test('signOut clears stored session even if GoogleSignin.signOut fails', async () => {
    const auth = require('../src/services/authService');
    await auth.signInAsGuest('Tester');
    expect(mockStore.size).toBe(1);

    mockGoogleSignOut.mockRejectedValueOnce(new Error('not signed into google'));
    await auth.signOut();

    expect(mockStore.size).toBe(0);
    expect(auth.hasActiveSession()).toBe(false);
  });

  test('refreshSessionFromBackend invalidates session on 401 and refreshes on 200', async () => {
    const sessionKey = '@ghibligossip:auth_session_v1';
    mockStore.set(
      sessionKey,
      JSON.stringify({
        token: 'real_jwt_token_abc',
        user: {
          _id: '507f1f77bcf86cd799439011',
          googleId: 'g_123',
          email: 'patron@example.com',
          name: 'Kael',
          avatar: '',
          coins: 100,
          vipTier: 'NONE',
          isVip: false,
          selectedCharacter: 'casual_boy',
          hasSelectedCharacter: true,
          unlockedCharacters: ['casual_boy'],
          followersCount: 0,
          followingCount: 0,
          xp: 0,
          level: 1,
          levelTier: 'BRONZE',
          roomsHosted: 0,
          roomsJoined: 0,
          giftsReceived: 0,
          giftsSent: 0,
          createdAt: '2026-01-01T00:00:00.000Z',
        },
        savedAt: '2026-01-01T00:00:00.000Z',
      }),
    );

    const origFetch = global.fetch;
    (global as any).fetch = jest.fn(async () => ({
      status: 200,
      ok: true,
      json: async () => ({
        success: true,
        user: { coins: 777, vipTier: 'GOLD' },
      }),
    }));

    const auth = require('../src/services/authService');
    const listener = jest.fn();
    auth.subscribeCurrentUser(listener);

    const restored = await auth.restoreSession();
    expect(restored.restored).toBe(true);
    expect(restored.isGuest).toBe(false);

    const refreshOk = await auth.refreshSessionFromBackend();
    expect(refreshOk.status).toBe('valid');
    expect(refreshOk.user?.coins).toBe(777);
    expect(listener).toHaveBeenCalledWith(expect.objectContaining({ coins: 777, vipTier: 'GOLD' }));

    (global as any).fetch = jest.fn(async () => ({
      status: 401,
      ok: false,
      json: async () => ({ success: false }),
    }));
    const refreshInvalid = await auth.refreshSessionFromBackend();
    expect(refreshInvalid.status).toBe('invalid');
    expect(mockStore.has(sessionKey)).toBe(false);

    global.fetch = origFetch;
  });
});
