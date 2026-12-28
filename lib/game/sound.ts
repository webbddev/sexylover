const SERENADE_MUSIC_URL =
  '/assets/aistudio/bombinsound-relaxing-romantic-chill-version-7-devil-eyes-632524_6dab9d9c.mp3';
const SERENADE_BASE_VOLUME = 0.72;
const LOVE_TALK_AUDIO_URL =
  '/assets/aistudio/sdking79-man-talking-unintelligibly-1-546038_ba1ebbf3.mp3';
const LOVE_TALK_BASE_VOLUME = 0.85;
const CLUB_MUSIC_URL =
  '/assets/aistudio/fashion-club-dance-loop-492427_f726d65e.mp3';
const CLUB_BASE_VOLUME = 0.78;
const CLUB_MAX_DURATION_SEC = 6.0;
const SHORTS_GONG_URL =
  '/assets/aistudio/paiste-gong-75913_023d5696.mp3';
const SHORTS_GONG_BASE_VOLUME = 0.88;
const WOLF_ROAR_URL =
  '/assets/aistudio/wolfe-shout-roar-98277_417ae126.mp3';
const WOLF_ROAR_BASE_VOLUME = 0.9;

class ComicSoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private serenadeAudio: HTMLAudioElement | null = null;
  private serenadeActive = false;
  private loveTalkAudio: HTMLAudioElement | null = null;
  private loveTalkActive = false;
  private clubAudio: HTMLAudioElement | null = null;
  private clubActive = false;
  private gongAudio: HTMLAudioElement | null = null;
  private gongActive = false;
  private wolfAudio: HTMLAudioElement | null = null;
  private wolfActive = false;

  public setMuted(muted: boolean) {
    this.muted = muted;
    if (this.serenadeAudio) {
      this.serenadeAudio.muted = muted;
    }
    if (this.loveTalkAudio) {
      this.loveTalkAudio.muted = muted;
    }
    if (this.clubAudio) {
      this.clubAudio.muted = muted;
    }
    if (this.gongAudio) {
      this.gongAudio.muted = muted;
    }
    if (this.wolfAudio) {
      this.wolfAudio.muted = muted;
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private ensureContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, duration: number): AudioBuffer {
    const sampleRate = ctx.sampleRate;
    const length = Math.max(1, Math.floor(sampleRate * duration));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  public playJump() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.28);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.29);
  }

  public playShove() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.18);
    gain.gain.setValueAtTime(0.28, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.14);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(600, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.14, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);
  }

  public playKettlebellSwing() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.24);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(320, now);
    filter.frequency.exponentialRampToValueAtTime(920, now + 0.12);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.24);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.16, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.18);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.19);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  public playWolfHowl() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(510, now + 0.28);
    osc.frequency.linearRampToValueAtTime(430, now + 0.65);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.95);

    osc2.frequency.setValueAtTime(223, now);
    osc2.frequency.exponentialRampToValueAtTime(516, now + 0.28);
    osc2.frequency.exponentialRampToValueAtTime(243, now + 0.95);

    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1400, now);

    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.14);
    gain.gain.setValueAtTime(0.16, now + 0.6);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.98);

    osc.connect(filter);
    osc2.connect(filter);
    filter.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc2.start(now);
    osc.stop(now + 1.0);
    osc2.stop(now + 1.0);
  }

  public playShriek() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const base = 620 + Math.random() * 240;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.45, now + 0.08);
    osc.frequency.exponentialRampToValueAtTime(base * 0.85, now + 0.22);
    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.23);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.24);
  }

  public playLoveChime() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + idx * 0.07;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.11, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playLoveGibberish() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // 8 expressive comedic nonsense syllables ("blub-a-loo-shma-va-ree-muh-boh")
    const syllables = [
      { dur: 0.11, f0: 155, f1: 205, vowelStart: 420, vowelEnd: 820 },
      { dur: 0.09, f0: 210, f1: 185, vowelStart: 760, vowelEnd: 540 },
      { dur: 0.13, f0: 168, f1: 245, vowelStart: 480, vowelEnd: 1050 },
      { dur: 0.08, f0: 190, f1: 170, vowelStart: 640, vowelEnd: 420 },
      { dur: 0.11, f0: 162, f1: 220, vowelStart: 510, vowelEnd: 920 },
      { dur: 0.10, f0: 225, f1: 195, vowelStart: 880, vowelEnd: 600 },
      { dur: 0.12, f0: 175, f1: 255, vowelStart: 450, vowelEnd: 980 },
      { dur: 0.16, f0: 230, f1: 150, vowelStart: 720, vowelEnd: 380 },
    ];

    let cursor = now + 0.02;
    syllables.forEach((syl, idx) => {
      const t = cursor;
      cursor += syl.dur + (idx === 3 ? 0.065 : 0.022);

      // Soft consonant burst ("b/m/v/sh" puff) before syllable vowel
      const cons = ctx.createBufferSource();
      cons.buffer = this.createNoiseBuffer(ctx, 0.03);
      const cFilter = ctx.createBiquadFilter();
      cFilter.type = 'bandpass';
      cFilter.frequency.setValueAtTime(1100 + (idx % 3) * 450, t);
      const cGain = ctx.createGain();
      cGain.gain.setValueAtTime(0.06, t);
      cGain.gain.exponentialRampToValueAtTime(0.001, t + 0.028);
      cons.connect(cFilter).connect(cGain).connect(ctx.destination);
      cons.start(t);

      // Vocal fold carrier + formant vowel sweep
      const osc1 = ctx.createOscillator();
      const osc2 = ctx.createOscillator();
      osc1.type = 'sawtooth';
      osc2.type = 'triangle';
      osc1.frequency.setValueAtTime(syl.f0, t);
      osc1.frequency.exponentialRampToValueAtTime(syl.f1, t + syl.dur);
      osc2.frequency.setValueAtTime(syl.f0 * 1.5, t);
      osc2.frequency.exponentialRampToValueAtTime(syl.f1 * 1.5, t + syl.dur);

      const formant = ctx.createBiquadFilter();
      formant.type = 'bandpass';
      formant.Q.setValueAtTime(3.2, t);
      formant.frequency.setValueAtTime(syl.vowelStart, t);
      formant.frequency.exponentialRampToValueAtTime(syl.vowelEnd, t + syl.dur);

      const vGain = ctx.createGain();
      vGain.gain.setValueAtTime(0.001, t);
      vGain.gain.linearRampToValueAtTime(0.14, t + 0.02);
      vGain.gain.setValueAtTime(0.12, t + syl.dur * 0.65);
      vGain.gain.exponentialRampToValueAtTime(0.001, t + syl.dur);

      const subGain = ctx.createGain();
      subGain.gain.setValueAtTime(0.35, t);

      osc1.connect(formant);
      osc2.connect(subGain).connect(formant);
      formant.connect(vGain).connect(ctx.destination);
      osc1.start(t);
      osc2.start(t);
      osc1.stop(t + syl.dur + 0.02);
      osc2.stop(t + syl.dur + 0.02);
    });
  }

  public playShortsSnap() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(160, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(640, now + 0.16);
    gain.gain.setValueAtTime(0.12, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.21);

    // Crowd "Ooh!" glide
    const ooh = ctx.createOscillator();
    const oohGain = ctx.createGain();
    ooh.type = 'triangle';
    ooh.frequency.setValueAtTime(340, now + 0.12);
    ooh.frequency.linearRampToValueAtTime(460, now + 0.28);
    ooh.frequency.linearRampToValueAtTime(390, now + 0.44);
    oohGain.gain.setValueAtTime(0.09, now + 0.12);
    oohGain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);
    ooh.connect(oohGain).connect(ctx.destination);
    ooh.start(now + 0.12);
    ooh.stop(now + 0.46);
  }

  public playDash() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.18);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(350, now + 0.18);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  public playTag() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(587.33, now);
    osc.frequency.setValueAtTime(880, now + 0.06);
    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  public playSexyAhhh() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm, soft triangle + sine fundamental in female breathy register (no harsh saw buzz)
    const f0 = 510 + Math.random() * 55;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';

    osc1.frequency.setValueAtTime(f0, now);
    osc1.frequency.exponentialRampToValueAtTime(f0 * 0.72, now + 0.48);
    osc2.frequency.setValueAtTime(f0 * 2, now);
    osc2.frequency.exponentialRampToValueAtTime(f0 * 1.44, now + 0.48);

    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.setValueAtTime(5.4, now);
    lfoGain.gain.setValueAtTime(7, now);
    lfo.connect(lfoGain).connect(osc1.frequency);

    const formant = ctx.createBiquadFilter();
    formant.type = 'bandpass';
    formant.frequency.setValueAtTime(920, now);
    formant.Q.setValueAtTime(2.6, now);

    const voiceGain = ctx.createGain();
    voiceGain.gain.setValueAtTime(0.001, now);
    voiceGain.gain.linearRampToValueAtTime(0.11, now + 0.07);
    voiceGain.gain.setValueAtTime(0.09, now + 0.24);
    voiceGain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    const h2Gain = ctx.createGain();
    h2Gain.gain.setValueAtTime(0.32, now);

    osc1.connect(formant);
    osc2.connect(h2Gain).connect(formant);
    formant.connect(voiceGain).connect(ctx.destination);

    // Soft breathy whisper layer
    const breath = ctx.createBufferSource();
    breath.buffer = this.createNoiseBuffer(ctx, 0.5);
    const breathFilter = ctx.createBiquadFilter();
    breathFilter.type = 'bandpass';
    breathFilter.frequency.setValueAtTime(1950, now);
    breathFilter.Q.setValueAtTime(1.4, now);
    const breathGain = ctx.createGain();
    breathGain.gain.setValueAtTime(0.001, now);
    breathGain.gain.linearRampToValueAtTime(0.065, now + 0.06);
    breathGain.gain.exponentialRampToValueAtTime(0.001, now + 0.49);
    breath.connect(breathFilter).connect(breathGain).connect(ctx.destination);

    lfo.start(now);
    osc1.start(now);
    osc2.start(now);
    breath.start(now);
    lfo.stop(now + 0.52);
    osc1.stop(now + 0.52);
    osc2.stop(now + 0.52);
  }

  public playThrowNotes() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Paper flutter burst + bright allure chime
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.25);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(1800, now);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.11, now);
    nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
    noise.connect(filter).connect(nGain).connect(ctx.destination);
    noise.start(now);

    [659.25, 880, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.09, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.23);
    });
  }

  public playTorchWhoosh() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.3);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(950, now);
    filter.frequency.exponentialRampToValueAtTime(240, now + 0.3);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    noise.connect(filter).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  public playBowTwang() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(340, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.12);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  public playHorseGallop() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.09, 0.18].forEach((offset, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      const t = now + offset;
      osc.frequency.setValueAtTime(idx === 2 ? 220 : 170, t);
      osc.frequency.exponentialRampToValueAtTime(75, t + 0.05);
      gain.gain.setValueAtTime(0.18, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.06);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.07);
    });
  }

  public playShout() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(310, now + 0.09);
    osc.frequency.exponentialRampToValueAtTime(140, now + 0.28);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1100, now);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);
    osc.connect(filter).connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.31);
  }

  public playLightningEntrance() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Electric crackle bursts
    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 1.4);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(2200, now);
    hp.frequency.exponentialRampToValueAtTime(220, now + 1.3);
    const nGain = ctx.createGain();
    nGain.gain.setValueAtTime(0.28, now);
    nGain.gain.exponentialRampToValueAtTime(0.01, now + 1.35);
    noise.connect(hp).connect(nGain).connect(ctx.destination);
    noise.start(now);

    // Sub-bass Terminator time-sphere hum + thunder boom
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(130, now);
    sub.frequency.exponentialRampToValueAtTime(42, now + 1.4);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(360, now);
    subGain.gain.setValueAtTime(0.26, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    sub.connect(lp).connect(subGain).connect(ctx.destination);
    sub.start(now);
    sub.stop(now + 1.46);
  }

  public playHit() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(150, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.16);
    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  public playWaveClear() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.08;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  public playCoughingFit() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    [0, 0.24, 0.5, 0.76].forEach((offset, idx) => {
      const t = now + offset;
      // Husky chest thump
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'triangle';
      const base = idx % 2 === 0 ? 185 : 160;
      osc.frequency.setValueAtTime(base, t);
      osc.frequency.exponentialRampToValueAtTime(68, t + 0.14);
      gain.gain.setValueAtTime(0.22, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.17);

      // Filtered breathy cough burst
      const noise = ctx.createBufferSource();
      noise.buffer = this.createNoiseBuffer(ctx, 0.16);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(620, t);
      bp.frequency.exponentialRampToValueAtTime(1080, t + 0.08);
      bp.Q.setValueAtTime(1.8, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(0.2, t);
      nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      noise.connect(bp).connect(nGain).connect(ctx.destination);
      noise.start(t);
    });
  }

  private ensureSerenadeAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.serenadeAudio) {
      const audio = new Audio(SERENADE_MUSIC_URL);
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = SERENADE_BASE_VOLUME;
      audio.muted = this.muted;
      this.serenadeAudio = audio;
    }
    return this.serenadeAudio;
  }

  public preloadSerenadeMusic() {
    this.ensureSerenadeAudio();
  }

  public startSerenadeMusic() {
    const audio = this.ensureSerenadeAudio();
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.volume = SERENADE_BASE_VOLUME;
    audio.muted = this.muted;
    this.serenadeActive = true;
    void audio.play().catch(() => {
      // Ignore autoplay rejections when playback isn't permitted
    });
  }

  public setSerenadeVolumeScale(scale: number) {
    if (!this.serenadeAudio) return;
    const clamped = Math.max(0, Math.min(1, scale));
    this.serenadeAudio.volume = SERENADE_BASE_VOLUME * clamped;
  }

  public pauseSerenadeMusic() {
    if (!this.serenadeAudio || !this.serenadeActive) return;
    this.serenadeAudio.pause();
  }

  public resumeSerenadeMusic() {
    if (!this.serenadeAudio || !this.serenadeActive) return;
    this.serenadeAudio.muted = this.muted;
    void this.serenadeAudio.play().catch(() => {
      // Ignore resume rejections
    });
  }

  public stopSerenadeMusic() {
    this.serenadeActive = false;
    if (!this.serenadeAudio) return;
    this.serenadeAudio.pause();
    this.serenadeAudio.currentTime = 0;
    this.serenadeAudio.volume = SERENADE_BASE_VOLUME;
  }

  private ensureLoveTalkAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.loveTalkAudio) {
      const audio = new Audio(LOVE_TALK_AUDIO_URL);
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = LOVE_TALK_BASE_VOLUME;
      audio.muted = this.muted;
      this.loveTalkAudio = audio;
    }
    return this.loveTalkAudio;
  }

  public preloadLoveTalkAudio() {
    this.ensureLoveTalkAudio();
  }

  public startLoveTalkAudio() {
    const audio = this.ensureLoveTalkAudio();
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.volume = LOVE_TALK_BASE_VOLUME;
    audio.muted = this.muted;
    this.loveTalkActive = true;
    void audio.play().catch(() => {
      // Ignore autoplay rejections when playback isn't permitted
    });
  }

  public setLoveTalkVolumeScale(scale: number) {
    if (!this.loveTalkAudio) return;
    const clamped = Math.max(0, Math.min(1, scale));
    this.loveTalkAudio.volume = LOVE_TALK_BASE_VOLUME * clamped;
  }

  public pauseLoveTalkAudio() {
    if (!this.loveTalkAudio || !this.loveTalkActive) return;
    this.loveTalkAudio.pause();
  }

  public resumeLoveTalkAudio() {
    if (!this.loveTalkAudio || !this.loveTalkActive) return;
    this.loveTalkAudio.muted = this.muted;
    void this.loveTalkAudio.play().catch(() => {
      // Ignore resume rejections
    });
  }

  public stopLoveTalkAudio() {
    this.loveTalkActive = false;
    if (!this.loveTalkAudio) return;
    this.loveTalkAudio.pause();
    this.loveTalkAudio.currentTime = 0;
    this.loveTalkAudio.volume = LOVE_TALK_BASE_VOLUME;
  }

  private ensureClubAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.clubAudio) {
      const audio = new Audio(CLUB_MUSIC_URL);
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = CLUB_BASE_VOLUME;
      audio.muted = this.muted;
      audio.addEventListener('timeupdate', () => {
        if (this.clubActive && audio.currentTime >= CLUB_MAX_DURATION_SEC) {
          this.stopClubMusic();
        }
      });
      this.clubAudio = audio;
    }
    return this.clubAudio;
  }

  public preloadClubMusic() {
    this.ensureClubAudio();
  }

  public startClubMusic() {
    const audio = this.ensureClubAudio();
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.volume = CLUB_BASE_VOLUME;
    audio.muted = this.muted;
    this.clubActive = true;
    void audio.play().catch(() => {
      // Ignore autoplay rejections when playback isn't permitted
    });
  }

  public getClubPlaybackElapsed(): number {
    if (!this.clubAudio || !this.clubActive) return 0;
    return this.clubAudio.currentTime;
  }

  public setClubVolumeScale(scale: number) {
    if (!this.clubAudio) return;
    const clamped = Math.max(0, Math.min(1, scale));
    this.clubAudio.volume = CLUB_BASE_VOLUME * clamped;
  }

  public pauseClubMusic() {
    if (!this.clubAudio || !this.clubActive) return;
    this.clubAudio.pause();
  }

  public resumeClubMusic() {
    if (!this.clubAudio || !this.clubActive) return;
    this.clubAudio.muted = this.muted;
    void this.clubAudio.play().catch(() => {
      // Ignore resume rejections
    });
  }

  public stopClubMusic() {
    this.clubActive = false;
    if (!this.clubAudio) return;
    this.clubAudio.pause();
    this.clubAudio.currentTime = 0;
    this.clubAudio.volume = CLUB_BASE_VOLUME;
  }

  private ensureGongAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.gongAudio) {
      const audio = new Audio(SHORTS_GONG_URL);
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = SHORTS_GONG_BASE_VOLUME;
      audio.muted = this.muted;
      this.gongAudio = audio;
    }
    return this.gongAudio;
  }

  public preloadShortsGong() {
    this.ensureGongAudio();
  }

  public playShortsGong() {
    const audio = this.ensureGongAudio();
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.volume = SHORTS_GONG_BASE_VOLUME;
    audio.muted = this.muted;
    this.gongActive = true;
    void audio.play().catch(() => {
      // Ignore autoplay rejections when playback isn't permitted
    });
  }

  public getShortsGongPlaybackElapsed(): number {
    if (!this.gongAudio || !this.gongActive) return 0;
    return this.gongAudio.currentTime;
  }

  public setShortsGongVolumeScale(scale: number) {
    if (!this.gongAudio) return;
    const clamped = Math.max(0, Math.min(1, scale));
    this.gongAudio.volume = SHORTS_GONG_BASE_VOLUME * clamped;
  }

  public pauseShortsGong() {
    if (!this.gongAudio || !this.gongActive) return;
    this.gongAudio.pause();
  }

  public resumeShortsGong() {
    if (!this.gongAudio || !this.gongActive) return;
    this.gongAudio.muted = this.muted;
    void this.gongAudio.play().catch(() => {
      // Ignore resume rejections
    });
  }

  public stopShortsGong() {
    this.gongActive = false;
    if (!this.gongAudio) return;
    this.gongAudio.pause();
    this.gongAudio.currentTime = 0;
    this.gongAudio.volume = SHORTS_GONG_BASE_VOLUME;
  }

  private ensureWolfAudio(): HTMLAudioElement | null {
    if (typeof window === 'undefined' || typeof Audio === 'undefined') {
      return null;
    }
    if (!this.wolfAudio) {
      const audio = new Audio(WOLF_ROAR_URL);
      audio.preload = 'auto';
      audio.loop = false;
      audio.volume = WOLF_ROAR_BASE_VOLUME;
      audio.muted = this.muted;
      this.wolfAudio = audio;
    }
    return this.wolfAudio;
  }

  public preloadWolfHowl() {
    this.ensureWolfAudio();
  }

  public playWolfRoar() {
    const audio = this.ensureWolfAudio();
    if (!audio) return;
    audio.pause();
    audio.currentTime = 0;
    audio.volume = WOLF_ROAR_BASE_VOLUME;
    audio.muted = this.muted;
    this.wolfActive = true;
    void audio.play().catch(() => {
      // Ignore autoplay rejections when playback isn't permitted
    });
  }

  public pauseWolfHowl() {
    if (!this.wolfAudio || !this.wolfActive) return;
    this.wolfAudio.pause();
  }

  public resumeWolfHowl() {
    if (!this.wolfAudio || !this.wolfActive) return;
    this.wolfAudio.muted = this.muted;
    void this.wolfAudio.play().catch(() => {
      // Ignore resume rejections
    });
  }

  public stopWolfHowl() {
    this.wolfActive = false;
    if (!this.wolfAudio) return;
    this.wolfAudio.pause();
    this.wolfAudio.currentTime = 0;
    this.wolfAudio.volume = WOLF_ROAR_BASE_VOLUME;
  }

  public playGuitarSerenade() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    // Two romantic strums: Cmaj7 -> Am7 acoustic chords
    const chords = [
      { start: 0, notes: [130.81, 196.0, 246.94, 329.63, 392.0] },
      { start: 0.44, notes: [110.0, 164.81, 220.0, 261.63, 392.0] },
    ];

    for (const chord of chords) {
      chord.notes.forEach((freq, idx) => {
        const t = now + chord.start + idx * 0.032;
        const osc = ctx.createOscillator();
        const over = ctx.createOscillator();
        const filter = ctx.createBiquadFilter();
        const gain = ctx.createGain();

        osc.type = 'triangle';
        over.type = 'sawtooth';
        osc.frequency.setValueAtTime(freq, t);
        over.frequency.setValueAtTime(freq * 2, t);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2400, t);
        filter.frequency.exponentialRampToValueAtTime(680, t + 0.65);

        const overGain = ctx.createGain();
        overGain.gain.setValueAtTime(0.22, t);

        gain.gain.setValueAtTime(0.001, t);
        gain.gain.linearRampToValueAtTime(0.11, t + 0.015);
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.72);

        osc.connect(filter);
        over.connect(overGain).connect(filter);
        filter.connect(gain).connect(ctx.destination);
        osc.start(t);
        over.start(t);
        osc.stop(t + 0.74);
        over.stop(t + 0.74);
      });
    }
  }

  public playPepperSpray() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const noise = ctx.createBufferSource();
    noise.buffer = this.createNoiseBuffer(ctx, 0.45);
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.setValueAtTime(3400, now);
    hp.frequency.exponentialRampToValueAtTime(2200, now + 0.44);
    hp.Q.setValueAtTime(1.1, now);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.01, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.44);

    noise.connect(hp).connect(gain).connect(ctx.destination);
    noise.start(now);
  }

  public playHandbagWhack() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(72, now + 0.14);
    gain.gain.setValueAtTime(0.26, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    osc.connect(gain).connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.16);

    const slap = ctx.createBufferSource();
    slap.buffer = this.createNoiseBuffer(ctx, 0.12);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1450, now);
    const sGain = ctx.createGain();
    sGain.gain.setValueAtTime(0.18, now);
    sGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
    slap.connect(bp).connect(sGain).connect(ctx.destination);
    slap.start(now);
  }

  public playGameOver() {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const notes = [330, 293.66, 261.63, 196];
    notes.forEach((f, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(900, now);
      const t = now + i * 0.14;
      osc.frequency.setValueAtTime(f, t);
      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
      osc.connect(filter).connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.25);
    });
  }
}

export const soundEngine = new ComicSoundEngine();
