// WebSocket message types (matches server)
export const ClientMessage = {
    JOIN_ROOM: 'JOIN_ROOM',
    CREATE_ROOM: 'CREATE_ROOM',
    PLAYER_ACTION: 'PLAYER_ACTION',
    PLAYER_READY: 'PLAYER_READY',
    LEAVE_ROOM: 'LEAVE_ROOM',
    CHAT_MESSAGE: 'CHAT_MESSAGE',
    VOICE_SIGNAL: 'VOICE_SIGNAL',
    ADD_BOT: 'ADD_BOT',
    REMOVE_BOT: 'REMOVE_BOT'
};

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
    CHAT_BROADCAST: 'CHAT_BROADCAST',
    VOICE_SIGNAL: 'VOICE_SIGNAL'
};

// Room states
export const RoomState = {
    WAITING: 'WAITING',
    COUNTDOWN: 'COUNTDOWN',
    ACTION_PHASE: 'ACTION_PHASE',
    RESOLUTION_PHASE: 'RESOLUTION_PHASE',
    RESULTS_PHASE: 'RESULTS_PHASE',
    GAME_OVER: 'GAME_OVER'
};

// Action types with display info
export const Actions = {
    BOOST_POWER: {
        id: 'BOOST_POWER',
        name: 'Boost Power',
        icon: '⚡',
        effect: '+15 Power',
        color: 'orange'
    },
    BOOST_STABILITY: {
        id: 'BOOST_STABILITY',
        name: 'Boost Stability',
        icon: '🛡️',
        effect: '+15 Stability',
        color: 'cyan'
    },
    BOOST_DATA: {
        id: 'BOOST_DATA',
        name: 'Boost Data',
        icon: '💾',
        effect: '+15 Data',
        color: 'purple'
    },
    DRAIN_POWER: {
        id: 'DRAIN_POWER',
        name: 'Drain Power',
        icon: '🔋',
        effect: '-10 Power, +5 Score',
        color: 'red'
    },
    DRAIN_STABILITY: {
        id: 'DRAIN_STABILITY',
        name: 'Weaken Stability',
        icon: '💥',
        effect: '-10 Stability, +5 Score',
        color: 'red'
    },
    DRAIN_DATA: {
        id: 'DRAIN_DATA',
        name: 'Corrupt Data',
        icon: '🔓',
        effect: '-10 Data, +5 Score',
        color: 'red'
    },
    HOARD: {
        id: 'HOARD',
        name: 'Hoard Resources',
        icon: '💰',
        effect: '+10 Score',
        color: 'gold'
    },
    BALANCE: {
        id: 'BALANCE',
        name: 'Balance All',
        icon: '⚖️',
        effect: '+5 to All Metrics',
        color: 'green'
    },
    // New Actions
    HACK_SYSTEM: {
        id: 'HACK_SYSTEM',
        name: 'Hack System',
        icon: '💀',
        effect: '-5 All, +25 Score',
        color: 'red'
    },
    PATCH_SYSTEM: {
        id: 'PATCH_SYSTEM',
        name: 'Patch System',
        icon: '🩹',
        effect: '+10 Stability/Data',
        color: 'cyan'
    }
};

// Server configuration
export const SERVER_URL = import.meta.env.PROD
    ? window.location.origin
    : 'http://localhost:3001';

export const WS_URL = import.meta.env.PROD
    ? `wss://${window.location.host}/ws`
    : 'ws://localhost:3001/ws';
