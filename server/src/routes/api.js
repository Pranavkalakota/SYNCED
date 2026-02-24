import express from 'express';
import { roomStore } from '../store/RoomStore.js';

const router = express.Router();

// Health check
router.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        timestamp: Date.now(),
        rooms: roomStore.getRoomCount(),
        players: roomStore.getPlayerCount()
    });
});

// List public rooms
router.get('/rooms', (req, res) => {
    const rooms = roomStore.getPublicRooms();
    res.json({ rooms });
});

// Get room info
router.get('/rooms/:id', (req, res) => {
    const room = roomStore.getRoom(req.params.id);

    if (!room) {
        return res.status(404).json({
            error: 'Room not found'
        });
    }

    res.json({
        room: room.toPublic()
    });
});

export default router;
