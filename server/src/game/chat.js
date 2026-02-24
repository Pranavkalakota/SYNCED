import { ActionEffects, ServerMessage } from '../utils/constants.js';

/**
 * Handle chat messages
 */
export function handleChat(room, playerId, message) {
    const player = room.getPlayer(playerId);
    if (!player) return;

    if (!message || message.length > 200) return; // Basic validation

    room.broadcast({
        type: ServerMessage.CHAT_BROADCAST,
        payload: {
            sender: player.name,
            text: message,
            timestamp: Date.now()
        }
    });
}
