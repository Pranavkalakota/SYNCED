import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import apiRoutes from './routes/api.js';
import { setupWebSocket } from './websocket.js';

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors({
    origin: ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173'],
    credentials: true
}));
app.use(express.json());

// API Routes
app.use('/api', apiRoutes);

// Root route
app.get('/', (req, res) => {
    res.json({
        name: 'SYNCED Game Server',
        version: '1.0.0',
        status: 'running',
        websocket: `ws://localhost:${PORT}/ws`
    });
});

// Create HTTP server
const server = createServer(app);

// Setup WebSocket
setupWebSocket(server);

// Start server
server.listen(PORT, () => {
    console.log(`
╔═══════════════════════════════════════════════════════╗
║                                                       ║
║   ███████╗██╗   ██╗███╗   ██╗ ██████╗███████╗██████╗  ║
║   ██╔════╝╚██╗ ██╔╝████╗  ██║██╔════╝██╔════╝██╔══██╗ ║
║   ███████╗ ╚████╔╝ ██╔██╗ ██║██║     █████╗  ██║  ██║ ║
║   ╚════██║  ╚██╔╝  ██║╚██╗██║██║     ██╔══╝  ██║  ██║ ║
║   ███████║   ██║   ██║ ╚████║╚██████╗███████╗██████╔╝ ║
║   ╚══════╝   ╚═╝   ╚═╝  ╚═══╝ ╚═════╝╚══════╝╚═════╝  ║
║                                                       ║
║                   GAME SERVER v1.0                    ║
║                                                       ║
╚═══════════════════════════════════════════════════════╝

🎮 Server running on http://localhost:${PORT}
🔌 WebSocket available at ws://localhost:${PORT}/ws
📡 API available at http://localhost:${PORT}/api
  `);
});
