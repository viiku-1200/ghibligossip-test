# ☽ GhibliGossip — Master Architecture & Roadmap

> **Vision:** A luxury, interactive **Hybrid Social Media + Anime Metaverse** (*Digital Third Place*) where users maintain a social identity (Feed, Anonymous Gossip, Follow, DMs, 1-on-1 Vibe Match, Swipe Discovery) fused directly with live animated rooms, watch parties, and multiplayer games.

---

## 📂 Architecture Folder Index

| File | Contents |
|---|---|
| [01-Navigation-and-Screens.md](./01-Navigation-and-Screens.md) | Complete entry flow, luxury 5-tab bar (`WORLDS \| FEED \| + \| DISCOVER \| VAULT`), header blueprint, screen specs, and future Home additions. |
| [02-Backend-and-Multiplayer-Plan.md](./02-Backend-and-Multiplayer-Plan.md) | Existing Express/MongoDB/Socket.IO architecture, critical fixes queue, upgrading the 6 offline metaverse rooms to real multiplayer, and upcoming DB models. |
| [03-Market-Strategy-and-Roadmap.md](./03-Market-Strategy-and-Roadmap.md) | Competitor research (Western & global), retention playbook, Western/App Store readiness checklist, and step-by-step sprint build order. |

---

## 🔒 Core Design Principles (Locked)

1. **Preserve the Current Luxury Aesthetic:**
   * Obsidian dark background (`#060609` / `#07070a`), Venetian/champagne gold (`#dfba73` / `#d4af37`), neon cyan community stage accents (`#00e5ff`), and bespoke geometric navigation icons (`LuxuryNavIcons.tsx`).
   * **Keep the current Home page (`HomeScreen.tsx`), bottom navigation bar icons, and existing room screens intact** — new additions (Events, Top Live Rooms, etc.) layer on cleanly later without tearing up the current clean layout.
2. **Entry Gate Flow:**
   * `Login` → `CharacterSelect` (new users) → `GalaVerseEntry` (*The Golden Entrance Gate — "ENTER BACKSTAGE"*) → `MainTabs` (5-Tab Hub).
3. **Guests Cannot Create Rooms:**
   * Guests may browse and listen, but creating live stages requires verified authentication (Google Sign-In / Apple Sign-In in future iOS release) so hosts have real wallets, profiles, and moderation accountability.

---

## 📍 Current Codebase Snapshot

### ✅ Built & Wired
* **Entry & Shell (`app/App.tsx`):** Luxury `LoginScreen`, `CharacterSelectScreen`, `GalaVerseEntryScreen`, 5-tab bottom navigation (`WORLDS`, `FEED`, `+`, `DISCOVER`, `VAULT`), `MenuDrawer`, and `HomeScreen`.
* **Real-Time Voice Rooms:** `LiveRoomScreen.tsx` + `webrtcService.ts` + `socketService.ts` + `backend/server.js` (Socket.IO chat, reactions, gift banners, mic request queue, host controls, WebRTC P2P voice audio).
* **Live Chat in Lounge/Lobby:** `MainLobbyScreen.tsx` and `LoungeScreen.tsx` connect to `socketService` (alongside simulated bot chat).
* **Backend APIs:**
  * Auth (`/api/auth/*`) with Google OAuth + JWT + MongoDB Atlas + in-memory fallback.
  * Rooms (`/api/rooms/*`) CRUD + live Socket.IO broadcasts (`room-created`, `room-closed`).
  * Uploads (`/api/upload/*`) via Cloudinary + local disk.
  * Users (`/api/users/*`) for character selection, follow/unfollow, search, leaderboard, profile, and top-value rooms.

### ⏳ Pending / Future Phases (Covered in This Folder)
* Fixing technical glue: local vs Render `BASE_URL` config (`api.ts`), guest room-creation gate UI, and real MongoDB coin/gift persistence.
* Wiring `VAULT` Menu screens (`Profile`, `Leaderboard`, `Shop & VIP`, `Settings`, `VIP Guest Pass`).
* Building `FEED` (For You / Following / Anonymous Gossip / Polls) and `DISCOVER` (Search / 1-on-1 Vibe Match / Swipe Cards).
* Upgrading the 6 offline metaverse worlds (`LaughVault`, `GalaDance`, `FashionRunway`, `VipCinema`, `TruthDare`, `SpinBottle`) to true multiplayer Socket.IO + WebRTC.
* Adding `Tonight's Events` / scheduled shows and header `DMs`, `Notifications`, and `Coins` pill.
