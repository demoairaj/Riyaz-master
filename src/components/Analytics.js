export function renderAnalytics(state, appCallbacks) {
  const container = document.createElement('div');
  container.className = 'tab-content';

  // --- 1. Compute Analytics Summaries ---
  const totalLogsCount = state.logs.length;
  const totalMinutes = state.logs.reduce((sum, l) => sum + l.duration, 0);
  const avgSession = totalLogsCount > 0 ? Math.round(totalMinutes / totalLogsCount) : 0;

  // Scale frequency calculation
  const scaleCounts = {};
  state.logs.forEach(log => {
    if (log.scale) {
      scaleCounts[log.scale] = (scaleCounts[log.scale] || 0) + 1;
    }
  });
  let mostUsedScale = "None";
  let maxScaleCount = 0;
  Object.entries(scaleCounts).forEach(([scale, count]) => {
    if (count > maxScaleCount) {
      maxScaleCount = count;
      mostUsedScale = scale;
    }
  });

  // Raag frequency calculation
  const raagCounts = {};
  state.logs.forEach(log => {
    if (log.raag && log.raag !== "None") {
      raagCounts[log.raag] = (raagCounts[log.raag] || 0) + log.duration; // weight by practice time
    }
  });
  let mostPracticedRaag = "None";
  let maxRaagDuration = 0;
  Object.entries(raagCounts).forEach(([raag, dur]) => {
    if (dur > maxRaagDuration) {
      maxRaagDuration = dur;
      mostPracticedRaag = raag;
    }
  });

  // --- 2. Calculate Last 7 Days (Weekly Bar Chart) ---
  const weeklyData = [];
  const today = new Date();
  const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const label = dayNames[d.getDay()];
    
    // Sum practice minutes for this date
    const mins = state.logs
      .filter(log => log.date === dateStr)
      .reduce((sum, log) => sum + log.duration, 0);
      
    weeklyData.push({ label, mins, dateStr });
  }

  // --- 3. Calculate Last 30 Days (Monthly Line Chart) ---
  const monthlyData = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    
    const mins = state.logs
      .filter(log => log.date === dateStr)
      .reduce((sum, log) => sum + log.duration, 0);
      
    monthlyData.push({ dayNum: d.getDate(), mins, dateStr });
  }

  // --- 4. Draw SVG Weekly Bar Chart ---
  const maxWeeklyMins = Math.max(...weeklyData.map(d => d.mins), 30); // scale height to max, min 30 mins
  const wChartWidth = 320;
  const wChartHeight = 120;
  const wLeftPadding = 25;
  const wRightPadding = 10;
  const wTopPadding = 10;
  const wBottomPadding = 20;
  
  const barWidth = 22;
  const barGap = 15;

  let weeklyBarsSvg = '';
  // Horizontal grid lines
  const gridLines = [0.25, 0.5, 0.75, 1.0];
  gridLines.forEach(ratio => {
    const yVal = wTopPadding + (1 - ratio) * (wChartHeight - wTopPadding - wBottomPadding);
    const labelMins = Math.round(ratio * maxWeeklyMins);
    weeklyBarsSvg += `
      <line x1="${wLeftPadding}" y1="${yVal}" x2="${wChartWidth - wRightPadding}" y2="${yVal}" class="chart-grid-line" />
      <text x="${wLeftPadding - 5}" y="${yVal + 3}" text-anchor="end" class="chart-axis-label">${labelMins}m</text>
    `;
  });

  weeklyData.forEach((data, index) => {
    const xVal = wLeftPadding + index * (barWidth + barGap) + 10;
    const innerHeight = wChartHeight - wTopPadding - wBottomPadding;
    const barHeight = (data.mins / maxWeeklyMins) * innerHeight;
    const yVal = wTopPadding + innerHeight - barHeight;

    weeklyBarsSvg += `
      <!-- Bar Background (Soft track) -->
      <rect x="${xVal}" y="${wTopPadding}" width="${barWidth}" height="${innerHeight}" rx="4" fill="var(--bg-secondary)" opacity="0.4" />
      <!-- Colored Bar -->
      <rect x="${xVal}" y="${yVal}" width="${barWidth}" height="${barHeight}" rx="4" 
            fill="${data.mins > 0 ? 'var(--accent-saffron)' : 'transparent'}" 
            class="chart-bar-hover"
            style="transition: y 0.5s ease, height 0.5s ease;">
        <title>${data.mins} mins on ${data.dateStr}</title>
      </rect>
      <!-- Label -->
      <text x="${xVal + barWidth/2}" y="${wChartHeight - 5}" text-anchor="middle" class="chart-axis-label">${data.label}</text>
    `;
  });

  // --- 5. Draw SVG Monthly Line Chart ---
  const maxMonthlyMins = Math.max(...monthlyData.map(d => d.mins), 30);
  const mChartWidth = 320;
  const mChartHeight = 120;
  const mLeftPadding = 25;
  const mRightPadding = 10;
  const mTopPadding = 10;
  const mBottomPadding = 20;

  const mInnerWidth = mChartWidth - mLeftPadding - mRightPadding;
  const mInnerHeight = mChartHeight - mTopPadding - mBottomPadding;

  // Generate points for the path
  const points = monthlyData.map((data, index) => {
    const xVal = mLeftPadding + (index / 29) * mInnerWidth;
    const yVal = mTopPadding + mInnerHeight - (data.mins / maxMonthlyMins) * mInnerHeight;
    return { x: xVal, y: yVal, mins: data.mins, day: data.dayNum };
  });

  // Build SVG path string
  let linePathStr = '';
  let areaPathStr = '';
  
  if (points.length > 0) {
    linePathStr = `M ${points[0].x} ${points[0].y}`;
    areaPathStr = `M ${points[0].x} ${mTopPadding + mInnerHeight} L ${points[0].x} ${points[0].y}`;
    
    for (let i = 1; i < points.length; i++) {
      linePathStr += ` L ${points[i].x} ${points[i].y}`;
      areaPathStr += ` L ${points[i].x} ${points[i].y}`;
    }
    
    areaPathStr += ` L ${points[points.length - 1].x} ${mTopPadding + mInnerHeight} Z`;
  }

  let monthlyLinesSvg = '';
  // Horizontal grid lines
  gridLines.forEach(ratio => {
    const yVal = mTopPadding + (1 - ratio) * mInnerHeight;
    const labelMins = Math.round(ratio * maxMonthlyMins);
    monthlyLinesSvg += `
      <line x1="${mLeftPadding}" y1="${yVal}" x2="${mChartWidth - mRightPadding}" y2="${yVal}" class="chart-grid-line" />
      <text x="${mLeftPadding - 5}" y="${yVal + 3}" text-anchor="end" class="chart-axis-label">${labelMins}m</text>
    `;
  });

  monthlyLinesSvg += `
    <defs>
      <linearGradient id="area-grad" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="var(--accent-purple)" stop-opacity="0.35"/>
        <stop offset="100%" stop-color="var(--accent-purple)" stop-opacity="0.0"/>
      </linearGradient>
    </defs>
    <!-- Area under line -->
    <path d="${areaPathStr}" fill="url(#area-grad)" />
    <!-- Outer line -->
    <path d="${linePathStr}" fill="none" stroke="var(--accent-purple)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" />
    
    <!-- Draw small circles at milestones where practice was substantial -->
    ${points.filter(p => p.mins > 20).map(p => `
      <circle cx="${p.x}" cy="${p.y}" r="3" fill="var(--bg-primary)" stroke="var(--accent-purple)" stroke-width="1.5">
        <title>${p.mins}m on Day ${p.day}</title>
      </circle>
    `).join('')}
    
    <!-- Start & End Date Labels -->
    <text x="${mLeftPadding}" y="${mChartHeight - 5}" text-anchor="start" class="chart-axis-label">30 days ago</text>
    <text x="${mChartWidth - mRightPadding}" y="${mChartHeight - 5}" text-anchor="end" class="chart-axis-label">Today</text>
  `;

  // --- 6. Draw Heatmap Calendar Grid (Current Month) ---
  const currentMonthDate = new Date();
  const currentYear = currentMonthDate.getFullYear();
  const currentMonth = currentMonthDate.getMonth(); // 0-indexed
  
  // Date logic
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const calendarTitle = `${monthNames[currentMonth]} ${currentYear}`;
  
  // 1st of this month
  const firstDay = new Date(currentYear, currentMonth, 1);
  const startDayIdx = firstDay.getDay(); // 0: Sun, 1: Mon, etc.
  
  // Days count in this month
  const totalDays = new Date(currentYear, currentMonth + 1, 0).getDate();
  
  const weekdayHeaders = ["S", "M", "T", "W", "T", "F", "S"];
  let calendarCellsHtml = weekdayHeaders.map(h => `<div class="calendar-day-header">${h}</div>`).join('');
  
  // Empty offset cells for start of month
  for (let i = 0; i < startDayIdx; i++) {
    calendarCellsHtml += `<div class="calendar-day-cell-empty"></div>`;
  }
  
  const todayStr = new Date().toISOString().split('T')[0];

  // Fill in active day cells
  for (let day = 1; day <= totalDays; day++) {
    const cellDateStr = `${currentYear}-${String(currentMonth + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    
    // Calculate total minutes practiced on this specific calendar date
    const minsPracticed = state.logs
      .filter(log => log.date === cellDateStr)
      .reduce((sum, log) => sum + log.duration, 0);

    let levelClass = '';
    if (minsPracticed > 0 && minsPracticed <= 15) levelClass = 'practiced-1';
    else if (minsPracticed > 15 && minsPracticed <= 30) levelClass = 'practiced-2';
    else if (minsPracticed > 30 && minsPracticed <= 45) levelClass = 'practiced-3';
    else if (minsPracticed > 45) levelClass = 'practiced-max';

    const isToday = cellDateStr === todayStr ? 'today' : '';

    calendarCellsHtml += `
      <div class="calendar-day-cell ${levelClass} ${isToday}" title="${minsPracticed} minutes practiced on ${cellDateStr}">
        ${day}
      </div>
    `;
  }

  // Draw Dashboard UI HTML
  container.innerHTML = `
    <div class="flex-col" style="gap: 16px;">
      <div class="flex-col" style="gap: 4px;">
        <h2 style="font-family: var(--font-heading); font-size: 1.4rem; font-weight: 800;">Vocal Analytics</h2>
        <p style="font-size: 0.8rem; color: var(--text-secondary); line-height: 1.4;">
          Detailed tracking of your singing consistency, pitch trends, and repertory statistics.
        </p>
      </div>

      <!-- Quick Metrics Overview -->
      <div class="analytics-metric-grid">
        <div class="analytics-metric-box">
          <span class="analytics-metric-val" style="color: var(--accent-saffron);">${totalMinutes}m</span>
          <span class="analytics-metric-label">Total Riyaz</span>
        </div>
        <div class="analytics-metric-box">
          <span class="analytics-metric-val" style="color: var(--accent-purple);">${avgSession}m</span>
          <span class="analytics-metric-label">Avg Session</span>
        </div>
        <div class="analytics-metric-box">
          <span class="analytics-metric-val" style="color: var(--accent-cyan);">${totalLogsCount}</span>
          <span class="analytics-metric-label">Sessions</span>
        </div>
      </div>

      <!-- Weekly Trend Card -->
      <div class="card flex-col" style="gap: 10px;">
        <h3 style="font-family: var(--font-heading); font-size: 0.95rem; font-weight: 700; color: var(--text-primary);">
          Weekly Practice Minutes
        </h3>
        <div class="chart-container">
          <svg class="chart-svg" viewBox="0 0 320 120">
            ${weeklyBarsSvg}
          </svg>
        </div>
      </div>

      <!-- Monthly Trend Card -->
      <div class="card flex-col" style="gap: 10px;">
        <h3 style="font-family: var(--font-heading); font-size: 0.95rem; font-weight: 700; color: var(--text-primary);">
          30-Day Activity Curve
        </h3>
        <div class="chart-container">
          <svg class="chart-svg" viewBox="0 0 320 120">
            ${monthlyLinesSvg}
          </svg>
        </div>
      </div>

      <!-- Calendar Heatmap Grid Card -->
      <div class="card flex-col" style="gap: 12px;">
        <div class="flex-row justify-between align-center">
          <h3 style="font-family: var(--font-heading); font-size: 0.95rem; font-weight: 700; color: var(--text-primary);">
            Consistency Calendar
          </h3>
          <span style="font-size: 0.72rem; font-weight: 700; color: var(--accent-saffron);">${calendarTitle}</span>
        </div>
        
        <div class="calendar-heatmap-grid">
          ${calendarCellsHtml}
        </div>
        
        <!-- Legend -->
        <div class="flex-row align-center gap-sm" style="margin-top: 6px; font-size: 0.62rem; justify-content: center; color: var(--text-muted);">
          <span>Less</span>
          <div style="width: 10px; height: 10px; background: var(--bg-secondary); border-radius: 2px;"></div>
          <div style="width: 10px; height: 10px; background: hsla(30, 95%, 52%, 0.25); border-radius: 2px;"></div>
          <div style="width: 10px; height: 10px; background: hsla(30, 95%, 52%, 0.5); border-radius: 2px;"></div>
          <div style="width: 10px; height: 10px; background: hsla(30, 95%, 52%, 0.75); border-radius: 2px;"></div>
          <div style="width: 10px; height: 10px; background: var(--accent-saffron); border-radius: 2px;"></div>
          <span>More</span>
        </div>
      </div>

      <!-- Core Insights summary -->
      <h3 class="section-title">
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="16" x2="12" y2="12"/><line x1="12" y1="8" x2="12.01" y2="8"/>
        </svg>
        Practice Insights
      </h3>
      <div class="card flex-col" style="gap: 12px; padding: 18px;">
        <div class="flex-row justify-between align-center" style="border-bottom: 1px solid var(--border-color); padding-bottom: 8px;">
          <span style="font-size: 0.78rem; color: var(--text-secondary); font-weight: 500;">Most Practiced Raag</span>
          <span style="font-family: var(--font-heading); font-weight: 700; color: var(--accent-saffron); font-size: 0.95rem;">
            ${mostPracticedRaag}
          </span>
        </div>
        <div class="flex-row justify-between align-center">
          <span style="font-size: 0.78rem; color: var(--text-secondary); font-weight: 500;">Preferred Pitch Scale</span>
          <span style="font-family: var(--font-heading); font-weight: 700; color: var(--accent-purple); font-size: 0.95rem;">
            Scale ${mostUsedScale}
          </span>
        </div>
      </div>
    </div>
  `;

  return container;
}
