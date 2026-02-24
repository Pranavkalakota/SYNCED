import { generatePlayerId, sanitize } from '../utils/helpers.js';
import { GoalTypes, GameConfig } from '../utils/constants.js';

export class Player {
    constructor(name, socket) {
        this.id = generatePlayerId();
        this.name = sanitize(name, 20) || `Player-${this.id.slice(0, 4)}`;
        this.socket = socket;
        this.isReady = false;
        this.isConnected = true;

        // Game state
        this.score = 0;
        this.personalGoal = null;
        this.actionsThisGame = [];
    }

    /**
     * Assign a random personal goal to this player
     */
    assignGoal(existingGoals = []) {
        // Try to give unique goals when possible
        const availableGoals = GoalTypes.filter(g => !existingGoals.includes(g));
        const goalType = availableGoals.length > 0
            ? availableGoals[Math.floor(Math.random() * availableGoals.length)]
            : GoalTypes[Math.floor(Math.random() * GoalTypes.length)];

        this.personalGoal = {
            type: goalType,
            multiplier: GameConfig.GOAL_MULTIPLIER,
            description: `You earn ${GameConfig.GOAL_MULTIPLIER}× points for ${goalType.toLowerCase()} levels!`
        };
    }

    /**
     * Record an action taken by this player
     */
    recordAction(action, round) {
        this.actionsThisGame.push({
            action,
            round,
            timestamp: Date.now()
        });
    }

    /**
     * Add to player's score
     */
    addScore(points) {
        this.score += points;
    }

    /**
     * Apply crash penalty (50% score loss)
     */
    applyCrashPenalty() {
        this.score = Math.floor(this.score * GameConfig.CRASH_PENALTY);
    }

    /**
     * Reset game state for new game
     */
    resetForNewGame() {
        this.score = 0;
        this.personalGoal = null;
        this.actionsThisGame = [];
        this.isReady = false;
    }

    /**
     * Send a message to this player
     */
    send(message) {
        if (this.socket && this.socket.readyState === 1) { // WebSocket.OPEN
            this.socket.send(JSON.stringify(message));
        }
    }

    /**
     * Get public data (safe to send to other players)
     */
    toPublic() {
        return {
            id: this.id,
            name: this.name,
            isReady: this.isReady,
            isConnected: this.isConnected,
            score: this.score,
            isBot: this.isBot || false,
            hasSubmittedAction: false // Will be set by room
        };
    }

    /**
     * Get private data (only for this player)
     */
    toPrivate() {
        return {
            ...this.toPublic(),
            personalGoal: this.personalGoal
        };
    }
}
