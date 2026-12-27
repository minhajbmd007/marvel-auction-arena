# 🦸 Marvel Auction Arena

A real-time multiplayer superhero auction and squad battle game built using React, Node.js, Express and Socket.IO.

Players compete in live auctions, manage limited budgets, assemble powerful superhero squads and battle against friends or AI-controlled opponents in a strategic tournament.

## 🌐 Live Demo

**Play now:** https://marvel-auction-arena.onrender.com

No installation required. Play directly from your desktop or smartphone browser.

> Hosted on Render's free tier. The initial request may take 50 seconds or more if the server is inactive.

---

## ✨ Features

### 🎮 Real-Time Multiplayer
- Supports 2–5 players per room.
- Private rooms with unique four-letter room codes.
- Shareable invitation links.
- Real-time synchronization using WebSockets.
- Configurable game settings controlled by the host.

### 💰 Live Auction System
- 40 unique Marvel heroes and villains.
- Configurable starting budget, squad size and auction duration.
- Server-authoritative bid validation.
- Incremental bidding system.
- Anti-sniping countdown extension.
- Zero-budget character acquisition.
- Live bidding history and squad tracking.

### 🤖 AI Opponents
- Play solo against AI-controlled opponents.
- Automated bidding and budget management.
- AI takeover when a human player disconnects.
- Human control restored upon reconnection.
- No external AI APIs required.

### ⚔️ Squad Battle System
- Automated turn-by-turn battles.
- Six individual character statistics.
- Four character rarity levels.
- Five elemental affinity categories.
- Team synergy bonuses.
- Affinity-based combat advantages.
- Live tournament scoreboard.
- Animated battle results and victory screen.
- Replay functionality within the same room.

### 🔄 Connection Management
- Automatic reconnection.
- Persistent browser session credentials.
- Reconnection countdown.
- Disconnect and reconnect notifications.
- AI takeover indicators.
- Host-controlled auction pause and resume.
- Optional automatic pause on disconnection.

### 📱 Responsive User Interface
- Dark, comic-inspired gaming interface.
- Individual character portraits.
- Rarity-based visual effects.
- Compact desktop dashboard.
- Mobile Focus Mode.
- Responsive viewport-based gameplay layout.
- Expandable secondary information panels.
- Tap-outside dismissal on mobile devices.
- Accessible bidding controls during gameplay.

---

## 🛠️ Tech Stack

| Category | Technologies |
|----------|--------------|
| Frontend | React.js, Vite |
| Styling | Tailwind CSS, CSS3 |
| Backend | Node.js, Express.js |
| Real-Time Communication | Socket.IO, WebSockets |
| Icons | Lucide React, Inline SVG |
| Data | JSON, In-memory server state |
| Session Management | Browser Local Storage |
| Version Control | Git, GitHub |
| Deployment | Render |

---

## 🏗️ System Architecture

```mermaid
flowchart TD
    A[Player 1 - Browser] <-->|Socket.IO| D[Node.js and Express Server]
    B[Player 2 - Browser] <-->|Socket.IO| D
    C[Player 3-5 - Browsers] <-->|Socket.IO| D

    D --> E[Room Management]
    D --> F[Auction Engine]
    D --> G[Battle Engine]
    D --> H[AI Bot Engine]
    D --> I[Reconnection Management]

    F --> J[Character Database - JSON]
    G --> J

    D --> K[In-Memory Game State]
    D --> L[React Production Build]
```

The application follows a server-authoritative architecture.

The backend is responsible for validating bids, managing player budgets, controlling auction timers, handling AI opponents, calculating battle outcomes and maintaining room state.

The frontend receives synchronized game updates through Socket.IO and renders the current state to each connected player.

In production, Express serves the compiled React frontend and multiplayer backend from a single deployment.

---

## 🕹️ How to Play

1. Open the live game website.
2. Enter your player name.
3. Create a private room or join an existing room.
4. Invite friends using the generated invitation link.
5. Add AI opponents if required.
6. Configure the auction settings.
7. Start bidding for characters.
8. Build your squad within the available budget.
9. Compete in the automated squad tournament.
10. Review the final scoreboard and play again.

---

## 📊 Default Game Settings

| Setting | Default Value |
|---------|---------------|
| Starting Budget | $20 |
| Squad Size | 5 Characters |
| Auction Timer | 15 Seconds |
| Minimum Players | 2 |
| Maximum Players | 5 |
| Character Pool | 40 |
| Reconnection Grace Period | 30 Seconds |

The host can customize the starting budget, squad size and auction duration before starting the game.

---

## 🦸 Character System

Each character has six core statistics:

- Strength
- Intelligence
- Speed
- Durability
- Energy
- Fighting

### Character Rarity

| Rarity | Description |
|--------|-------------|
| Common | Accessible squad-building characters |
| Rare | Strong and versatile characters |
| Epic | High-power characters |
| Omega | Elite-tier characters |

### Affinity System

The game uses a circular affinity advantage system:

```mermaid
flowchart LR
    Mystic --> Tech
    Tech --> Mutant
    Mutant --> Street
    Street --> Cosmic
    Cosmic --> Mystic
```

A favorable affinity matchup provides a 20% combat power advantage.

### Team Synergy

Characters belong to one of five teams:

- Avengers
- X-Men
- Guardians
- Villains
- Defenders

Recruiting three or more characters from the same team activates a 15% team synergy bonus for those characters.

Character statistics are custom values designed for gameplay rather than official Marvel power rankings.

---

## 📂 Project Structure

```text
marvel-auction-arena/
├── client/
│   ├── public/
│   │   └── characters/
│   │       └── Character artwork files
│   ├── src/
│   │   ├── components/
│   │   │   ├── AffinityIcon.jsx
│   │   │   ├── Auction.jsx
│   │   │   ├── AuctionDashboard.css
│   │   │   ├── BattleArena.jsx
│   │   │   ├── CharacterCard.jsx
│   │   │   ├── CharacterPortrait.jsx
│   │   │   ├── ConnectionMonitor.jsx
│   │   │   ├── Lobby.jsx
│   │   │   ├── MobileFocus.css
│   │   │   ├── SquadPanel.jsx
│   │   │   └── ViewportDashboard.css
│   │   ├── App.jsx
│   │   ├── index.css
│   │   ├── main.jsx
│   │   └── socket.js
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── server/
│   ├── characters.json
│   ├── index.js
│   └── package.json
├── .gitignore
├── package.json
├── package-lock.json
└── README.md
```

---

## 💻 Local Development

### Prerequisites

- Node.js 22.x
- npm
- Git

### Clone the Repository

```bash
git clone https://github.com/minhajbmd007/marvel-auction-arena.git
cd marvel-auction-arena
```

Repository access is required because the source repository is private.

### Install Dependencies

```bash
npm ci --include=dev
```

### Start Development Servers

```bash
npm run dev
```

Frontend:

http://localhost:5173

Backend:

http://localhost:3001

### Build for Production

```bash
npm run build
```

### Run Production Server

```bash
npm start
```

Production preview:

http://localhost:3001

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | /api/health | Server health and status |
| GET | /api/characters | Character database |
| GET | /api/settings | Default game settings |

Real-time gameplay communication is handled using Socket.IO events.

---

## ☁️ Deployment

The application is deployed as a single Node.js web service on Render.

### Deployment Configuration

| Setting | Value |
|---------|-------|
| Hosting Provider | Render |
| Runtime | Node.js |
| Node Version | 22.x |
| Region | Singapore |
| Branch | main |
| Build Command | npm ci --include=dev && npm run build |
| Start Command | npm start |
| Health Check | /api/health |
| Auto Deploy | Enabled |

GitHub integration enables automatic deployment whenever updates are pushed to the main branch.

---

## 🧠 Technical Challenges and Learnings

This project provided hands-on experience in:

- Building a full-stack JavaScript application.
- Implementing real-time bid synchronization.
- Designing server-authoritative game state management.
- Managing concurrent player actions.
- Implementing server-controlled auction timers.
- Handling unexpected player disconnections.
- Designing automated AI fallback behavior.
- Managing persistent browser sessions.
- Building responsive gaming interfaces.
- Optimizing layouts for smartphone browsers.
- Managing dependencies in an npm workspace.
- Debugging production build failures.
- Configuring GitHub-based cloud deployment.

The project was developed using AI-assisted development, iterative testing, debugging and manual integration.

---

## ⚠️ Current Limitations

- Game rooms are stored in server memory.
- Server restarts erase active game sessions.
- Browser session persistence does not provide permanent game storage.
- Render's free hosting tier may introduce cold-start delays.
- The application is designed for casual private-room gameplay rather than large-scale competitive matchmaking.
- Further automated testing and load testing are planned.

---

## 🚀 Future Improvements

- [ ] User authentication and player profiles.
- [ ] Persistent database storage.
- [ ] Global leaderboard.
- [ ] Match history.
- [ ] Public matchmaking.
- [ ] Tournament brackets.
- [ ] Additional game modes.
- [ ] Character balancing improvements.
- [ ] Sound effects and battle audio.
- [ ] Spectator mode.
- [ ] Progressive Web App support.
- [ ] Automated integration and load testing.

---

## 👨‍💻 Developer

**Minhaj Mohammed C**

GitHub: https://github.com/minhajbmd007

Live Project: https://marvel-auction-arena.onrender.com

---

## 📜 Disclaimer

Marvel Auction Arena is an unofficial, non-commercial fan project developed for educational and portfolio purposes.

Marvel characters, names, trademarks and third-party artwork belong to their respective rights holders.

This project is not affiliated with, sponsored by or endorsed by Marvel Entertainment, Disney or NetEase Games.

No ownership of third-party intellectual property is claimed.

---

⭐ Built with JavaScript, real-time technology, creativity and a passion for learning through practical projects.
