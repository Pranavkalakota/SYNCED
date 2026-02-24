import { useState, useEffect, useRef } from 'react';
import { useGame } from '../../context/GameContext';
import { sfx } from '../../utils/audio';
import './Chat.css';

export function Chat() {
    const { messages, sendMessage, playerName } = useGame();
    const [inputText, setInputText] = useState('');
    const messagesEndRef = useRef(null);

    const scrollToBottom = () => {
        messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    };

    useEffect(() => {
        scrollToBottom();
        if (messages.length > 0) {
            // Play sound for new message if it's not from us
            const lastMsg = messages[messages.length - 1];
            if (lastMsg.sender !== playerName) {
                sfx.playMessage();
            }
        }
    }, [messages, playerName]);

    const handleSend = (e) => {
        e.preventDefault();
        if (inputText.trim()) {
            sendMessage(inputText.trim());
            setInputText('');
            sfx.playClick();
        }
    };

    return (
        <div className="chat-container">
            <div className="chat-messages">
                {messages.map((msg, index) => (
                    <div
                        key={index}
                        className={`chat-message ${msg.sender === playerName ? 'own-message' : ''} ${msg.isSystem ? 'system-message' : ''}`}
                    >
                        {!msg.isSystem && <span className="chat-sender">{msg.sender}: </span>}
                        <span className="chat-text">{msg.text}</span>
                    </div>
                ))}
                <div ref={messagesEndRef} />
            </div>
            <form className="chat-input-form" onSubmit={handleSend}>
                <input
                    type="text"
                    className="chat-input"
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    placeholder="Type outgoing msg..."
                />
                <button type="submit" className="chat-send-btn">
                    ➤
                </button>
            </form>
        </div>
    );
}
