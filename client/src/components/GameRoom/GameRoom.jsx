import { useState, useEffect } from 'react';
import { useGame } from '../../context/GameContext';
import { Actions, RoomState } from '../../utils/constants';
import { Chat } from '../Chat';
import './GameRoom.css';

export function GameRoom() {
    const {
        roomId,
        roomState,
        players,
        playerId,
        isHost,
        isReady,
        currentRound,
        totalRounds,
        metrics,
        personalGoal,
        timeLimit, // Keep timeLimit for now, as it's used in the useEffect that will be removed.
        countdown,
        selectedAction,
        hasSubmittedAction,
        roundResult,
        toggleReady,
        submitAction,
        leaveRoom,
        timer,
        playerReady,
        voteReady,
        voice,
        addBot,
        removeBot
    } = useGame();

    const [botDifficulty, setBotDifficulty] = useState('MEDIUM');

    // Removed: const [timer, setTimer] = useState(timeLimit); // Timer is now from useGame

    // Removed: Timer countdown during action phase
    // useEffect(() => {
    //     if (roomState === RoomState.ACTION_PHASE) {
    //         setTimer(timeLimit);
    //         const interval = setInterval(() => {
    //             setTimer(t => {
    //                 if (t <= 1) {
    //                     clearInterval(interval);
    //                     return 0;
    //                 }
    //                 return t - 1;
    //             });
    //         }, 1000);
    //         return () => clearInterval(interval);
    //     }
    // }, [roomState, timeLimit, currentRound]);

    // Voice UI Helper
    const VoiceControls = () => (
        <div className="voice-controls">
            {!voice.isVoiceEnabled ? (
                <button className="btn btn-sm btn-primary" onClick={voice.startVoice}>
                    JOIN VOICE COMMS 🔊
                </button>
            ) : (
                <div className="voice-active">
                    <button className={`btn btn-sm ${voice.isMuted ? 'btn-danger' : 'btn-secondary'}`} onClick={voice.toggleMute}>
                        {voice.isMuted ? 'UNMUTE 🔇' : 'MUTE 🎙️'}
                    </button>
                    <button className="btn btn-sm btn-danger ml-2" onClick={voice.stopVoice}>
                        LEAVE
                    </button>
                </div>
            )}
        </div>
    );

    // Waiting Room View
    if (roomState === RoomState.WAITING) {
        return (
            <div className="game-room">
                <div className="room-header">
                    <button className="leave-btn" onClick={leaveRoom}>
                        ← Leave
                    </button>
                    <div className="room-code">
                        <span className="room-code-label">Room Code</span>
                        <span className="room-code-value glow-text">{roomId}</span>
                    </div>
                </div>

                <div className="waiting-room">
                    <h2>Waiting for Players</h2>
                    <p className="waiting-subtitle">
                        {players.length < 2
                            ? 'Need at least 2 players to start'
                            : 'All players must be ready to start'}
                    </p>

                    {isHost && (
                        <div className="bot-controls-container">
                            <select
                                value={botDifficulty}
                                onChange={(e) => setBotDifficulty(e.target.value)}
                                className="bot-difficulty-select"
                            >
                                <option value="EASY">Easy Bot</option>
                                <option value="MEDIUM">Medium Bot</option>
                                <option value="HARD">Hard Bot</option>
                            </select>
                            <button className="btn btn-sm btn-cyan" onClick={() => addBot(botDifficulty)}>
                                + Add Bot
                            </button>
                        </div>
                    )}

                    <div className="player-list">
                        {players.map(player => (
                            <div
                                key={player.id}
                                className={`player-item ${player.isReady ? 'ready' : ''}`}
                            >
                                <div className="player-avatar">
                                    {player.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="player-name">
                                    {player.name}
                                    {player.id === playerId && ' (You)'}
                                    {player.id === playerId && ' (You)'}
                                    {player.id === players.find(p => p.id === playerId)?.id && isHost && ' 👑'}
                                    {player.isBot && <span className="bot-tag">🤖 {player.difficulty}</span>}
                                </span>
                                {isHost && player.isBot && (
                                    <button
                                        className="btn-remove-bot"
                                        onClick={(e) => { e.stopPropagation(); removeBot(player.id); }}
                                        title="Remove Bot"
                                    >
                                        ✕
                                    </button>
                                )}
                                <div className={`player-status ${player.isReady ? 'ready' : 'waiting'}`}>
                                    {player.isReady ? '✓' : '...'}
                                </div>
                            </div>
                        ))}
                    </div>

                    <button
                        className={`btn ${isReady ? 'btn-secondary' : 'btn-primary'} btn-lg w-full`}
                        onClick={toggleReady}
                    >
                        {isReady ? 'Not Ready' : 'Ready!'}
                    </button>

                    <div className="waiting-chat">
                        <Chat />
                    </div>

                    <div className="waiting-voice mt-4">
                        <VoiceControls />
                    </div>

                    <p className="player-count">
                        {players.length}/6 Players • <span className="text-warning">Requires 2+ players to stabilize system</span>
                    </p>
                </div>
            </div>
        );
    }

    // Countdown View
    if (roomState === RoomState.COUNTDOWN) {
        return (
            <div className="game-room">
                <div className="countdown-screen">
                    <h2>Game Starting</h2>
                    <div className="countdown-number glow-text">
                        {countdown}
                    </div>
                    <p>Get ready!</p>
                </div>
            </div>
        );
    }

    // Results Phase View
    if (roomState === RoomState.RESULTS_PHASE && roundResult) {
        return (
            <div className="game-room">
                <div className="room-header">
                    <div className="round-info">
                        Round {currentRound} / {totalRounds}
                    </div>
                    <div className="room-code">
                        <span className="room-code-value">{roomId}</span>
                    </div>
                </div>

                <div className="results-phase">
                    <h2 className={roundResult.crashed ? 'crashed' : ''}>
                        {roundResult.crashed ? '💥 SYSTEM CRASH!' : '✓ Round Complete'}
                    </h2>

                    <div className="metrics-display">
                        <MetricBar label="Power" value={metrics.power} type="power" />
                        <MetricBar label="Stability" value={metrics.stability} type="stability" />
                        <MetricBar label="Data" value={metrics.data} type="data" />
                    </div>

                    <div className="round-actions">
                        <h3>Actions Taken</h3>
                        <div className="action-results">
                            {roundResult.actions.map(action => (
                                <div key={action.playerId} className="action-result">
                                    <span className="action-player">{action.playerName}</span>
                                    <span className="action-icon">{Actions[action.action]?.icon}</span>
                                    <span className="action-name">{Actions[action.action]?.name}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="scores-preview">
                        {roundResult.scores.slice(0, 3).map((score, idx) => (
                            <div key={score.playerId} className="score-item">
                                <span className="score-rank">#{idx + 1}</span>
                                <span className="score-name">{score.name}</span>
                                <span className="score-value">{score.score}</span>
                            </div>
                        ))}
                    </div>

                    <div className="game-chat-overlay">
                        <Chat />
                    </div>
                </div>
            </div>
        );
    }

    // Action Phase View
    return (
        <div className="game-room">
            <div className="room-header">
                <div className="flex items-center gap-4">
                    <div className="round-info">Round {currentRound}/{totalRounds}</div>
                    <VoiceControls />
                </div>

                <div className={`timer ${timer <= 3 ? 'warning' : ''} ${timer <= 3 ? 'blink' : ''}`}>
                    {timer}
                </div>
                <div className="room-code">
                    <span className="room-code-value glow-text">{roomId}</span>
                </div>
            </div>

            <div className="game-content">
                <div className="metrics-panel">
                    <h3 className="glow-text">System Status</h3>
                    <MetricBar label="Power" value={metrics.power} type="power" />
                    <MetricBar label="Stability" value={metrics.stability} type="stability" />
                    <MetricBar label="Data" value={metrics.data} type="data" />

                    <div className="mt-4">
                        <Chat />
                    </div>
                </div>

                <div className="action-panel">
                    {personalGoal && (
                        <div className="personal-goal">
                            <span className="goal-icon">🎯</span>
                            <span className="goal-text">{personalGoal.description}</span>
                        </div>
                    )}

                    <h3>{hasSubmittedAction ? 'Action Submitted!' : 'Choose Your Action'}</h3>

                    <div className="action-grid">
                        {Object.values(Actions).map(action => (
                            <button
                                key={action.id}
                                className={`action-card ${selectedAction === action.id ? 'selected' : ''} ${hasSubmittedAction ? 'disabled' : ''}`}
                                onClick={() => !hasSubmittedAction && submitAction(action.id)}
                                disabled={hasSubmittedAction}
                            >
                                <span className="action-icon">{action.icon}</span>
                                <span className="action-name">{action.name}</span>
                                <span className="action-effect">{action.effect}</span>
                            </button>
                        ))}
                    </div>
                </div>

                <div className="players-panel">
                    <h3>Players</h3>
                    <div className="player-list">
                        {players.map(player => (
                            <div
                                key={player.id}
                                className={`player-item ${player.hasSubmittedAction ? 'submitted' : ''}`}
                            >
                                <div className="player-avatar">
                                    {player.name.charAt(0).toUpperCase()}
                                </div>
                                <span className="player-name">
                                    {player.name}
                                    {player.id === playerId && ' (You)'}
                                </span>
                                <span className="player-score">{player.score}</span>
                                <div className={`player-status ${player.hasSubmittedAction ? 'ready' : 'waiting'}`}>
                                    {player.hasSubmittedAction ? '✓' : '...'}
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

function MetricBar({ label, value, type }) {
    const getColor = () => {
        if (value <= 20) return 'critical';
        if (value <= 40) return 'warning';
        return 'normal';
    };

    return (
        <div className={`metric-bar metric-${type}`}>
            <div className="metric-header">
                <span className="metric-label">{label}</span>
                <span className={`metric-value ${getColor()}`}>{value}</span>
            </div>
            <div className="progress">
                <div
                    className="progress-bar"
                    style={{ width: `${value}%` }}
                />
            </div>
        </div>
    );
}
