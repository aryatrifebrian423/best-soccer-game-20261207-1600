// Harbor Lights Cup — all sound is synthesised with the Web Audio API, so the
// game ships no audio files. A whistle, a boot on the ball, a rising crowd
// roar on a goal and a short goal horn, plus a soft kickoff drum.

export class SoundBoard {
  constructor() {
    this.context = null;
    this.master = null;
    this.muted = false;
    this.crowdGain = null;
    this.crowdNodes = [];
  }

  /** Create the audio context on the first user gesture; browsers block it before. */
  unlock() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    this.context = new AudioContext();
    this.master = this.context.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.context.destination);
    this.startCrowdBed();
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.55;
    return this.muted;
  }

  tone(frequency, seconds, type, volume, when = 0, slideTo = null) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + when;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, t0);
    if (slideTo !== null) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + seconds);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t0);
    osc.stop(t0 + seconds + 0.05);
  }

  noise(seconds, volume, filterFrequency, when = 0) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime + when;
    const length = Math.max(1, Math.floor(this.context.sampleRate * seconds));
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFrequency;
    filter.Q.value = 0.6;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + seconds);
    source.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    source.start(t0);
    source.stop(t0 + seconds);
  }

  /** The low murmur that sits under the whole match. */
  startCrowdBed() {
    const length = this.context.sampleRate * 2;
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) data[i] = (Math.random() * 2 - 1) * 0.5;
    const source = this.context.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const filter = this.context.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 420;
    this.crowdGain = this.context.createGain();
    this.crowdGain.gain.value = 0.035;
    source.connect(filter);
    filter.connect(this.crowdGain);
    this.crowdGain.connect(this.master);
    source.start();
    this.crowdNodes.push(source);
  }

  /** The crowd swells, then settles back to the bed. */
  crowdRoar(seconds = 2.6) {
    if (!this.context || this.muted) return;
    const t0 = this.context.currentTime;
    this.crowdGain.gain.cancelScheduledValues(t0);
    this.crowdGain.gain.setValueAtTime(this.crowdGain.gain.value, t0);
    this.crowdGain.gain.linearRampToValueAtTime(0.34, t0 + 0.18);
    this.crowdGain.gain.exponentialRampToValueAtTime(0.035, t0 + seconds);
    this.noise(1.4, 0.22, 1100, 0.05);
    this.noise(1.1, 0.14, 2400, 0.3);
  }

  whistle(blasts = 1) {
    for (let i = 0; i < blasts; i++) {
      this.tone(2350, 0.32, 'square', 0.1, i * 0.42);
      this.tone(2480, 0.32, 'square', 0.06, i * 0.42);
    }
  }

  kick(power = 1) {
    this.noise(0.09, 0.22 * power + 0.08, 300);
    this.tone(140, 0.08, 'sine', 0.22 * power, 0, 70);
  }

  passTap() {
    this.noise(0.06, 0.12, 520);
  }

  bounce() {
    this.noise(0.05, 0.08, 260);
  }

  goalHorn() {
    this.tone(196, 0.7, 'sawtooth', 0.12, 0, 196);
    this.tone(294, 0.7, 'sawtooth', 0.1, 0.02, 294);
    this.tone(392, 0.9, 'sawtooth', 0.09, 0.12, 392);
  }

  drum() {
    this.tone(90, 0.16, 'sine', 0.3, 0, 55);
    this.tone(90, 0.16, 'sine', 0.22, 0.22, 55);
  }

  save() {
    this.tone(660, 0.12, 'triangle', 0.16, 0, 880);
    this.noise(0.18, 0.1, 900, 0.02);
  }
}
