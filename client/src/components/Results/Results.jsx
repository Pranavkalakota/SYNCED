import { useGame } from '../../context/GameContext';
import './Results.css';

export function Results() {
    const {
        gameResult,
        playerId,
        leaveRoom
    } = useGame();

    if (!gameResult) return null;

    const { reason, winner, finalScores, stats } = gameResult;
    const playerRank = finalScores.findIndex(s => s.playerId === playerId) + 1;
    const isWinner = winner?.id === playerId;

    return (
        <div className="results-screen">
            <div className="results-container scale-in">
                <div className="results-header">
                    <h1 className={reason.includes('Crash') ? 'crashed' : 'success'}>
                        {reason.includes('Crash') ? '💥 SYSTEM CRASHED' : '🎉 SYSTEM STABILIZED'}
                    </h1>
                    <p className="results-subtitle">
                        {reason.includes('Crash')
                            ? 'The system couldn\'t handle the pressure!'
                            : 'You survived all rounds!'}
                    </p>
                </div>

                <div className="winner-announcement">
                    {winner && (
                        <>
                            <div className="winner-crown">👑</div>
                            <h2>Winner: {winner.name}</h2>
                            <p className="winner-score">{winner.score} points</p>
                        </>
                    )}
                </div>

                <div className="leaderboard">
                    {finalScores.map((score, idx) => (
                        <div
                            key={score.playerId}
                            className={`leaderboard-item ${getRankClass(idx)} ${score.playerId === playerId ? 'is-you' : ''}`}
                        >
                            <div className={`rank ${getRankClass(idx)}`}>
                                {idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}
                            </div>
                            <div className="leaderboard-info">
                                <span className="leaderboard-name">
                                    {score.name}
                                    {score.playerId === playerId && ' (You)'}
                                </span>
                            </div>
                            <span className="leaderboard-score">{score.score}</span>
                        </div>
                    ))}
                </div>

                {playerRank > 0 && (
                    <div className="your-result">
                        <p>
                            You placed <strong>#{playerRank}</strong> out of {finalScores.length} players
                            {isWinner && ' — Congratulations! 🎊'}
                        </p>
                    </div>
                )}

                <div className="game-stats">
                    <div className="stat">
                        <span className="stat-value">{stats.totalRounds}</span>
                        <span className="stat-label">Rounds Played</span>
                    </div>
                    <div className="stat">
                        <span className="stat-value">{stats.finalMetrics.power}</span>
                        <span className="stat-label">Final Power</span>
                    </div>
                    <div className="stat">
                        <span className="stat-value">{stats.finalMetrics.stability}</span>
                        <span className="stat-label">Final Stability</span>
                    </div>
                    <div className="stat">
                        <span className="stat-value">{stats.finalMetrics.data}</span>
                        <span className="stat-label">Final Data</span>
                    </div>
                </div>

                <div className="results-actions">
                    <button className="btn btn-primary btn-lg" onClick={() => window.location.reload()}>
                        Play Again
                    </button>
                    <button className="btn btn-secondary" onClick={leaveRoom}>
                        Leave Room
                    </button>
                </div>
            </div>

            {isWinner && <Confetti />}
        </div>
    );
}

function getRankClass(idx) {
    if (idx === 0) return 'first';
    if (idx === 1) return 'second';
    if (idx === 2) return 'third';
    return 'other';
}

function Confetti() {
    return (
        <div className="confetti-container">
            {Array.from({ length: 50 }).map((_, i) => (
                <div
                    key={i}
                    className="confetti"
                    style={{
                        left: `${Math.random() * 100}%`,
                        animationDelay: `${Math.random() * 3}s`,
                        backgroundColor: ['#00f5ff', '#a855f7', '#ff6b35', '#00ff88', '#ffd700'][Math.floor(Math.random() * 5)]
                    }}
                />
            ))}
        </div>
    );
}
