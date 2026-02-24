import { useState } from 'react';
import { useGame } from '../../context/GameContext';
import { TutorialOverlay } from '../Tutorial/TutorialOverlay';
import './Lobby.css';

export function Lobby() {
    const { isConnected, createRoom, joinRoom, error } = useGame();
    const [playerName, setPlayerName] = useState('');
    const [roomCode, setRoomCode] = useState('');
    const [showTutorial, setShowTutorial] = useState(true);

    const handleCreate = () => {
        if (playerName.trim()) {
            createRoom(playerName.trim());
        }
    };

    const handleJoin = (e) => {
        e.preventDefault();
        if (playerName.trim() && roomCode.trim()) {
            joinRoom(roomCode.trim().toUpperCase(), playerName.trim());
        }
    };

    return (
        <div className="lobby">
            {showTutorial && <TutorialOverlay onClose={() => setShowTutorial(false)} />}
            <div className="lobby-card card">

                <header className="lobby-header">
                    <h1 className="game-title glow-text">SYNCED</h1>
                    <div className="connection-status">
                        <div className={`status-dot ${isConnected ? 'connected' : ''}`} />
                        <span>{isConnected ? 'Connected to Neural Net' : 'Connecting...'}</span>
                    </div>
                </header>

                <main className="lobby-main">
                    {error && <div className="error-message">{error}</div>}

                    <div className="input-group">
                        <label className="input-label">OPERATOR NAME</label>
                        <input
                            type="text"
                            className="input"
                            placeholder="Enter alias..."
                            value={playerName}
                            onChange={(e) => setPlayerName(e.target.value)}
                            maxLength={12}
                        />
                    </div>

                    <div className="action-buttons">
                        <div className="action-column">
                            <button
                                className="btn btn-primary w-full"
                                onClick={handleCreate}
                                disabled={!isConnected || !playerName}
                            >
                                CREATE TERMINAL
                            </button>
                            <p className="action-hint">Host a new operation</p>
                        </div>

                        <div className="divider">OR</div>

                        <div className="action-column">
                            <div className="join-row">
                                <input
                                    type="text"
                                    className="input code-input"
                                    placeholder="CODE"
                                    value={roomCode}
                                    onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
                                    maxLength={6}
                                />
                                <button
                                    className="btn btn-secondary"
                                    onClick={handleJoin}
                                    disabled={!isConnected || !playerName || !roomCode}
                                >
                                    JOIN
                                </button>
                            </div>
                            <p className="action-hint">Enter existing clearance code</p>
                        </div>
                    </div>
                </main>

                <footer className="lobby-footer">
                    <button className="btn btn-secondary btn-sm" onClick={() => setShowTutorial(true)}>
                        SYSTEM MANUAL
                    </button>
                </footer>
            </div>
        </div>
    );
}
