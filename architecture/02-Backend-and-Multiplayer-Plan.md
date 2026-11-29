# ⚙️ Backend, Real-Time Sync & Multiplayer Plan

---

## 1. Current Backend Stack (`backend/`)
* **Server:** Express + HTTP + Socket.IO (`backend/server.js`, port `5000`).
* **Database:** MongoDB Atlas (`ghibligossip` database) + in-memory fallback caches in `authController.js` and `roomController.js`.
* **Media Storage:** Cloudinary + local fallback (`backend/controllers/uploadController.js`).

### Existing Implemented API Routes
| Prefix | File | Purpose | Status |
|---|---|---|---|
| `/api/auth` | `routes/authRoutes.js` | Google Sign-In, `GET /me`, `PUT /profile`, `POST /logout` | Working |
| `/api/rooms` | `routes/roomRoutes.js` | Create, list, get single room, join/leave, request/accept mic, mute/kick, close | Working |
| `/api/upload` | `routes/uploadRoutes.js` | Profile & room image uploads | Working |
| `/api/users` | `routes/userRoutes.js` | Select character, follow/unfollow, followers/following lists, search, leaderboard, public profile, top-value rooms | Created locally (needs deployment to Render when testing cloud) |

---

## 2. Priority Technical Fixes Queue (Before Scaling Features)

1. **Environment Switch in `app/src/config/api.ts`:**
   * Currently hardcoded to `https://ghibligossip-backend.onrender.com`.
   * Add a clean `__DEV__` toggle (e.g., `http://10.0.2.2:5000` for Android Emulator or local LAN IP during dev, Render URL in production) AND push latest `backend/` changes to Render when testing remotely.
2. **Enforce "Guests Cannot Create Rooms" Cleanly:**
   * Guest login currently sets a mock token (`guest_jwt_token_...` in `authService.ts`), which fails `jwt.verify()` in `backend/middleware/auth.js` (`401`).
   * **Fix:** Gate room creation on the frontend before opening `CreateRoomScreen` (show luxury Sign-In modal for guests), AND surface real `result.message` in `CreateRoomScreen.tsx` instead of generic `"Failed to create room. Try again."`.
3. **Real Coin & Gift Persistence in MongoDB:**
   * Currently `LiveRoomScreen.tsx` emits `room-gift` via Socket.IO for celebration banners, without saving transactions in MongoDB.
   * **Fix:** Create `POST /api/rooms/:id/gift` + `Transaction` model to atomically check sender balance, deduct coins, credit receiver/host, increment `Room.totalGiftsReceived` and `User.totalGiftValue`, emit Socket.IO banner, and auto-update `Top Value Rooms` & `Leaderboard`.
4. **Live Global Room Count Updates:**
   * `server.js` currently emits `user-joined` / `user-left` only inside `socket.to(roomId)`. Broadcast lightweight `room-stats-updated` (`{ roomId, participantCount, totalGiftsReceived }`) globally or to a `lobby-updates` channel so `HomeScreen.tsx` live numbers stay accurate in real time.

---

## 3. Upgrading the 6 Offline Metaverse Rooms to Real Multiplayer

Currently, `LiveRoomScreen.tsx` (dynamic rooms), `MainLobbyScreen.tsx`, and `LoungeScreen.tsx` use `socketService.ts`. The 6 specialty rooms currently run local simulations with bot arrays and need Socket.IO + WebRTC synchronization:

| Room Screen | Required Real-Time Sync Events | Priority |
|---|---|---|
| `SpinBottleScreen.tsx` | Wire to existing `bottle-spin` & `challenge-selected` events in `server.js`; replace bot seats with joined participants; add WebRTC audio | **High** |
| `TruthDareScreen.tsx` | Wire to existing `truth-dare-pick` in `server.js`; sync wheel spin, chosen player, Truth/Dare prompt, and round turns | **High** |
| `VipCinemaScreen.tsx` | Sync `cinema-source`, `cinema-play`, `cinema-pause`, `cinema-seek` timestamps across all viewers + voice channel | **High** |
| `LaughVaultScreen.tsx` | Sync comedian stage queue, live voice mic, real-time audience Tomato/Crown score counter, and round timer | **Medium** |
| `FashionRunwayScreen.tsx` | Sync runway walk trigger, judge/audience live score votes, and winner podium | **Medium** |
| `GalaDanceScreen.tsx` | Sync active singer/performer sprite state + draggable avatar coordinates across room | **Lower** |

---

## 4. Upcoming MongoDB Models Needed (Social & Economy Sprints)

| Phase / Sprint | Models to Add in `backend/models/` |
|---|---|
| **Economy & Gifts** | `Transaction` (earn/spend audit log), `UserMission` (daily streaks/tasks) |
| **Social Feed** | `Post` (photo, video, text, mood, poll, anonymous flag, `taggedRoom`), `Comment`, `Like`, `Story` (24h TTL index) |
| **Messaging & Alerts** | `Conversation`, `Message` (text, media, audio, gift, room-invite card), `Notification` |
| **Discovery & Events** | `DiscoveryLike` (swipe likes & matches), `ScheduledEvent` (upcoming shows, RSVPs, countdowns), `Report` (user/content safety) |
| **Monetization & Items** | `CollectibleItem`, `UserCollection` (characters, frames, entrance banners) |

> **Important Note on Western Currency Display:** Never hardcode `₹` inside room gift objects (`TruthDareScreen.tsx`, `SpinBottleScreen.tsx`, `LaughVaultScreen.tsx`). Store and display gift costs universally in **Ghibli Coins (`◈ 50`)**; convert to localized fiat (`$`, `£`, `€`, `₹`) strictly inside the Store checkout screen.
