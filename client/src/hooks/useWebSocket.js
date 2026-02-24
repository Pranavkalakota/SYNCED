import { useEffect, useRef, useCallback, useState } from 'react';
import { WS_URL, ServerMessage } from '../utils/constants';

export function useWebSocket(handlers = {}) {
    const wsRef = useRef(null);
    const [isConnected, setIsConnected] = useState(false);
    const [error, setError] = useState(null);
    const reconnectTimeoutRef = useRef(null);
    const handlersRef = useRef(handlers);

    // Keep handlers up to date
    useEffect(() => {
        handlersRef.current = handlers;
    }, [handlers]);

    const connect = useCallback(() => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            return;
        }

        try {
            const ws = new WebSocket(WS_URL);
            wsRef.current = ws;

            ws.onopen = () => {
                console.log('WebSocket connected');
                setIsConnected(true);
                setError(null);
            };

            ws.onmessage = (event) => {
                try {
                    const message = JSON.parse(event.data);
                    console.log('Received:', message.type, message.payload);

                    // Call specific handler if exists
                    const handler = handlersRef.current[message.type];
                    if (handler) {
                        handler(message.payload, message);
                    }

                    // Always call onMessage if exists
                    if (handlersRef.current.onMessage) {
                        handlersRef.current.onMessage(message);
                    }
                } catch (err) {
                    console.error('Failed to parse message:', err);
                }
            };

            ws.onclose = (event) => {
                console.log('WebSocket closed:', event.code, event.reason);
                setIsConnected(false);
                wsRef.current = null;

                // Attempt to reconnect after 3 seconds
                if (!event.wasClean) {
                    reconnectTimeoutRef.current = setTimeout(() => {
                        console.log('Attempting to reconnect...');
                        connect();
                    }, 3000);
                }
            };

            ws.onerror = (event) => {
                console.error('WebSocket error:', event);
                setError('Connection error');
            };
        } catch (err) {
            console.error('Failed to create WebSocket:', err);
            setError('Failed to connect');
        }
    }, []);

    const disconnect = useCallback(() => {
        if (reconnectTimeoutRef.current) {
            clearTimeout(reconnectTimeoutRef.current);
        }
        if (wsRef.current) {
            wsRef.current.close(1000, 'User disconnected');
            wsRef.current = null;
        }
        setIsConnected(false);
    }, []);

    const send = useCallback((type, payload = {}) => {
        if (wsRef.current?.readyState === WebSocket.OPEN) {
            const message = {
                type,
                payload,
                timestamp: Date.now()
            };
            console.log('Sending:', type, payload);
            wsRef.current.send(JSON.stringify(message));
            return true;
        }
        console.warn('WebSocket not connected');
        return false;
    }, []);

    // Connect on mount
    useEffect(() => {
        connect();
        return () => {
            disconnect();
        };
    }, [connect, disconnect]);

    return {
        isConnected,
        error,
        send,
        connect,
        disconnect
    };
}
