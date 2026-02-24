import { useState, useRef, useEffect, useCallback } from 'react';
import { ClientMessage, ServerMessage } from '../utils/constants';

const RTC_CONFIG = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:global.stun.twilio.com:3478' }
    ]
};

export function useVoiceChat(socket, playerId, players) {
    const [isMuted, setIsMuted] = useState(false);
    const [isVoiceEnabled, setIsVoiceEnabled] = useState(false);
    const [activeSpeakers, setActiveSpeakers] = useState(new Set());

    const localStreamRef = useRef(null);
    const peersRef = useRef(new Map()); // targetId -> RTCPeerConnection
    const socketRef = useRef(socket);

    // Update socket ref
    useEffect(() => {
        socketRef.current = socket;
    }, [socket]);

    // Initialize local audio
    const startVoice = useCallback(async () => {
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            localStreamRef.current = stream;
            setIsVoiceEnabled(true);
            return stream;
        } catch (err) {
            console.error('Failed to access microphone:', err);
            return null;
        }
    }, []);

    const stopVoice = useCallback(() => {
        if (localStreamRef.current) {
            localStreamRef.current.getTracks().forEach(track => track.stop());
            localStreamRef.current = null;
        }

        // Close all peer connections
        peersRef.current.forEach(peer => peer.close());
        peersRef.current.clear();

        setIsVoiceEnabled(false);
    }, []);

    const toggleMute = useCallback(() => {
        if (localStreamRef.current) {
            const audioTrack = localStreamRef.current.getAudioTracks()[0];
            if (audioTrack) {
                audioTrack.enabled = !audioTrack.enabled;
                setIsMuted(!audioTrack.enabled);
            }
        }
    }, []);

    // Create a new peer connection
    const createPeer = useCallback((targetId, stream, initiator = false) => {
        if (peersRef.current.has(targetId)) return peersRef.current.get(targetId);

        const peer = new RTCPeerConnection(RTC_CONFIG);
        peersRef.current.set(targetId, peer);

        // Add local tracks
        if (stream) {
            stream.getTracks().forEach(track => peer.addTrack(track, stream));
        }

        // Handle ICE candidates
        peer.onicecandidate = (event) => {
            if (event.candidate && socketRef.current) {
                socketRef.current.send(ClientMessage.VOICE_SIGNAL, {
                    targetId,
                    signal: { type: 'candidate', candidate: event.candidate }
                });
            }
        };

        // Handle incoming stream
        peer.ontrack = (event) => {
            const remoteAudio = document.getElementById(`audio-${targetId}`);
            if (remoteAudio) {
                remoteAudio.srcObject = event.streams[0];
            }
        };

        // Create offer if initiator
        if (initiator) {
            peer.createOffer()
                .then(offer => peer.setLocalDescription(offer))
                .then(() => {
                    socketRef.current.send(ClientMessage.VOICE_SIGNAL, {
                        targetId,
                        signal: { type: 'sdp', sdp: peer.localDescription }
                    });
                })
                .catch(err => console.error('Error creating offer:', err));
        }

        return peer;
    }, []);

    // Handle incoming signals
    const handleSignal = useCallback(async (payload) => {
        const { senderId, signal } = payload;

        // Get or create peer
        let peer = peersRef.current.get(senderId);
        if (!peer) {
            if (!localStreamRef.current) return; // Can't connect if not initialized
            peer = createPeer(senderId, localStreamRef.current, false);
        }

        try {
            if (signal.type === 'candidate') {
                await peer.addIceCandidate(new RTCIceCandidate(signal.candidate));
            } else if (signal.type === 'sdp') {
                const desc = new RTCSessionDescription(signal.sdp);
                await peer.setRemoteDescription(desc);

                if (desc.type === 'offer') {
                    const answer = await peer.createAnswer();
                    await peer.setLocalDescription(answer);
                    socketRef.current.send(ClientMessage.VOICE_SIGNAL, {
                        targetId: senderId,
                        signal: { type: 'sdp', sdp: peer.localDescription }
                    });
                }
            }
        } catch (err) {
            console.error('Error handling signal:', err);
        }
    }, [createPeer]);

    // Connect to new players automatically if voice is enabled
    useEffect(() => {
        if (!isVoiceEnabled || !localStreamRef.current || !playerId) return;

        players.forEach(p => {
            if (p.id !== playerId && !peersRef.current.has(p.id)) {
                // We initiate connection to any player seeing us for the first time
                // Or simplistic mesh: everyone tries to connect to everyone, duplicates handled
                // Better: Order by ID to decide who initiates
                if (playerId < p.id) {
                    createPeer(p.id, localStreamRef.current, true);
                }
            }
        });
    }, [players, isVoiceEnabled, playerId, createPeer]);

    return {
        isVoiceEnabled,
        isMuted,
        startVoice,
        stopVoice,
        toggleMute,
        handleSignal
    };
}
