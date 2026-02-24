# SYNCED

> **Real-time multiplayer strategy game where collaboration keeps you alive—but individual incentives decide who wins.**

![Version](https://img.shields.io/badge/version-1.0.0-blue)
![License](https://img.shields.io/badge/license-MIT-green)

## 🎮 Overview

SYNCED is a **real-time, multiplayer strategy & social deduction game** designed for college students. Players join short, fast-paced matches where they collaboratively solve challenges—while secretly competing for personal objectives.

### Core Gameplay

- **2-6 players** per game room
- **5 rounds** of strategic decision-making  
- **10 seconds** per round to choose an action
- **Server-authoritative** state management (no cheating!)

### The Twist

Each player receives a **hidden personal goal** that incentivizes them differently. While everyone must work together to keep the system stable, your personal goal determines YOUR winning strategy.

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn

### Installation

```bash
# Clone the repository
cd SYNCED

# Install server dependencies
cd server
npm install

# Install client dependencies
cd ../client
npm install
```

### Running Locally

**Terminal 1 - Start the server:**
```bash
cd server
npm run dev
```

**Terminal 2 - Start the client:**
```bash
cd client
npm run dev
```

Open http://localhost:5173 in your browser!

## 🎯 How to Play

### Creating a Game

1. Enter your name
2. Click "Create Room"
3. Share the 6-character room code with friends
4. Click "Ready" when everyone has joined
5. Game starts automatically when all players are ready!

### During the Game

Each round, you must choose ONE action:

| Action | Effect | Strategy |
|--------|--------|----------|
| ⚡ Boost Power | +15 Power | Help the team |
| 🛡️ Boost Stability | +15 Stability | Help the team |
| 💾 Boost Data | +15 Data | Help the team |
| 🔋 Drain Power | -10 Power, +5 Score | Risky personal gain |
| 💥 Weaken Stability | -10 Stability, +5 Score | Risky personal gain |
| 🔓 Corrupt Data | -10 Data, +5 Score | Risky personal gain |
| 💰 Hoard Resources | +10 Score | Pure personal gain |
| ⚖️ Balance All | +5 to All | Safe play |

### Winning

- **Survival Bonus**: If all metrics stay above 0, everyone gets +10 points
- **Personal Goal Bonus**: Your hidden goal gives 2× points for a specific metric
- **System Crash**: If ANY metric hits 0, everyone loses 50% of their score!

**Highest score at the end wins!**

## 🏗️ Architecture

```
SYNCED/
├── docs/
│   └── TECHNICAL_DESIGN.md    # Full technical specification
├── server/                     # Node.js + Express + WebSocket
│   └── src/
│       ├── index.js           # Entry point
│       ├── websocket.js       # WebSocket handler
│       ├── game/              # Game logic
│       ├── store/             # In-memory state
│       └── routes/            # HTTP API
└── client/                     # React + Vite
    └── src/
        ├── components/        # UI components
        ├── context/           # React context
        ├── hooks/             # Custom hooks
        └── utils/             # Constants
```

### Key Technologies

- **Server**: Node.js, Express, ws (WebSocket)
- **Client**: React 18, Vite
- **Communication**: WebSocket for real-time updates
- **State**: Server-authoritative, in-memory storage

## 📡 WebSocket Protocol

See [Technical Design Document](docs/TECHNICAL_DESIGN.md) for the complete protocol specification.

### Example Messages

**Client → Server:**
```json
{ "type": "CREATE_ROOM", "payload": { "playerName": "Alice" } }
{ "type": "PLAYER_ACTION", "payload": { "action": "BOOST_POWER" } }
```

**Server → Client:**
```json
{ "type": "ROOM_CREATED", "payload": { "roomId": "ABC123", "playerId": "..." } }
{ "type": "ROUND_RESULT", "payload": { "metrics": {...}, "scores": [...] } }
```

## 🔒 Security

- Server validates ALL actions
- Player IDs generated server-side
- Rate limiting (10 msg/sec per client)
- No client-trusted state

## 📱 Responsive Design

The UI is fully responsive and works on:
- Desktop browsers
- Tablets
- Mobile phones

## 🎨 Design Credits

- Font: Orbitron (display), Inter (body)
- Color scheme: Cyberpunk-inspired dark theme
- UI: Glassmorphism + neon accents

## 📝 License

MIT License - feel free to use for your projects!

---

**Built for CS 290 @ Purdue University**

*"Collaborate to survive. Compete to win."*
