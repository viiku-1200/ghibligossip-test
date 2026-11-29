/**
 * ══════════════════════════════════════════════════
 * GhibliGossip — Socket.IO Service
 * ══════════════════════════════════════════════════
 * Manages the real-time Socket.IO connection to the backend.
 * Used for: room events, voice chat signaling, chat messages,
 * reactions, gifts, and game events.
 */

import { io as socketIO, Socket } from 'socket.io-client';
import { API_CONFIG, getApiBaseCandidates } from '../config/api';

let socket: Socket | null = null;
let registeredUserId: string | null = null;
let candidateIdx = 0;

const listenerRegistry = new Map<string, Set<(...args: any[]) => void>>();

function getSocketCandidates(): string[] {
  return getApiBaseCandidates();
}

function attachRegisteredListeners(instance: Socket) {
  listenerRegistry.forEach((callbacks, event) => {
    callbacks.forEach(cb => {
      instance.off(event, cb);
      instance.on(event, cb);
    });
  });
}

function emitWithQueue(event: string, ...args: any[]) {
  const active = connectSocket();
  active.emit(event, ...args);
}

function createSocketInstance(baseUrl: string): Socket {
  const instance = socketIO(baseUrl, {
    transports: ['websocket'],
    reconnection: true,
    reconnectionAttempts: __DEV__ ? 2 : 10,
    reconnectionDelay: 1500,
    timeout: 3500,
  });

  attachRegisteredListeners(instance);

  instance.on('connect', () => {
    console.log('  ⚡ Socket.IO connected:', instance.id, '->', baseUrl);
    if (registeredUserId) {
      instance.emit('register-user', registeredUserId);
    }
  });

  instance.on('disconnect', (reason: string) => {
    console.log('  ⚡ Socket.IO disconnected:', reason);
  });

  instance.on('connect_error', (error: Error) => {
    console.log('  ❌ Socket.IO connection error:', error.message, 'on', baseUrl);
    const candidates = getSocketCandidates();
    if (__DEV__ && candidateIdx + 1 < candidates.length && socket === instance) {
      candidateIdx += 1;
      const nextUrl = candidates[candidateIdx];
      console.log('  🔁 Falling back Socket.IO to:', nextUrl);
      instance.removeAllListeners();
      instance.disconnect();
      socket = createSocketInstance(nextUrl);
    }
  });

  socket = instance;
  return instance;
}

// ── Connect to Socket.IO server ──
export const connectSocket = (): Socket => {
  if (socket?.connected) {
    if (registeredUserId) {
      socket.emit('register-user', registeredUserId);
    }
    return socket;
  }

  if (socket) {
    return socket;
  }

  const candidates = getSocketCandidates();
  const initialUrl = candidates[candidateIdx] || API_CONFIG.BASE_URL;
  return createSocketInstance(initialUrl);
};

export const registerSocketUser = (userId: string) => {
  if (!userId) return;
  registeredUserId = userId;
  const activeSocket = connectSocket();
  if (activeSocket.connected) {
    activeSocket.emit('register-user', userId);
  }
};

// ── Get current socket instance ──
export const getSocket = (): Socket | null => socket;

// ── Disconnect socket ──
export const disconnectSocket = () => {
  candidateIdx = 0;
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

// ═══════════════════════════════════════════════════
// ── ROOM EVENTS ──
// ═══════════════════════════════════════════════════

export const joinRoom = (roomId: string, userData: any) => {
  socket?.emit('join-room', roomId, userData);
};

export const leaveRoom = (roomId: string, userData: any) => {
  socket?.emit('leave-room', roomId, userData);
};

// ═══════════════════════════════════════════════════
// ── VOICE CHAT EVENTS (One Person at a Time) ──
// ═══════════════════════════════════════════════════

// User requests to speak
export const requestMic = (roomId: string, userData: any) => {
  socket?.emit('mic-request', roomId, userData);
};

// Host accepts a mic request
export const acceptMic = (
  roomId: string,
  targetSocketId: string,
  targetUserData: any,
) => {
  socket?.emit('mic-accepted', roomId, targetSocketId, targetUserData);
};

// Host denies a mic request
export const denyMic = (roomId: string, targetSocketId: string) => {
  socket?.emit('mic-denied', roomId, targetSocketId);
};

// User releases mic (done speaking)
export const releaseMic = (roomId: string) => {
  socket?.emit('release-mic', roomId);
};

// ═══════════════════════════════════════════════════
// ── HOST CONTROLS ──
// ═══════════════════════════════════════════════════

// Host mutes a user
export const muteUser = (roomId: string, targetSocketId: string) => {
  socket?.emit('mute-user', roomId, targetSocketId);
};

// Host kicks a user
export const kickUser = (
  roomId: string,
  targetSocketId: string,
  reason?: string,
) => {
  socket?.emit('kick-user', roomId, targetSocketId, reason || '');
};

// Host promotes user to co-host
export const promoteCohost = (
  roomId: string,
  targetSocketId: string,
  userData: any,
) => {
  socket?.emit('promote-cohost', roomId, targetSocketId, userData);
};

// Host takes mic directly
export const hostTakeMic = (roomId: string, hostUserData: any) => {
  socket?.emit('host-take-mic', roomId, hostUserData);
};

// Host mutes current speaker
export const hostMuteSpeaker = (roomId: string) => {
  socket?.emit('host-mute-speaker', roomId);
};

// Host ends the room
export const endRoom = (roomId: string) => {
  socket?.emit('end-room', roomId);
};

// Broadcast room created event
export const broadcastRoomCreated = (room: any) => {
  socket?.emit('room-created', room);
};

// Broadcast newly published Social Feed post / 24h story in real time
export const broadcastFeedPost = (post: any) => {
  socket?.emit('feed-post-created', post);
};

export const broadcastFeedStory = (story: any) => {
  socket?.emit('feed-story-created', story);
};

export const emitFeedPostUpdate = (post: any) => {
  socket?.emit('feed-post-updated', post);
};

export const emitDmMessage = (message: any) => {
  socket?.emit('dm-send', message);
};

export const emitDmTyping = (recipientId: string, senderId: string, isTyping: boolean) => {
  socket?.emit('dm-typing', { recipientId, senderId, isTyping });
};

export const emitNotificationPush = (notification: any) => {
  emitWithQueue('notification-push', notification);
};

// ═══════════════════════════════════════════════════
// ── 1-ON-1 PRIVATE TWILIGHT SALON (DISCOVER) ──
// ═══════════════════════════════════════════════════

export const joinVibeQueue = (payload: any) => {
  emitWithQueue('vibe-queue-join', payload);
};

export const leaveVibeQueue = () => {
  socket?.emit('vibe-queue-leave');
};

export const joinDirectVibeSession = (partnerId: string, fromUser: any) => {
  emitWithQueue('vibe-direct-join', { partnerId, fromUser });
};

export const sendVibeChat = (sessionId: string, message: any) => {
  socket?.emit('vibe-chat', { sessionId, message });
};

export const sendVibeTyping = (sessionId: string, isTyping: boolean) => {
  socket?.emit('vibe-typing', { sessionId, isTyping });
};

export const sendVibeReaction = (sessionId: string, emoji: string) => {
  socket?.emit('vibe-reaction', { sessionId, emoji });
};

export const sendVibeAmbience = (sessionId: string, track: any) => {
  socket?.emit('vibe-ambience', { sessionId, track });
};

export const sendVibeSyncDrop = (sessionId: string, card: any, msgId: string) => {
  socket?.emit('vibe-sync-drop', { sessionId, card, msgId });
};

export const sendVibeSyncPick = (sessionId: string, msgId: string, pick: 'A' | 'B') => {
  socket?.emit('vibe-sync-pick', { sessionId, msgId, pick });
};

export const sendVibeVoiceState = (
  sessionId: string,
  micActive: boolean,
  channelType: 'text' | 'voice',
) => {
  socket?.emit('vibe-voice-state', { sessionId, micActive, channelType });
};

export const requestVibeReveal = (sessionId: string) => {
  socket?.emit('vibe-reveal-request', { sessionId });
};

export const leaveVibeSession = (sessionId?: string) => {
  socket?.emit('vibe-leave', { sessionId });
};

// ═══════════════════════════════════════════════════
// ── CHAT & REACTIONS ──
// ═══════════════════════════════════════════════════

export const sendMessage = (roomId: string, message: any) => {
  socket?.emit('room-message', roomId, message);
};

export const sendReaction = (roomId: string, reaction: any) => {
  socket?.emit('room-reaction', roomId, reaction);
};

export const sendGift = (roomId: string, giftData: any) => {
  socket?.emit('room-gift', roomId, giftData);
};

// ═══════════════════════════════════════════════════
// ── WebRTC SIGNALING ──
// ═══════════════════════════════════════════════════

export const sendOffer = (targetSocketId: string, offer: any) => {
  socket?.emit('offer', targetSocketId, offer);
};

export const sendAnswer = (targetSocketId: string, answer: any) => {
  socket?.emit('answer', targetSocketId, answer);
};

export const sendIceCandidate = (targetSocketId: string, candidate: any) => {
  socket?.emit('ice-candidate', targetSocketId, candidate);
};

// ═══════════════════════════════════════════════════
// ── GAME EVENTS ──
// ═══════════════════════════════════════════════════

export const spinBottle = (roomId: string, spinData: any) => {
  socket?.emit('bottle-spin', roomId, spinData);
};

export const selectChallenge = (roomId: string, challengeData: any) => {
  socket?.emit('challenge-selected', roomId, challengeData);
};

export const pickTruthDare = (roomId: string, pickData: any) => {
  socket?.emit('truth-dare-pick', roomId, pickData);
};

// ═══════════════════════════════════════════════════
// ── EVENT LISTENERS (for use in components) ──
// ═══════════════════════════════════════════════════

export const onEvent = (event: string, callback: (...args: any[]) => void) => {
  let set = listenerRegistry.get(event);
  if (!set) {
    set = new Set();
    listenerRegistry.set(event, set);
  }
  if (!set.has(callback)) {
    set.add(callback);
    socket?.on(event, callback);
  }
};

export const offEvent = (
  event: string,
  callback: (...args: any[]) => void,
) => {
  listenerRegistry.get(event)?.delete(callback);
  socket?.off(event, callback);
};
