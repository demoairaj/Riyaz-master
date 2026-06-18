import { loadState, saveState, addXP, updateStreak, checkAchievements, getTodayDateString } from './utils/storage.js';
import { dronePlayer } from './utils/audio.js';

import { renderDashboard } from './components/Dashboard.js';
import { renderChecklist } from './components/Checklist.js';
import { renderSessionLogger } from './components/SessionLogger.js';
import { renderRaagTracker } from './components/RaagTracker.js';
import { renderAnalytics } from './components/Analytics.js';
import { renderAchievements } from './components/AchievementsList.js';

class AppController {
  constructor() {
    this.state = loadState();
    this.activeTab = "dashboard";
    this.activeTimerPreset = null; // Used to transition dashboard -> logger countdown timer

    // DOM Elements
    this.appContent = document.getElementById("app-content");
    this.themeToggleBtn = document.getElementById("theme-toggle");
    this.floatingTanpura = document.getElementById("floating-tanpura-widget");
    this.navButtons = document.querySelectorAll(".bottom-nav .nav-item");
    this.xpRingFill = document.getElementById("xp-ring-fill");
    this.headerLevelVal = document.getElementById("header-level-val");

    // Bindings
    this.initApp();
  }

  initApp() {
    // 1. Theme initialization
    this.applyTheme(this.state.theme || "dark");
    this.themeToggleBtn.addEventListener("click", () => this.toggleTheme());

    // 2. Navigation bar clicks
    this.navButtons.forEach(btn => {
      btn.addEventListener("click", (e) => {
        const tab = e.currentTarget.getAttribute("data-tab");
        this.switchTab(tab);
      });
    });

    // 3. Render Header XP Ring
    this.updateHeaderProgress();

    // 4. Initialize floating Tanpura controls
    this.renderFloatingTanpura();
    this.syncFloatingTanpuraUI();

    // 5. Initial Render
    this.renderCurrentTab();
  }

  // --- Theme Management ---
  applyTheme(theme) {
    if (theme === "light") {
      document.body.classList.remove("dark-theme");
      document.body.classList.add("light-theme");
    } else {
      document.body.classList.remove("light-theme");
      document.body.classList.add("dark-theme");
    }
    this.state.theme = theme;
    saveState(this.state);
  }

  toggleTheme() {
    const nextTheme = this.state.theme === "dark" ? "light" : "dark";
    this.applyTheme(nextTheme);
  }

  // --- Navigation & Routing ---
  switchTab(tabName) {
    this.activeTab = tabName;
    
    // Update nav active styling
    this.navButtons.forEach(btn => {
      if (btn.getAttribute("data-tab") === tabName) {
        btn.classList.add("active");
      } else {
        btn.classList.remove("active");
      }
    });

    this.renderCurrentTab();
  }

  // --- Rendering engine ---
  renderCurrentTab() {
    this.appContent.innerHTML = "";
    let componentElement = null;

    const callbacks = {
      toggleChecklistItem: (id, isCompleted) => this.toggleChecklistItem(id, isCompleted),
      completePracticeSession: (sessionData) => this.completePracticeSession(sessionData),
      addCustomRaag: (newRaag) => this.addCustomRaag(newRaag),
      updateRaagStatus: (id, name, nextStatus) => this.updateRaagStatus(id, name, nextStatus),
      saveGlobalSettings: (settings) => this.saveGlobalSettings(settings),
      startQuickPractice: (minutes) => this.startQuickPractice(minutes),
      syncFloatingPlayer: () => this.syncFloatingTanpuraUI()
    };

    switch (this.activeTab) {
      case "dashboard":
        componentElement = renderDashboard(this.state, callbacks);
        break;
      case "checklist":
        componentElement = renderChecklist(this.state, callbacks);
        break;
      case "logger":
        componentElement = renderSessionLogger(this.state, callbacks, this.activeTimerPreset);
        // Reset preset once consumed
        this.activeTimerPreset = null;
        break;
      case "raags":
        componentElement = renderRaagTracker(this.state, callbacks);
        break;
      case "analytics":
        componentElement = renderAnalytics(this.state, callbacks);
        break;
      default:
        componentElement = renderDashboard(this.state, callbacks);
    }

    if (componentElement) {
      this.appContent.appendChild(componentElement);
    }
  }

  // --- Global State Operations & Callbacks ---

  // Complete a timed or logged practice session
  completePracticeSession(sessionData) {
    const todayStr = getTodayDateString();
    
    const newLog = {
      id: `log_${Date.now()}`,
      date: sessionData.date || todayStr,
      time: sessionData.time || new Date().toTimeString().slice(0, 5),
      duration: sessionData.duration,
      scale: sessionData.scale || this.state.currentScale || "C#",
      bpm: sessionData.bpm || 0,
      raag: sessionData.raag || "None",
      notes: sessionData.notes || ""
    };

    // Add to state
    this.state.logs.push(newLog);

    // Sync streak logic
    updateStreak(this.state);

    // If linked to a checklist item, mark that item complete as well
    if (sessionData.exerciseId) {
      this.state.checklist[sessionData.exerciseId].completed = true;
      this.state.checklist[sessionData.exerciseId].lastCompletedDate = todayStr;
      this.state.checklist[sessionData.exerciseId].practiceCount = (this.state.checklist[sessionData.exerciseId].practiceCount || 0) + 1;
      
      // Award checklist completion XP + log session minutes XP
      const itemXP = 15; // default fallback
      const sessionXP = sessionData.duration * 2;
      const totalXP = itemXP + sessionXP;
      
      const isLevelUp = addXP(this.state, totalXP);
      if (isLevelUp) {
        this.triggerLevelUpEffects();
      }
      this.showToast(`Completed!`, `Earned +${totalXP} XP for Riyaz & Logs.`, "level-up-theme");
    } else {
      // Just normal log session XP (2 XP per min)
      const sessionXP = sessionData.duration * 2;
      const isLevelUp = addXP(this.state, sessionXP);
      if (isLevelUp) {
        this.triggerLevelUpEffects();
      }
      this.showToast(`Session Logged!`, `Earned +${sessionXP} XP. Keep it up!`);
    }

    // Check achievement unlocks
    const unlocked = checkAchievements(this.state);
    unlocked.forEach(ach => this.showAchievementUnlockBanner(ach));

    // Save & Refresh
    saveState(this.state);
    this.updateHeaderProgress();
    this.syncFloatingTanpuraUI();

    // Automatically route to logs list
    this.switchTab("logger");
  }

  // Toggle checklist checkbox
  toggleChecklistItem(id, isCompleted) {
    const todayStr = getTodayDateString();
    const itemConfig = this.state.checklist[id] || { completed: false, lastCompletedDate: null, practiceCount: 0 };
    
    const xpReward = 15; // average checklist item XP

    if (isCompleted) {
      itemConfig.completed = true;
      itemConfig.lastCompletedDate = todayStr;
      itemConfig.practiceCount += 1;
      
      const isLevelUp = addXP(this.state, xpReward);
      if (isLevelUp) {
        this.triggerLevelUpEffects();
      }
      this.showToast("Daily Exercise Checked!", `+${xpReward} XP earned.`);
    } else {
      itemConfig.completed = false;
      // Deduct XP
      this.state.xp = Math.max(0, this.state.xp - xpReward);
      this.showToast("Checklist Unchecked", `-${xpReward} XP deducted.`);
    }

    this.state.checklist[id] = itemConfig;

    // Check achievements
    const unlocked = checkAchievements(this.state);
    unlocked.forEach(ach => this.showAchievementUnlockBanner(ach));

    saveState(this.state);
    this.updateHeaderProgress();
    this.renderCurrentTab();
  }

  // Custom Raag Adding
  addCustomRaag(newRaag) {
    if (!this.state.customRaags) {
      this.state.customRaags = [];
    }
    this.state.customRaags.push(newRaag);
    
    // Check achievements (Raag Explorer check)
    const unlocked = checkAchievements(this.state);
    unlocked.forEach(ach => this.showAchievementUnlockBanner(ach));

    saveState(this.state);
    this.showToast("New Raag Added!", `Started tracking Raag ${newRaag.name}.`);
    this.renderCurrentTab();
  }

  // Update learning status of default or custom raags
  updateRaagStatus(id, name, nextStatus) {
    // Check if it's custom raag
    const customIndex = this.state.customRaags?.findIndex(r => r.id === id);
    if (customIndex !== undefined && customIndex > -1) {
      this.state.customRaags[customIndex].status = nextStatus;
    } else {
      // It's a default raag. To track its status, push a shell to customRaags if not existing
      // or save its status in customRaags mapping.
      if (!this.state.customRaags) this.state.customRaags = [];
      const existingRef = this.state.customRaags.find(r => r.id === id);
      if (existingRef) {
        existingRef.status = nextStatus;
      } else {
        // Find default config
        const defRef = {
          id,
          name,
          status: nextStatus
        };
        // Just push status reference
        this.state.customRaags.push(defRef);
      }
    }
    
    saveState(this.state);
    this.showToast(`Status Updated`, `Raag ${name} is now: ${nextStatus}`);
    this.renderCurrentTab();
  }

  saveGlobalSettings(settings) {
    this.state = {
      ...this.state,
      ...settings
    };
    saveState(this.state);
  }

  // Dashboard presets trigger timer
  startQuickPractice(minutes) {
    this.activeTimerPreset = minutes;
    this.switchTab("logger");
  }

  // --- UI Layout Updates ---
  
  // Updates top level progress ring
  updateHeaderProgress() {
    const level = this.state.level;
    const xp = this.state.xp;
    const requiredXp = level * 100;
    const percent = Math.min((xp / requiredXp) * 100, 100);
    
    // Circumference of r=15.9155 is exactly 100
    if (this.xpRingFill) {
      this.xpRingFill.setAttribute("stroke-dasharray", `${percent}, 100`);
    }
    if (this.headerLevelVal) {
      this.headerLevelVal.textContent = level;
    }
  }

  // Renders the persistent bottom floating player panel
  renderFloatingTanpura() {
    this.floatingTanpura.innerHTML = `
      <!-- Collapsed View (always visible at bottom) -->
      <div class="tanpura-collapsed-view" id="tanpura-toggle-expand">
        <span class="tanpura-logo-label">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px; color: var(--accent-saffron);">
            <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
          </svg>
          Tanpura Drone Player
        </span>
        
        <div class="flex-row align-center" style="gap: 12px;">
          <!-- Sound waves simulation -->
          <div class="tanpura-sound-waves" id="float-sound-waves">
            <div class="sound-bar"></div>
            <div class="sound-bar"></div>
            <div class="sound-bar"></div>
            <div class="sound-bar"></div>
          </div>
          
          <button class="btn btn-sm btn-primary" id="float-play-btn" style="padding: 6px 12px; border-radius: var(--radius-xs);">
            Play
          </button>
        </div>
      </div>

      <!-- Expanded Control Dashboard Drawer -->
      <div class="tanpura-expanded-view hidden" id="tanpura-expanded-panel">
        <div class="tanpura-header">
          <h3>Tanpura Drone Room</h3>
          <button class="icon-button btn-sm" id="tanpura-toggle-collapse" style="border: none; background: none;">
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 16px; height: 16px;">
              <polyline points="18 15 12 9 6 15"/>
            </svg>
          </button>
        </div>

        <div class="tanpura-control-grid">
          <div class="tanpura-knob-container">
            <label for="float-scale-select">Pitch (Scale)</label>
            <select id="float-scale-select" class="form-select">
              ${Object.keys({ "C":1,"C#":1,"D":1,"D#":1,"E":1,"F":1,"F#":1,"G":1,"G#":1,"A":1,"A#":1,"B":1 }).map(s => `
                <option value="${s}" ${this.state.currentScale === s ? 'selected' : ''}>Scale ${s}</option>
              `).join('')}
            </select>
          </div>

          <div class="tanpura-knob-container">
            <label>Tuning (Pa / Ma / Ni)</label>
            <div class="flex-row" style="gap: 4px;">
              ${["Pa", "Ma", "Ni"].map(t => `
                <button class="btn btn-sm btn-tuning-float-select ${this.state.droneTuning === t ? 'btn-primary' : ''}" data-val="${t}" style="flex: 1; padding: 6px 0;">
                  ${t}
                </button>
              `).join('')}
            </div>
          </div>
        </div>

        <div class="tanpura-knob-container">
          <label for="float-volume-slider">Volume</label>
          <div class="range-slider-container">
            <input type="range" id="float-volume-slider" min="0" max="1" step="0.05" class="form-range" value="${dronePlayer.volume}">
            <span class="range-val" id="float-vol-percent">${Math.round(dronePlayer.volume * 100)}%</span>
          </div>
        </div>
      </div>
    `;

    // Event hooks
    const toggleExpand = this.floatingTanpura.querySelector("#tanpura-toggle-expand");
    const toggleCollapse = this.floatingTanpura.querySelector("#tanpura-toggle-collapse");
    const expandedPanel = this.floatingTanpura.querySelector("#tanpura-expanded-panel");
    const floatPlayBtn = this.floatingTanpura.querySelector("#float-play-btn");

    // Expand / Collapse
    toggleExpand.addEventListener("click", (e) => {
      if (e.target.closest('#float-play-btn')) return; // Avoid expanding when clicking play
      if (this.floatingTanpura.classList.contains("collapsed")) {
        this.floatingTanpura.classList.remove("collapsed");
        this.floatingTanpura.classList.add("expanded");
        expandedPanel.classList.remove("hidden");
      }
    });

    toggleCollapse.addEventListener("click", () => {
      this.floatingTanpura.classList.remove("expanded");
      this.floatingTanpura.classList.add("collapsed");
      expandedPanel.classList.add("hidden");
    });

    // Play/Pause
    floatPlayBtn.addEventListener("click", () => {
      this.toggleDronePlayState();
    });

    // Scale change
    const scaleSelect = this.floatingTanpura.querySelector("#float-scale-select");
    scaleSelect.addEventListener("change", (e) => {
      const nextScale = e.target.value;
      dronePlayer.setScale(nextScale);
      this.state.currentScale = nextScale;
      saveState(this.state);
      // Re-render checklist if it's currently showing, to keep scale in sync
      if (this.activeTab === "checklist" || this.activeTab === "logger") {
        this.renderCurrentTab();
      }
    });

    // Tuning select
    this.floatingTanpura.querySelectorAll(".btn-tuning-float-select").forEach(btn => {
      btn.addEventListener("click", (e) => {
        this.floatingTanpura.querySelectorAll(".btn-tuning-float-select").forEach(b => b.classList.remove("btn-primary"));
        e.currentTarget.classList.add("btn-primary");
        const tuningVal = e.currentTarget.getAttribute("data-val");
        dronePlayer.setTuning(tuningVal);
        
        this.state.droneTuning = tuningVal;
        saveState(this.state);
        
        if (this.activeTab === "checklist" || this.activeTab === "logger") {
          this.renderCurrentTab();
        }
      });
    });

    // Volume control
    const volSlider = this.floatingTanpura.querySelector("#float-volume-slider");
    const volPercent = this.floatingTanpura.querySelector("#float-vol-percent");
    volSlider.addEventListener("input", (e) => {
      const vol = parseFloat(e.target.value);
      dronePlayer.setVolume(vol);
      volPercent.textContent = `${Math.round(vol * 100)}%`;
    });
  }

  // Toggles the state of the audio drone player globally
  toggleDronePlayState() {
    if (dronePlayer.isPlaying) {
      dronePlayer.stop();
    } else {
      dronePlayer.currentScale = this.state.currentScale || "C#";
      dronePlayer.currentTuning = this.state.droneTuning || "Pa";
      dronePlayer.start();
    }
    this.syncFloatingTanpuraUI();
  }

  // Synchronizes the player UI across components
  syncFloatingTanpuraUI() {
    const isPlaying = dronePlayer.isPlaying;
    const floatPlayBtn = this.floatingTanpura.querySelector("#float-play-btn");
    const floatSoundWaves = this.floatingTanpura.querySelector("#float-sound-waves");

    if (floatPlayBtn) {
      floatPlayBtn.textContent = isPlaying ? "Pause" : "Play";
      if (isPlaying) {
        floatPlayBtn.classList.remove("btn-primary");
        floatPlayBtn.classList.add("btn-danger");
      } else {
        floatPlayBtn.classList.remove("btn-danger");
        floatPlayBtn.classList.add("btn-primary");
      }
    }

    if (floatSoundWaves) {
      if (isPlaying) {
        floatSoundWaves.classList.add("playing-active");
      } else {
        floatSoundWaves.classList.remove("playing-active");
      }
    }

    // Sync expanded volumes
    const volSlider = this.floatingTanpura.querySelector("#float-volume-slider");
    const volPercent = this.floatingTanpura.querySelector("#float-vol-percent");
    if (volSlider && volPercent) {
      volSlider.value = dronePlayer.volume;
      volPercent.textContent = `${Math.round(dronePlayer.volume * 100)}%`;
    }
  }

  // --- Feedback, Modals, & Achievements Toast Overlays ---

  // Shows standard feedback notification toast
  showToast(title, subtitle, extraClass = "") {
    const container = document.getElementById("notification-container");
    if (!container) return;

    const toast = document.createElement("div");
    toast.className = `alert-banner ${extraClass}`;
    toast.innerHTML = `
      <div class="alert-icon-wrap">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
          <polyline points="9 11 12 14 22 4"/><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"/>
        </svg>
      </div>
      <div class="alert-msg-wrap">
        <span class="alert-title">${title}</span>
        <span class="alert-sub">${subtitle}</span>
      </div>
    `;

    container.appendChild(toast);

    // Fade out and remove after 3.5 seconds
    setTimeout(() => {
      toast.style.animation = "slide-up 0.4s ease reverse forwards";
      setTimeout(() => toast.remove(), 400);
    }, 3500);
  }

  // Shows a banner toast for unlocked achievements
  showAchievementUnlockBanner(ach) {
    const container = document.getElementById("notification-container");
    if (!container) return;

    const banner = document.createElement("div");
    banner.className = "alert-banner";
    banner.innerHTML = `
      <div class="alert-icon-wrap">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" style="width: 18px; height: 18px;">
          <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
        </svg>
      </div>
      <div class="alert-msg-wrap">
        <span class="alert-header">ACHIEVEMENT UNLOCKED!</span>
        <span class="alert-title" style="color: var(--accent-purple);">${ach.title}</span>
        <span class="alert-sub">${ach.description}</span>
      </div>
    `;

    container.appendChild(banner);

    // Close in 4.5 seconds
    setTimeout(() => {
      banner.style.animation = "slide-up 0.4s ease reverse forwards";
      setTimeout(() => banner.remove(), 400);
    }, 4500);
  }

  // Triggers beautiful full-screen level up modal
  triggerLevelUpEffects() {
    const modalContainer = document.getElementById("modal-container");
    if (!modalContainer) return;

    modalContainer.innerHTML = `
      <div class="modal-overlay" style="align-items: center; background: rgba(0,0,0,0.92);">
        <div class="modal-sheet flex-col align-center text-center" style="max-width: 320px; border-radius: var(--radius-lg); border: 1px solid var(--accent-saffron-glow); padding: 30px;">
          <div class="level-up-modal-body">
            <svg class="level-up-crown" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M2 4l3 12h14l3-12-6 7-4-7-4 7-6-7z"/><path d="M5 20h14a2 2 0 0 0 2-2v-2H3v2a2 2 0 0 0 2 2z"/>
            </svg>
            <h2 class="level-up-title">LEVEL UP!</h2>
            <p class="level-up-subtitle">Your voice pitch matches have reached a higher vibration.</p>
            <span class="level-up-stat">LEVEL ${this.state.level}</span>
          </div>
          
          <button class="btn btn-primary btn-lg btn-close-lvl" style="width: 100%; font-family: var(--font-heading);">
            Shabaash! (Continue)
          </button>
        </div>
      </div>
    `;

    modalContainer.classList.remove("hidden");

    // Synthesize double happy level-up bell
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      const ctx = new AudioContextClass();
      const now = ctx.currentTime;
      [523.25, 659.25, 783.99, 1046.50].forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + idx * 0.12);
        gain.gain.setValueAtTime(0.3, now + idx * 0.12);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.6);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.12);
        osc.stop(now + idx * 0.12 + 0.6);
      });
    } catch (e) {}

    const closeBtn = modalContainer.querySelector(".btn-close-lvl");
    closeBtn.addEventListener("click", () => {
      modalContainer.classList.add("hidden");
      modalContainer.innerHTML = "";
      // Re-render
      this.renderCurrentTab();
    });
  }
}

// Instantiate on load
window.addEventListener("DOMContentLoaded", () => {
  window.appInstance = new AppController();
});
