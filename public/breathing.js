// Breathe-Sync Engine

const BreathingEngine = {
  // Elements
  circleEl: null,
  statusEl: null,
  buttonEl: null,
  inhaleAudio: null,
  exhaleAudio: null,

  // State
  isRunning: false,
  currentPhase: 'idle', // idle, inhale, holdIn, exhale, holdOut
  currentPacing: '4-4-4-4',
  phaseTimer: null,
  cycleCount: 0,

  // Pacing definitions
  pacingCycles: {
    '4-4-4-4': [
      { phase: 'inhale', duration: 4000, text: 'Inhale 🌬️' },
      { phase: 'holdIn', duration: 4000, text: 'Hold 🧘' },
      { phase: 'exhale', duration: 4000, text: 'Exhale 🍃' },
      { phase: 'holdOut', duration: 4000, text: 'Hold 🧘' }
    ],
    '4-7-8': [
      { phase: 'inhale', duration: 4000, text: 'Inhale 🌬️' },
      { phase: 'holdIn', duration: 7000, text: 'Hold 🧘' },
      { phase: 'exhale', duration: 8000, text: 'Exhale 🍃' }
    ],
    '5-2-5-2': [
      { phase: 'inhale', duration: 5000, text: 'Inhale 🌬️' },
      { phase: 'holdIn', duration: 2000, text: 'Hold 🧘' },
      { phase: 'exhale', duration: 5000, text: 'Exhale 🍃' },
      { phase: 'holdOut', duration: 2000, text: 'Hold 🧘' }
    ]
  },

  init() {
    this.circleEl = document.getElementById('breathing-circle');
    this.statusEl = document.getElementById('breathing-status');
    this.buttonEl = document.getElementById('btn-toggle-breathing');
    this.inhaleAudio = document.getElementById('audio-inhale');
    this.exhaleAudio = document.getElementById('audio-exhale');

    if (!this.circleEl || !this.statusEl || !this.buttonEl) return;

    this.setupEventListeners();
  },

  setupEventListeners() {
    this.buttonEl.addEventListener('click', () => this.toggleBreathing());

    const pacingBtns = document.querySelectorAll('.pacing-btn');
    pacingBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
        if (this.isRunning) {
          this.stop();
        }
        pacingBtns.forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        this.currentPacing = btn.dataset.pacing;
      });
    });
  },

  toggleBreathing() {
    if (this.isRunning) {
      this.stop();
    } else {
      this.start();
    }
  },

  start() {
    this.isRunning = true;
    this.buttonEl.textContent = 'Pause Breathe-Sync';
    this.buttonEl.classList.remove('btn-primary');
    this.buttonEl.classList.add('btn-secondary');
    this.cycleCount = 0;
    this.runCycle(0);
  },

  stop() {
    this.isRunning = false;
    clearTimeout(this.phaseTimer);
    this.currentPhase = 'idle';
    this.statusEl.textContent = 'Idle';
    this.buttonEl.textContent = 'Start Breathe-Sync';
    this.buttonEl.classList.remove('btn-secondary');
    this.buttonEl.classList.add('btn-primary');
    
    // Reset visuals
    this.circleEl.style.transition = 'transform 0.5s ease-out';
    this.circleEl.style.transform = 'scale(1)';
    const innerCircle = this.circleEl.querySelector('.breathing-circle-inner');
    if (innerCircle) {
      innerCircle.style.transition = 'transform 0.5s ease-out';
      innerCircle.style.transform = 'scale(1)';
    }
  },

  runCycle(phaseIndex) {
    if (!this.isRunning) return;

    const pacingSteps = this.pacingCycles[this.currentPacing];
    const currentStep = pacingSteps[phaseIndex];
    
    this.currentPhase = currentStep.phase;
    this.statusEl.textContent = currentStep.text;

    // Apply animation timings
    const durationSec = currentStep.duration / 1000;
    
    this.circleEl.style.transition = `transform ${durationSec}s ease-in-out`;
    const innerCircle = this.circleEl.querySelector('.breathing-circle-inner');
    if (innerCircle) {
      innerCircle.style.transition = `transform ${durationSec}s ease-in-out`;
    }

    // Set scale based on phase
    if (currentStep.phase === 'inhale') {
      this.circleEl.style.transform = 'scale(1.35)';
      if (innerCircle) innerCircle.style.transform = 'scale(1.4)';
      this.playAudio(this.inhaleAudio);
    } else if (currentStep.phase === 'exhale') {
      this.circleEl.style.transform = 'scale(1)';
      if (innerCircle) innerCircle.style.transform = 'scale(1)';
      this.playAudio(this.exhaleAudio);
    }
    // Hold phases keep whatever scale they currently have

    this.phaseTimer = setTimeout(() => {
      let nextIndex = phaseIndex + 1;
      if (nextIndex >= pacingSteps.length) {
        nextIndex = 0;
        this.cycleCount++;
      }
      this.runCycle(nextIndex);
    }, currentStep.duration);
  },

  playAudio(audioElement) {
    if (!audioElement) return;
    try {
      audioElement.currentTime = 0;
      audioElement.volume = 0.15;
      const playPromise = audioElement.play();
      // Handle browser autoplay policy prevention silently
      if (playPromise !== undefined) {
        playPromise.catch(error => {
          // console.log("Audio autoplay prevented by browser");
        });
      }
    } catch (e) {
      // console.error("Audio playback error:", e);
    }
  }
};

// Initialize on load
document.addEventListener('DOMContentLoaded', () => {
  BreathingEngine.init();
});
