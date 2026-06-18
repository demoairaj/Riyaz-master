export function renderAchievements(state, appCallbacks) {
  const container = document.createElement('div');
  container.className = 'tab-content';

  // Calculate statistics for progress bars
  const totalMinutes = state.logs.reduce((sum, l) => sum + l.duration, 0);
  const totalLogs = state.logs.length;
  
  const uniqueRaags = new Set(
    state.logs
      .map(log => log.raag)
      .filter(r => r && r !== "None")
  );

  // Map achievement IDs to custom SVG Icons
  const SVG_ICONS = {
    music: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>
      </svg>
    `,
    flame: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>
      </svg>
    `,
    award: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>
      </svg>
    `,
    clock: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>
      </svg>
    `,
    sunrise: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41M2 12h2M12 18a6 6 0 1 0 0-12v12z"/>
      </svg>
    `,
    moon: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>
      </svg>
    `,
    compass: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>
      </svg>
    `,
    star: `
      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
        <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
      </svg>
    `
  };

  // Helper to calculate progress values
  function getProgressDetails(id) {
    switch (id) {
      case "first_log":
        return { val: totalLogs, max: 1, text: `${Math.min(totalLogs, 1)}/1 logs` };
      case "streak_5":
        return { val: state.streak, max: 5, text: `${Math.min(state.streak, 5)}/5 days` };
      case "streak_10":
        return { val: state.streak, max: 10, text: `${Math.min(state.streak, 10)}/10 days` };
      case "time_500":
        return { val: totalMinutes, max: 500, text: `${Math.min(totalMinutes, 500)}/500 mins` };
      case "raag_explorer":
        return { val: uniqueRaags.size, max: 3, text: `${Math.min(uniqueRaags.size, 3)}/3 raags` };
      default:
        return null;
    }
  }

  const unlockedCount = state.achievements.filter(a => a.unlocked).length;
  const totalAchievements = state.achievements.length;
  const percentComplete = Math.round((unlockedCount / totalAchievements) * 100);

  function buildHtml() {
    return `
      <div class="flex-col" style="gap: 16px;">
        <div class="flex-col" style="gap: 4px;">
          <h2 style="font-family: var(--font-heading); font-size: 1.4rem; font-weight: 800;">Achievements</h2>
          <p style="font-size: 0.8rem; color: var(--text-secondary); line-height: 1.4;">
            Unlock badges as you practice consistently and master classical swars.
          </p>
        </div>

        <!-- Trophy Room completion header -->
        <div class="card flex-col" style="gap: 12px; background: linear-gradient(135deg, hsla(270, 80%, 64%, 0.08), hsla(30, 95%, 52%, 0.05)); border-color: var(--accent-purple-glow);">
          <div class="flex-row justify-between align-center">
            <span class="stat-box-title" style="font-size: 0.68rem; color: var(--accent-purple);">Badge Cabinet</span>
            <span style="font-size: 0.82rem; font-weight: 700;">${unlockedCount} / ${totalAchievements} Unlocked</span>
          </div>
          <div class="progress-bar-container">
            <div class="progress-bar-fill" style="width: ${percentComplete}%; background: linear-gradient(90deg, var(--accent-purple), var(--accent-saffron));"></div>
          </div>
        </div>

        <!-- Achievements List -->
        <div class="achievement-grid">
          ${state.achievements.map(ach => {
            const isUnlocked = ach.unlocked;
            const iconSvg = SVG_ICONS[ach.icon] || SVG_ICONS.music;
            const progress = getProgressDetails(ach.id);
            const isGold = ach.isGold;
            
            let progressBarHtml = '';
            if (!isUnlocked && progress) {
              const progPercent = Math.min(Math.round((progress.val / progress.max) * 100), 100);
              progressBarHtml = `
                <div class="flex-col" style="gap: 4px; margin-top: 6px; width: 150px;">
                  <div class="progress-bar-container" style="height: 4px;">
                    <div class="progress-bar-fill" style="width: ${progPercent}%; background-color: var(--text-muted);"></div>
                  </div>
                  <span style="font-size: 0.6rem; color: var(--text-muted); font-weight: 600;">${progress.text}</span>
                </div>
              `;
            }

            return `
              <div class="achievement-card ${isUnlocked ? 'unlocked' : 'locked'} ${isGold ? 'gold-badge' : ''}">
                <div class="achievement-badge-icon">
                  ${iconSvg}
                </div>
                
                <div class="achievement-info flex-col">
                  <span class="achievement-title">${ach.title}</span>
                  <p class="achievement-desc">${ach.description}</p>
                  
                  ${isUnlocked && ach.unlockedAt ? `
                    <span class="achievement-date">Unlocked ${ach.unlockedAt}</span>
                  ` : ''}

                  ${progressBarHtml}
                </div>
              </div>
            `;
          }).join('')}
        </div>
      </div>
    `;
  }

  container.innerHTML = buildHtml();
  return container;
}
