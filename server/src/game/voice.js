import { ServerMessage } from '../utils/constants.js';

export function handleVoiceSignal(ws, payload, roomStore) {
    const { targetId, signal } = payload;
    const senderId = ws.playerId;

    // Find target player
    const room = roomStore.getRoomByPlayer(senderId);
    if (!room) return;

    const targetPlayer = room.getPlayer(targetId);
    if (!targetPlayer) return;

    // Forward signal to target
    targetPlayer.send({
        type: ServerMessage.VOICE_SIGNAL,
        payload: {
            senderId,
            signal
        }
    });
}
