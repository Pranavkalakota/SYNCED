/**
 * Simple Audio Synthesizer for SFX
 * Uses Web Audio API to generate sounds without external assets
 */
class SoundManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.enabled = true;
    }

    playTone(freq, type, duration, vol = 0.1) {
        if (!this.enabled) return;

        const osc = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);

        gainNode.gain.setValueAtTime(vol, this.ctx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);

        osc.connect(gainNode);
        gainNode.connect(this.ctx.destination);

        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    // SFX Presets
    playHover() {
        this.playTone(400, 'sine', 0.1, 0.05);
    }

    playClick() {
        this.playTone(800, 'square', 0.1, 0.05);
    }

    playSuccess() {
        this.playTone(600, 'sine', 0.1);
        setTimeout(() => this.playTone(800, 'sine', 0.2), 100);
    }

    playError() {
        this.playTone(150, 'sawtooth', 0.3, 0.1);
    }

    playAction(type) {
        // Different sounds for different actions
        const map = {
            'BOOST': 600,
            'DRAIN': 200,
            'HOARD': 400
        };
        const base = type.includes('BOOST') ? 600 : (type.includes('DRAIN') ? 200 : 400);
        this.playTone(base, 'triangle', 0.2, 0.1);
    }

    playMessage() {
        this.playTone(1200, 'sine', 0.1, 0.05);
    }
}

export const sfx = new SoundManager();
