import { WebSocketServer } from 'ws';
import { roomStore } from './store/RoomStore.js';
import { ClientMessage, ServerMessage, ErrorCode, RoomState } from './utils/constants.js';
import { sanitize } from './utils/helpers.js';
import { handleVoiceSignal } from './game/voice.js';

// Rate limiting
const rateLimits = new Map(); // socket -> { count, resetTime }
const RATE_LIMIT = 10; // messages per second
const RATE_WINDOW = 1000; // 1 second

function checkRateLimit(ws) {
    const now = Date.now();
    let limit = rateLimits.get(ws);

    if (!limit || now > limit.resetTime) {
        limit = { count: 0, resetTime: now + RATE_WINDOW };
        rateLimits.set(ws, limit);
    }

    limit.count++;
    return limit.count <= RATE_LIMIT;
}

export function setupWebSocket(server) {
    const wss = new WebSocketServer({ server, path: '/ws' });

    wss.on('connection', (ws, req) => {
        console.log('New WebSocket connection');

        // Store connection metadata
        ws.playerId = null;
        ws.isAlive = true;

        // Heartbeat
        ws.on('pong', () => {
            ws.isAlive = true;
        });

        ws.on('message', (data) => {
            // Rate limiting
            if (!checkRateLimit(ws)) {
                sendError(ws, ErrorCode.RATE_LIMITED, 'Too many messages');
                return;
            }

            try {
                const message = JSON.parse(data.toString());
                handleMessage(ws, message);
            } catch (err) {
                console.error('Invalid message:', err);
                sendError(ws, ErrorCode.CONNECTION_ERROR, 'Invalid message format');
            }
        });

        ws.on('close', () => {
            console.log('WebSocket disconnected');
            handleDisconnect(ws);
            rateLimits.delete(ws);
        });

        ws.on('error', (err) => {
            console.error('WebSocket error:', err);
        });
    });

    // Heartbeat interval
    const heartbeat = setInterval(() => {
        wss.clients.forEach((ws) => {
            if (!ws.isAlive) {
                handleDisconnect(ws);
                return ws.terminate();
            }
            ws.isAlive = false;
            ws.ping();
        });
    }, 30000);

    wss.on('close', () => {
        clearInterval(heartbeat);
    });

    console.log('WebSocket server initialized');
    return wss;
}

function handleMessage(ws, message) {
    const { type, payload } = message;

    console.log('Received:', type, payload?.roomId || '');

    switch (type) {
        case ClientMessage.CREATE_ROOM:
            handleCreateRoom(ws, payload);
            break;
        case ClientMessage.JOIN_ROOM:
            handleJoinRoom(ws, payload);
            break;
        case ClientMessage.PLAYER_READY:
            handlePlayerReady(ws, payload);
            break;
        case ClientMessage.PLAYER_ACTION:
            handlePlayerAction(ws, payload);
            break;
        case ClientMessage.CHAT_MESSAGE:
            handleChatMessage(ws, payload);
            break;
        case ClientMessage.VOICE_SIGNAL:
            handleVoiceSignal(ws, payload, roomStore);
            break;
        case ClientMessage.ADD_BOT:
            handleAddBot(ws, payload);
            break;
        case ClientMessage.REMOVE_BOT:
            handleRemoveBot(ws, payload);
            break;
        case ClientMessage.LEAVE_ROOM:
            handleLeaveRoom(ws);
            break;
        default:
            sendError(ws, ErrorCode.INVALID_ACTION, 'Unknown message type');
    }
}

function handleCreateRoom(ws, payload) {
    const { playerName, maxPlayers } = payload || {};
    const name = sanitize(playerName, 20);

    if (!name || name.length < 1) {
        sendError(ws, ErrorCode.INVALID_NAME, 'Invalid player name');
        return;
    }

    try {
        const room = roomStore.createRoom(name, ws);
        const player = room.getPlayer(room.hostId);
        ws.playerId = player.id;

        send(ws, {
            type: ServerMessage.ROOM_CREATED,
            payload: {
                roomId: room.id,
                playerId: player.id,
                ...room.getFullState()
            }
        });

        console.log(`Room ${room.id} created by ${name}`);
    } catch (err) {
        sendError(ws, err.code || ErrorCode.CONNECTION_ERROR, err.message);
    }
}

function handleJoinRoom(ws, payload) {
    const { roomId, playerName } = payload || {};
    const name = sanitize(playerName, 20);

    if (!name || name.length < 1) {
        sendError(ws, ErrorCode.INVALID_NAME, 'Invalid player name');
        return;
    }

    if (!roomId) {
        sendError(ws, ErrorCode.ROOM_NOT_FOUND, 'Room ID required');
        return;
    }

    try {
        const result = roomStore.addPlayerToRoom(roomId, name, ws);

        if (!result) {
            sendError(ws, ErrorCode.ROOM_NOT_FOUND, 'Room not found');
            return;
        }

        const { room, player } = result;
        ws.playerId = player.id;

        // Send full state to new player
        send(ws, {
            type: ServerMessage.ROOM_JOINED,
            payload: {
                roomId: room.id,
                playerId: player.id,
                ...room.getFullState()
            }
        });

        // Notify other players
        for (const p of room.players.values()) {
            if (p.id !== player.id) {
                p.send({
                    type: ServerMessage.PLAYER_JOINED,
                    payload: {
                        playerId: player.id,
                        playerName: player.name,
                        playerCount: room.players.size,
                        players: room.getPublicPlayerList()
                    }
                });
            }
        }

        console.log(`${name} joined room ${room.id}`);
    } catch (err) {
        sendError(ws, err.code || ErrorCode.CONNECTION_ERROR, err.message);
    }
}

function handlePlayerReady(ws, payload) {
    const room = roomStore.getRoomByPlayer(ws.playerId);
    if (!room) {
        sendError(ws, ErrorCode.ROOM_NOT_FOUND, 'Not in a room');
        return;
    }

    const player = room.getPlayer(ws.playerId);
    if (!player) return;

    player.isReady = !player.isReady; // Toggle ready state

    // Broadcast ready status change
    room.broadcast({
        type: ServerMessage.PLAYER_READY_UPDATE,
        payload: {
            playerId: player.id,
            isReady: player.isReady,
            players: room.getPublicPlayerList()
        }
    });

    // Check if game should start
    if (room.state === RoomState.WAITING && room.allPlayersReady()) {
        room.startCountdown();
    }
}

function handlePlayerAction(ws, payload) {
    const { action } = payload || {};

    const room = roomStore.getRoomByPlayer(ws.playerId);
    if (!room) {
        sendError(ws, ErrorCode.ROOM_NOT_FOUND, 'Not in a room');
        return;
    }

    try {
        room.submitAction(ws.playerId, action);
    } catch (err) {
        sendError(ws, err.code || ErrorCode.INVALID_ACTION, err.message);
    }
}

function handleChatMessage(ws, payload) {
    const { message } = payload || {};

    const room = roomStore.getRoomByPlayer(ws.playerId);
    if (!room) return; // Silent fail if not in room

    room.handleChat(ws.playerId, message);
}

function handleAddBot(ws, payload) {
    const { difficulty } = payload || {};
    const room = roomStore.getRoomByPlayer(ws.playerId);

    if (!room) return;
    if (room.hostId !== ws.playerId) {
        sendError(ws, ErrorCode.INVALID_ACTION, 'Only host can add bots');
        return;
    }

    try {
        room.addBot(difficulty || 'MEDIUM');
    } catch (err) {
        sendError(ws, err.code || ErrorCode.INVALID_ACTION, err.message);
    }
}

function handleRemoveBot(ws, payload) {
    const { botId } = payload || {};
    const room = roomStore.getRoomByPlayer(ws.playerId);

    if (!room) return;
    if (room.hostId !== ws.playerId) {
        sendError(ws, ErrorCode.INVALID_ACTION, 'Only host can remove bots');
        return;
    }

    room.removeBot(botId);
}

function handleLeaveRoom(ws) {
    handleDisconnect(ws);
}

function handleDisconnect(ws) {
    if (!ws.playerId) return;

    const result = roomStore.removePlayer(ws.playerId);
    if (!result) return;

    const { room, player } = result;

    // Notify remaining players
    room.broadcast({
        type: ServerMessage.PLAYER_LEFT,
        payload: {
            playerId: player.id,
            playerName: player.name,
            playerCount: room.players.size,
            players: room.getPublicPlayerList()
        }
    });

    console.log(`${player.name} left room ${room.id}`);
    ws.playerId = null;
}

function send(ws, message) {
    if (ws.readyState === 1) { // WebSocket.OPEN
        ws.send(JSON.stringify({
            ...message,
            timestamp: Date.now()
        }));
    }
}

function sendError(ws, code, message) {
    send(ws, {
        type: ServerMessage.ERROR,
        payload: { code, message }
    });
}
