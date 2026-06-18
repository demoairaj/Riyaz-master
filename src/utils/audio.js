// Frequency map for vocal middle range base frequencies (around C3/C4 boundary)
export const SCALE_FREQUENCIES = {
  "C": 130.81,
  "C#": 138.59,
  "D": 146.83,
  "D#": 155.56,
  "E": 164.81,
  "F": 174.61,
  "F#": 185.00,
  "G": 196.00,
  "G#": 207.65,
  "A": 220.00,
  "A#": 233.08,
  "B": 246.94
};

class TanpuraDrone {
  constructor() {
    this.audioCtx = null;
    this.masterGain = null;
    this.isPlaying = false;
    
    // User Settings
    this.currentScale = "C#"; // Default Indian classical scale (common for male/female mid range)
    this.currentTuning = "Pa"; // Pa-Sa (default), Ma-Sa, Ni-Sa
    this.volume = 0.5;

    // Synthesizer Nodes
    this.strings = []; // List of string oscillators & gains
    this.lfo = null;   // Low Frequency Oscillator for movement/shimmer
  }

  // Lazy initialization of AudioContext due to browser autoplay policies
  initAudio() {
    if (this.audioCtx) return;
    
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    this.audioCtx = new AudioContextClass();
    
    this.masterGain = this.audioCtx.createGain();
    this.masterGain.gain.setValueAtTime(this.volume, this.audioCtx.currentTime);
    this.masterGain.connect(this.audioCtx.destination);
  }

  // Start the Tanpura drone
  start() {
    this.initAudio();
    
    if (this.isPlaying) return;
    
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    this.isPlaying = true;
    this.setupSynth();
  }

  // Stop the Tanpura drone
  stop() {
    if (!this.isPlaying) return;
    
    this.isPlaying = false;
    
    // Smoothly fade out strings before stopping to prevent clicks
    const fadeOutTime = 0.3;
    const now = this.audioCtx.currentTime;
    
    this.strings.forEach(string => {
      string.gainNode.gain.setValueAtTime(string.gainNode.gain.value, now);
      string.gainNode.gain.exponentialRampToValueAtTime(0.001, now + fadeOutTime);
      
      setTimeout(() => {
        try {
          string.oscillators.forEach(osc => osc.stop());
        } catch (e) {
          // Already stopped
        }
      }, fadeOutTime * 1000 + 50);
    });

    if (this.lfo) {
      try {
        this.lfo.stop();
      } catch (e) {}
    }

    this.strings = [];
  }

  // Setup the synthesizer string structure
  setupSynth() {
    const baseFreq = SCALE_FREQUENCIES[this.currentScale];
    const now = this.audioCtx.currentTime;

    // 4 strings of Tanpura:
    // String 1: First Note (Pa, Ma, or Ni) in the octave below
    // String 2: Sa (Middle)
    // String 3: Sa (Middle)
    // String 4: Sa (Low fundamental)

    // Frequencies:
    let string1Freq = baseFreq * 0.75; // Default Pa (Fifth below middle Sa)
    if (this.currentTuning === "Ma") {
      string1Freq = baseFreq * 0.667; // Ma (Fourth below middle Sa)
    } else if (this.currentTuning === "Ni") {
      string1Freq = baseFreq * 0.9375; // Ni (Major Seventh below middle Sa)
    }

    const stringFreqs = [
      string1Freq,      // String 1: Pa/Ma/Ni
      baseFreq,         // String 2: Sa (Middle)
      baseFreq,         // String 3: Sa (Middle)
      baseFreq * 0.5    // String 4: Sa (Low base)
    ];

    // Create a slow LFO to modulate overall filter/gains for organic phasing (shimmer)
    this.lfo = this.audioCtx.createOscillator();
    this.lfo.frequency.setValueAtTime(0.25, now); // Very slow: 0.25Hz (once every 4s)
    
    const lfoGain = this.audioCtx.createGain();
    lfoGain.gain.setValueAtTime(0.08, now); // Subtle amount
    
    this.lfo.connect(lfoGain);
    this.lfo.start(now);

    // Build each string oscillator bank
    stringFreqs.forEach((freq, idx) => {
      // 1. Create a gain node for this string
      const stringGain = this.audioCtx.createGain();
      
      // Separate the strings slightly in timing and volume to make it sound like a cycle
      // Plucked cycle: String 1 -> String 2 -> String 3 -> String 4
      const targetGain = idx === 3 ? 0.35 : 0.25; // Saffron base string is louder
      stringGain.gain.setValueAtTime(0, now);
      stringGain.gain.linearRampToValueAtTime(targetGain, now + 0.5 + idx * 0.1);

      // Create a low pass biquad filter for string warmth
      const filter = this.audioCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.setValueAtTime(800 + (idx * 200), now); // Mellow top-end
      filter.Q.setValueAtTime(1.0, now);

      // Connect LFO to filter frequency for breathing motion
      lfoGain.connect(filter.frequency);

      // Connect: Osc -> Filter -> Gain -> Master
      filter.connect(stringGain);
      stringGain.connect(this.masterGain);

      // 2. Generate rich harmonics for this string (Additive Synthesis)
      const oscillators = [];
      const harmonicAmplitudes = [1.0, 0.45, 0.28, 0.18, 0.1, 0.05, 0.02]; // Harmonics decay

      harmonicAmplitudes.forEach((amplitude, hIdx) => {
        const harmonicNum = hIdx + 1;
        const osc = this.audioCtx.createOscillator();
        
        // Add subtle detuning between string 2 & 3 (the two middle Sas) to create "chorus" effect
        let detuneValue = 0;
        if (idx === 1) detuneValue = -1.8; // Cents
        if (idx === 2) detuneValue = 1.8;

        // Add small pitch variation over harmonics to mimic metal string stiffness
        osc.frequency.setValueAtTime(freq * harmonicNum, now);
        osc.detune.setValueAtTime(detuneValue + (hIdx * 0.3), now);
        
        // Simulating organic string buzz (sawtooth mixed with sine)
        osc.type = harmonicNum % 2 === 0 ? "sine" : "triangle";

        // Create individual harmonic gain to balance overtones
        const harmGain = this.audioCtx.createGain();
        harmGain.gain.setValueAtTime(amplitude * 0.15, now);

        osc.connect(harmGain);
        harmGain.connect(filter);
        osc.start(now);

        oscillators.push(osc);
      });

      this.strings.push({
        gainNode: stringGain,
        oscillators: oscillators
      });
    });
  }

  // Adjust volume dynamically
  setVolume(volume) {
    this.volume = parseFloat(volume);
    if (this.masterGain && this.audioCtx) {
      this.masterGain.gain.setValueAtTime(this.volume, this.audioCtx.currentTime);
    }
  }

  // Change key scale dynamically
  setScale(scale) {
    if (SCALE_FREQUENCIES[scale]) {
      this.currentScale = scale;
      if (this.isPlaying) {
        // Restart synthesizer with new scale immediately
        this.stop();
        setTimeout(() => this.start(), 50);
      }
    }
  }

  // Change tuning profile (Pa / Ma / Ni)
  setTuning(tuning) {
    if (["Pa", "Ma", "Ni"].includes(tuning)) {
      this.currentTuning = tuning;
      if (this.isPlaying) {
        // Restart synthesizer with new tuning immediately
        this.stop();
        setTimeout(() => this.start(), 50);
      }
    }
  }
}

// Export a single global instance so the player persists state across views
export const dronePlayer = new TanpuraDrone();
