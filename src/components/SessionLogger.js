import { getTodayDateString } from '../utils/storage.js';
import { dronePlayer, SCALE_FREQUENCIES } from '../utils/audio.js';

// Synthesizes a beautiful bell chime using Web Audio API when a timer finishes
function playChime() {
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    const ctx = new AudioContextClass();
    const now = ctx.currentTime;
    
    // Primary high-frequency bell tone
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(880, now); // A5
    osc1.frequency.exponentialRampToValueAtTime(1320, now + 0.1); // Harmonic slide
    osc1.frequency.exponentialRampToValueAtTime(880, now + 1.2);
    
    gain1.gain.setValueAtTime(0.6, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 1.5);
    
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    
    // Sub-harmonic warm ring
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "triangle";
    osc2.frequency.setValueAtTime(440, now); // A4
    
    gain2.gain.setValueAtTime(0.3, now);
    gain2.gain.exponentialRampToValueAtTime(0.001, now + 1.8);
    
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    
    osc1.start(now);
    osc2.start(now);
    
    osc1.stop(now + 2.0);
    osc2.stop(now + 2.0);
  } catch (e) {
    console.error("Web Audio chime failed", e);
  }
}

export function renderSessionLogger(state, appCallbacks, initialActivePreset = null) {
  const container = document.createElement('div');
  container.className = 'tab-content';

  // State inside this component instance
  let showForm = false;
  let activeTimer = null; // { durationMinutes, secondsLeft, totalSeconds, intervalId, isPaused }

  function buildHtml() {
    // If a timed countdown is actively running, render the full-screen timer view
    if (activeTimer) {
      const progress = activeTimer.totalSeconds > 0 
        ? ((activeTimer.totalSeconds - activeTimer.secondsLeft) / activeTimer.totalSeconds) * 100 
        : 0;
      
      const radius = 45;
      const circumference = 2 * Math.PI * radius;
      const strokeOffset = circumference - (progress / 100) * circumference;

      const mins = Math.floor(activeTimer.secondsLeft / 60);
      const secs = activeTimer.secondsLeft % 60;
      const timeStr = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

      return `
        <div class="flex-col align-center justify-between" style="min-height: calc(100vh - 180px); padding: 20px 0;">
          <div class="flex-col align-center text-center" style="gap: 6px;">
            <span class="exercise-badge-xp" style="font-size: 0.75rem; padding: 4px 12px; margin-bottom: 8px;">
              Quick Riyaz Timer
            </span>
            <h2 style="font-family: var(--font-heading); font-size: 1.5rem; font-weight: 800;">Aligning Your Pitch</h2>
            <p style="font-size: 0.8rem; color: var(--text-secondary); max-width: 280px; line-height: 1.4;">
              Practice humming or sustaining 'Sa' alongside the drone. Focus on making your voice blend completely into the sound.
            </p>
          </div>

          <!-- Countdown Visual Ring -->
          <div class="timer-circle-widget" style="width: 220px; height: 220px;">
            <svg class="timer-svg" viewBox="0 0 100 100" style="transform: rotate(-90deg);">
              <circle class="timer-bg-circle" cx="50" cy="50" r="${radius}" style="stroke-width: 4;"></circle>
              <circle class="timer-fill-circle ${!activeTimer.isPaused ? 'pulse-ambient' : ''}" cx="50" cy="50" r="${radius}"
                      stroke-dasharray="${circumference}" 
                      stroke-dashoffset="${strokeOffset}"
                      style="stroke-width: 4; stroke: var(--accent-saffron); transition: stroke-dashoffset 0.2s linear;"></circle>
            </svg>
            <div class="timer-time-display" style="font-size: 2.8rem; font-weight: 800;">${timeStr}</div>
          </div>

          <!-- Controls -->
          <div class="flex-col w-full" style="gap: 16px; padding: 0 20px;">
            <!-- Simple status indicators -->
            <div class="card flex-row justify-between align-center" style="padding: 10px 16px; margin: 0; background: var(--bg-secondary);">
              <span style="font-size: 0.75rem; color: var(--text-secondary); font-weight: 600;">TANPURA SCALE</span>
              <span style="font-family: var(--font-heading); font-weight: 700; color: var(--accent-saffron);">${dronePlayer.currentScale} (${dronePlayer.currentTuning} tuning)</span>
            </div>

            <div class="flex-row gap-md">
              <button class="btn btn-danger btn-timer-cancel" style="flex: 1; padding: 12px 0;">Cancel</button>
              <button class="btn btn-primary btn-timer-toggle" style="flex: 1; padding: 12px 0;">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px;">
                  ${activeTimer.isPaused 
                    ? `<polygon points="5 3 19 12 5 21 5 3"/>` 
                    : `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>`
                  }
                </svg>
                <span>${activeTimer.isPaused ? 'Resume' : 'Pause'}</span>
              </button>
            </div>
          </div>
        </div>
      `;
    }

    // Default Log Listing & Add Form View
    const todayDate = getTodayDateString();
    
    // Sort logs descending
    const sortedLogs = [...state.logs].sort(
      (a, b) => new Date(b.date + 'T' + (b.time || '00:00')) - new Date(a.date + 'T' + (a.time || '00:00'))
    );

    // Merge default and custom raags
    const allRaags = [
      { name: "None" },
      { name: "Yaman" },
      { name: "Bhupali" },
      { name: "Durga" },
      ...state.customRaags
    ];

    let logsHtml = '';
    if (sortedLogs.length === 0) {
      logsHtml = `
        <div class="card flex-col align-center text-center" style="padding: 30px; border-style: dashed;">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" style="width: 40px; height: 40px; color: var(--text-muted); margin-bottom: 8px;">
            <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
          </svg>
          <span style="font-weight: 600; font-size: 0.95rem;">No Practice Logs Yet</span>
          <p style="font-size: 0.75rem; color: var(--text-muted); max-width: 220px; line-height: 1.4; margin-top: 4px;">
            Log your daily custom sessions manually or use timers to build up your log history.
          </p>
        </div>
      `;
    } else {
      logsHtml = `
        <div class="log-history-list">
          ${sortedLogs.map(log => `
            <div class="log-item">
              <div class="log-meta-top">
                <span class="log-date">${log.date} ${log.time ? 'at ' + log.time : ''}</span>
                <span class="log-duration-badge">${log.duration} mins</span>
              </div>
              <div class="log-details-mid">
                <span class="log-swar-tag">Scale: <strong>${log.scale}</strong></span>
                ${log.bpm ? `<span class="log-swar-tag">BPM: <strong>${log.bpm}</strong></span>` : ''}
                ${log.raag && log.raag !== 'None' ? `<span class="log-swar-tag" style="color: var(--accent-saffron);">Raag: <strong>${log.raag}</strong></span>` : ''}
              </div>
              ${log.notes ? `<p class="log-notes-text">${log.notes}</p>` : ''}
            </div>
          `).join('')}
        </div>
      `;
    }

    return `
      <div class="flex-col" style="gap: 16px;">
        <div class="flex-row justify-between align-center">
          <div class="flex-col" style="gap: 4px;">
            <h2 style="font-family: var(--font-heading); font-size: 1.4rem; font-weight: 800;">Practice Logs</h2>
            <p style="font-size: 0.8rem; color: var(--text-secondary); line-height: 1.4;">
              Keep track of your classical riyaz sessions and vocal parameters.
            </p>
          </div>
          
          <button class="btn btn-primary btn-sm btn-toggle-form">
            ${showForm ? 'Cancel' : 'Log Session'}
          </button>
        </div>

        <!-- Manual Logging Form -->
        <div class="card flex-col ${showForm ? '' : 'hidden'}" id="manual-log-card" style="gap: 16px; border-color: var(--accent-purple-glow);">
          <h3 style="font-family: var(--font-heading); font-size: 1rem; font-weight: 700; color: var(--accent-purple);">
            Log New Practice
          </h3>

          <form id="practice-log-form">
            <div class="form-group">
              <label for="log-date">Date</label>
              <input type="date" id="log-date" class="form-input" value="${todayDate}" required>
            </div>

            <div class="form-group">
              <label for="log-scale">Pitch Scale</label>
              <select id="log-scale" class="form-select">
                ${Object.keys(SCALE_FREQUENCIES).map(s => `
                  <option value="${s}" ${state.currentScale === s ? 'selected' : ''}>Scale ${s}</option>
                `).join('')}
              </select>
            </div>

            <div class="form-group">
              <label for="log-raag">Raag Practiced</label>
              <select id="log-raag" class="form-select">
                ${allRaags.map(r => `<option value="${r.name}">${r.name}</option>`).join('')}
              </select>
            </div>

            <div class="form-group">
              <label for="log-duration">Duration (Minutes)</label>
              <div class="range-slider-container">
                <input type="range" id="log-duration" min="5" max="120" step="5" class="form-range" value="20">
                <span class="range-val" id="duration-val">20m</span>
              </div>
            </div>

            <div class="form-group">
              <label for="log-bpm">Tempo (BPM)</label>
              <div class="range-slider-container">
                <input type="range" id="log-bpm" min="50" max="240" step="5" class="form-range" value="100">
                <span class="range-val" id="bpm-val">100</span>
              </div>
            </div>

            <div class="form-group">
              <label for="log-notes">Swar Notes & Observation</label>
              <textarea id="log-notes" rows="3" class="form-textarea" placeholder="E.g. Voice felt clear. Focused on Mandra Saptak (lower octave) notes. Corrected Komal Re frequency."></textarea>
            </div>

            <button type="submit" class="btn btn-primary" style="width: 100%; margin-top: 8px;">
              Save Practice Log (+XP)
            </button>
          </form>
        </div>

        <!-- Past History logs -->
        <h3 class="section-title">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
          </svg>
          Practice History (${sortedLogs.length})
        </h3>
        ${logsHtml}
      </div>
    `;
  }

  // Bind events for static log lists
  function bindLogEvents() {
    const toggleFormBtn = container.querySelector('.btn-toggle-form');
    if (toggleFormBtn) {
      toggleFormBtn.addEventListener('click', () => {
        showForm = !showForm;
        container.innerHTML = buildHtml();
        bindLogEvents();
      });
    }

    // Dynamic sliders value indicator
    const durSlider = container.querySelector('#log-duration');
    const durVal = container.querySelector('#duration-val');
    if (durSlider && durVal) {
      durSlider.addEventListener('input', (e) => {
        durVal.textContent = `${e.target.value}m`;
      });
    }

    const bpmSlider = container.querySelector('#log-bpm');
    const bpmVal = container.querySelector('#bpm-val');
    if (bpmSlider && bpmVal) {
      bpmSlider.addEventListener('input', (e) => {
        bpmVal.textContent = e.target.value;
      });
    }

    // Form Submit
    const form = container.querySelector('#practice-log-form');
    if (form) {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        
        const date = container.querySelector('#log-date').value;
        const scale = container.querySelector('#log-scale').value;
        const raag = container.querySelector('#log-raag').value;
        const duration = parseInt(container.querySelector('#log-duration').value);
        const bpm = parseInt(container.querySelector('#log-bpm').value);
        const notes = container.querySelector('#log-notes').value.trim();

        // Log the session via app callback
        if (appCallbacks.completePracticeSession) {
          appCallbacks.completePracticeSession({
            duration,
            scale,
            bpm,
            raag,
            notes,
            date,
            time: new Date().toTimeString().slice(0, 5) // HH:MM
          });
        }

        showForm = false;
        // Re-render
        container.innerHTML = buildHtml();
        bindLogEvents();
      });
    }
  }

  // Starts the active countdown timer (Quick Practice mode)
  function startTimer(durationMinutes) {
    // If drone is not already playing, start it
    dronePlayer.currentScale = state.currentScale || "C#";
    dronePlayer.currentTuning = state.droneTuning || "Pa";
    dronePlayer.start();

    // Trigger update of global floating player state
    if (appCallbacks.syncFloatingPlayer) {
      appCallbacks.syncFloatingPlayer();
    }

    const totalSeconds = durationMinutes * 60;
    activeTimer = {
      durationMinutes,
      secondsLeft: totalSeconds,
      totalSeconds,
      isPaused: false,
      intervalId: null
    };

    activeTimer.intervalId = setInterval(() => {
      if (activeTimer && !activeTimer.isPaused) {
        activeTimer.secondsLeft--;
        
        // Re-render countdown view on tick
        container.innerHTML = buildHtml();
        bindTimerEvents();

        if (activeTimer.secondsLeft <= 0) {
          // Timer finished!
          clearInterval(activeTimer.intervalId);
          
          // Play chime & stop drone
          playChime();
          dronePlayer.stop();
          if (appCallbacks.syncFloatingPlayer) {
            appCallbacks.syncFloatingPlayer();
          }

          // Automatically log the quick session
          const duration = activeTimer.durationMinutes;
          const scale = dronePlayer.currentScale;
          
          activeTimer = null;
          
          if (appCallbacks.completePracticeSession) {
            appCallbacks.completePracticeSession({
              duration,
              scale,
              bpm: 100,
              raag: "None",
              notes: `Completed ${duration} minutes Quick Riyaz session. Steady voice alignment alongside Tanpura.`
            });
          }

          // Render home dashboard or log listing
          container.innerHTML = buildHtml();
          bindLogEvents();
        }
      }
    }, 1000);

    container.innerHTML = buildHtml();
    bindTimerEvents();
  }

  // Bind events for the timer countdown view
  function bindTimerEvents() {
    const cancelBtn = container.querySelector('.btn-timer-cancel');
    const toggleBtn = container.querySelector('.btn-timer-toggle');

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        if (activeTimer) {
          clearInterval(activeTimer.intervalId);
          activeTimer = null;
          dronePlayer.stop();
          if (appCallbacks.syncFloatingPlayer) {
            appCallbacks.syncFloatingPlayer();
          }
          // Back to list
          container.innerHTML = buildHtml();
          bindLogEvents();
        }
      });
    }

    if (toggleBtn) {
      toggleBtn.addEventListener('click', () => {
        if (activeTimer) {
          activeTimer.isPaused = !activeTimer.isPaused;
          if (activeTimer.isPaused) {
            dronePlayer.stop();
          } else {
            dronePlayer.start();
          }
          if (appCallbacks.syncFloatingPlayer) {
            appCallbacks.syncFloatingPlayer();
          }
          container.innerHTML = buildHtml();
          bindTimerEvents();
        }
      });
    }
  }

  // Check if a quick preset was initiated from outside (like dashboard)
  if (initialActivePreset) {
    // Schedule timer start in next microtask
    setTimeout(() => {
      startTimer(initialActivePreset);
    }, 0);
  }

  // Render initial view
  container.innerHTML = buildHtml();
  if (activeTimer) {
    bindTimerEvents();
  } else {
    bindLogEvents();
  }

  return container;
}
