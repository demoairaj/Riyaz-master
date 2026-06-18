import { getDailyQuote, getRandomQuote } from '../utils/motivation.js';

export function renderDashboard(state, appCallbacks) {
  const container = document.createElement('div');
  container.className = 'tab-content';

  // 1. Calculate Today's Progress
  const totalChecklist = Object.keys(state.checklist).length;
  const completedChecklist = Object.values(state.checklist).filter(item => item.completed).length;
  const progressPercent = totalChecklist > 0 ? Math.round((completedChecklist / totalChecklist) * 100) : 0;
  
  // Calculate SVG stroke offset for today's circle progress
  // Circumference of a circle with r=50 is 2 * pi * 50 = 314.16
  const radius = 50;
  const circumference = 2 * Math.PI * radius;
  const strokeOffset = circumference - (progressPercent / 100) * circumference;

  // 2. Fetch Motivation Quote
  let quote = getDailyQuote();

  // 3. Calculate total hours and practice stats
  const totalMinutes = state.logs.reduce((sum, log) => sum + log.duration, 0);
  const totalHours = (totalMinutes / 60).toFixed(1);
  const xpNeeded = state.level * 100;
  const xpPercent = Math.min(Math.round((state.xp / xpNeeded) * 100), 100);

  // 4. Build Recent Logs HTML
  const recentLogs = [...state.logs]
    .sort((a, b) => new Date(b.date + 'T' + (b.time || '00:00')) - new Date(a.date + 'T' + (a.time || '00:00')))
    .slice(0, 3);

  let logsHtml = '';
  if (recentLogs.length === 0) {
    logsHtml = `<p class="exercise-desc" style="text-align: center; margin-top: 10px;">No practice sessions logged yet. Let's start today!</p>`;
  } else {
    logsHtml = `
      <div class="log-history-list">
        ${recentLogs.map(log => `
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

  // Draw Dashboard UI
  container.innerHTML = `
    <!-- Top Greeting card -->
    <div class="card flex-row align-center justify-between" style="padding: 20px; gap: 16px;">
      <div class="flex-col" style="gap: 4px; flex: 1;">
        <h2 style="font-family: var(--font-heading); font-size: 1.4rem; font-weight: 800;">Namaste, Singer!</h2>
        <p style="font-size: 0.8rem; color: var(--text-secondary); line-height: 1.4;">Welcome back to your voice alignment room. Let's raise your pitch accuracy today.</p>
      </div>
      
      <!-- Circle Progress -->
      <div class="circle-progress-container">
        <svg class="circle-progress-svg" viewBox="0 0 120 120">
          <circle class="circle-bg" cx="60" cy="60" r="${radius}"></circle>
          <circle class="circle-fill" cx="60" cy="60" r="${radius}"
                  stroke-dasharray="${circumference}" 
                  stroke-dashoffset="${strokeOffset}"></circle>
        </svg>
        <div class="circle-text">
          <span class="circle-percentage">${progressPercent}%</span>
          <span class="circle-label">Completed</span>
        </div>
      </div>
    </div>

    <!-- Streak Status -->
    <div class="card streak-card">
      <div class="fire-container">
        <svg class="fire-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
        </svg>
      </div>
      <div class="streak-info-text">
        <span class="streak-number">${state.streak} Days</span>
        <span class="streak-title">Current Daily Streak</span>
        <span class="streak-sub">Longest Streak: <strong>${state.longestStreak} days</strong></span>
      </div>
    </div>

    <!-- Level Info Card -->
    <div class="card flex-col" style="gap: 12px;">
      <div class="flex-row justify-between align-center">
        <div class="flex-col" style="gap: 2px;">
          <span class="stat-box-title" style="font-size: 0.65rem;">Vocalist Level</span>
          <h3 style="font-family: var(--font-heading); font-size: 1.15rem; font-weight: 700; color: var(--accent-purple);">Level ${state.level}</h3>
        </div>
        <div class="flex-col" style="align-items: flex-end; gap: 2px;">
          <span class="stat-box-title" style="font-size: 0.65rem;">Practice XP</span>
          <span style="font-size: 0.85rem; font-weight: 600;">${state.xp} / ${xpNeeded} XP</span>
        </div>
      </div>
      
      <!-- XP Progress -->
      <div class="progress-bar-container">
        <div class="progress-bar-fill" style="width: ${xpPercent}%; background: linear-gradient(90deg, var(--accent-purple), var(--accent-saffron));"></div>
      </div>
    </div>

    <!-- Stats summary grid -->
    <div class="stats-mini-grid">
      <div class="stat-box">
        <span class="stat-box-title">Total Practice</span>
        <span class="stat-box-val" style="color: var(--accent-saffron);">${totalHours} <span style="font-size: 0.75rem; font-weight: 500; color: var(--text-secondary);">Hours</span></span>
      </div>
      <div class="stat-box">
        <span class="stat-box-title">Today's Checkins</span>
        <span class="stat-box-val" style="color: var(--accent-purple);">${completedChecklist} / ${totalChecklist}</span>
      </div>
    </div>

    <!-- Quick Practice Mode -->
    <h3 class="section-title">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>
      Quick Riyaz Modes
    </h3>
    <div class="card flex-col" style="gap: 12px;">
      <p style="font-size: 0.75rem; color: var(--text-secondary); line-height: 1.4;">Short on time? Pick a timed session. The Tanpura drone will sound, helping you align pitch until the bell ring.</p>
      <div class="quick-practice-container">
        <button class="btn-quick" data-time="5">
          <span class="btn-quick-time">5 Min</span>
          <span class="btn-quick-desc">Warm-up hum</span>
        </button>
        <button class="btn-quick" data-time="10">
          <span class="btn-quick-time">10 Min</span>
          <span class="btn-quick-desc">Swar sadhana</span>
        </button>
        <button class="btn-quick" data-time="15">
          <span class="btn-quick-time">15 Min</span>
          <span class="btn-quick-desc">Alankar Permute</span>
        </button>
      </div>
    </div>

    <!-- Motivation Card -->
    <div class="card motivation-card flex-col" style="gap: 6px;">
      <div class="flex-row justify-between align-center">
        <span class="stat-box-title" style="font-size: 0.65rem; color: var(--accent-saffron);">Vocal Inspiration</span>
        <button id="refresh-quote-btn" class="icon-button btn-sm" style="width: 24px; height: 24px; border: none; background: none; color: var(--text-muted);" aria-label="Refresh Quote">
          <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="width: 14px; height: 14px;"><path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M16 3h5v5"/><path d="M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 21H3v-5"/></svg>
        </button>
      </div>
      <p class="quote-text" id="dashboard-quote-text">"${quote.text}"</p>
      <span class="quote-author" id="dashboard-quote-author">— ${quote.author}</span>
    </div>

    <!-- Recent Logs -->
    <h3 class="section-title">
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>
      </svg>
      Recent Sessions
    </h3>
    ${logsHtml}
  `;

  // Attach Event Listeners
  
  // Quick timer buttons
  container.querySelectorAll('.btn-quick').forEach(button => {
    button.addEventListener('click', (e) => {
      const targetTime = parseInt(e.currentTarget.getAttribute('data-time'));
      if (appCallbacks.startQuickPractice) {
        appCallbacks.startQuickPractice(targetTime);
      }
    });
  });

  // Quote refresh button
  const quoteBtn = container.querySelector('#refresh-quote-btn');
  const quoteText = container.querySelector('#dashboard-quote-text');
  const quoteAuthor = container.querySelector('#dashboard-quote-author');
  
  if (quoteBtn && quoteText && quoteAuthor) {
    quoteBtn.addEventListener('click', () => {
      // Add a rotation spin animation class temporarily
      const svg = quoteBtn.querySelector('svg');
      svg.style.transition = 'transform 0.5s ease';
      svg.style.transform = 'rotate(360deg)';
      
      const newQuote = getRandomQuote();
      quoteText.textContent = `"${newQuote.text}"`;
      quoteAuthor.textContent = `— ${newQuote.author}`;
      
      setTimeout(() => {
        svg.style.transition = 'none';
        svg.style.transform = 'rotate(0deg)';
      }, 500);
    });
  }

  return container;
}
