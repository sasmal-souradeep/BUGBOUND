/**
 * Procedural Web Audio API synthesizer for BUGBOUND: The Last Commit.
 * Generates retro cyberpunk chiptune background music and crisp game SFX
 * with zero external audio dependencies and zero broken asset paths.
 * Audio initializes only after the first user interaction.
 */

class AudioManager {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.musicGain = null;
    this.sfxGain = null;
    this.muted = false;
    this.musicTimer = null;
    this.musicStep = 0;
    this.isPlayingMusic = false;
    this.unlocked = false;
    this.listeners = new Set();

    // Bass & arpeggio pattern (D minor cyberpunk synthwave)
    this.bassNotes = [
      73.42, 73.42, 87.31, 73.42, 98.0, 98.0, 82.41, 73.42,
      65.41, 65.41, 73.42, 65.41, 55.0, 55.0, 65.41, 73.42,
    ];
    this.arpNotes = [
      293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 293.66, 261.63,
      329.63, 392.0, 493.88, 587.33, 440.0, 392.0, 329.63, 293.66,
    ];
    this.leadNotes = [
      0, 0, 587.33, 0, 523.25, 0, 440.0, 0,
      0, 440.0, 523.25, 0, 659.25, 0, 587.33, 0,
    ];
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    this.listeners.forEach((fn) => fn(this.muted));
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return false;
      this.ctx = new AudioCtx();

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.7;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.22;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = 0.45;
      this.sfxGain.connect(this.masterGain);
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    this.unlocked = true;
    return true;
  }

  unlock() {
    this.ensureContext();
  }

  setMuted(value) {
    this.muted = Boolean(value);
    if (this.masterGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.7, now, 0.02);
    }
    this.notify();
  }

  toggleMute() {
    this.ensureContext();
    this.setMuted(!this.muted);
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  startMusic() {
    if (!this.ensureContext()) return;
    if (this.isPlayingMusic) return;
    this.isPlayingMusic = true;
    this.musicStep = 0;

    const stepMs = 190;
    this.musicTimer = window.setInterval(() => {
      if (!this.isPlayingMusic || !this.ctx || this.ctx.state !== 'running') return;
      if (this.muted) {
        this.musicStep = (this.musicStep + 1) % 16;
        return;
      }

      const now = this.ctx.currentTime;
      const i = this.musicStep % 16;

      // Sawtooth cyberpunk bassline
      this.playTone(this.bassNotes[i], 'sawtooth', 0.16, 0.22, now, this.musicGain, 320);

      // Pulse arpeggio
      if (i % 1 === 0) {
        this.playTone(this.arpNotes[i], 'square', 0.09, 0.06, now, this.musicGain, 1400);
      }

      // Atmospheric lead motif
      const lead = this.leadNotes[i];
      if (lead > 0) {
        this.playTone(lead, 'triangle', 0.26, 0.11, now, this.musicGain, 2200);
      }

      // Crisp hi-hat tick every offbeat
      if (i % 2 === 1) {
        this.playNoise(0.03, 0.05, now, this.musicGain);
      }

      this.musicStep = (this.musicStep + 1) % 16;
    }, stepMs);
  }

  stopMusic() {
    this.isPlayingMusic = false;
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  playTone(freq, type, duration, volume, startTime, dest, cutoff = null) {
    if (!this.ctx || !dest) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    if (cutoff) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(cutoff, startTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }

    gain.connect(dest);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  playNoise(duration, volume, startTime, dest) {
    if (!this.ctx || !dest) return;
    const bufferSize = Math.max(1, Math.floor(this.ctx.sampleRate * duration));
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.setValueAtTime(4200, startTime);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(volume, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(startTime);
    noise.stop(startTime + duration + 0.01);
  }

  playStep() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const freq = 115 + Math.random() * 35;
    this.playTone(freq, 'triangle', 0.045, 0.11, now, this.sfxGain);
  }

  playJump() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playLand() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    this.playTone(95, 'sine', 0.07, 0.18, now, this.sfxGain);
  }

  playTerminalOpen() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    this.playTone(440, 'square', 0.07, 0.14, now, this.sfxGain, 2400);
    this.playTone(659.25, 'square', 0.09, 0.14, now + 0.06, this.sfxGain, 2400);
    this.playTone(880, 'triangle', 0.14, 0.16, now + 0.12, this.sfxGain);
  }

  playOptionTick() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    this.playTone(540, 'square', 0.035, 0.08, now, this.sfxGain, 1800);
  }

  playCorrect() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 'square', 0.12, 0.18, now + idx * 0.075, this.sfxGain, 2600);
    });
  }

  playIncorrect() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    this.playTone(190, 'sawtooth', 0.15, 0.22, now, this.sfxGain, 900);
    this.playTone(140, 'sawtooth', 0.22, 0.22, now + 0.12, this.sfxGain, 700);
  }

  playDamage() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    this.playNoise(0.14, 0.22, now, this.sfxGain);
    this.playTone(150, 'sawtooth', 0.2, 0.24, now, this.sfxGain, 800);
  }

  playTeleportGlitch() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    // Glitch hit + warp swoosh back to checkpoint
    this.playNoise(0.16, 0.24, now, this.sfxGain);
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(640, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.14);
    osc.frequency.exponentialRampToValueAtTime(420, now + 0.26);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(gain);
    gain.connect(this.sfxGain);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playCheckpoint() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    this.playTone(587.33, 'triangle', 0.08, 0.15, now, this.sfxGain);
    this.playTone(880, 'triangle', 0.14, 0.16, now + 0.07, this.sfxGain);
  }

  playGateOpen() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    this.playTone(220, 'triangle', 0.15, 0.2, now, this.sfxGain);
    this.playTone(330, 'triangle', 0.18, 0.2, now + 0.08, this.sfxGain);
    this.playTone(440, 'triangle', 0.25, 0.2, now + 0.16, this.sfxGain);
  }

  playCommitPush() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const notes = [392.0, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.playTone(n, 'triangle', 0.14, 0.2, now + idx * 0.06, this.sfxGain, 3200);
    });
  }

  playLevelAdvance() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    this.playTone(440, 'square', 0.09, 0.16, now, this.sfxGain, 2600);
    this.playTone(659.25, 'square', 0.12, 0.16, now + 0.08, this.sfxGain, 2800);
    this.playTone(880, 'triangle', 0.22, 0.2, now + 0.16, this.sfxGain);
  }

  playVictory() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0.0, d: 0.12 },
      { f: 659.25, t: 0.12, d: 0.12 },
      { f: 783.99, t: 0.24, d: 0.12 },
      { f: 1046.5, t: 0.36, d: 0.22 },
      { f: 783.99, t: 0.6, d: 0.12 },
      { f: 1046.5, t: 0.72, d: 0.45 },
    ];
    melody.forEach((m) => {
      this.playTone(m.f, 'square', m.d, 0.18, now + m.t, this.sfxGain, 3200);
      this.playTone(m.f / 2, 'triangle', m.d, 0.14, now + m.t, this.sfxGain);
    });
  }

  playGameOver() {
    if (this.muted || !this.ensureContext()) return;
    const now = this.ctx.currentTime;
    const notes = [329.63, 293.66, 246.94, 196.0];
    notes.forEach((f, idx) => {
      this.playTone(f, 'sawtooth', 0.22, 0.16, now + idx * 0.16, this.sfxGain, 1000);
    });
  }
}

export const audioManager = new AudioManager();
export default audioManager;
