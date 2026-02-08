/**
 * Sound Manager - Handles all audio playback with Web Audio API
 * Supports mute/unmute and preloading
 */
export class SoundManager {
    constructor() {
        this.enabled = true;
        this.volume = 0.5;
        this.sounds = {};
        this.audioContext = null;

        this._initAudioContext();
        this._loadSounds();
    }

    /**
     * Initialize Web Audio API context
     */
    _initAudioContext() {
        try {
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        } catch (e) {
            console.warn('Web Audio API not supported:', e);
        }
    }

    /**
     * Load all sound effects
     * Using data URIs for small sounds or placeholder beeps
     */
    _loadSounds() {
        // Create synthetic sounds using oscillators
        this.sounds = {
            cardDeal: this._createBeep(800, 0.05, 'sine'),
            cardFlip: this._createBeep(600, 0.08, 'triangle'),
            chipPlace: this._createBeep(400, 0.1, 'square'),
            chipStack: this._createBeep(500, 0.08, 'square'),
            win: this._createChime([523.25, 659.25, 783.99], 0.15),
            lose: this._createBeep(200, 0.3, 'sawtooth'),
            blackjack: this._createChime([523.25, 659.25, 783.99, 1046.5], 0.2),
            bust: this._createBeep(150, 0.4, 'sawtooth'),
            push: this._createBeep(440, 0.2, 'sine'),
            shuffle: this._createNoise(0.5),
            click: this._createBeep(1000, 0.03, 'sine')
        };
    }

    /**
     * Create a simple beep sound
     * @param {number} frequency
     * @param {number} duration
     * @param {string} type - 'sine', 'square', 'triangle', 'sawtooth'
     * @returns {Function}
     */
    _createBeep(frequency, duration, type = 'sine') {
        return () => {
            if (!this.enabled || !this.audioContext) return;

            const oscillator = this.audioContext.createOscillator();
            const gainNode = this.audioContext.createGain();

            oscillator.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            oscillator.type = type;
            oscillator.frequency.value = frequency;

            gainNode.gain.setValueAtTime(this.volume * 0.3, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(
                0.01,
                this.audioContext.currentTime + duration
            );

            oscillator.start();
            oscillator.stop(this.audioContext.currentTime + duration);
        };
    }

    /**
     * Create a chime sound (multiple notes)
     * @param {number[]} frequencies
     * @param {number} duration
     * @returns {Function}
     */
    _createChime(frequencies, duration) {
        return () => {
            if (!this.enabled || !this.audioContext) return;

            frequencies.forEach((freq, i) => {
                setTimeout(() => {
                    const oscillator = this.audioContext.createOscillator();
                    const gainNode = this.audioContext.createGain();

                    oscillator.connect(gainNode);
                    gainNode.connect(this.audioContext.destination);

                    oscillator.type = 'sine';
                    oscillator.frequency.value = freq;

                    gainNode.gain.setValueAtTime(this.volume * 0.2, this.audioContext.currentTime);
                    gainNode.gain.exponentialRampToValueAtTime(
                        0.01,
                        this.audioContext.currentTime + duration
                    );

                    oscillator.start();
                    oscillator.stop(this.audioContext.currentTime + duration);
                }, i * 100);
            });
        };
    }

    /**
     * Create white noise (for shuffle sound)
     * @param {number} duration
     * @returns {Function}
     */
    _createNoise(duration) {
        return () => {
            if (!this.enabled || !this.audioContext) return;

            const bufferSize = this.audioContext.sampleRate * duration;
            const buffer = this.audioContext.createBuffer(1, bufferSize, this.audioContext.sampleRate);
            const data = buffer.getChannelData(0);

            for (let i = 0; i < bufferSize; i++) {
                data[i] = Math.random() * 2 - 1;
            }

            const source = this.audioContext.createBufferSource();
            const gainNode = this.audioContext.createGain();
            const filter = this.audioContext.createBiquadFilter();

            source.buffer = buffer;
            filter.type = 'lowpass';
            filter.frequency.value = 2000;

            source.connect(filter);
            filter.connect(gainNode);
            gainNode.connect(this.audioContext.destination);

            gainNode.gain.setValueAtTime(this.volume * 0.1, this.audioContext.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(
                0.01,
                this.audioContext.currentTime + duration
            );

            source.start();
        };
    }

    /**
     * Play a sound
     * @param {string} name
     */
    play(name) {
        if (!this.enabled) return;

        // Resume audio context if suspended (browser autoplay policy)
        if (this.audioContext && this.audioContext.state === 'suspended') {
            this.audioContext.resume();
        }

        const sound = this.sounds[name];
        if (sound && typeof sound === 'function') {
            try {
                sound();
            } catch (e) {
                console.warn('Error playing sound:', e);
            }
        }
    }

    /**
     * Toggle sound on/off
     * @returns {boolean} New state
     */
    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }

    /**
     * Enable sound
     */
    enable() {
        this.enabled = true;
    }

    /**
     * Disable sound
     */
    disable() {
        this.enabled = false;
    }

    /**
     * Set volume
     * @param {number} level - 0 to 1
     */
    setVolume(level) {
        this.volume = Math.max(0, Math.min(1, level));
    }

    /**
     * Check if sound is enabled
     * @returns {boolean}
     */
    isEnabled() {
        return this.enabled;
    }
}
