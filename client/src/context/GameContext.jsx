import { createContext, useContext, useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { useWebSocket } from '../hooks/useWebSocket';
import { useVoiceChat } from '../hooks/useVoiceChat';
import { ClientMessage, ServerMessage, RoomState } from '../utils/constants';
import { sfx } from '../utils/audio';

const GameContext = createContext(null);

export function GameProvider({ children }) {
    // Connection state
    const [playerId, setPlayerId] = useState(null);
    const [playerName, setPlayerName] = useState('');

    // Room state
    const [roomId, setRoomId] = useState(null);
    const [roomState, setRoomState] = useState(RoomState.WAITING);
    const [players, setPlayers] = useState([]);
    const [hostId, setHostId] = useState(null);

    // Game state
    const [currentRound, setCurrentRound] = useState(0);
    const [totalRounds, setTotalRounds] = useState(5);
    const [metrics, setMetrics] = useState({ power: 50, stability: 50, data: 50 });
    const [personalGoal, setPersonalGoal] = useState(null);
    const [timeLimit, setTimeLimit] = useState(10);
    const [countdown, setCountdown] = useState(null);

    // Action state
    const [selectedAction, setSelectedAction] = useState(null);
    const [hasSubmittedAction, setHasSubmittedAction] = useState(false);

    // Results state
    const [roundResult, setRoundResult] = useState(null);
    const [gameResult, setGameResult] = useState(null);

    // Chat state
    const [messages, setMessages] = useState([]);

    // Error state
    const [error, setError] = useState(null);

    // Message handlers
    const handlers = useMemo(() => ({
        [ServerMessage.ROOM_CREATED]: (payload) => {
            setRoomId(payload.roomId);
            setPlayerId(payload.playerId);
            setPlayers(payload.players || []);
            setHostId(payload.hostId);
            setRoomState(payload.state || RoomState.WAITING);
            setError(null);
        },

        [ServerMessage.ROOM_JOINED]: (payload) => {
            setRoomId(payload.roomId);
            setPlayerId(payload.playerId);
            setPlayers(payload.players || []);
            setHostId(payload.hostId);
            setRoomState(payload.state || RoomState.WAITING);
            setError(null);
            setMessages([]); // Clear chat on new room
        },

        [ServerMessage.PLAYER_JOINED]: (payload) => {
            setPlayers(payload.players || []);
            sfx.playHover(); // Sound cue
        },

        [ServerMessage.PLAYER_LEFT]: (payload) => {
            setPlayers(payload.players || []);
        },

        [ServerMessage.PLAYER_READY_UPDATE]: (payload) => {
            setPlayers(payload.players || []);
            sfx.playClick();
        },

        [ServerMessage.COUNTDOWN_TICK]: (payload) => {
            setRoomState(RoomState.COUNTDOWN);
            setCountdown(payload.countdown);
            sfx.playTone(400 + (3 - payload.countdown) * 100, 'square', 0.1); // Tick sound
        },

        [ServerMessage.GAME_START]: (payload) => {
            setRoomState(RoomState.ACTION_PHASE);
            setCurrentRound(payload.round);
            setTotalRounds(payload.totalRounds);
            setMetrics(payload.metrics);
            setPersonalGoal(payload.personalGoal);
            setPlayers(payload.players || []);
            setCountdown(null);
            setGameResult(null);
            setRoundResult(null);
            sfx.playSuccess();
        },

        [ServerMessage.ROUND_START]: (payload) => {
            setRoomState(RoomState.ACTION_PHASE);
            setCurrentRound(payload.round);
            setTimeLimit(payload.timeLimit);
            setMetrics(payload.metrics);
            setSelectedAction(null);
            setHasSubmittedAction(false);
            setRoundResult(null);
            sfx.playTone(600, 'sine', 0.2);
        },

        [ServerMessage.ACTION_CONFIRMED]: (payload) => {
            setHasSubmittedAction(true);
            setSelectedAction(payload.action);
            sfx.playAction(payload.action);
        },

        [ServerMessage.SYNC_STATE]: (payload) => {
            if (payload.players) setPlayers(payload.players);
            if (payload.metrics) setMetrics(payload.metrics);
            if (payload.state) setRoomState(payload.state);
            if (payload.currentRound) setCurrentRound(payload.currentRound);
        },

        [ServerMessage.ROUND_RESULT]: (payload) => {
            setRoomState(RoomState.RESULTS_PHASE);
            setRoundResult(payload);
            setMetrics(payload.metrics);
            if (payload.crashed) {
                sfx.playError();
            } else {
                sfx.playSuccess();
            }
        },

        [ServerMessage.GAME_END]: (payload) => {
            setRoomState(RoomState.GAME_OVER);
            setGameResult(payload);
            if (payload.winner) sfx.playSuccess();
        },

        [ServerMessage.CHAT_BROADCAST]: (payload) => {
            setMessages(prev => [...prev, payload]);
        },

        [ServerMessage.ERROR]: (payload) => {
            setError(payload.message);
            sfx.playError();
            setTimeout(() => setError(null), 5000);
        },

        [ServerMessage.VOICE_SIGNAL]: (payload) => {
            // This will be handled by the voice chat hook via a forwarded ref or direct call
            // But since we can't initialize the hook inside the useMemo, we'll use a ref
            if (voiceSignalRef.current) {
                voiceSignalRef.current(payload);
            }
        }
    }), []);

    const { isConnected, send, socket } = useWebSocket(handlers);

    // Voice Chat Integration
    const voiceSignalRef = useRef(null);
    const voiceChat = useVoiceChat(socket, playerId, players);

    // Link voice handler
    useEffect(() => {
        voiceSignalRef.current = voiceChat.handleSignal;
    }, [voiceChat.handleSignal]);

    // Actions
    const createRoom = useCallback((name) => {
        setPlayerName(name);
        send(ClientMessage.CREATE_ROOM, { playerName: name });
    }, [send]);

    const joinRoom = useCallback((code, name) => {
        setPlayerName(name);
        send(ClientMessage.JOIN_ROOM, { roomId: code, playerName: name });
    }, [send]);

    const toggleReady = useCallback(() => {
        send(ClientMessage.PLAYER_READY, {});
    }, [send]);

    const submitAction = useCallback((action) => {
        if (!hasSubmittedAction) {
            setSelectedAction(action);
            send(ClientMessage.PLAYER_ACTION, { action });
            sfx.playClick();
        }
    }, [send, hasSubmittedAction]);

    const sendMessage = useCallback((text) => {
        send(ClientMessage.CHAT_MESSAGE, { message: text });
    }, [send]);

    const leaveRoom = useCallback(() => {
        send(ClientMessage.LEAVE_ROOM, {});
        // Reset all state
        setRoomId(null);
        setPlayerId(null);
        setPlayers([]);
        setRoomState(RoomState.WAITING);
        setCurrentRound(0);
        setMetrics({ power: 50, stability: 50, data: 50 });
        setPersonalGoal(null);
        setSelectedAction(null);
        setHasSubmittedAction(false);
        setRoundResult(null);
        setGameResult(null);
        setMessages([]);
        sfx.playClick();
    }, [send]);

    const addBot = useCallback((difficulty) => {
        send(ClientMessage.ADD_BOT, { difficulty });
        sfx.playClick();
    }, [send]);

    const removeBot = useCallback((botId) => {
        send(ClientMessage.REMOVE_BOT, { botId });
        sfx.playClick();
    }, [send]);

    const isHost = playerId === hostId;
    const currentPlayer = players.find(p => p.id === playerId);
    const isReady = currentPlayer?.isReady || false;

    const value = {
        // Connection
        isConnected,
        playerId,
        playerName,

        // Room
        roomId,
        roomState,
        players,
        hostId,
        isHost,
        isReady,

        // Game
        currentRound,
        totalRounds,
        metrics,
        personalGoal,
        timeLimit,
        countdown,

        // Actions
        selectedAction,
        hasSubmittedAction,

        // Results
        roundResult,
        gameResult,

        // Chat
        messages,
        sendMessage,

        // Error
        error,

        // Voice
        voice: voiceChat,

        // Methods
        createRoom,
        joinRoom,
        toggleReady,
        submitAction,
        leaveRoom,
        addBot,
        removeBot
    };

    return (
        <GameContext.Provider value={value}>
            {children}
        </GameContext.Provider>
    );
}

export function useGame() {
    const context = useContext(GameContext);
    if (!context) {
        throw new Error('useGame must be used within a GameProvider');
    }
    return context;
}
