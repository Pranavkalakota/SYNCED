import { Room } from '../game/Room.js';

class RoomStore {
    constructor() {
        this.rooms = new Map();
        this.playerToRoom = new Map(); // playerId -> roomId
    }

    /**
     * Create a new room
     */
    createRoom(hostName, hostSocket) {
        const room = new Room(hostName, hostSocket);
        this.rooms.set(room.id, room);

        // Track player-room mapping
        const host = room.getPlayer(room.hostId);
        if (host) {
            this.playerToRoom.set(host.id, room.id);
        }

        return room;
    }

    /**
     * Get a room by ID
     */
    getRoom(roomId) {
        return this.rooms.get(roomId?.toUpperCase());
    }

    /**
     * Get room by player ID
     */
    getRoomByPlayer(playerId) {
        const roomId = this.playerToRoom.get(playerId);
        return roomId ? this.rooms.get(roomId) : null;
    }

    /**
     * Add player to a room
     */
    addPlayerToRoom(roomId, playerName, socket) {
        const room = this.getRoom(roomId);
        if (!room) return null;

        const player = room.addPlayer(playerName, socket);
        this.playerToRoom.set(player.id, room.id);

        return { room, player };
    }

    /**
     * Remove player from their room
     */
    removePlayer(playerId) {
        const roomId = this.playerToRoom.get(playerId);
        if (!roomId) return null;

        const room = this.rooms.get(roomId);
        if (!room) return null;

        const player = room.removePlayer(playerId);
        this.playerToRoom.delete(playerId);

        // Clean up empty rooms
        if (room.players.size === 0) {
            this.rooms.delete(roomId);
        }

        return { room, player };
    }

    /**
     * Get all public rooms (for listing)
     */
    getPublicRooms() {
        const publicRooms = [];
        for (const room of this.rooms.values()) {
            if (room.state === 'WAITING' && room.players.size < room.maxPlayers) {
                publicRooms.push(room.toPublic());
            }
        }
        return publicRooms;
    }

    /**
     * Get room count
     */
    getRoomCount() {
        return this.rooms.size;
    }

    /**
     * Get total player count
     */
    getPlayerCount() {
        return this.playerToRoom.size;
    }
}

// Singleton instance
export const roomStore = new RoomStore();
