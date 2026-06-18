// Default achievements templates
export const DEFAULT_ACHIEVEMENTS = [
  { id: "first_log", title: "First Steps", description: "Log your very first practice session.", unlocked: false, icon: "music", isGold: false },
  { id: "streak_5", title: "Riyaz Regular", description: "Maintain a 5-day practice streak.", unlocked: false, icon: "flame", isGold: false },
  { id: "streak_10", title: "Riyaz Warrior", description: "Maintain a 10-day practice streak.", unlocked: false, icon: "award", isGold: true },
  { id: "time_500", title: "Time Lord", description: "Accumulate 500 minutes of total practice.", unlocked: false, icon: "clock", isGold: false },
  { id: "early_bird", title: "Early Bird", description: "Practice early in the morning (before 7:30 AM).", unlocked: false, icon: "sunrise", isGold: false },
  { id: "night_owl", title: "Night Owl", description: "Practice late in the evening (after 9:00 PM).", unlocked: false, icon: "moon", isGold: false },
  { id: "raag_explorer", title: "Raag Explorer", description: "Practice 3 or more different Raags.", unlocked: false, icon: "compass", isGold: false },
  { id: "perfectionist", title: "Perfectionist", description: "Complete all 10 daily checklist exercises.", unlocked: false, icon: "star", isGold: true }
];

// Predefined default Indian Classical Raags
export const DEFAULT_RAAGS = [
  {
    id: "yaman",
    name: "Yaman",
    thaat: "Kalyan",
    aroha: "Ni Re Ga Ma' Dha Ni Sa'",
    avaroha: "Sa' Ni Dha Pa Ma' Ga Re Sa",
    pakad: "Ni Re Ga Re Sa, Pa Ma' Dha Pa",
    difficulty: "Beginner",
    status: "Practicing" // To Learn, Practicing, Mastered
  },
  {
    id: "bhupali",
    name: "Bhupali",
    thaat: "Kalyan",
    aroha: "Sa Re Ga Pa Dha Sa'",
    avaroha: "Sa' Dha Pa Ga Re Sa",
    pakad: "Sa R G P D P, G R S",
    difficulty: "Beginner",
    status: "Practicing"
  },
  {
    id: "durga",
    name: "Durga",
    thaat: "Bilawal",
    aroha: "Sa Re Ma Pa Dha Sa'",
    avaroha: "Sa' Dha Pa Ma Re Sa",
    pakad: "Ma Re Pa Dha Ma Re, Sa",
    difficulty: "Intermediate",
    status: "To Learn"
  }
];

// 10 Daily Exercises
export const CHECKLIST_ITEMS = [
  { id: "sa_practice", title: "Sa Kharaj Practice", xp: 15, desc: "Sing the fundamental pitch 'Sa' steadily at lower octave. Focus on voice stability, resonance, and breath control. Spend 3-5 seconds per breath." },
  { id: "humming", title: "Vocal Humming", xp: 10, desc: "Warm up by humming softly with lips closed. Helps release tension in the jaw and neck while resonating head and chest cavities." },
  { id: "vowels", title: "Vowel Alignment (Aakar/Okar)", xp: 10, desc: "Practice sustaining notes on 'Aa', 'Ee', 'Oo', 'Ae' vowels. Ensure uniform volume and avoid throat strain." },
  { id: "alankars", title: "Basic Alankars", xp: 15, desc: "Practice notes permutations in slow and fast tempos: Sa-Re-Ga-Ma, Re-Ga-Ma-Pa, Sa-Re-Sa, Sa-Re-Ga-Re-Sa." },
  { id: "komal_swar", title: "Komal Swar Practice", xp: 15, desc: "Focus specifically on flat notes (Komal Re, Ga, Dha, Ni). Singing flat notes accurately helps build pitch micro-precision." },
  { id: "embellishments", title: "Kan, Murki & Gamak", xp: 20, desc: "Work on advanced vocal ornaments: Grace notes (Kan), fast triplets (Murki), pitch slides (Meend), and heavy oscillation (Gamak)." },
  { id: "scale_id", title: "Pitch Tuning & Scale ID", xp: 15, desc: "Play random drone pitches and try to hit their exact center frequency instantly without sliding up or down." },
  { id: "jumping_notes", title: "Jumping Notes (Swar Sadhana)", xp: 15, desc: "Practice interval skips (e.g. Sa to Ga, Sa to Ma, Sa to Pa, Sa to Dha, Sa to Ni). Crucial for ear training." },
  { id: "modulation", title: "Voice Volume Modulation", xp: 15, desc: "Sing a steady note starting very soft (pianissimo), swell to loud (forte), and fade back to silence. Improves vocal flexibility." },
  { id: "raag_composition", title: "Raag / Bandish practice", xp: 20, desc: "Practice singing classical compositions, bandishes, alaaps, or taans from your currently tracked Raag list." }
];

const LOCAL_STORAGE_KEY = "riyaz_master_v2_data";

// Helper to get formatted string date YYYY-MM-DD
export function getTodayDateString() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Generates rich sample logs for the past 30 days to populate charts
function generateSampleData() {
  const logs = [];
  const today = new Date();
  let streak = 0;
  let lastActiveDate = null;
  
  // We'll simulate 30 days of activity with ~75% practice completion rate
  for (let i = 30; i >= 1; i--) {
    const practiceDate = new Date();
    practiceDate.setDate(today.getDate() - i);
    
    // Skip about 7 days at random to make streaks look realistic
    const skipPracticing = [3, 4, 11, 12, 19, 25].includes(i);
    if (skipPracticing) {
      continue;
    }

    const dateStr = practiceDate.toISOString().split('T')[0];
    const hour = 6 + Math.floor(Math.random() * 16); // 6 AM to 9 PM
    const min = Math.floor(Math.random() * 60);
    const timeStr = `${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
    
    // Decide on duration: 15 - 45 mins
    const duration = 15 + Math.floor(Math.random() * 31);
    const scale = ["C#", "D", "G", "A"][Math.floor(Math.random() * 4)];
    const bpm = 80 + Math.floor(Math.random() * 50);
    const raagChoice = ["Yaman", "Bhupali", "None"][Math.floor(Math.random() * 3)];
    
    const notesPool = [
      "Worked extensively on Mandra Saptak (lower octave) Sa and Komal Re stability.",
      "Humming warm-up felt smooth. Completed 4 sets of basic Alankars.",
      "Practiced Yaman bandish 'Eri Aali Piya Bina' in Teental. Focused on Teevra Ma pitch accuracy.",
      "Vowel exercises are getting better. Voice felt relaxed and free of tension.",
      "Practiced pitch skips (Sa-Pa, Sa-Dha) at 100 BPM. Need to work on transition speed.",
      "Did Kharaj practice for 15 mins. Felt resonance in chest chest registers.",
      "Riyaz under the Tanpura drone. Mastered the komal swars of Bhairav.",
      "Voice modulation exercises completed. Felt steady during crescendo spikes."
    ];
    const notes = notesPool[Math.floor(Math.random() * notesPool.length)];

    logs.push({
      id: `sample_${i}`,
      date: dateStr,
      time: timeStr,
      duration,
      scale,
      bpm,
      raag: raagChoice,
      notes
    });
  }

  // Calculate streak from generated history
  // Sort logs by date ascending
  logs.sort((a, b) => new Date(a.date) - new Date(b.date));
  
  // Basic streak counter on sample logs
  let currentStreak = 0;
  let longestStreak = 0;
  let prevDate = null;

  logs.forEach(log => {
    const curDate = new Date(log.date);
    if (!prevDate) {
      currentStreak = 1;
    } else {
      const diffTime = Math.abs(curDate - prevDate);
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays <= 1) {
        currentStreak++;
      } else {
        currentStreak = 1;
      }
    }
    if (currentStreak > longestStreak) {
      longestStreak = currentStreak;
    }
    prevDate = curDate;
  });

  // Calculate XP based on logs
  // 1 minute of practice = 2 XP
  const totalDuration = logs.reduce((sum, item) => sum + item.duration, 0);
  let xp = totalDuration * 2;
  
  // Calculate Level (100 XP per level)
  let level = 1;
  while (xp >= level * 100) {
    xp -= level * 100;
    level++;
  }

  // Set up achievements unlock status based on mock data
  const achievements = JSON.parse(JSON.stringify(DEFAULT_ACHIEVEMENTS));
  achievements.forEach(ach => {
    if (ach.id === "first_log" && logs.length > 0) {
      ach.unlocked = true;
      ach.unlockedAt = logs[0].date;
    }
    if (ach.id === "streak_5" && longestStreak >= 5) {
      ach.unlocked = true;
      ach.unlockedAt = logs[Math.min(10, logs.length - 1)].date;
    }
    if (ach.id === "time_500" && totalDuration >= 500) {
      ach.unlocked = true;
      ach.unlockedAt = logs[logs.length - 2].date;
    }
    if (ach.id === "raag_explorer") {
      ach.unlocked = true;
      ach.unlockedAt = logs[5].date;
    }
  });

  // Checklist status for today (uncompleted default)
  const checklist = {};
  CHECKLIST_ITEMS.forEach(item => {
    checklist[item.id] = {
      completed: false,
      lastCompletedDate: null,
      practiceCount: 5 + Math.floor(Math.random() * 10)
    };
  });

  return {
    xp,
    level,
    streak: 5, // Simulating a current active streak of 5 days
    longestStreak: Math.max(longestStreak, 8),
    lastPracticeDate: logs[logs.length - 1].date,
    checklist,
    logs,
    customRaags: [],
    achievements,
    theme: "dark",
    currentScale: "C#",
    droneTuning: "Pa"
  };
}

// Load Application State
export function loadState() {
  const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
  if (!raw) {
    // Initialize with rich sample data on first launch
    const sampleState = generateSampleData();
    saveState(sampleState);
    return sampleState;
  }
  
  try {
    const state = JSON.parse(raw);
    
    // Check if new day has arrived to reset today's checklist
    const today = getTodayDateString();
    let hasChecklistReset = false;
    
    Object.keys(state.checklist).forEach(key => {
      // If last completed was not today, reset completed flag for fresh daily check
      if (state.checklist[key].completed && state.checklist[key].lastCompletedDate !== today) {
        state.checklist[key].completed = false;
        hasChecklistReset = true;
      }
    });

    if (hasChecklistReset) {
      saveState(state);
    }
    
    return state;
  } catch (e) {
    console.error("Failed to parse storage, resetting", e);
    const sampleState = generateSampleData();
    saveState(sampleState);
    return sampleState;
  }
}

// Save Application State
export function saveState(state) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state));
}

// Add XP points and handle levels
export function addXP(state, amount) {
  let newXP = state.xp + amount;
  let currentLevel = state.level;
  let leveledUp = false;

  // Level formula: XP required for level N to N+1 is N * 100
  while (newXP >= currentLevel * 100) {
    newXP -= currentLevel * 100;
    currentLevel++;
    leveledUp = true;
  }

  state.xp = newXP;
  state.level = currentLevel;
  
  return leveledUp; // Returns true if user leveled up
}

// Track streak logic
export function updateStreak(state) {
  const todayStr = getTodayDateString();
  const lastDateStr = state.lastPracticeDate;

  if (!lastDateStr) {
    state.streak = 1;
    state.longestStreak = Math.max(state.longestStreak, 1);
  } else {
    const today = new Date(todayStr);
    const lastPractice = new Date(lastDateStr);
    const diffTime = Math.abs(today - lastPractice);
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      // Already practiced today, streak stays same
    } else if (diffDays === 1) {
      // Practiced yesterday, streak incremented
      state.streak += 1;
      if (state.streak > state.longestStreak) {
        state.longestStreak = state.streak;
      }
    } else {
      // Missed a day or more, streak resets to 1
      state.streak = 1;
    }
  }

  state.lastPracticeDate = todayStr;
}

// Checks achievements and returns any newly unlocked ones
export function checkAchievements(state) {
  const newlyUnlocked = [];
  const todayStr = getTodayDateString();
  const totalMinutes = state.logs.reduce((sum, l) => sum + l.duration, 0);

  state.achievements.forEach(ach => {
    if (ach.unlocked) return; // Already unlocked

    let shouldUnlock = false;

    switch (ach.id) {
      case "first_log":
        shouldUnlock = state.logs.length >= 1;
        break;
      case "streak_5":
        shouldUnlock = state.streak >= 5;
        break;
      case "streak_10":
        shouldUnlock = state.streak >= 10;
        break;
      case "time_500":
        shouldUnlock = totalMinutes >= 500;
        break;
      case "early_bird":
        // Check if any log time is before 7:30 AM
        shouldUnlock = state.logs.some(log => {
          if (!log.time) return false;
          const [hour, min] = log.time.split(":").map(Number);
          return hour < 7 || (hour === 7 && min <= 30);
        });
        break;
      case "night_owl":
        // Check if any log time is after 9:00 PM (21:00)
        shouldUnlock = state.logs.some(log => {
          if (!log.time) return false;
          const [hour] = log.time.split(":").map(Number);
          return hour >= 21;
        });
        break;
      case "raag_explorer":
        // Count unique practiced raags (excluding 'None' or empty)
        const uniqueRaags = new Set(
          state.logs
            .map(log => log.raag)
            .filter(r => r && r !== "None")
        );
        shouldUnlock = uniqueRaags.size >= 3;
        break;
      case "perfectionist":
        // Check if all 10 checklist exercises are completed today
        const totalCompletedToday = Object.values(state.checklist).filter(
          item => item.completed
        ).length;
        shouldUnlock = totalCompletedToday >= 10;
        break;
    }

    if (shouldUnlock) {
      ach.unlocked = true;
      ach.unlockedAt = todayStr;
      newlyUnlocked.push(ach);
    }
  });

  return newlyUnlocked;
}
