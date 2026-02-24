import { GameProvider, useGame } from './context/GameContext';
import { Lobby } from './components/Lobby';
import { GameRoom } from './components/GameRoom';
import { Results } from './components/Results';
import { GamePreviewBackground } from './components/Background';
import { RoomState } from './utils/constants';

function GameView() {
    const { roomId, roomState } = useGame();

    // If not in a room, show lobby
    if (!roomId) {
        return <Lobby />;
    }

    // If game is over, show results
    if (roomState === RoomState.GAME_OVER) {
        return <Results />;
    }

    // Otherwise show game room
    return <GameRoom />;
}

function App() {
    return (
        <GameProvider>
            <GamePreviewBackground />
            <GameView />
        </GameProvider>
    );
}

export default App;
