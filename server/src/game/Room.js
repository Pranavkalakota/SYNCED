import { generateRoomCode, shuffle, sanitize } from '../utils/helpers.js';
import {
    RoomState,
    ServerMessage,
    GameConfig,
    ActionEffects,
    ErrorCode
} from '../utils/constants.js';
import { Player } from './Player.js';
import { Bot } from './Bot.js';

export class Room {
    constructor(hostName, hostSocket, maxPlayers = GameConfig.MAX_PLAYERS) {
        this.id = generateRoomCode();
        this.state = RoomState.WAITING;
        this.createdAt = Date.now();

        // Players
        this.players = new Map();
        this.hostId = null;
        this.maxPlayers = Math.min(maxPlayers, GameConfig.MAX_PLAYERS);
        this.minPlayers = GameConfig.MIN_PLAYERS;

        // Game config
        this.totalRounds = GameConfig.DEFAULT_ROUNDS;
        this.actionTimeLimit = GameConfig.ACTION_TIME_LIMIT;

        // Game state
        this.currentRound = 0;
        this.metrics = {
            power: GameConfig.INITIAL_METRIC_VALUE,
            stability: GameConfig.INITIAL_METRIC_VALUE,
            data: GameConfig.INITIAL_METRIC_VALUE
        };
        this.roundActions = new Map();

        // Timers
        this.phaseTimer = null;

        // Add host as first player
        const host = this.addPlayer(hostName, hostSocket);
        this.hostId = host.id;
    }

    /**
     * Add a player to the room
     */
    addPlayer(name, socket) {
        if (this.players.size >= this.maxPlayers) {
            throw { code: ErrorCode.ROOM_FULL, message: 'Room is full' };
        }
        if (this.state !== RoomState.WAITING) {
            throw { code: ErrorCode.GAME_IN_PROGRESS, message: 'Game already in progress' };
        }

        const player = new Player(name, socket);
        this.players.set(player.id, player);

        return player;
    }

    /**
     * Add a bot to the room
     */
    addBot(difficulty) {
        if (this.players.size >= this.maxPlayers) {
            throw { code: ErrorCode.ROOM_FULL, message: 'Room is full' };
        }
        if (this.state !== RoomState.WAITING) {
            throw { code: ErrorCode.GAME_IN_PROGRESS, message: 'Game already in progress' };
        }

        const bot = new Bot(difficulty);
        this.players.set(bot.id, bot);

        this.broadcast({
            type: ServerMessage.PLAYER_JOINED,
            payload: { player: bot.toPublic() }
        });

        // Trigger sync
        this.broadcast({
            type: ServerMessage.SYNC_STATE,
            payload: this.getFullState()
        });

        return bot;
    }

    /**
     * Remove a bot
     */
    removeBot(botId) {
        const player = this.players.get(botId);
        if (!player || !player.isBot) return; // Only remove valid bots

        this.players.delete(botId);

        this.broadcast({
            type: ServerMessage.PLAYER_LEFT,
            payload: { playerId: botId, reason: 'Removed by host' }
        });

        this.broadcast({
            type: ServerMessage.SYNC_STATE,
            payload: this.getFullState()
        });
    }

    /**
     * Remove a player from the room
     */
    removePlayer(playerId) {
        const player = this.players.get(playerId);
        if (!player) return null;

        this.players.delete(playerId);

        // If host left, assign new host
        if (playerId === this.hostId && this.players.size > 0) {
            this.hostId = this.players.keys().next().value;
            // Ensure new host isn't a bot if possible, otherwise bots take over (chaos!)
            // Ideally, bots shouldn't be hosts. If all humans leave, room should close.
            const newHost = this.players.get(this.hostId);
            if (newHost.isBot) {
                // Find a human
                for (const p of this.players.values()) {
                    if (!p.isBot) {
                        this.hostId = p.id;
                        break;
                    }
                }
            }
        }

        // If game in progress and not enough players, end game
        if (this.state !== RoomState.WAITING && this.players.size < this.minPlayers) {
            this.endGame('Not enough players');
        }

        return player;
    }

    /**
     * Get a player by ID
     */
    getPlayer(playerId) {
        return this.players.get(playerId);
    }

    /**
     * Check if all players are ready
     */
    allPlayersReady() {
        if (this.players.size < this.minPlayers) return false;
        for (const player of this.players.values()) {
            if (!player.isReady) return false;
        }
        return true;
    }

    /**
     * Start the game countdown
     */
    startCountdown() {
        if (this.state !== RoomState.WAITING) return;
        if (!this.allPlayersReady()) return;

        this.state = RoomState.COUNTDOWN;
        let countdown = GameConfig.COUNTDOWN_DURATION;

        this.broadcast({
            type: ServerMessage.COUNTDOWN_TICK,
            payload: { countdown }
        });

        this.phaseTimer = setInterval(() => {
            countdown--;
            if (countdown <= 0) {
                clearInterval(this.phaseTimer);
                this.startGame();
            } else {
                this.broadcast({
                    type: ServerMessage.COUNTDOWN_TICK,
                    payload: { countdown }
                });
            }
        }, 1000);
    }

    /**
     * Start the game
     */
    startGame() {
        this.currentRound = 1;
        this.metrics = {
            power: GameConfig.INITIAL_METRIC_VALUE,
            stability: GameConfig.INITIAL_METRIC_VALUE,
            data: GameConfig.INITIAL_METRIC_VALUE
        };

        // Assign personal goals
        const assignedGoals = [];
        for (const player of this.players.values()) {
            player.resetForNewGame();

            // Bots get random goals too, usually
            player.assignGoal(assignedGoals);
            assignedGoals.push(player.personalGoal.type);
        }

        // Send game start to each player (with their personal goal)
        for (const player of this.players.values()) {
            player.send({
                type: ServerMessage.GAME_START,
                payload: {
                    round: this.currentRound,
                    totalRounds: this.totalRounds,
                    metrics: this.metrics,
                    personalGoal: player.personalGoal,
                    players: this.getPublicPlayerList()
                }
            });
        }

        // Start first round
        this.startRound();
    }

    /**
     * Start a new round
     */
    startRound() {
        this.state = RoomState.ACTION_PHASE;
        this.roundActions.clear();

        this.broadcast({
            type: ServerMessage.ROUND_START,
            payload: {
                round: this.currentRound,
                totalRounds: this.totalRounds,
                timeLimit: this.actionTimeLimit,
                metrics: this.metrics
            }
        });

        // Start action timer
        this.phaseTimer = setTimeout(() => {
            this.resolveRound();
        }, this.actionTimeLimit * 1000);

        // Trigger Bots
        this.players.forEach(player => {
            if (player.isBot) {
                player.decideAction(this.metrics, this.currentRound)
                    .then(action => {
                        // Ensure we are still in action phase
                        if (this.state === RoomState.ACTION_PHASE) {
                            try {
                                this.submitAction(player.id, action);
                            } catch (e) {
                                console.error(`Bot ${player.id} failed to submit action:`, e);
                            }
                        }
                    });
            }
        });
    }

    /**
     * Submit a player action
     */
    submitAction(playerId, action) {
        if (this.state !== RoomState.ACTION_PHASE) {
            throw { code: ErrorCode.NOT_YOUR_TURN, message: 'Not in action phase' };
        }
        if (this.roundActions.has(playerId)) {
            throw { code: ErrorCode.ALREADY_SUBMITTED, message: 'Already submitted action' };
        }
        if (!ActionEffects[action]) {
            throw { code: ErrorCode.INVALID_ACTION, message: 'Invalid action type' };
        }

        const player = this.players.get(playerId);
        if (!player) {
            throw { code: ErrorCode.INVALID_ACTION, message: 'Player not found' };
        }

        this.roundActions.set(playerId, {
            playerId,
            playerName: player.name,
            action,
            timestamp: Date.now()
        });

        player.recordAction(action, this.currentRound);

        // Notify player their action was received
        player.send({
            type: ServerMessage.ACTION_CONFIRMED,
            payload: { action }
        });

        // Broadcast that this player has submitted (without revealing action)
        this.broadcast({
            type: ServerMessage.SYNC_STATE,
            payload: {
                players: this.getPublicPlayerListWithActionStatus()
            }
        });

        // If all players have submitted, resolve immediately
        if (this.roundActions.size === this.players.size) {
            clearTimeout(this.phaseTimer);
            this.resolveRound();
        }
    }

    /**
     * Resolve the current round
     */
    resolveRound() {
        this.state = RoomState.RESOLUTION_PHASE;

        // Apply all actions to metrics
        const actionResults = [];
        for (const [playerId, actionData] of this.roundActions) {
            const effects = ActionEffects[actionData.action];
            this.metrics.power += effects.power;
            this.metrics.stability += effects.stability;
            this.metrics.data += effects.data;

            const player = this.players.get(playerId);
            if (player && effects.personalScore > 0) {
                player.addScore(effects.personalScore);
            }

            actionResults.push({
                playerId,
                playerName: actionData.playerName,
                action: actionData.action
            });
        }

        // Clamp metrics
        this.metrics.power = Math.max(0, Math.min(100, this.metrics.power));
        this.metrics.stability = Math.max(0, Math.min(100, this.metrics.stability));
        this.metrics.data = Math.max(0, Math.min(100, this.metrics.data));

        // Check for system crash
        const crashed = this.metrics.power === 0 ||
            this.metrics.stability === 0 ||
            this.metrics.data === 0;

        if (crashed) {
            // Apply crash penalty to all players
            for (const player of this.players.values()) {
                player.applyCrashPenalty();
            }
        } else {
            // Award survival bonus and goal bonuses
            for (const player of this.players.values()) {
                player.addScore(GameConfig.SURVIVAL_BONUS);

                // Personal goal bonus
                if (player.personalGoal) {
                    const metricValue = this.metrics[player.personalGoal.type.toLowerCase()];
                    const goalBonus = Math.floor(metricValue / 10) * player.personalGoal.multiplier;
                    player.addScore(goalBonus);
                }
            }
        }

        // Move to results phase
        this.state = RoomState.RESULTS_PHASE;

        this.broadcast({
            type: ServerMessage.ROUND_RESULT,
            payload: {
                round: this.currentRound,
                actions: actionResults,
                metrics: this.metrics,
                crashed,
                scores: this.getScoreboard()
            }
        });

        // Check if game should end
        if (this.currentRound >= this.totalRounds || crashed) {
            setTimeout(() => this.endGame(crashed ? 'System Crashed!' : 'System Stabilized!'),
                GameConfig.RESULTS_DISPLAY_TIME * 1000);
        } else {
            // Start next round after delay
            setTimeout(() => {
                this.currentRound++;
                this.startRound();
            }, GameConfig.RESULTS_DISPLAY_TIME * 1000);
        }
    }

    /**
     * End the game
     */
    endGame(reason = 'Game Over') {
        clearTimeout(this.phaseTimer);
        clearInterval(this.phaseTimer);
        this.state = RoomState.GAME_OVER;

        const finalScores = this.getScoreboard();
        const winner = finalScores[0];

        this.broadcast({
            type: ServerMessage.GAME_END,
            payload: {
                reason,
                winner: winner ? { id: winner.playerId, name: winner.name, score: winner.score } : null,
                finalScores,
                stats: {
                    totalRounds: this.currentRound,
                    finalMetrics: this.metrics
                }
            }
        });

        // Reset for new game after delay
        setTimeout(() => {
            this.resetForNewGame();
        }, 5000);
    }

    /**
     * Reset room for a new game
     */
    resetForNewGame() {
        this.state = RoomState.WAITING;
        this.currentRound = 0;
        this.metrics = {
            power: GameConfig.INITIAL_METRIC_VALUE,
            stability: GameConfig.INITIAL_METRIC_VALUE,
            data: GameConfig.INITIAL_METRIC_VALUE
        };
        this.roundActions.clear();

        for (const player of this.players.values()) {
            player.resetForNewGame();
        }

        this.broadcast({
            type: ServerMessage.SYNC_STATE,
            payload: this.getFullState()
        });
    }

    /**
     * Get scoreboard (sorted by score descending)
     */
    getScoreboard() {
        return Array.from(this.players.values())
            .map(p => ({ playerId: p.id, name: p.name, score: p.score }))
            .sort((a, b) => b.score - a.score);
    }

    /**
     * Get public player list
     */
    getPublicPlayerList() {
        return Array.from(this.players.values()).map(p => p.toPublic());
    }

    /**
     * Get public player list with action submission status
     */
    getPublicPlayerListWithActionStatus() {
        return Array.from(this.players.values()).map(p => ({
            ...p.toPublic(),
            hasSubmittedAction: this.roundActions.has(p.id)
        }));
    }

    /**
     * Handle chat message
     */
    handleChat(playerId, message) {
        const player = this.players.get(playerId);
        if (!player) return;

        const cleanMessage = sanitize(message, 100);
        if (!cleanMessage) return;

        this.broadcast({
            type: ServerMessage.CHAT_BROADCAST,
            payload: {
                sender: player.name,
                text: cleanMessage,
                isSystem: false,
                timestamp: Date.now()
            }
        });
    }

    /**
     * Broadcast a message to all players
     */
    broadcast(message) {
        for (const player of this.players.values()) {
            player.send(message);
        }
    }

    /**
     * Get full room state (for sync)
     */
    getFullState() {
        return {
            roomId: this.id,
            state: this.state,
            hostId: this.hostId,
            currentRound: this.currentRound,
            totalRounds: this.totalRounds,
            metrics: this.metrics,
            players: this.getPublicPlayerListWithActionStatus()
        };
    }

    /**
     * Get public room info (for room listings)
     */
    toPublic() {
        return {
            id: this.id,
            playerCount: this.players.size,
            maxPlayers: this.maxPlayers,
            state: this.state,
            hostName: this.players.get(this.hostId)?.name || 'Unknown'
        };
    }
}
