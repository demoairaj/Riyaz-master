import { CHECKLIST_ITEMS, getTodayDateString } from '../utils/storage.js';
import { dronePlayer, SCALE_FREQUENCIES } from '../utils/audio.js';


export function renderChecklist(state, appCallbacks, currentOpenItemId = null) {
  const container = document.createElement('div');
  container.className = 'tab-content';

  // State within this render instance
  let openItemId = currentOpenItemId;

  function buildHtml() {
    return `
      <div class="flex-col" style="gap: 16px;">
        <div class="flex-col" style="gap: 4px;">
          <h2 style="font-family: var(--font-heading); font-size: 1.4rem; font-weight: 800;">Daily Riyaz</h2>
          <p style="font-size: 0.8rem; color: var(--text-secondary); line-height: 1.4;">
            Complete your daily vocal exercises to earn XP, level up, and build consistency.
          </p>
        </div>

        <div class="checklist-container">
          ${CHECKLIST_ITEMS.map(item => {
            const isCompleted = state.checklist[item.id]?.completed || false;
            const practiceCount = state.checklist[item.id]?.practiceCount || 0;
            const isExpanded = openItemId === item.id;
            
            return `
              <div class="checklist-item ${isCompleted ? 'checked' : ''} ${isExpanded ? 'expanded' : ''}" data-id="${item.id}">
                <div class="checklist-header-row">
                  <div class="checklist-info">
                    <button class="custom-checkbox-btn" aria-label="Toggle Complete">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="20 6 9 17 4 12"/>
                      </svg>
                    </button>
                    <div class="flex-col">
                      <span class="exercise-title">${item.title}</span>
                      <span style="font-size: 0.65rem; color: var(--text-muted); font-weight: 500;">
                        Practiced: <strong>${practiceCount} times</strong>
                      </span>
                    </div>
                  </div>
                  <div class="flex-row align-center" style="gap: 10px;">
                    <span class="exercise-badge-xp">+${item.xp} XP</span>
                    <svg class="exercise-expand-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <polyline points="6 9 12 15 18 9"/>
                    </svg>
                  </div>
                </div>
                
                <div class="checklist-drawer">
                  <p class="exercise-desc">${item.desc}</p>
                  <div class="flex-row justify-between align-center">
                    <button class="btn btn-secondary btn-sm btn-practice" data-id="${item.id}">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px;">
                        <polygon points="5 3 19 12 5 21 5 3"/>
                      </svg>
                      Start Practice
                    </button>
                  </div>
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  // Bind all event listeners
  function bindEvents() {
    // Header click to expand drawer
    container.querySelectorAll('.checklist-header-row').forEach(header => {
      header.addEventListener('click', (e) => {
        // Prevent click if clicking the checkbox button
        if (e.target.closest('.custom-checkbox-btn')) return;

        const itemEl = e.currentTarget.closest('.checklist-item');
        const id = itemEl.getAttribute('data-id');
        
        if (openItemId === id) {
          openItemId = null;
          itemEl.classList.remove('expanded');
        } else {
          // Remove expanded from others
          container.querySelectorAll('.checklist-item').forEach(el => el.classList.remove('expanded'));
          openItemId = id;
          itemEl.classList.add('expanded');
        }
      });
    });

    // Checkbox toggling
    container.querySelectorAll('.custom-checkbox-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const itemEl = e.currentTarget.closest('.checklist-item');
        const id = itemEl.getAttribute('data-id');
        const isCurrentlyCompleted = state.checklist[id]?.completed || false;
        
        if (appCallbacks.toggleChecklistItem) {
          appCallbacks.toggleChecklistItem(id, !isCurrentlyCompleted);
        }
      });
    });

    // Start practice session button
    container.querySelectorAll('.btn-practice').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const id = e.currentTarget.getAttribute('data-id');
        const item = CHECKLIST_ITEMS.find(i => i.id === id);
        
        openPracticeModal(item);
      });
    });
  }

  // Active Practice Modal (floating sheet overlay)
  function openPracticeModal(item) {
    const modalContainer = document.getElementById('modal-container');
    if (!modalContainer) return;

    // Set Tanpura Settings based on current state
    dronePlayer.currentScale = state.currentScale || "C#";
    dronePlayer.currentTuning = state.droneTuning || "Pa";

    let timerInterval = null;
    let secondsElapsed = 0;
    let isDronePlaying = false;

    // Helper to format seconds to MM:SS
    function formatTime(secs) {
      const mins = Math.floor(secs / 60);
      const remainingSecs = secs % 60;
      return `${String(mins).padStart(2, '0')}:${String(remainingSecs).padStart(2, '0')}`;
    }

    function renderModalHtml() {
      return `
        <div class="modal-overlay">
          <div class="modal-sheet">
            <div class="modal-header">
              <h2>Practicing: ${item.title}</h2>
              <button class="icon-button btn-close-modal" aria-label="Close">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
                  <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
              </button>
            </div>
            
            <p class="exercise-desc" style="margin-bottom: 20px;">${item.desc}</p>

            <!-- Active Stopwatch visual -->
            <div class="active-practice-timer-container">
              <div class="timer-circle-widget">
                <svg class="timer-svg" viewBox="0 0 100 100">
                  <circle class="timer-bg-circle" cx="50" cy="50" r="45"></circle>
                  <circle class="timer-fill-circle ${isDronePlaying ? 'pulse-ambient' : ''}" cx="50" cy="50" r="45"
                          stroke-dasharray="283.6" 
                          stroke-dashoffset="0"
                          style="stroke: var(--accent-purple);"></circle>
                </svg>
                <div class="timer-time-display" id="modal-stopwatch-val">00:00</div>
              </div>
              <span style="font-size: 0.72rem; color: var(--text-muted); font-weight: 600; text-transform: uppercase; letter-spacing: 0.5px;">
                Session Duration
              </span>
            </div>

            <!-- Tanpura Drone Controls -->
            <div class="card flex-col" style="gap: 12px; border-color: var(--accent-saffron-glow);">
              <div class="flex-row justify-between align-center">
                <span class="tanpura-logo-label" style="font-size: 0.9rem;">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px; color: var(--accent-saffron);">
                    <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
                  </svg>
                  Interactive Tanpura Drone
                </span>
                
                <!-- Sound waves simulation -->
                <div class="tanpura-sound-waves ${isDronePlaying ? 'playing-active' : ''}" style="height: 14px;">
                  <div class="sound-bar"></div>
                  <div class="sound-bar"></div>
                  <div class="sound-bar"></div>
                  <div class="sound-bar"></div>
                </div>
              </div>

              <!-- Tuning settings grid -->
              <div class="tanpura-control-grid">
                <div class="tanpura-knob-container">
                  <label for="modal-scale-select">Pitch (Scale)</label>
                  <select id="modal-scale-select" class="form-select">
                    ${Object.keys(SCALE_FREQUENCIES).map(s => `
                      <option value="${s}" ${dronePlayer.currentScale === s ? 'selected' : ''}>Scale ${s}</option>
                    `).join('')}
                  </select>
                </div>

                <div class="tanpura-knob-container">
                  <label>Tuning (String 1)</label>
                  <div class="flex-row" style="gap: 4px;">
                    ${["Pa", "Ma", "Ni"].map(t => `
                      <button class="btn btn-sm btn-tuning-select ${dronePlayer.currentTuning === t ? 'btn-primary' : ''}" data-val="${t}" style="flex: 1; padding: 8px 4px;">
                        ${t}
                      </button>
                    `).join('')}
                  </div>
                </div>
              </div>

              <!-- Volume Slider -->
              <div class="tanpura-knob-container">
                <label for="modal-volume-slider">Drone Volume</label>
                <div class="range-slider-container">
                  <input type="range" id="modal-volume-slider" min="0" max="1" step="0.05" class="form-range" value="${dronePlayer.volume}">
                  <span class="range-val" id="modal-vol-percent">${Math.round(dronePlayer.volume * 100)}%</span>
                </div>
              </div>

              <!-- Play Button -->
              <button class="btn ${isDronePlaying ? 'btn-danger' : 'btn-primary'} btn-play-drone" style="width: 100%; margin-top: 4px;">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
                  ${isDronePlaying ? 
                    `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>` : 
                    `<polygon points="5 3 19 12 5 21 5 3"/>`
                  }
                </svg>
                ${isDronePlaying ? 'Pause Tanpura' : 'Play Tanpura Drone'}
              </button>
            </div>

            <!-- Footer Save/Cancel -->
            <div class="flex-row gap-md" style="margin-top: 24px;">
              <button class="btn btn-danger btn-cancel-practice" style="flex: 1;">Cancel</button>
              <button class="btn btn-primary btn-finish-practice" style="flex: 1;">Finish & Log</button>
            </div>
          </div>
        </div>
      `;
    }

    modalContainer.innerHTML = renderModalHtml();
    modalContainer.classList.remove('hidden');

    const stopwatchText = modalContainer.querySelector('#modal-stopwatch-val');
    const scaleSelect = modalContainer.querySelector('#modal-scale-select');
    const volSlider = modalContainer.querySelector('#modal-volume-slider');
    const volPercent = modalContainer.querySelector('#modal-vol-percent');
    const playBtn = modalContainer.querySelector('.btn-play-drone');
    const cancelBtn = modalContainer.querySelector('.btn-cancel-practice');
    const finishBtn = modalContainer.querySelector('.btn-finish-practice');
    const closeBtn = modalContainer.querySelector('.btn-close-modal');

    // Startup the timer!
    timerInterval = setInterval(() => {
      secondsElapsed++;
      if (stopwatchText) {
        stopwatchText.textContent = formatTime(secondsElapsed);
      }
    }, 1000);

    // Drone Play/Pause
    playBtn.addEventListener('click', () => {
      if (isDronePlaying) {
        dronePlayer.stop();
        isDronePlaying = false;
      } else {
        dronePlayer.start();
        isDronePlaying = true;
      }
      // Re-render only modal contents that change or toggle classes
      playBtn.className = `btn ${isDronePlaying ? 'btn-danger' : 'btn-primary'} btn-play-drone`;
      playBtn.innerHTML = `
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
          ${isDronePlaying ? 
            `<rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/>` : 
            `<polygon points="5 3 19 12 5 21 5 3"/>`
          }
        </svg>
        ${isDronePlaying ? 'Pause Tanpura' : 'Play Tanpura Drone'}
      `;
      
      const soundWaves = modalContainer.querySelector('.tanpura-sound-waves');
      const circleFill = modalContainer.querySelector('.timer-fill-circle');
      if (isDronePlaying) {
        soundWaves.classList.add('playing-active');
        circleFill.classList.add('pulse-ambient');
      } else {
        soundWaves.classList.remove('playing-active');
        circleFill.classList.remove('pulse-ambient');
      }

      // Sync active state back to main floating panel if open
      if (appCallbacks.syncFloatingPlayer) {
        appCallbacks.syncFloatingPlayer();
      }
    });

    // Scale selector
    scaleSelect.addEventListener('change', (e) => {
      const nextScale = e.target.value;
      dronePlayer.setScale(nextScale);
      
      // Update global states
      state.currentScale = nextScale;
      if (appCallbacks.saveGlobalSettings) {
        appCallbacks.saveGlobalSettings({ currentScale: nextScale });
      }
    });

    // Tuning selector buttons
    modalContainer.querySelectorAll('.btn-tuning-select').forEach(btn => {
      btn.addEventListener('click', (e) => {
        modalContainer.querySelectorAll('.btn-tuning-select').forEach(b => b.classList.remove('btn-primary'));
        e.currentTarget.classList.add('btn-primary');
        const tuningVal = e.currentTarget.getAttribute('data-val');
        dronePlayer.setTuning(tuningVal);
        
        state.droneTuning = tuningVal;
        if (appCallbacks.saveGlobalSettings) {
          appCallbacks.saveGlobalSettings({ droneTuning: tuningVal });
        }
      });
    });

    // Volume slider
    volSlider.addEventListener('input', (e) => {
      const vol = parseFloat(e.target.value);
      dronePlayer.setVolume(vol);
      volPercent.textContent = `${Math.round(vol * 100)}%`;
      
      if (appCallbacks.syncFloatingPlayer) {
        appCallbacks.syncFloatingPlayer();
      }
    });

    // Close and stop cleanup functions
    function cleanAndClose() {
      clearInterval(timerInterval);
      dronePlayer.stop();
      modalContainer.classList.add('hidden');
      modalContainer.innerHTML = '';
      
      if (appCallbacks.syncFloatingPlayer) {
        appCallbacks.syncFloatingPlayer();
      }
    }

    cancelBtn.addEventListener('click', cleanAndClose);
    closeBtn.addEventListener('click', cleanAndClose);

    // Save and Log Practice
    finishBtn.addEventListener('click', () => {
      // Practice duration in minutes (round up to nearest minute, min 1 minute)
      const minutesPracticed = Math.max(1, Math.round(secondsElapsed / 60));
      
      if (secondsElapsed < 10) {
        // Prevent logging if practiced less than 10 seconds
        alert("Sing a bit longer to log your practice session! (Minimum 10 seconds)");
        return;
      }

      cleanAndClose();

      // Log the session via app callback
      if (appCallbacks.completePracticeSession) {
        appCallbacks.completePracticeSession({
          exerciseId: item.id,
          exerciseTitle: item.title,
          duration: minutesPracticed,
          scale: dronePlayer.currentScale,
          notes: `Completed daily riyaz exercise: ${item.title}. Focused and aligned pitch with Tanpura.`
        });
      }
    });
  }

  container.innerHTML = buildHtml();
  bindEvents();

  return container;
}
