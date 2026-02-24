// Room States
export const RoomState = {
    WAITING: 'WAITING',
    COUNTDOWN: 'COUNTDOWN',
    ACTION_PHASE: 'ACTION_PHASE',
    RESOLUTION_PHASE: 'RESOLUTION_PHASE',
    RESULTS_PHASE: 'RESULTS_PHASE',
    GAME_OVER: 'GAME_OVER'
};

// Valid player actions
export const ActionType = {
    BOOST_POWER: 'BOOST_POWER',
    BOOST_STABILITY: 'BOOST_STABILITY',
    BOOST_DATA: 'BOOST_DATA',
    DRAIN_POWER: 'DRAIN_POWER',
    DRAIN_STABILITY: 'DRAIN_STABILITY',
    DRAIN_DATA: 'DRAIN_DATA',
    HOARD: 'HOARD',
    BALANCE: 'BALANCE',
    // New Actions
    HACK_SYSTEM: 'HACK_SYSTEM',
    PATCH_SYSTEM: 'PATCH_SYSTEM'
};

// Action effects on metrics
export const ActionEffects = {
    BOOST_POWER: { power: 15, stability: 0, data: 0, personalScore: 0 },
    BOOST_STABILITY: { power: 0, stability: 15, data: 0, personalScore: 0 },
    BOOST_DATA: { power: 0, stability: 0, data: 15, personalScore: 0 },
    DRAIN_POWER: { power: -10, stability: 0, data: 0, personalScore: 5 },
    DRAIN_STABILITY: { power: 0, stability: -10, data: 0, personalScore: 5 },
    DRAIN_DATA: { power: 0, stability: 0, data: -10, personalScore: 5 },
    HOARD: { power: 0, stability: 0, data: 0, personalScore: 10 },
    BALANCE: { power: 5, stability: 5, data: 5, personalScore: 0 },
    // New Effects
    HACK_SYSTEM: { power: -5, stability: -5, data: -5, personalScore: 25 },
    PATCH_SYSTEM: { power: 0, stability: 10, data: 10, personalScore: 0 }
};

// Personal goal types
export const GoalTypes = ['POWER', 'STABILITY', 'DATA'];

// Message types (Client -> Server)
export const ClientMessage = {
    JOIN_ROOM: 'JOIN_ROOM',
    CREATE_ROOM: 'CREATE_ROOM',
    PLAYER_ACTION: 'PLAYER_ACTION',
    PLAYER_READY: 'PLAYER_READY',
    LEAVE_ROOM: 'LEAVE_ROOM',
    CHAT_MESSAGE: 'CHAT_MESSAGE', // Added
    // WebRTC Signaling
    VOICE_SIGNAL: 'VOICE_SIGNAL',
    ADD_BOT: 'ADD_BOT',
    REMOVE_BOT: 'REMOVE_BOT'
};

// Message types (Server -> Client)
export const ServerMessage = {
    ROOM_JOINED: 'ROOM_JOINED',
    ROOM_CREATED: 'ROOM_CREATED',
    PLAYER_JOINED: 'PLAYER_JOINED',
    PLAYER_LEFT: 'PLAYER_LEFT',
    GAME_START: 'GAME_START',
    ROUND_START: 'ROUND_START',
    ACTION_CONFIRMED: 'ACTION_CONFIRMED',
    ROUND_RESULT: 'ROUND_RESULT',
    GAME_END: 'GAME_END',
    ERROR: 'ERROR',
    SYNC_STATE: 'SYNC_STATE',
    PLAYER_READY_UPDATE: 'PLAYER_READY_UPDATE',
    COUNTDOWN_TICK: 'COUNTDOWN_TICK',
    CHAT_BROADCAST: 'CHAT_BROADCAST', // Added
    // WebRTC Signaling
    VOICE_SIGNAL: 'VOICE_SIGNAL'
};

// Error codes
export const ErrorCode = {
    ROOM_NOT_FOUND: 1001,
    ROOM_FULL: 1002,
    GAME_IN_PROGRESS: 1003,
    INVALID_ACTION: 1004,
    NOT_YOUR_TURN: 1005,
    ALREADY_SUBMITTED: 1006,
    INVALID_NAME: 1007,
    CONNECTION_ERROR: 2001,
    RATE_LIMITED: 2002
};

// Game configuration
export const GameConfig = {
    MIN_PLAYERS: 2,
    MAX_PLAYERS: 6,
    DEFAULT_ROUNDS: 5,
    ACTION_TIME_LIMIT: 10, // seconds
    COUNTDOWN_DURATION: 3, // seconds
    RESULTS_DISPLAY_TIME: 3, // seconds
    INITIAL_METRIC_VALUE: 50,
    GOAL_MULTIPLIER: 2,
    SURVIVAL_BONUS: 10,
    CRASH_PENALTY: 0.5 // 50% score loss
};
