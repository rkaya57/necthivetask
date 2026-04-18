// ===================== SOUND EFFECTS =====================
const Sounds = {
    enabled: true,
    volume: 0.5,
    sounds: {},
    
    init() {
        this.enabled = localStorage.getItem('soundEnabled') !== 'false';
        this.volume = parseFloat(localStorage.getItem('soundVolume')) || 0.5;
        
        // Create audio context for generated sounds
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
    },
    
    toggle() {
        this.enabled = !this.enabled;
        localStorage.setItem('soundEnabled', this.enabled);
        return this.enabled;
    },
    
    setVolume(vol) {
        this.volume = vol;
        localStorage.setItem('soundVolume', vol);
    },
    
    // Generate beep sound
    play(type) {
        if (!this.enabled) return;
        
        try {
            const ctx = this.audioContext;
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);
            
            const settings = {
                success: { freq: 523.25, duration: 0.15, type: 'sine' },
                error: { freq: 200, duration: 0.3, type: 'sawtooth' },
                click: { freq: 800, duration: 0.05, type: 'sine' },
                levelup: { freq: 523.25, duration: 0.2, type: 'sine' },
                notification: { freq: 440, duration: 0.1, type: 'sine' },
                game: { freq: 659.25, duration: 0.15, type: 'sine' },
                coin: { freq: 987.77, duration: 0.1, type: 'sine' },
                complete: { freq: 783.99, duration: 0.25, type: 'sine' }
            };
            
            const s = settings[type] || settings.click;
            oscillator.frequency.setValueAtTime(s.freq, ctx.currentTime);
            oscillator.type = s.type;
            
            gainNode.gain.setValueAtTime(this.volume, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + s.duration);
            
            oscillator.start(ctx.currentTime);
            oscillator.stop(ctx.currentTime + s.duration);
            
            // Play chord for level up
            if (type === 'levelup') {
                setTimeout(() => this.playNote(659.25, 0.2), 100);
                setTimeout(() => this.playNote(783.99, 0.2), 200);
                setTimeout(() => this.playNote(987.77, 0.3), 300);
            }
            
        } catch (e) {
            console.log('Sound error:', e);
        }
    },
    
    playNote(freq, duration) {
        try {
            const ctx = this.audioContext;
            const oscillator = ctx.createOscillator();
            const gainNode = ctx.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(ctx.destination);
            
            oscillator.frequency.setValueAtTime(freq, ctx.currentTime);
            oscillator.type = 'sine';
            
            gainNode.gain.setValueAtTime(this.volume * 0.5, ctx.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + duration);
            
            oscillator.start(ctx.currentTime);
            oscillator.stop(ctx.currentTime + duration);
        } catch (e) {}
    },
    
    // Shortcuts
    success() { this.play('success'); },
    error() { this.play('error'); },
    click() { this.play('click'); },
    levelUp() { this.play('levelup'); },
    notification() { this.play('notification'); },
    game() { this.play('game'); },
    coin() { this.play('coin'); },
    complete() { this.play('complete'); }
};

window.Sounds = Sounds;

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
    Sounds.init();
});

// Auto-play sounds on certain events
const originalShowToast = window.showToast;
window.showToast = function(type, title, msg) {
    if (type === 'success') Sounds.success();
    else if (type === 'error') Sounds.error();
    else Sounds.notification();
    
    if (originalShowToast) return originalShowToast(type, title, msg);
};
