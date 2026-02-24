import { Player } from './Player.js';
import { ActionType, ActionEffects } from '../utils/constants.js';

const FIRST_NAMES = ['Alpha', 'Bravo', 'Charlie', 'Delta', 'Echo', 'Foxtrot', 'Omega', 'Zeta'];

export class Bot extends Player {
    constructor(difficulty = 'MEDIUM') {
        const name = `Bot-${FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)]}`;
        super(name, null); // No socket
        this.difficulty = difficulty; // 'EASY', 'MEDIUM', 'HARD'
        this.isBot = true;
        this.isReady = true; // Bots are always ready
    }

    /**
     * Override send to do nothing (no socket)
     */
    send(message) {
        // Bots don't receive messages
    }

    /**
     * Decide on an action based on game state
     */
    decideAction(roomMetrics, currentRound) {
        const difficulty = this.difficulty.toUpperCase();
        // Use values instead of keys to be safe, though they happen to be identical
        const availableActions = Object.values(ActionType);

        // DELAY SIMULATION: Returns a promise that resolves with the action
        // This makes it feel like the bot is "thinking" and prevents instant submission
        const thinkTime = Math.random() * 2000 + 1000; // 1-3 seconds

        return new Promise(resolve => {
            setTimeout(() => {
                let action;
                if (difficulty === 'EASY') {
                    action = this.getEasyMove(availableActions);
                } else if (difficulty === 'HARD') {
                    action = this.getHardMove(availableActions, roomMetrics);
                } else {
                    action = this.getMediumMove(availableActions, roomMetrics);
                }
                resolve(action);
            }, thinkTime);
        });
    }

    getEasyMove(actions) {
        // Pure random
        return actions[Math.floor(Math.random() * actions.length)];
    }

    getMediumMove(actions, metrics) {
        // If any metric is critical (< 30), try to save it
        if (metrics.power < 30) return ActionType.BOOST_POWER;
        if (metrics.stability < 30) return ActionType.BOOST_STABILITY;
        if (metrics.data < 30) return ActionType.BOOST_DATA;

        // Otherwise random
        return actions[Math.floor(Math.random() * actions.length)];
    }

    getHardMove(actions, metrics) {
        // 1. Avoid crashing implies keeping metrics > 0
        // 2. Maximize personal score
        // Simplified Logic: 

        let bestAction = null;
        let maxScore = -Infinity;

        // Prioritize survival first
        if (metrics.power < 20) return ActionType.BOOST_POWER;
        if (metrics.stability < 20) return ActionType.BOOST_STABILITY;
        if (metrics.data < 20) return ActionType.BOOST_DATA;

        // Greed
        const goal = this.personalGoal ? this.personalGoal.type : null;

        if (goal === 'POWER') return ActionType.BOOST_POWER;
        if (goal === 'STABILITY') return ActionType.BOOST_STABILITY;
        if (goal === 'DATA') return ActionType.BOOST_DATA;

        // Fallback
        return ActionType.HOARD;
    }

    toPublic() {
        return {
            ...super.toPublic(),
            difficulty: this.difficulty
        };
    }
}
