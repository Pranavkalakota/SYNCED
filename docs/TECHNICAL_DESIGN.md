# SYNCED - Technical Design Document (TDD)

**Version:** 1.0  
**Last Updated:** February 6, 2025  
**Status:** MVP Development

---

## 1. System Architecture

### 1.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         CLIENTS                                  │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐        │
│  │ Player 1 │  │ Player 2 │  │ Player 3 │  │ Player N │        │
│  │  (React) │  │  (React) │  │  (React) │  │  (React) │        │
│  └────┬─────┘  └────┬─────┘  └────┬─────┘  └────┬─────┘        │
│       │             │             │             │               │
└───────┼─────────────┼─────────────┼─────────────┼───────────────┘
        │             │             │             │
        └─────────────┴──────┬──────┴─────────────┘
                             │
                    WebSocket Connections
                             │
┌────────────────────────────┼────────────────────────────────────┐
│                      GAME SERVER                                 │
│  ┌─────────────────────────┴─────────────────────────────────┐  │
│  │              WebSocket Handler (ws)                        │  │
│  └─────────────────────────┬─────────────────────────────────┘  │
│                            │                                     │
│  ┌─────────────────────────┴─────────────────────────────────┐  │
│  │              Message Router                                │  │
│  └─────────────────────────┬─────────────────────────────────┘  │
│                            │                                     │
│  ┌─────────────┬───────────┴───────────┬─────────────────────┐  │
│  │   Lobby     │    Game Engine        │    Room Manager     │  │
│  │   Handler   │    (State Machine)    │                     │  │
│  └──────┬──────┴──────────┬────────────┴──────────┬──────────┘  │
│         │                 │                       │              │
│  ┌──────┴─────────────────┴───────────────────────┴──────────┐  │
│  │                  Game State Store (In-Memory)              │  │
│  └────────────────────────────────────────────────────────────┘  │
│                                                                  │
└──────────────────────────────────────────────────────────────────┘
```

### 1.2 Technology Stack

| Layer | Technology | Justification |
|-------|------------|---------------|
| **Client** | React + Vite | Fast development, excellent DX, wide adoption |
| **Styling** | Vanilla CSS | Maximum control, no dependencies |
| **Real-time** | WebSocket (native) | Low latency, bidirectional communication |
| **Server** | Node.js + Express | JavaScript everywhere, excellent WS support |
| **WebSocket Server** | ws library | Production-ready, performant |
| **State** | In-memory Map | Simple, fast, sufficient for MVP |

---

## 2. WebSocket Protocol

### 2.1 Message Format

All messages use JSON with the following structure:

```typescript
interface Message {
  type: MessageType;
  payload: object;
  timestamp: number;  // Unix timestamp (ms)
  messageId?: string; // UUID for tracking (optional)
}
```

### 2.2 Message Types

#### Client → Server Messages

| Type | Description | Payload |
|------|-------------|---------|
| `JOIN_ROOM` | Player requests to join a room | `{ roomId: string, playerName: string }` |
| `CREATE_ROOM` | Player creates a new room | `{ playerName: string, maxPlayers?: number }` |
| `PLAYER_ACTION` | Submit action during round | `{ action: ActionType, target?: string }` |
| `PLAYER_READY` | Player ready to start | `{}` |
| `LEAVE_ROOM` | Player leaves room | `{}` |
| `CHAT_MESSAGE` | Send chat message | `{ message: string }` |

#### Server → Client Messages

| Type | Description | Payload |
|------|-------------|---------|
| `ROOM_JOINED` | Confirmation of join | `{ roomId, playerId, players[], gameState }` |
| `ROOM_CREATED` | Room creation success | `{ roomId, playerId }` |
| `PLAYER_JOINED` | Another player joined | `{ playerId, playerName, playerCount }` |
| `PLAYER_LEFT` | A player left | `{ playerId, playerCount }` |
| `GAME_START` | Game is starting | `{ round: 1, phase, personalGoal, metrics }` |
| `ROUND_START` | New round begins | `{ round, timeLimit, metrics }` |
| `ACTION_CONFIRMED` | Action received | `{ action }` |
| `ROUND_RESULT` | Round resolution | `{ actions[], metrics, scores[] }` |
| `GAME_END` | Game over | `{ winner, finalScores[], stats }` |
| `ERROR` | Error occurred | `{ code, message }` |
| `SYNC_STATE` | Full state sync | `{ gameState }` |

### 2.3 Example Message Flows

#### Joining a Room
```
Client                          Server
  │                               │
  ├──── JOIN_ROOM ───────────────►│
  │     {roomId:"ABC", name:"Jo"} │
  │                               │
  │◄──── ROOM_JOINED ─────────────┤
  │      {roomId, playerId,       │
  │       players[], state}       │
  │                               │
  │     (to other players)        │
  │◄──── PLAYER_JOINED ───────────┤
  │      {playerId, name}         │
```

#### Game Round
```
Client 1      Client 2      Server
  │             │             │
  │◄────────────┼─── ROUND_START ──┤
  │             │◄────────────────┤
  │             │             │
  ├── PLAYER_ACTION ──────────►│
  │   {action: "BOOST_POWER"}  │
  │             │             │
  │             ├── PLAYER_ACTION ─►│
  │             │  {action: "HOARD"} │
  │             │             │
  │◄────────────┼─── ROUND_RESULT ──┤
  │             │◄────────────────┤
  │             │             │
```

---

## 3. Server State Machine

### 3.1 Room States

```
                    ┌──────────────────┐
                    │     WAITING      │
                    │  (Lobby State)   │
                    └────────┬─────────┘
                             │
              All players ready & min players met
                             │
                             ▼
                    ┌──────────────────┐
                    │    COUNTDOWN     │
                    │   (3 seconds)    │
                    └────────┬─────────┘
                             │
                             ▼
              ┌──────────────────────────────────┐
              │                                  │
              ▼                                  │
     ┌──────────────────┐                        │
     │  ACTION_PHASE    │                        │
     │  (5-10 seconds)  │                        │
     └────────┬─────────┘                        │
              │                                  │
      Timer expires or all actions received      │
              │                                  │
              ▼                                  │
     ┌──────────────────┐                        │
     │ RESOLUTION_PHASE │                        │
     │  (Server-side)   │                        │
     └────────┬─────────┘                        │
              │                                  │
              ▼                                  │
     ┌──────────────────┐                        │
     │  RESULTS_PHASE   │         Not final     │
     │  (3 seconds)     │ ──────────────────────┘
     └────────┬─────────┘
              │
        Final round
              │
              ▼
     ┌──────────────────┐
     │    GAME_OVER     │
     └────────┬─────────┘
              │
       Players leave or restart
              │
              ▼
     ┌──────────────────┐
     │     WAITING      │
     └──────────────────┘
```

### 3.2 State Transitions

| Current State | Event | Next State | Server Actions |
|---------------|-------|------------|----------------|
| WAITING | All ready + min players | COUNTDOWN | Start 3s timer |
| COUNTDOWN | Timer complete | ACTION_PHASE | Assign goals, init metrics |
| ACTION_PHASE | Timer/all actions | RESOLUTION_PHASE | Lock actions |
| RESOLUTION_PHASE | Processing done | RESULTS_PHASE | Calculate scores |
| RESULTS_PHASE | Not final round | ACTION_PHASE | Increment round |
| RESULTS_PHASE | Final round | GAME_OVER | Determine winner |
| GAME_OVER | All leave/restart | WAITING | Reset state |

---

## 4. Data Models

### 4.1 Room State (Server-Authoritative)

```typescript
interface Room {
  id: string;                    // 6-char uppercase code
  state: RoomState;              // Current state machine state
  createdAt: number;             // Unix timestamp
  
  // Players
  players: Map<string, Player>;  // playerId -> Player
  hostId: string;                // Room creator
  maxPlayers: number;            // 2-6
  minPlayers: number;            // 2
  
  // Game Configuration
  totalRounds: number;           // Default: 5
  actionTimeLimit: number;       // Seconds per round (default: 10)
  
  // Game State (only valid during game)
  currentRound: number;
  metrics: SystemMetrics;
  roundActions: Map<string, PlayerAction>;  // Collected this round
  
  // Timers
  phaseTimer: NodeJS.Timeout | null;
}

interface Player {
  id: string;                    // UUID
  name: string;                  // Display name
  socket: WebSocket;             // Connection reference
  isReady: boolean;              // Ready to start
  isConnected: boolean;          // Connection status
  
  // Game State
  score: number;
  personalGoal: PersonalGoal;    // Hidden incentive
  actionsThisGame: PlayerAction[];
}

interface SystemMetrics {
  power: number;      // 0-100
  stability: number;  // 0-100
  data: number;       // 0-100
}

interface PersonalGoal {
  type: 'POWER' | 'STABILITY' | 'DATA';
  multiplier: number;  // 2x scoring for this metric
  description: string;
}
```

### 4.2 Action Types

```typescript
type ActionType = 
  | 'BOOST_POWER'      // +15 to power
  | 'BOOST_STABILITY'  // +15 to stability
  | 'BOOST_DATA'       // +15 to data
  | 'DRAIN_POWER'      // -10 to power, +5 personal score
  | 'DRAIN_STABILITY'  // -10 to stability, +5 personal score
  | 'DRAIN_DATA'       // -10 to data, +5 personal score
  | 'HOARD'            // +10 personal score, no effect on metrics
  | 'BALANCE'          // +5 to all metrics

interface PlayerAction {
  playerId: string;
  action: ActionType;
  timestamp: number;
  round: number;
}
```

### 4.3 Scoring System

```typescript
// End of each round
function calculateRoundScore(player: Player, metrics: SystemMetrics): number {
  let score = 0;
  
  // Base survival bonus (if all metrics > 0)
  if (metrics.power > 0 && metrics.stability > 0 && metrics.data > 0) {
    score += 10;
  }
  
  // Personal goal bonus
  const goalMetric = metrics[player.personalGoal.type.toLowerCase()];
  score += Math.floor(goalMetric / 10) * player.personalGoal.multiplier;
  
  return score;
}

// If any metric hits 0 = SYSTEM CRASH
// All players lose 50% of their score
```

---

## 5. API Endpoints (HTTP)

For initial connection and room discovery:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/health` | Server health check |
| GET | `/api/rooms` | List public rooms |
| GET | `/api/rooms/:id` | Get room info |
| POST | `/api/rooms` | Create room (returns roomId) |

WebSocket endpoint: `ws://localhost:3001/ws`

---

## 6. Security Considerations

### 6.1 MVP Security Measures

1. **Server-Authoritative State**: Clients cannot modify game state
2. **Action Validation**: All actions validated before processing
3. **Rate Limiting**: Max 10 messages/second per client
4. **Input Sanitization**: All player names and messages sanitized
5. **Room Codes**: Random 6-character codes (not sequential)

### 6.2 Validation Rules

```typescript
function validateAction(action: PlayerAction, room: Room): boolean {
  // 1. Player exists in room
  if (!room.players.has(action.playerId)) return false;
  
  // 2. Game is in ACTION_PHASE
  if (room.state !== 'ACTION_PHASE') return false;
  
  // 3. Player hasn't already submitted
  if (room.roundActions.has(action.playerId)) return false;
  
  // 4. Action type is valid
  if (!VALID_ACTIONS.includes(action.action)) return false;
  
  return true;
}
```

---

## 7. Error Handling

### 7.1 Error Codes

| Code | Message | Description |
|------|---------|-------------|
| 1001 | `ROOM_NOT_FOUND` | Room ID doesn't exist |
| 1002 | `ROOM_FULL` | Room at max capacity |
| 1003 | `GAME_IN_PROGRESS` | Cannot join active game |
| 1004 | `INVALID_ACTION` | Action validation failed |
| 1005 | `NOT_YOUR_TURN` | Action outside action phase |
| 1006 | `ALREADY_SUBMITTED` | Duplicate action this round |
| 2001 | `CONNECTION_ERROR` | WebSocket connection issue |
| 2002 | `RATE_LIMITED` | Too many messages |

---

## 8. File Structure

```
SYNCED/
├── docs/
│   ├── TECHNICAL_DESIGN.md
│   └── wireframes/
│
├── server/
│   ├── package.json
│   ├── src/
│   │   ├── index.js           # Entry point
│   │   ├── websocket.js       # WebSocket handler
│   │   ├── routes/
│   │   │   └── api.js         # HTTP routes
│   │   ├── game/
│   │   │   ├── Room.js        # Room class
│   │   │   ├── Player.js      # Player class
│   │   │   ├── GameEngine.js  # State machine
│   │   │   └── actions.js     # Action resolution
│   │   ├── store/
│   │   │   └── RoomStore.js   # In-memory storage
│   │   └── utils/
│   │       ├── validation.js
│   │       └── helpers.js
│   └── tests/
│
├── client/
│   ├── package.json
│   ├── index.html
│   ├── src/
│   │   ├── main.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   ├── components/
│   │   │   ├── Lobby/
│   │   │   ├── GameRoom/
│   │   │   └── Results/
│   │   ├── hooks/
│   │   │   └── useWebSocket.js
│   │   ├── context/
│   │   │   └── GameContext.jsx
│   │   └── utils/
│   │       └── constants.js
│   └── public/
│
└── README.md
```

---

## 9. Performance Targets

| Metric | Target |
|--------|--------|
| WebSocket latency | < 100ms |
| State update broadcast | < 50ms |
| Max concurrent rooms | 100 |
| Max players per room | 6 |
| Memory per room | < 1MB |

---

## 10. Testing Strategy

### 10.1 Unit Tests
- Action validation logic
- Scoring calculations
- State machine transitions

### 10.2 Integration Tests
- WebSocket message flow
- Room lifecycle
- Multi-player scenarios

### 10.3 Manual Testing
- 2-6 player gameplay
- Edge cases (disconnection, timeout)
- Mobile responsiveness

---

*This document serves as the authoritative technical reference for SYNCED development.*
