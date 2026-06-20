// Aura Client Application

/**
 * Escapes HTML characters in a string to prevent XSS.
 * @param {string} str The string to escape.
 * @returns {string} The escaped string.
 */
function escapeHTML(str) {
  if (!str) return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const AppState = {
  studentName: localStorage.getItem('aura_student_name') || 'Aspirant',
  targetExam: localStorage.getItem('aura_target_exam') || 'JEE / NEET Prep',
  isPremium: true, // Activated based on user subscription
  logs: JSON.parse(localStorage.getItem('aura_mood_logs')) || [],
  chatHistory: [],
  subjectStress: JSON.parse(localStorage.getItem('aura_subject_stress')) || {},
  timetablePrefs: JSON.parse(localStorage.getItem('aura_timetable_prefs')) || {
    sleepStart: '22:00',
    sleepEnd: '06:00',
    busySlots: [
      { start: '08:00', end: '14:00', label: 'Coaching Classes' }
    ],
    lunchTime: '13:00',
    dinnerTime: '20:00'
  }
};

// Migration for old single busy config schema to array of busy slots
if (AppState.timetablePrefs && !Array.isArray(AppState.timetablePrefs.busySlots)) {
  AppState.timetablePrefs.busySlots = [
    {
      start: AppState.timetablePrefs.busyStart || '08:00',
      end: AppState.timetablePrefs.busyEnd || '14:00',
      label: AppState.timetablePrefs.busyActivity || 'Coaching Classes'
    }
  ];
  // clean up deprecated fields
  delete AppState.timetablePrefs.busyStart;
  delete AppState.timetablePrefs.busyEnd;
  delete AppState.timetablePrefs.busyActivity;
  
  localStorage.setItem('aura_timetable_prefs', JSON.stringify(AppState.timetablePrefs));
}

// Exam subject mappings
const EXAM_SUBJECTS = {
  'JEE': ['Physics', 'Chemistry', 'Mathematics'],
  'NEET': ['Physics', 'Chemistry', 'Biology'],
  'UPSC': ['General Studies', 'CSAT', 'Optional Subject'],
  'Board Exams': ['Mathematics', 'Science', 'English', 'Social Science'],
  'CAT / GATE': ['Quantitative Aptitude', 'Verbal Ability', 'Logical Reasoning', 'Technical Core'],
  'General Study': ['Core Study', 'Revision', 'Problem Solving', 'General Reading']
};


// Journal prompts list
const JOURNAL_PROMPTS = [
  "What chapter or topic felt hardest today, and how did you handle it?",
  "Describe how you felt during your study session today. Was your mind wandering?",
  "What is one thing about exams that is scaring you the most right now?",
  "Write down three small things that brought you peace or comfort today.",
  "How has your sleep been the past couple of days? Are you feeling rested?",
  "If your study desk could speak, what would it say about your efforts today?",
  "Write about a parent or peer interaction today that affected your energy."
];

// DOM elements
const UI = {
  // Navigation
  navButtons: document.querySelectorAll('.nav-item'),
  panels: document.querySelectorAll('.tab-panel'),
  
  // Profile elements
  displayName: document.getElementById('display-name'),
  displayExam: document.getElementById('display-exam'),
  welcomeName: document.getElementById('welcome-name'),
  profileCard: document.querySelector('.profile-card'),
  
  // Settings Panel
  settingsDrawer: document.getElementById('settings-panel'),
  btnSettingsToggle: document.getElementById('btn-settings-toggle'),
  btnSettingsClose: document.getElementById('btn-settings-close'),
  inputName: document.getElementById('input-name'),
  inputExam: document.getElementById('input-exam'),
  btnSaveSettings: document.getElementById('btn-save-settings'),
  btnClearLogs: document.getElementById('btn-clear-logs'),

  // A11y Bar
  btnToggleContrast: document.getElementById('toggle-contrast'),
  btnIncreaseFont: document.getElementById('increase-font'),
  btnDecreaseFont: document.getElementById('decrease-font'),
  
  // Dashboard
  headerDate: document.getElementById('header-date'),
  avgMoodEmoji: document.getElementById('avg-mood-emoji'),
  avgMoodText: document.getElementById('avg-mood-text'),
  barCalm: document.getElementById('bar-calm'),
  barFocus: document.getElementById('bar-focus'),
  stressCircle: document.getElementById('stress-progress-circle'),
  stressNumber: document.getElementById('dashboard-stress-num'),
  stressLabel: document.getElementById('dashboard-stress-label'),
  stressHelperText: document.getElementById('stress-helper-text'),
  trendChart: document.getElementById('trend-chart'),
  trendChartContainer: document.getElementById('trend-chart-container'),
  triggersList: document.getElementById('triggers-list-container'),
  recommendations: document.getElementById('recommendations-container'),

  // Journal Tab
  formJournal: document.getElementById('form-journal'),
  moodButtons: document.querySelectorAll('.mood-btn'),
  btnNextPrompt: document.getElementById('btn-next-prompt'),
  promptText: document.getElementById('journal-prompt-text'),
  journalText: document.getElementById('journal-text'),
  charCounter: document.getElementById('char-counter'),
  btnSubmitJournal: document.getElementById('btn-submit-journal'),
  journalResultsPanel: document.getElementById('journal-results'),
  btnCloseResults: document.getElementById('btn-close-results'),
  resultsStressNum: document.getElementById('results-stress-num'),
  resultsStressLabel: document.getElementById('results-stress-label'),
  resultsSentiment: document.getElementById('results-sentiment'),
  resultsTriggers: document.getElementById('results-triggers'),
  resultsRecs: document.getElementById('results-recs'),
  btnViewCoping: document.getElementById('btn-view-coping-hub'),

  // Companion Chat Tab
  chatMessages: document.getElementById('chat-messages-box'),
  chatInput: document.getElementById('chat-input-text'),
  chatForm: document.getElementById('chat-form'),
  chatSendBtn: document.getElementById('chat-send-btn'),
  btnClearChat: document.getElementById('btn-clear-chat'),
  quickPills: document.querySelectorAll('.chat-pill'),
  safetyBox: document.getElementById('safety-helpline-box'),
  btnDismissSafety: document.getElementById('btn-dismiss-safety'),

  // Coping Hub Tab
  btnGenerateMeditation: document.getElementById('btn-generate-meditation'),
  meditationScriptDisplay: document.getElementById('meditation-script-display'),
  inputSubject: document.getElementById('syllabus-subject'),
  inputTopic: document.getElementById('syllabus-topic'),
  btnDeconstructSyllabus: document.getElementById('btn-deconstruct-syllabus'),
  checklistContainer: document.getElementById('deconstructed-checklist-container'),

  // Timetable elements
  subjectSlidersContainer: document.getElementById('subject-sliders-container'),
  btnGenerateTimetable: document.getElementById('btn-generate-timetable'),
  timetableDisplayContainer: document.getElementById('timetable-display-container'),

  // Routine Preferences Inputs
  inputSleepStart: document.getElementById('time-sleep-start'),
  inputSleepEnd: document.getElementById('time-sleep-end'),
  busySlotsContainer: document.getElementById('busy-slots-container'),
  btnAddBusy: document.getElementById('btn-add-busy'),
  inputLunch: document.getElementById('time-lunch'),
  inputDinner: document.getElementById('time-dinner'),
  audioRelax: document.getElementById('audio-relax'),

  // Mind Oasis Elements
  btnOasisActivities: document.getElementById('btn-oasis-activities'),
  btnOasisStories: document.getElementById('btn-oasis-stories'),
  paneOasisActivities: document.getElementById('pane-oasis-activities'),
  paneOasisStories: document.getElementById('pane-oasis-stories'),
  recActivityBtns: document.querySelectorAll('.rec-activity-btn'),
  oasisActivityDisplay: document.getElementById('oasis-activity-display'),
  selectOasisStory: document.getElementById('select-oasis-story'),
  oasisStoryDisplay: document.getElementById('oasis-story-display')
};

// Initialize Application
function init() {
  setupA11y();
  setupSettings();
  setupNavigation();
  setupJournaling();
  setupChat();
  setupCopingHub();
  setupTimetable();
  setupMindOasis();
  
  // Set date badge
  const now = new Date();
  UI.headerDate.textContent = now.toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });

  // Update profile views with saved state
  updateProfileUI();
  
  // Render Dashboard stats
  renderDashboard();

  // Handle premium badge activation
  if (AppState.isPremium) {
    UI.profileCard.classList.add('premium-active');
  }
}

// ==========================================================================
// Accessibility Controls (High Contrast & Font Resizing)
// ==========================================================================
function setupA11y() {
  let fontSizePct = 100;
  
  UI.btnToggleContrast.addEventListener('click', () => {
    document.body.classList.toggle('high-contrast');
    const isHC = document.body.classList.contains('high-contrast');
    localStorage.setItem('aura_high_contrast', isHC);
  });

  // Restore high contrast setting
  if (localStorage.getItem('aura_high_contrast') === 'true') {
    document.body.classList.add('high-contrast');
  }

  UI.btnIncreaseFont.addEventListener('click', () => {
    if (fontSizePct < 130) {
      fontSizePct += 10;
      document.body.style.fontSize = `${fontSizePct}%`;
    }
  });

  UI.btnDecreaseFont.addEventListener('click', () => {
    if (fontSizePct > 80) {
      fontSizePct -= 10;
      document.body.style.fontSize = `${fontSizePct}%`;
    }
  });
}

// ==========================================================================
// Navigation Controller
// ==========================================================================
function setupNavigation() {
  UI.navButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const targetTab = btn.dataset.tab;
      
      // Update button active state
      UI.navButtons.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-selected', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');

      // Update panel visibility
      UI.panels.forEach(panel => {
        if (panel.id === `panel-${targetTab}`) {
          panel.classList.remove('hidden');
          panel.setAttribute('aria-hidden', 'false');
        } else {
          panel.classList.add('hidden');
          panel.setAttribute('aria-hidden', 'true');
        }
      });

      // Special actions on tab loading
      if (targetTab === 'dashboard') {
        renderDashboard();
      }
    });
  });
  
  // coping hub shortcut button from journal results
  UI.btnViewCoping.addEventListener('click', () => {
    document.getElementById('tab-btn-coping').click();
  });
}

// ==========================================================================
// Settings Management
// ==========================================================================
function setupSettings() {
  // Toggle Settings Panel Drawer
  UI.btnSettingsToggle.addEventListener('click', () => {
    UI.settingsDrawer.classList.toggle('hidden');
    const isHidden = UI.settingsDrawer.classList.contains('hidden');
    UI.settingsDrawer.setAttribute('aria-hidden', isHidden);
  });

  UI.btnSettingsClose.addEventListener('click', () => {
    UI.settingsDrawer.classList.add('hidden');
    UI.settingsDrawer.setAttribute('aria-hidden', 'true');
  });

  // Load current values to inputs
  UI.inputName.value = AppState.studentName;
  UI.inputExam.value = AppState.targetExam;

  // Save button logic
  UI.btnSaveSettings.addEventListener('click', () => {
    const newName = UI.inputName.value.trim() || 'Aspirant';
    const newExam = UI.inputExam.value;
    
    AppState.studentName = newName;
    AppState.targetExam = newExam;
    
    localStorage.setItem('aura_student_name', newName);
    localStorage.setItem('aura_target_exam', newExam);
    
    updateProfileUI();
    renderDashboard();
    renderSubjectSliders();
    
    UI.settingsDrawer.classList.add('hidden');
    UI.settingsDrawer.setAttribute('aria-hidden', 'true');
    
    showToast(`Preferences saved, ${newName}!`);
  });

  // Clear logs button logic
  UI.btnClearLogs.addEventListener('click', () => {
    if (confirm("Are you sure you want to permanently delete all your mood logs? This cannot be undone.")) {
      AppState.logs = [];
      localStorage.removeItem('aura_mood_logs');
      renderDashboard();
      showToast("Mood logs cleared.");
      UI.settingsDrawer.classList.add('hidden');
    }
  });
}

function updateProfileUI() {
  UI.displayName.textContent = AppState.studentName;
  UI.displayExam.textContent = AppState.targetExam;
  UI.welcomeName.textContent = AppState.studentName;
}

// ==========================================================================
// Dashboard Renderer
// ==========================================================================
function renderDashboard() {
  const logsCount = AppState.logs.length;
  
  if (logsCount === 0) {
    // Render placeholders
    UI.avgMoodEmoji.textContent = '😐';
    UI.avgMoodText.textContent = 'Balanced';
    UI.barCalm.style.width = '50%';
    UI.barFocus.style.width = '50%';
    
    updateStressCircle(0);
    UI.stressNumber.textContent = '--';
    UI.stressLabel.textContent = 'No data';
    UI.stressHelperText.textContent = 'Log a journal entry to start monitoring your prep stress.';
    
    UI.triggersList.innerHTML = `
      <div class="empty-list-placeholder">
        <i class="fa-solid fa-tags"></i>
        <p>No stress triggers logged yet. Journal your thoughts to identify patterns.</p>
      </div>
    `;
    
    UI.recommendations.innerHTML = `
      <div class="empty-list-placeholder">
        <i class="fa-solid fa-feather-pointed"></i>
        <p>Coping suggestions will appear here after journal analysis.</p>
      </div>
    `;

    // Render empty SVG chart
    renderEmptyChart();
    return;
  }

  // Calculate Averages
  let totalStress = 0;
  let moodCounts = {};
  let triggerCounts = {};
  let recsList = [];

  // Get most recent 7 logs for the chart
  const recentLogs = AppState.logs.slice(-7);

  AppState.logs.forEach(log => {
    totalStress += log.stressScore;
    moodCounts[log.mood] = (moodCounts[log.mood] || 0) + 1;
    
    // Accumulate triggers
    if (Array.isArray(log.triggers)) {
      log.triggers.forEach(trig => {
        triggerCounts[trig] = (triggerCounts[trig] || 0) + 1;
      });
    }
  });

  const avgStress = Math.round(totalStress / logsCount);
  
  // Most frequent mood
  let topMood = 'balanced';
  let maxMoodCount = 0;
  Object.keys(moodCounts).forEach(m => {
    if (moodCounts[m] > maxMoodCount) {
      maxMoodCount = moodCounts[m];
      topMood = m;
    }
  });

  const moodDetails = {
    radiant: { emoji: '🌟', text: 'Radiant / Motivated', calm: 85, focus: 90 },
    vibrant: { emoji: '☀️', text: 'Vibrant / Positive', calm: 75, focus: 80 },
    balanced: { emoji: '🍃', text: 'Balanced / Focused', calm: 65, focus: 75 },
    overwhelmed: { emoji: '⛈️', text: 'Anxious / Stressed', calm: 35, focus: 45 },
    exhausted: { emoji: '🔋', text: 'Burned Out', calm: 20, focus: 25 }
  };

  const activeMood = moodDetails[topMood] || moodDetails.balanced;
  
  // Update mood card
  UI.avgMoodEmoji.textContent = activeMood.emoji;
  UI.avgMoodText.textContent = activeMood.text;
  UI.barCalm.style.width = `${activeMood.calm}%`;
  UI.barFocus.style.width = `${activeMood.focus}%`;

  // Update stress circle gauge
  updateStressCircle(avgStress);
  UI.stressNumber.textContent = `${avgStress}/10`;
  
  let stressStatus = 'Calm';
  let stressColor = 'var(--accent-emerald)';
  if (avgStress >= 8) {
    stressStatus = 'Critical Stress';
    stressColor = 'var(--accent-rose)';
    UI.stressHelperText.textContent = "Your stress levels are very high. Please try Breathe-Sync or chat with Aura.";
  } else if (avgStress >= 5) {
    stressStatus = 'Elevated Pressure';
    stressColor = 'var(--accent-amber)';
    UI.stressHelperText.textContent = "You're under pressure. A micro-rest chapter breakdown can help.";
  } else {
    UI.stressHelperText.textContent = "Great job keeping stress in check! Keep working in focused intervals.";
  }
  UI.stressLabel.textContent = stressStatus;
  UI.stressLabel.style.backgroundColor = stressColor;

  // Render Top Triggers Badges
  const sortedTriggers = Object.keys(triggerCounts).sort((a, b) => triggerCounts[b] - triggerCounts[a]);
  if (sortedTriggers.length > 0) {
    UI.triggersList.innerHTML = '';
    sortedTriggers.slice(0, 5).forEach(trig => {
      const badge = document.createElement('div');
      badge.className = 'trigger-badge';
      badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${escapeHTML(trig)} <span style="font-size:0.75rem; opacity:0.6;">(${triggerCounts[trig]})</span>`;
      UI.triggersList.appendChild(badge);
    });
  } else {
    UI.triggersList.innerHTML = `<div class="empty-list-placeholder"><p>No specific triggers detected yet.</p></div>`;
  }

  // Render Top Coping Recommendations
  // Grab the 3 most recent recommendations from logs
  let displayedRecsCount = 0;
  UI.recommendations.innerHTML = '';
  
  for (let i = AppState.logs.length - 1; i >= 0; i--) {
    if (displayedRecsCount >= 3) break;
    const currentLog = AppState.logs[i];
    if (Array.isArray(currentLog.recommendations)) {
      currentLog.recommendations.forEach(rec => {
        if (displayedRecsCount >= 3) return;
        const recItem = document.createElement('div');
        recItem.className = 'rec-item';
        recItem.innerHTML = `<i class="fa-solid fa-sparkles"></i> <span>${escapeHTML(rec)}</span>`;
        UI.recommendations.appendChild(recItem);
        displayedRecsCount++;
      });
    }
  }

  if (displayedRecsCount === 0) {
    UI.recommendations.innerHTML = `<div class="empty-list-placeholder"><p>Recommendations will appear shortly.</p></div>`;
  }

  // Render SVG Trend Chart
  renderTrendChart(recentLogs);
}

function updateStressCircle(score) {
  // Circumference = 2 * PI * r = 2 * 3.14159 * 40 = 251.3
  const circumference = 251.3;
  const strokeOffset = circumference - (score / 10) * circumference;
  UI.stressCircle.style.strokeDashoffset = strokeOffset;
  
  // Set stroke color dynamically
  if (score >= 8) {
    UI.stressCircle.style.stroke = 'var(--accent-rose)';
  } else if (score >= 5) {
    UI.stressCircle.style.stroke = 'var(--accent-amber)';
  } else {
    UI.stressCircle.style.stroke = 'var(--accent-emerald)';
  }
}

function renderEmptyChart() {
  UI.trendChart.innerHTML = `
    <line x1="50" y1="20" x2="550" y2="20" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
    <line x1="50" y1="75" x2="550" y2="75" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
    <line x1="50" y1="130" x2="550" y2="130" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>
    <text x="300" y="90" fill="rgba(255,255,255,0.2)" font-size="14" text-anchor="middle">Write a few journals to construct your mood roadmap</text>
  `;
}

function renderTrendChart(recentLogs) {
  const width = 600;
  const height = 180;
  const paddingLeft = 50;
  const paddingRight = 30;
  const paddingTop = 20;
  const paddingBottom = 30;

  const chartWidth = width - paddingLeft - paddingRight;
  const chartHeight = height - paddingTop - paddingBottom;
  const logCount = recentLogs.length;

  let svgContent = '';

  // Grid lines
  // Y = 20 (stress 10), Y = 85 (stress 5), Y = 150 (stress 1)
  const gridY = [20, 85, 150];
  gridY.forEach(y => {
    svgContent += `<line x1="${paddingLeft}" y1="${y}" x2="${width - paddingRight}" y2="${y}" stroke="rgba(255,255,255,0.05)" stroke-width="1"></line>`;
  });

  // Y-axis labels
  svgContent += `<text x="25" y="25" fill="rgba(255,255,255,0.4)" font-size="10" text-anchor="middle">10</text>`;
  svgContent += `<text x="25" y="90" fill="rgba(255,255,255,0.4)" font-size="10" text-anchor="middle">5</text>`;
  svgContent += `<text x="25" y="155" fill="rgba(255,255,255,0.4)" font-size="10" text-anchor="middle">1</text>`;

  if (logCount < 2) {
    // Only 1 data point, draw a dot
    const log = recentLogs[0];
    const x = paddingLeft + chartWidth / 2;
    const y = paddingTop + chartHeight - ((log.stressScore - 1) * (chartHeight / 9));
    
    svgContent += `<circle cx="${x}" cy="${y}" r="6" fill="var(--accent-indigo)" filter="drop-shadow(0 0 4px var(--accent-indigo))"></circle>`;
    svgContent += `<text x="${x}" y="${y - 12}" fill="#fff" font-size="10" font-weight="700" text-anchor="middle">${log.stressScore}</text>`;
    svgContent += `<text x="${x}" y="${height - 10}" fill="rgba(255,255,255,0.4)" font-size="10" text-anchor="middle">${log.date.substring(5)}</text>`;
  } else {
    // Calculate coordinates for points
    const points = recentLogs.map((log, idx) => {
      const x = paddingLeft + (idx * (chartWidth / (logCount - 1)));
      const y = paddingTop + chartHeight - ((log.stressScore - 1) * (chartHeight / 9));
      return { x, y, log };
    });

    // Draw background gradient shape under line
    let pathD = `M ${points[0].x} ${paddingTop + chartHeight} `;
    points.forEach(pt => {
      pathD += `L ${pt.x} ${pt.y} `;
    });
    pathD += `L ${points[points.length - 1].x} ${paddingTop + chartHeight} Z`;

    // Linear gradient definition
    svgContent += `
      <defs>
        <linearGradient id="chart-grad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="var(--accent-indigo)" stop-opacity="0.25"/>
          <stop offset="100%" stop-color="var(--accent-indigo)" stop-opacity="0.0"/>
        </linearGradient>
      </defs>
      <path d="${pathD}" fill="url(#chart-grad)"></path>
    `;

    // Draw the continuous line path
    let lineD = `M ${points[0].x} ${points[0].y} `;
    for (let i = 1; i < points.length; i++) {
      // Smooth curve calculation using bezier control points
      const cpX = (points[i-1].x + points[i].x) / 2;
      lineD += `Q ${cpX} ${points[i-1].y} ${points[i].x} ${points[i].y} `;
    }
    
    svgContent += `<path d="${lineD}" fill="none" stroke="var(--accent-indigo)" stroke-width="3" stroke-linecap="round" filter="drop-shadow(0 2px 4px rgba(99,102,241,0.3))"></path>`;

    // Draw data points & tooltips
    points.forEach(pt => {
      let ptColor = 'var(--accent-emerald)';
      if (pt.log.stressScore >= 8) ptColor = 'var(--accent-rose)';
      else if (pt.log.stressScore >= 5) ptColor = 'var(--accent-amber)';

      svgContent += `
        <circle cx="${pt.x}" cy="${pt.y}" r="5" fill="${ptColor}" stroke="#12131c" stroke-width="2" style="cursor:pointer;"></circle>
        <text x="${pt.x}" y="${pt.y - 12}" fill="#fff" font-size="10" font-weight="700" text-anchor="middle">${pt.log.stressScore}</text>
        <text x="${pt.x}" y="${height - 10}" fill="rgba(255,255,255,0.4)" font-size="10" text-anchor="middle">${pt.log.date.substring(5)}</text>
      `;
    });
  }

  UI.trendChart.innerHTML = svgContent;
}

// ==========================================================================
// Journaling Page Logic
// ==========================================================================
function setupJournaling() {
  // Emotion Selection
  UI.moodButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      UI.moodButtons.forEach(b => {
        b.classList.remove('active');
        b.setAttribute('aria-checked', 'false');
      });
      btn.classList.add('active');
      btn.setAttribute('aria-checked', 'true');
    });
  });

  // Prompt suggestions
  UI.btnNextPrompt.addEventListener('click', () => {
    const curText = UI.promptText.textContent;
    let nextPrompt = curText;
    
    while (nextPrompt === curText) {
      const idx = Math.floor(Math.random() * JOURNAL_PROMPTS.length);
      nextPrompt = JOURNAL_PROMPTS[idx];
    }
    UI.promptText.textContent = nextPrompt;
  });

  // Character counter
  UI.journalText.addEventListener('input', () => {
    const count = UI.journalText.value.length;
    UI.charCounter.textContent = `${count} characters`;
  });

  // Form submission
  UI.formJournal.addEventListener('submit', async (e) => {
    e.preventDefault();
    
    const text = UI.journalText.value.trim();
    if (!text) return;

    // Get active mood
    const activeMoodBtn = document.querySelector('.mood-btn.active');
    const mood = activeMoodBtn ? activeMoodBtn.dataset.mood : 'balanced';

    // Transition UI to loading state
    setLoadingState(UI.btnSubmitJournal, true);

    try {
      const response = await fetch('/api/analyze-journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, mood })
      });

      if (!response.ok) throw new Error("API Network error during analysis.");

      const result = await response.json();

      // Create new log object
      const now = new Date();
      const dateStr = now.toISOString().split('T')[0]; // YYYY-MM-DD
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

      const newLog = {
        date: dateStr,
        time: timeStr,
        mood: mood,
        text: text,
        stressScore: result.stressScore,
        sentiment: result.sentiment,
        triggers: result.triggers,
        recommendations: result.recommendations
      };

      // Push to state
      AppState.logs.push(newLog);
      localStorage.setItem('aura_mood_logs', JSON.stringify(AppState.logs));

      // Display results panel
      renderJournalResults(newLog);
      
      // Reset form
      UI.journalText.value = '';
      UI.charCounter.textContent = '0 characters';
      
      // Update Dashboard
      renderDashboard();
      
      // Confetti celebration if they log a Radiant entry!
      if (mood === 'radiant') {
        triggerDashboardConfetti();
      }

    } catch (err) {
      console.error(err);
      showToast("Error connecting to Aura. Please try again.");
    } finally {
      setLoadingState(UI.btnSubmitJournal, false);
    }
  });

  // Close results panel
  UI.btnCloseResults.addEventListener('click', () => {
    UI.journalResultsPanel.classList.add('hidden');
  });
}

function renderJournalResults(log) {
  UI.resultsStressNum.textContent = `${log.stressScore}/10`;
  
  let label = 'Calm';
  let color = 'var(--accent-emerald)';
  if (log.stressScore >= 8) {
    label = 'Critical Stress';
    color = 'var(--accent-rose)';
  } else if (log.stressScore >= 5) {
    label = 'Elevated Stress';
    color = 'var(--accent-amber)';
  }
  
  UI.resultsStressLabel.textContent = label;
  UI.resultsStressLabel.style.backgroundColor = color;
  UI.resultsStressNum.style.color = color;
  UI.resultsSentiment.textContent = log.sentiment;

  // Triggers flex
  UI.resultsTriggers.innerHTML = '';
  if (log.triggers && log.triggers.length > 0) {
    log.triggers.forEach(trig => {
      const badge = document.createElement('span');
      badge.className = 'trigger-badge';
      badge.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i> ${escapeHTML(trig)}`;
      UI.resultsTriggers.appendChild(badge);
    });
  } else {
    UI.resultsTriggers.innerHTML = `<span style="font-size:0.85rem; color:var(--text-muted);">None detected.</span>`;
  }

  // Recommendations list
  UI.resultsRecs.innerHTML = '';
  if (log.recommendations && log.recommendations.length > 0) {
    log.recommendations.forEach(rec => {
      const li = document.createElement('li');
      li.textContent = rec;
      UI.resultsRecs.appendChild(li);
    });
  }

  UI.journalResultsPanel.classList.remove('hidden');
  UI.journalResultsPanel.scrollIntoView({ behavior: 'smooth' });
}

// ==========================================================================
// Aura Conversational Companion Chat
// ==========================================================================
function setupChat() {
  UI.chatForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const message = UI.chatInput.value.trim();
    if (!message) return;

    submitChatMessage(message);
    UI.chatInput.value = '';
  });

  // Clear chat logs
  UI.btnClearChat.addEventListener('click', () => {
    AppState.chatHistory = [];
    UI.chatMessages.innerHTML = `
      <div class="message-bubble aura-message">
        <div class="msg-bubble-content">
          Chat cleared. Tell me what's on your mind, Aspirant.
        </div>
        <span class="message-time">Just now</span>
      </div>
    `;
    UI.safetyBox.classList.add('hidden');
  });

  // Quick prompt pills
  UI.quickPills.forEach(pill => {
    pill.addEventListener('click', () => {
      const msg = pill.dataset.msg;
      submitChatMessage(msg);
    });
  });

  UI.btnDismissSafety.addEventListener('click', () => {
    UI.safetyBox.classList.add('hidden');
  });
}

async function submitChatMessage(text) {
  // Append user message
  appendMessage('user', text);
  
  // Show typing indicator
  const typingEl = showTypingIndicator();

  // Scroll to bottom
  UI.chatMessages.scrollTop = UI.chatMessages.scrollHeight;

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        history: AppState.chatHistory,
        message: text
      })
    });

    if (!response.ok) throw new Error("Chat connection failed.");

    const result = await response.json();
    
    // Remove typing indicator
    typingEl.remove();

    // Type companion response
    appendMessage('aura', result.reply);

    // Save context to state
    AppState.chatHistory.push({ role: 'user', content: text });
    AppState.chatHistory.push({ role: 'model', content: result.reply });

    // Show distress banner if triggered
    if (result.distressFlag === true) {
      UI.safetyBox.classList.remove('hidden');
      UI.safetyBox.scrollIntoView({ behavior: 'smooth' });
    }

  } catch (err) {
    console.error(err);
    typingEl.remove();
    appendMessage('aura', "Sorry, I lost my mental link for a moment. Let's take a deep breath. Can you repeat that?");
  }
}

function appendMessage(sender, text) {
  const bubble = document.createElement('div');
  bubble.className = `message-bubble ${sender === 'user' ? 'user-message' : 'aura-message'}`;
  
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const contentDiv = document.createElement('div');
  contentDiv.className = 'msg-bubble-content';
  
  // Safe newline split formatting
  const lines = text.split('\n');
  lines.forEach((line, idx) => {
    if (idx > 0) contentDiv.appendChild(document.createElement('br'));
    contentDiv.appendChild(document.createTextNode(line));
  });

  const timeSpan = document.createElement('span');
  timeSpan.className = 'message-time';
  timeSpan.textContent = timeStr;

  bubble.appendChild(contentDiv);
  bubble.appendChild(timeSpan);
  
  UI.chatMessages.appendChild(bubble);
  UI.chatMessages.scrollTop = UI.chatMessages.scrollHeight;
}

function showTypingIndicator() {
  const bubble = document.createElement('div');
  bubble.className = 'message-bubble aura-message typing-indicator-wrapper';
  bubble.innerHTML = `
    <div class="msg-bubble-content typing-indicator">
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
      <div class="typing-dot"></div>
    </div>
  `;
  UI.chatMessages.appendChild(bubble);
  UI.chatMessages.scrollTop = UI.chatMessages.scrollHeight;
  return bubble;
}

// ==========================================================================
// Coping Hub (Meditation & Syllabus Planner)
// ==========================================================================
function setupCopingHub() {
  // Meditation Generator
  UI.btnGenerateMeditation.addEventListener('click', async () => {
    // Collect active stressors from dashboard
    let lastStressScore = 5;
    let lastTriggers = [];

    if (AppState.logs.length > 0) {
      const lastLog = AppState.logs[AppState.logs.length - 1];
      lastStressScore = lastLog.stressScore;
      lastTriggers = lastLog.triggers;
    }

    setLoadingState(UI.btnGenerateMeditation, true);

    try {
      const response = await fetch('/api/coping/generate-meditation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ stressScore: lastStressScore, triggers: lastTriggers })
      });

      if (!response.ok) throw new Error();

      const result = await response.json();

      // Render script title & script content
      UI.meditationScriptDisplay.innerHTML = `
        <h4 style="color:var(--accent-sky); font-weight:700; margin-bottom:10px;">${result.title}</h4>
        <p class="meditation-script-output active" style="font-size:0.95rem; line-height:1.6;">${result.script}</p>
      `;

      showToast("Custom meditation script generated!");
    } catch (e) {
      showToast("Could not generate meditation. Displaying default anchor script.");
    } finally {
      setLoadingState(UI.btnGenerateMeditation, false);
    }
  });

  // Syllabus deconstructor planner
  UI.btnDeconstructSyllabus.addEventListener('click', async () => {
    const subject = UI.inputSubject.value.trim();
    const topic = UI.inputTopic.value.trim();

    if (!subject || !topic) {
      showToast("Please fill in both subject and topic.");
      return;
    }

    setLoadingState(UI.btnDeconstructSyllabus, true);

    try {
      const response = await fetch('/api/coping/deconstruct-syllabus', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ subject, topic })
      });

      if (!response.ok) throw new Error();

      const result = await response.json();
      
      renderSyllabusChecklist(result.checklist);
      
      UI.inputSubject.value = '';
      UI.inputTopic.value = '';
      
    } catch (e) {
      showToast("Failed to deconstruct topic. Try again shortly.");
    } finally {
      setLoadingState(UI.btnDeconstructSyllabus, false);
    }
  });
}

// ==========================================================================
// Stress-Balanced Timetable Scheduler
// ==========================================================================
function setupTimetable() {
  renderSubjectSliders();

  // Load preferences from state
  if (UI.inputSleepStart) UI.inputSleepStart.value = AppState.timetablePrefs.sleepStart;
  if (UI.inputSleepEnd) UI.inputSleepEnd.value = AppState.timetablePrefs.sleepEnd;
  if (UI.inputLunch) UI.inputLunch.value = AppState.timetablePrefs.lunchTime;
  if (UI.inputDinner) UI.inputDinner.value = AppState.timetablePrefs.dinnerTime;

  // Render busy slots dynamic list
  renderBusySlots();

  // Add listeners to update sleep/meal preferences on change
  const prefInputs = [
    { el: UI.inputSleepStart, key: 'sleepStart' },
    { el: UI.inputSleepEnd, key: 'sleepEnd' },
    { el: UI.inputLunch, key: 'lunchTime' },
    { el: UI.inputDinner, key: 'dinnerTime' }
  ];

  prefInputs.forEach(item => {
    if (item.el) {
      item.el.addEventListener('change', (e) => {
        AppState.timetablePrefs[item.key] = e.target.value;
        localStorage.setItem('aura_timetable_prefs', JSON.stringify(AppState.timetablePrefs));
      });
    }
  });

  // Bind Add Busy Slot button
  if (UI.btnAddBusy) {
    UI.btnAddBusy.addEventListener('click', () => {
      AppState.timetablePrefs.busySlots.push({
        start: '09:00',
        end: '10:00',
        label: 'New Busy Period'
      });
      localStorage.setItem('aura_timetable_prefs', JSON.stringify(AppState.timetablePrefs));
      renderBusySlots();
    });
  }

  if (UI.btnGenerateTimetable) {
    UI.btnGenerateTimetable.addEventListener('click', () => {
      generateTimetable();
    });
  }
}

function renderBusySlots() {
  const container = UI.busySlotsContainer;
  if (!container) return;

  container.innerHTML = '';

  const slots = AppState.timetablePrefs.busySlots || [];

  if (slots.length === 0) {
    container.innerHTML = `
      <div style="font-size:0.8rem; color:var(--text-muted); font-style:italic; padding:6px 0;">
        No busy periods configured. Study all day!
      </div>
    `;
    return;
  }

  slots.forEach((slot, index) => {
    const row = document.createElement('div');
    row.className = 'busy-slot-row';
    row.style.display = 'flex';
    row.style.gap = '8px';
    row.style.alignItems = 'center';
    row.style.background = 'rgba(255, 255, 255, 0.015)';
    row.style.border = '1px solid var(--border-color)';
    row.style.padding = '8px';
    row.style.borderRadius = 'var(--radius-sm)';

    row.innerHTML = `
      <input type="time" class="busy-slot-start" value="${slot.start}" style="flex:1;">
      <input type="time" class="busy-slot-end" value="${slot.end}" style="flex:1;">
      <input type="text" class="busy-slot-label" value="${slot.label}" placeholder="Activity Name" style="flex:1.5;">
      <button type="button" class="btn-delete-busy" style="background:none; border:none; color:var(--accent-rose); cursor:pointer; font-size:1rem; padding: 0 4px;"><i class="fa-solid fa-trash-can"></i></button>
    `;

    const startInput = row.querySelector('.busy-slot-start');
    const endInput = row.querySelector('.busy-slot-end');
    const labelInput = row.querySelector('.busy-slot-label');
    const deleteBtn = row.querySelector('.btn-delete-busy');

    // Input change listeners
    startInput.addEventListener('change', (e) => {
      slots[index].start = e.target.value;
      localStorage.setItem('aura_timetable_prefs', JSON.stringify(AppState.timetablePrefs));
    });

    endInput.addEventListener('change', (e) => {
      slots[index].end = e.target.value;
      localStorage.setItem('aura_timetable_prefs', JSON.stringify(AppState.timetablePrefs));
    });

    labelInput.addEventListener('change', (e) => {
      slots[index].label = e.target.value.trim() || 'Busy';
      localStorage.setItem('aura_timetable_prefs', JSON.stringify(AppState.timetablePrefs));
    });

    // Delete slot listener
    deleteBtn.addEventListener('click', () => {
      slots.splice(index, 1);
      localStorage.setItem('aura_timetable_prefs', JSON.stringify(AppState.timetablePrefs));
      renderBusySlots();
    });

    container.appendChild(row);
  });
}

function getStressIntensity(val) {
  if (val >= 7) return { label: 'High', color: 'var(--accent-rose)' };
  if (val >= 4) return { label: 'Medium', color: 'var(--accent-amber)' };
  return { label: 'Low', color: 'var(--accent-emerald)' };
}

function renderSubjectSliders() {
  const container = UI.subjectSlidersContainer;
  if (!container) return;

  container.innerHTML = '';
  
  let exam = AppState.targetExam;
  if (!EXAM_SUBJECTS[exam]) {
    exam = 'JEE';
  }

  const subjects = EXAM_SUBJECTS[exam];
  
  subjects.forEach(subject => {
    if (AppState.subjectStress[subject] === undefined) {
      AppState.subjectStress[subject] = 5;
    }
    const val = AppState.subjectStress[subject];
    const intensity = getStressIntensity(val);

    const sliderItem = document.createElement('div');
    sliderItem.className = 'stress-slider-item';
    
    const subjectId = subject.replace(/[^a-zA-Z0-9]/g, '_').toLowerCase();
    
    sliderItem.innerHTML = `
      <div class="slider-label-row">
        <label for="slider-${subjectId}">${subject}</label>
        <span id="slider-status-${subjectId}" style="background-color: ${intensity.color}; font-size: 0.8rem; padding: 2px 8px; border-radius: 4px; color: var(--text-inverse);">${intensity.label} (${val})</span>
      </div>
      <div class="slider-input-wrapper">
        <input type="range" id="slider-${subjectId}" min="1" max="10" value="${val}">
        <span class="slider-val-bubble" id="slider-val-${subjectId}">${val}</span>
      </div>
    `;

    const rangeInput = sliderItem.querySelector('input[type="range"]');
    const statusSpan = sliderItem.querySelector(`#slider-status-${subjectId}`);
    const valBubble = sliderItem.querySelector(`#slider-val-${subjectId}`);

    rangeInput.addEventListener('input', (e) => {
      const newVal = parseInt(e.target.value);
      AppState.subjectStress[subject] = newVal;
      localStorage.setItem('aura_subject_stress', JSON.stringify(AppState.subjectStress));
      
      const newIntensity = getStressIntensity(newVal);
      statusSpan.textContent = `${newIntensity.label} (${newVal})`;
      statusSpan.style.backgroundColor = newIntensity.color;
      valBubble.textContent = newVal;
    });

    container.appendChild(sliderItem);
  });
}

function generateTimetable() {
  const container = UI.timetableDisplayContainer;
  if (!container) return;

  let exam = AppState.targetExam;
  if (!EXAM_SUBJECTS[exam]) {
    exam = 'JEE';
  }
  const subjects = EXAM_SUBJECTS[exam];

  // Helper functions for time conversion
  const timeToMinutes = (timeStr) => {
    if (!timeStr) return 0;
    const [hrs, mins] = timeStr.split(':').map(Number);
    return hrs * 60 + mins;
  };

  const sleepStart = timeToMinutes(AppState.timetablePrefs.sleepStart);
  const sleepEnd = timeToMinutes(AppState.timetablePrefs.sleepEnd);
  const lunchMin = timeToMinutes(AppState.timetablePrefs.lunchTime);
  const dinnerMin = timeToMinutes(AppState.timetablePrefs.dinnerTime);
  const busySlots = AppState.timetablePrefs.busySlots || [];

  const checkOverlap = (startMin, endMin, rangeStart, rangeEnd) => {
    if (rangeStart < rangeEnd) {
      return startMin >= rangeStart && startMin < rangeEnd;
    } else if (rangeStart > rangeEnd) {
      // wraps around midnight
      return startMin >= rangeStart || startMin < rangeEnd;
    }
    return false;
  };

  container.innerHTML = '';

  const tableDiv = document.createElement('div');
  tableDiv.className = 'timetable-table';

  let studyIndex = 0;

  // Curated lists of mood uplifting tips to inject into the study break times
  const UPLIFT_TIPS = [
    "Take 5 deep breaths, focusing on the cool air entering your lungs.",
    "Do a quick neck and shoulder roll to relieve sitting tension.",
    "Step to the window and look at the furthest object you can see.",
    "Drink a glass of cold water slowly and mindfully.",
    "Do a 1-minute somatic stretch (reach for your toes, then reach up high).",
    "List 3 minor things you are grateful for today.",
    "Close your eyes and listen to nature sounds for 2 minutes."
  ];

  // Generate 24 hours starting from wake up hour or 06:00 AM
  const wakeUpHour = Math.floor(sleepEnd / 60) || 6;
  
  for (let idx = 0; idx < 24; idx++) {
    const h = (wakeUpHour + idx) % 24;
    const startMin = h * 60;
    const endMin = (h + 1) * 60;

    const timeStr = formatHour(h);
    const row = document.createElement('div');
    row.className = 'timetable-row';

    // 1. Check Sleep
    const isSleep = checkOverlap(startMin, endMin, sleepStart, sleepEnd);
    
    // 2. Check Busy (Iterate over all active busy slots)
    let isBusy = false;
    let busyLabel = '';
    
    if (!isSleep) {
      for (const slot of busySlots) {
        const bStart = timeToMinutes(slot.start);
        const bEnd = timeToMinutes(slot.end);
        if (checkOverlap(startMin, endMin, bStart, bEnd)) {
          isBusy = true;
          busyLabel = slot.label || 'Busy';
          break;
        }
      }
    }

    // 3. Check Lunch
    const isLunch = !isSleep && !isBusy && (lunchMin >= startMin && lunchMin < endMin);

    // 4. Check Dinner
    const isDinner = !isSleep && !isBusy && !isLunch && (dinnerMin >= startMin && dinnerMin < endMin);

    if (isSleep) {
      row.innerHTML = `
        <div class="timetable-time">${timeStr}</div>
        <div class="timetable-subject-info">
          <h5>😴 Sleep & Night Rest</h5>
          <p>Restorative sleep phase. Keep screens away and let your mind recover.</p>
        </div>
        <div class="timetable-type-tag tag-sleep">Sleep</div>
      `;
    } else if (isBusy) {
      row.innerHTML = `
        <div class="timetable-time">${timeStr}</div>
        <div class="timetable-subject-info">
          <h5>🏫 ${busyLabel}</h5>
          <p>Locked period for school, classes, homework, or mandatory chores.</p>
        </div>
        <div class="timetable-type-tag tag-busy">Busy</div>
      `;
    } else if (isLunch) {
      row.innerHTML = `
        <div class="timetable-time">${timeStr}</div>
        <div class="timetable-subject-info">
          <h5>🥗 Mindful Lunch Break</h5>
          <p>Eat slowly, disconnect from study books, and stretch your legs.</p>
        </div>
        <div class="timetable-type-tag tag-rest-sync">Meal</div>
      `;
    } else if (isDinner) {
      row.innerHTML = `
        <div class="timetable-time">${timeStr}</div>
        <div class="timetable-subject-info">
          <h5>🥗 Dinner & Wind-down</h5>
          <p>Nourishing meal. Prepare your mind to wind down for rest.</p>
        </div>
        <div class="timetable-type-tag tag-rest-sync">Meal</div>
      `;
    } else {
      // Study Slot!
      const subject = subjects[studyIndex % subjects.length];
      studyIndex++;
      const stressVal = AppState.subjectStress[subject] || 5;

      let subtext = '';
      let tagText = '';
      let tagClass = '';

      // Fetch a random mood-uplifting tip for study breaks
      const tip = UPLIFT_TIPS[Math.floor(Math.random() * UPLIFT_TIPS.length)];

      if (stressVal >= 7) {
        subtext = `📚 45m Core Study + 🧘 15m Breathe-Sync (Box Breathing). 💡 Uplift: ${tip}`;
        tagText = 'High Stress';
        tagClass = 'tag-study-high';
      } else if (stressVal >= 4) {
        subtext = `📚 50m Practice & Review + 🧘 10m Breathe-Sync (Focus Reset). 💡 Uplift: ${tip}`;
        tagText = 'Med Stress';
        tagClass = 'tag-study-med';
      } else {
        subtext = `📚 55m Revision & Recap + 🚶 5m Hydration stretch. 💡 Uplift: ${tip}`;
        tagText = 'Low Stress';
        tagClass = 'tag-study-low';
      }

      row.innerHTML = `
        <div class="timetable-time">${timeStr}</div>
        <div class="timetable-subject-info">
          <h5>${subject} <span style="font-size:0.8rem; font-weight:normal; opacity:0.75;">(Stress: ${stressVal}/10)</span></h5>
          <p>${subtext}</p>
        </div>
        <div class="timetable-type-tag ${tagClass}">${tagText}</div>
      `;
    }

    tableDiv.appendChild(row);
  }

  container.appendChild(tableDiv);
  showToast("Custom dynamic timetable generated!");
}

function formatHour(h) {
  const hr = h % 24;
  const ampm = hr >= 12 ? 'PM' : 'AM';
  const displayHr = hr % 12 === 0 ? 12 : hr % 12;
  return `${String(displayHr).padStart(2, '0')}:00 ${ampm}`;
}

// ==========================================================================
// Mind Oasis (Activities & Stories)
// ==========================================================================
function setupMindOasis() {
  const STORIES = {
    bamboo: `
      <h4 style="color:var(--accent-indigo); font-weight:700; margin-bottom:12px;">The Legend of the Chinese Bamboo Tree</h4>
      <p>Like any plant, the Chinese Bamboo Tree requires nurturing—water, fertile soil, and sunshine. But in its first year, you see no visible signs of growth. In the second year, again, nothing. The third and fourth years pass, and still, there is not a single shoot rising from the soil.</p>
      <p>To the untrained observer, it seems like a failure. But in the fifth year, a miracle occurs. Within a span of just six weeks, the Chinese Bamboo Tree shoots up to an astonishing height of eighty feet!</p>
      <blockquote>Did the tree lie dormant, or was it growing its roots?</blockquote>
      <p>The truth is, it was growing a massive, deep root system underneath. Without those roots, it could never support the weight of its rapid height. Your exam preparation is exactly like this. Just because you don't see immediate results in your mock tests today doesn't mean your efforts are wasted. You are building the root system. Trust your foundation.</p>
    `,
    pot: `
      <h4 style="color:var(--accent-emerald); font-weight:700; margin-bottom:12px;">The Cracked Pot</h4>
      <p>An elderly water bearer in India had two large pots, each hung on the ends of a pole which he carried across his neck. One of the pots had a crack in it, while the other pot was perfect. At the end of the long walk from the stream to the master's house, the cracked pot arrived only half full, while the perfect pot always delivered a full portion.</p>
      <p>For two years, this went on daily. The perfect pot was proud of its accomplishments, but the poor cracked pot was ashamed of its imperfection and felt miserable that it could only achieve half of what it was designed to do.</p>
      <p>One day, the cracked pot spoke to the water bearer: "I am ashamed of myself, and I want to apologize to you. Because of my crack, you do not get the full value for your efforts."</p>
      <p>The water bearer smiled and said, "Did you notice that there were flowers only on your side of the path, but not on the other pot's side? That's because I have always known about your flaw, and I took advantage of it. I planted flower seeds on your side, and every day while we walk back, you've watered them. For two years, I have been able to pick these beautiful flowers to decorate my master's table. Without you being just the way you are, there would not be this beauty."</p>
      <blockquote>Your flaws and struggles don't define your worth. They can nurture unexpected strengths and beautiful outcomes.</blockquote>
    `,
    willow: `
      <h4 style="color:var(--accent-sky); font-weight:700; margin-bottom:12px;">The Oak and the Willow</h4>
      <p>In a large meadow stood a grand Oak tree and a slender Willow tree side-by-side. The Oak was magnificent, strong, and stood upright with pride. It often mocked the Willow for bending and bowing whenever a gentle breeze passed by.</p>
      <p>"Stand firm like me," the Oak said. "Strength is in standing your ground and never showing weakness." The Willow replied quietly, "I bend so that I do not break."</p>
      <p>One night, a massive storm swept across the land. The winds blew with terrifying speed. The Oak stood rigid, fighting the full force of the gale with all its strength. It refused to yield. But the wind grew stronger, and with a loud crack, the mighty Oak was torn from its roots and crashed to the ground.</p>
      <p>Meanwhile, the Willow bowed its branches, swaying with the wind, offering no resistance. When the storm passed and the sun rose, the Willow stood unharmed, upright once again.</p>
      <blockquote>In exam preparation, rigidity causes burnout. Be like the willow: accept stressful days, adapt, pace yourself, and rise again when the storm passes.</blockquote>
    `,
    edison: `
      <h4 style="color:var(--accent-rose); font-weight:700; margin-bottom:12px;">Thomas Edison's 10,000 Lightbulbs</h4>
      <p>When Thomas Edison was working on inventing the electric lightbulb, he conducted thousands of experiments that did not yield the desired result. He tried different filaments, vacuums, and structures, but none worked.</p>
      <p>A reporter came to interview him and asked, "Mr. Edison, how does it feel to have failed 10,000 times?"</p>
      <p>Edison looked at him and said gently, "I have not failed 10,000 times. I've successfully found 10,000 ways that will not work. Each unsuccessful attempt brings me closer to the one way that will work."</p>
      <blockquote>Failure is not the opposite of success; it is a vital part of it.</blockquote>
      <p>When you get a mock test question wrong, don't view it as a failure. View it as finding another way that doesn't work, which teaches you the exact path to what does work. Reframe your mistakes as feedback, and keep going.</p>
    `,
    starfish: `
      <h4 style="color:var(--accent-coral); font-weight:700; margin-bottom:12px;">The Starfish Thrower</h4>
      <p>Once upon a time, an old man was walking along a beach after a massive storm. The beach was littered with thousands of starfish washed up by the waves. Under the morning sun, they were drying out and dying.</p>
      <p>In the distance, he noticed a young boy. The boy was eagerly running around, picking up starfish one by one, and throwing them back into the ocean.</p>
      <p>The old man walked up to him and said, "Son, there are miles of beach and thousands of starfish. You can't possibly save them all. What you are doing doesn't make a difference!"</p>
      <p>The boy looked down at the starfish in his hand, threw it gently into the safe embrace of the waves, and replied with a smile, "It made a difference to that one."</p>
      <blockquote>When you feel overwhelmed by the vast syllabus, remember: you don't need to finish it all in one day. Every single page you study, every formula you learn, makes a difference to your preparation. Focus on the one.</blockquote>
    `,
    wolves: `
      <h4 style="color:var(--accent-purple); font-weight:700; margin-bottom:12px;">The Battle of Two Wolves</h4>
      <p>An old Cherokee Chief is teaching his grandson about life. "A terrible fight is going on inside me," he says. "It is a fight between two wolves."</p>
      <p>"One wolf is evil—he is anger, envy, self-pity, guilt, regret, arrogance, and self-doubt. He feeds on mock exam fear, peer comparison, and exam anxiety."</p>
      <p>"The other wolf is good—he is joy, peace, love, hope, serenity, humility, kindness, empathy, truth, and faith. He feeds on self-care, focus, daily wins, and resilience."</p>
      <p>The grandson thinks for a minute and then asks, "Which wolf will win, Grandfather?"</p>
      <p>The old Chief replies simply, "The one you feed."</p>
      <blockquote>Your mind is a garden. Do you feed the wolf of comparison and mock exam panic, or the wolf of patient preparation and self-belief? Feed your focus.</blockquote>
    `,
    bee: `
      <h4 style="color:var(--accent-emerald); font-weight:700; margin-bottom:12px;">The Bumblebee's Flight</h4>
      <p>According to laws of aerodynamics, the bumblebee's body is too heavy, and its wings are too small to generate enough lift. Scientifically speaking, the bumblebee shouldn't be able to fly at all.</p>
      <p>But the bumblebee does not know science. It does not read academic formulas about lift-to-drag ratios. It simply flaps its wings with passion and flies anyway, buzzing happily from flower to flower.</p>
      <blockquote>Don't let statistics, percentiles, or external limits tell you what you can achieve.</blockquote>
      <p>Many people might tell you how hard competitive exams are or how low the selection ratios are. Defy the numbers. If you believe in your wings and keep flapping them with consistent daily effort, you will soar.</p>
    `,
    boulder: `
      <h4 style="color:var(--accent-amber); font-weight:700; margin-bottom:12px;">The Boulder and the Gold</h4>
      <p>A King placed a large boulder in the middle of a roadway. Then, he hid nearby to see if anyone would move it. Many wealthy merchants and courtiers walked by, simply going around it. Many loudly blamed the King for not keeping the roads clear, but none did anything to move the obstacle.</p>
      <p>Eventually, a peasant came along carrying a heavy load of vegetables. Upon reaching the boulder, he laid down his burden and tried to push the stone out of the path. After much straining, sweating, and pushing, he succeeded.</p>
      <p>As he picked up his vegetables, he noticed a purse lying on the road where the boulder had been. The purse contained many gold coins and a note from the King stating that the gold was for the person who moved the boulder.</p>
      <blockquote>Every obstacle you face in your preparation is an opportunity to grow stronger.</blockquote>
      <p>A difficult physics chapter, a failed test score, or study fatigue—these are boulders. By putting in the effort to push through them, you discover the gold of resilience, mastery, and confidence.</p>
    `,
    symphony: `
      <h4 style="color:var(--accent-sky); font-weight:700; margin-bottom:12px;">The Symphony of Silence</h4>
      <p>A young violinist was preparing for his life-changing academy audition. He practiced day and night, but his head was constantly filled with the noise of parent expectations, peer ranks, and self-doubt. He couldn't play without making mistakes.</p>
      <p>In desperation, he visited a wise music master. The master did not ask him to play. Instead, he led him to a quiet garden and said, "Listen to the space between the bird chirps. Listen to the quiet between the wind rustles."</p>
      <p>The violinist sat in silence for an hour. Slowly, the noise in his head subsided. The master whispered, "Music is not just notes; it is the silence between the notes that gives them beauty. If your mind is full of noise, your music will be empty."</p>
      <p>The violinist returned to his instrument with a quiet mind, and played the most beautiful, flawless symphony of his life.</p>
      <blockquote>Rest is not wasted time. The quiet breaks in your study schedule are what give your focus its power. Embrace the silence.</blockquote>
    `
  };

  const ACTIVITIES = {
    sensory: `
      <h5 style="color:var(--accent-emerald); font-weight:700; margin-bottom:10px;"><i class="fa-solid fa-eye"></i> 5-4-3-2-1 Sensory Grounding Guide</h5>
      <p>To ground yourself and dissolve rapid anxiety, look around you and slowly name:</p>
      <ul style="text-align:left; margin:12px auto; display:table; font-size:0.9rem; line-height:1.6; color:var(--text-main);">
        <li>👀 <strong>5</strong> things you can see (e.g., your pen, the light, a chair)</li>
        <li>✋ <strong>4</strong> things you can touch (e.g., your desk, your clothes, the floor)</li>
        <li>👂 <strong>3</strong> things you can hear (e.g., a fan humming, birds, clock ticking)</li>
        <li>👃 <strong>2</strong> things you can smell (e.g., paper pages, coffee, air)</li>
        <li>👅 <strong>1</strong> thing you can taste (e.g., freshness of water, toothpaste)</li>
      </ul>
      <p style="font-size:0.8rem; color:var(--text-muted); font-style:italic;">Grounding pulls your brain out of future-panic and anchors it in the physical present.</p>
    `,
    stretch: `
      <h5 style="color:var(--accent-sky); font-weight:700; margin-bottom:10px;"><i class="fa-solid fa-child-reaching"></i> 2-Min Somatic Neck & Shoulder Release</h5>
      <p>Release desk strain and physical stress immediately:</p>
      <ol style="text-align:left; margin:12px auto; display:table; font-size:0.9rem; line-height:1.6; color:var(--text-main);">
        <li>Drop your shoulders back and down. Let your hands rest on your lap.</li>
        <li>Gently tilt your right ear to your right shoulder. Hold for 3 deep breaths.</li>
        <li>Slowly roll your chin down to your chest, then to the left shoulder. Hold for 3 breaths.</li>
        <li>Interlace fingers behind your head, gently press your head back to open your chest.</li>
      </ol>
      <p style="font-size:0.8rem; color:var(--text-muted); font-style:italic;">Somatic stretching tells your nervous system that it is safe to relax.</p>
    `,
    audio: `
      <h5 style="color:var(--accent-purple); font-weight:700; margin-bottom:10px;"><i class="fa-solid fa-music"></i> Mind Soundscape Player</h5>
      <p>Close your eyes, breathe slow, and select a relaxing ambient soundscape:</p>
      <div style="margin:15px 0; display:flex; gap:10px; align-items:center; justify-content:center; flex-wrap:wrap;">
        <select id="select-relax-track" style="background:rgba(0,0,0,0.3); border:1px solid var(--border-color); border-radius:var(--radius-sm); padding:8px 12px; color:var(--text-main); outline:none; max-width:250px;">
          <option value="1">Zen Garden (Track 1)</option>
          <option value="2">Forest Rain (Track 2)</option>
          <option value="3">Ocean Breeze (Track 3)</option>
          <option value="4">Lo-Fi Study (Track 4)</option>
          <option value="5">Deep Sleep (Track 5)</option>
          <option value="6">Healing Harp (Track 6)</option>
          <option value="7">Aura Whispers (Track 7)</option>
          <option value="8">Cosmic Space (Track 8)</option>
          <option value="9">Acoustic Wind (Track 9)</option>
          <option value="10">Morning Piano (Track 10)</option>
        </select>
        <button type="button" id="btn-play-soundscape" class="btn btn-sm" style="display:inline-flex; align-items:center; gap:8px; cursor:pointer; background:rgba(99,102,241,0.15); border:1px solid var(--accent-indigo); color:var(--text-main);"><i class="fa-solid fa-play"></i> Play Relaxing Music</button>
      </div>
      <p style="font-size:0.85rem; color:var(--text-muted); font-style:italic;">Soundscapes promote alpha wave production in the brain, helping you transition from stressful study to quiet rest.</p>
    `,
    gratitude: `
      <h5 style="color:var(--accent-rose); font-weight:700; margin-bottom:10px;"><i class="fa-solid fa-heart"></i> Gratitude Mind Anchor</h5>
      <p>Focusing on positives resets stress hormones. Name three minor things you are grateful for:</p>
      <ul style="text-align:left; margin:12px auto; display:table; font-size:0.9rem; line-height:1.6; color:var(--text-main);">
        <li>🍃 A topic or concept you understand better today.</li>
        <li>☕ A warm tea, coffee, or fresh water.</li>
        <li>🌟 Your resilience—the fact that you keep trying and learning.</li>
      </ul>
      <p style="font-size:0.8rem; color:var(--text-muted); font-style:italic;">Gratitude re-trains the brain's threat-detection network to recognize safety.</p>
    `,
    eyerest: `
      <h5 style="color:var(--accent-amber); font-weight:700; margin-bottom:10px;"><i class="fa-solid fa-eye-slash"></i> 20-20-20 Eye Rest Reset</h5>
      <p>To relieve study-induced eye strain, look away from your screen at an object 20 feet away for 20 seconds.</p>
      <div style="margin:20px 0;">
        <div id="eye-timer-display" style="font-size:2.5rem; font-weight:800; color:var(--accent-amber); margin: 10px 0;">20s</div>
        <button type="button" id="btn-start-eye-timer" class="btn btn-sm btn-indigo" style="margin-top:10px;">Start Rest Cycle</button>
      </div>
      <p style="font-size:0.8rem; color:var(--text-muted); font-style:italic;">This exercise is highly recommended by doctors to relax the focal muscles inside the eye.</p>
    `,
    braindump: `
      <h5 style="color:var(--accent-rose); font-weight:700; margin-bottom:10px;"><i class="fa-solid fa-trash-arrow-up"></i> 3-Min Brain Dump Triage</h5>
      <p>Pour out any stressful thoughts, exam fears, or mental clutter. Once you're done, let them go.</p>
      <div style="margin:15px 0;">
        <textarea id="braindump-input" placeholder="Type all your syllabus worries, exam pressure, parent expectations here... write as fast as you want..." style="width:100%; min-height:100px; background:rgba(0,0,0,0.25); border:1px solid var(--border-color); color:var(--text-main); font-family:inherit; padding:10px; border-radius:6px; resize:none; transition: opacity 2s ease-out, filter 2s ease-out; outline:none;"></textarea>
        <button type="button" id="btn-release-dump" class="btn btn-sm btn-danger" style="margin-top:12px;"><i class="fa-solid fa-wind"></i> Dump & Let Go</button>
      </div>
      <p style="font-size:0.8rem; color:var(--text-muted); font-style:italic;">Offloading working memory onto screen helps break loops of study anxiety.</p>
    `,
    colorbreath: `
      <h5 style="color:var(--accent-sky); font-weight:700; margin-bottom:10px;"><i class="fa-solid fa-palette"></i> Color Breathing Visualization</h5>
      <p>Select a soothing breathing visualization shade that represents your focus intent:</p>
      <div style="display:flex; justify-content:center; gap:15px; margin:20px 0;">
        <button type="button" class="color-dot" data-color="#0ea5e9" style="width:36px; height:36px; border-radius:50%; background:#0ea5e9; border:3px solid rgba(255,255,255,0.2); cursor:pointer;" title="Calm Sky Blue"></button>
        <button type="button" class="color-dot" data-color="#10b981" style="width:36px; height:36px; border-radius:50%; background:#10b981; border:3px solid rgba(255,255,255,0.2); cursor:pointer;" title="Fresh Emerald Green"></button>
        <button type="button" class="color-dot" data-color="#a855f7" style="width:36px; height:36px; border-radius:50%; background:#a855f7; border:3px solid rgba(255,255,255,0.2); cursor:pointer;" title="Deep Purple Sage"></button>
        <button type="button" class="color-dot" data-color="#f43f5e" style="width:36px; height:36px; border-radius:50%; background:#f43f5e; border:3px solid rgba(255,255,255,0.2); cursor:pointer;" title="Warm Rose Pink"></button>
      </div>
      <p style="font-size:0.9rem; color:var(--text-main); line-height:1.5;">Inhale the selected color to symbolize calm/strength. Exhale gray to release tension.</p>
      <p style="font-size:0.8rem; color:var(--text-muted); font-style:italic;">Colors help direct visual attention, keeping your breathing pacing steady.</p>
    `,
    pmr: `
      <h5 style="color:var(--accent-purple); font-weight:700; margin-bottom:10px;"><i class="fa-solid fa-dumbbell"></i> Progressive Muscle Relaxation (PMR)</h5>
      <p>Relax desk-posture physical strain step-by-step:</p>
      <div style="margin:20px 0; min-height:120px; display:flex; flex-direction:column; justify-content:center; align-items:center; background:rgba(0,0,0,0.15); border:1px solid var(--border-color); padding:15px; border-radius:8px;">
        <h6 id="pmr-step-title" style="color:var(--accent-purple); font-weight:700; font-size:1rem; margin-bottom:6px;">Step 1: Shoulders & Neck</h6>
        <p id="pmr-step-text" style="font-size:0.9rem; line-height:1.5; color:var(--text-main); margin:0;">Inhale and shrug your shoulders up to your ears. Tense them tightly for 5 seconds... then exhale and drop them completely. Feel the relaxation.</p>
      </div>
      <div style="display:flex; justify-content:center; gap:10px;">
        <button type="button" id="btn-pmr-prev" class="btn btn-sm btn-secondary" disabled>Prev</button>
        <button type="button" id="btn-pmr-next" class="btn btn-sm btn-indigo">Next Step</button>
      </div>
    `
  };

  const pmrSteps = [
    { title: "Step 1: Shoulders & Neck", text: "Inhale and shrug your shoulders up to your ears. Tense them tightly for 5 seconds... then exhale and drop them completely. Feel the relaxation." },
    { title: "Step 2: Hands & Arms", text: "Clench both fists tightly, tensing your forearms and biceps. Hold for 5 seconds... then release. Feel your fingers and arms loosen." },
    { title: "Step 3: Jaw & Face", text: "Squeeze your eyes shut and clench your jaw tightly. Hold the tension for 5 seconds... then open your mouth and relax all facial muscles." },
    { title: "Step 4: Feet & Legs", text: "Curl your toes downward and tense your calf muscles. Hold for 5 seconds... then release. Let your feet sink comfortably into the floor." }
  ];

  // Tab switching
  if (UI.btnOasisActivities && UI.btnOasisStories) {
    UI.btnOasisActivities.addEventListener('click', () => {
      UI.btnOasisActivities.style.background = 'rgba(99,102,241,0.15)';
      UI.btnOasisActivities.style.borderColor = 'var(--accent-indigo)';
      UI.btnOasisActivities.style.color = 'var(--text-main)';

      UI.btnOasisStories.style.background = 'rgba(255,255,255,0.03)';
      UI.btnOasisStories.style.borderColor = 'var(--border-color)';
      UI.btnOasisStories.style.color = 'var(--text-muted)';

      UI.paneOasisActivities.classList.remove('hidden');
      UI.paneOasisStories.classList.add('hidden');
    });

    UI.btnOasisStories.addEventListener('click', () => {
      UI.btnOasisStories.style.background = 'rgba(99,102,241,0.15)';
      UI.btnOasisStories.style.borderColor = 'var(--accent-indigo)';
      UI.btnOasisStories.style.color = 'var(--text-main)';

      UI.btnOasisActivities.style.background = 'rgba(255,255,255,0.03)';
      UI.btnOasisActivities.style.borderColor = 'var(--border-color)';
      UI.btnOasisActivities.style.color = 'var(--text-muted)';

      UI.paneOasisStories.classList.remove('hidden');
      UI.paneOasisActivities.classList.add('hidden');
    });
  }

  // Activities Trigger
  if (UI.recActivityBtns) {
    UI.recActivityBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        const actKey = btn.dataset.act;
        const html = ACTIVITIES[actKey];
        if (html && UI.oasisActivityDisplay) {
          UI.oasisActivityDisplay.innerHTML = html;
          UI.oasisActivityDisplay.classList.remove('hidden');
          UI.oasisActivityDisplay.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          
          // Reset local variables if switching
          if (actKey === 'pmr') {
            currentPmrIdx = 0;
          }
          // Set color breath color dot state if loaded
          if (actKey === 'colorbreath') {
            const breathingInner = document.querySelector('.breathing-circle-inner');
            const currentColor = breathingInner ? breathingInner.style.backgroundColor || '#0ea5e9' : '#0ea5e9';
            const targetDot = UI.oasisActivityDisplay.querySelector(`.color-dot[data-color="${currentColor}"]`);
            if (targetDot) {
              targetDot.style.borderColor = '#fff';
            }
          }
        }
      });
    });
  }

  // Audio Playback & Track Change logic
  let activeRelaxSongNum = 8; // Default
  if (UI.oasisActivityDisplay && UI.audioRelax) {
    UI.oasisActivityDisplay.addEventListener('click', (e) => {
      const playBtn = e.target.closest('#btn-play-soundscape');
      if (playBtn) {
        if (UI.audioRelax.paused) {
          // Sync with dropdown if it exists
          const selectTrack = document.getElementById('select-relax-track');
          if (selectTrack) {
            activeRelaxSongNum = parseInt(selectTrack.value, 10);
            UI.audioRelax.src = `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${activeRelaxSongNum}.mp3`;
          }
          UI.audioRelax.play();
          playBtn.innerHTML = `<i class="fa-solid fa-pause"></i> Pause Soundscape`;
          playBtn.style.background = 'var(--accent-rose)';
          playBtn.style.borderColor = 'var(--accent-rose)';
          showToast(`Playing relaxing ambient track ${activeRelaxSongNum}...`);
        } else {
          UI.audioRelax.pause();
          playBtn.innerHTML = `<i class="fa-solid fa-play"></i> Play Relaxing Music`;
          playBtn.style.background = 'rgba(99,102,241,0.15)';
          playBtn.style.borderColor = 'var(--accent-indigo)';
          showToast("Soundscape paused.");
        }
      }
    });

    UI.oasisActivityDisplay.addEventListener('change', (e) => {
      const selectTrack = e.target.closest('#select-relax-track');
      if (selectTrack) {
        activeRelaxSongNum = parseInt(selectTrack.value, 10);
        const isPlaying = !UI.audioRelax.paused;
        UI.audioRelax.src = `https://www.soundhelix.com/examples/mp3/SoundHelix-Song-${activeRelaxSongNum}.mp3`;
        
        const playBtn = document.getElementById('btn-play-soundscape');
        if (isPlaying) {
          UI.audioRelax.play();
          showToast(`Now playing track ${activeRelaxSongNum}...`);
          if (playBtn) {
            playBtn.innerHTML = `<i class="fa-solid fa-pause"></i> Pause Soundscape`;
            playBtn.style.background = 'var(--accent-rose)';
            playBtn.style.borderColor = 'var(--accent-rose)';
          }
        } else {
          showToast(`Selected track ${activeRelaxSongNum}. Click Play to start.`);
        }
      }
    });
  }

  // Eye Rest 20s Timer interactive logic
  let eyeTimerInterval = null;
  if (UI.oasisActivityDisplay) {
    UI.oasisActivityDisplay.addEventListener('click', (e) => {
      const startTimerBtn = e.target.closest('#btn-start-eye-timer');
      if (startTimerBtn) {
        let seconds = 20;
        const timerDisplay = document.getElementById('eye-timer-display');
        startTimerBtn.disabled = true;
        startTimerBtn.textContent = "Focusing...";
        
        if (eyeTimerInterval) clearInterval(eyeTimerInterval);
        
        eyeTimerInterval = setInterval(() => {
          seconds--;
          if (timerDisplay) {
            timerDisplay.textContent = `${seconds}s`;
          }
          if (seconds <= 0) {
            clearInterval(eyeTimerInterval);
            if (timerDisplay) {
              timerDisplay.textContent = "Done! 🍃";
            }
            startTimerBtn.disabled = false;
            startTimerBtn.textContent = "Restart Cycle";
            showToast("Eye rest complete! Your eyes thank you.");
            // Play a soft chime
            const chime = document.getElementById('audio-exhale');
            if (chime) {
              chime.currentTime = 0;
              chime.volume = 0.15;
              chime.play().catch(() => {});
            }
          }
        }, 1000);
      }
    });
  }

  // Brain Dump worries fade-out logic
  if (UI.oasisActivityDisplay) {
    UI.oasisActivityDisplay.addEventListener('click', (e) => {
      const releaseBtn = e.target.closest('#btn-release-dump');
      if (releaseBtn) {
        const textarea = document.getElementById('braindump-input');
        if (textarea && textarea.value.trim()) {
          releaseBtn.disabled = true;
          
          // Animate text fading out to symbolize releasing worries
          textarea.style.opacity = '0';
          textarea.style.filter = 'blur(10px)';
          showToast("Releasing your worries into the wind...");
          
          setTimeout(() => {
            textarea.value = '';
            textarea.style.opacity = '1';
            textarea.style.filter = 'none';
            releaseBtn.disabled = false;
            showToast("Your mind is cleared. Focus on the next small task.");
            
            const chime = document.getElementById('audio-inhale');
            if (chime) {
              chime.currentTime = 0;
              chime.volume = 0.15;
              chime.play().catch(() => {});
            }
          }, 2000);
        } else {
          showToast("Please type out some mental clutter first.");
        }
      }
    });
  }

  // Color Breathing visualizer updater
  if (UI.oasisActivityDisplay) {
    UI.oasisActivityDisplay.addEventListener('click', (e) => {
      const colorDot = e.target.closest('.color-dot');
      if (colorDot) {
        const color = colorDot.dataset.color;
        const dots = UI.oasisActivityDisplay.querySelectorAll('.color-dot');
        dots.forEach(d => {
          d.style.borderColor = 'rgba(255,255,255,0.2)';
        });
        colorDot.style.borderColor = '#fff';
        
        // Sync color breathing with visualizer
        const breathingInner = document.querySelector('.breathing-circle-inner');
        const breathingOuter = document.getElementById('breathing-circle');
        if (breathingInner) {
          breathingInner.style.backgroundColor = color;
        }
        if (breathingOuter) {
          breathingOuter.style.boxShadow = `0 0 35px ${color}`;
        }
        showToast("Breathe-Sync visualizer color customized!");
      }
    });
  }

  // PMR Step-by-Step interactive guide
  let currentPmrIdx = 0;
  if (UI.oasisActivityDisplay) {
    UI.oasisActivityDisplay.addEventListener('click', (e) => {
      const nextBtn = e.target.closest('#btn-pmr-next');
      const prevBtn = e.target.closest('#btn-pmr-prev');
      
      if (nextBtn || prevBtn) {
        if (nextBtn) currentPmrIdx++;
        if (prevBtn) currentPmrIdx--;
        
        const titleEl = document.getElementById('pmr-step-title');
        const textEl = document.getElementById('pmr-step-text');
        const nextButton = document.getElementById('btn-pmr-next');
        const prevButton = document.getElementById('btn-pmr-prev');
        
        if (titleEl && textEl && nextButton && prevButton) {
          titleEl.textContent = pmrSteps[currentPmrIdx].title;
          textEl.textContent = pmrSteps[currentPmrIdx].text;
          
          prevButton.disabled = (currentPmrIdx === 0);
          nextButton.disabled = (currentPmrIdx === pmrSteps.length - 1);
          
          if (nextBtn) {
            showToast("Next PMR exercise loaded.");
          } else {
            showToast("Previous PMR exercise loaded.");
          }
        }
      }
    });
  }

  // Story Trigger
  if (UI.selectOasisStory && UI.oasisStoryDisplay) {
    UI.selectOasisStory.addEventListener('change', (e) => {
      const storyKey = e.target.value;
      const html = STORIES[storyKey];
      if (html) {
        UI.oasisStoryDisplay.innerHTML = html;
      }
    });

    // Load initial story
    UI.oasisStoryDisplay.innerHTML = STORIES.bamboo;
  }
}

function renderSyllabusChecklist(checklist) {
  if (!Array.isArray(checklist) || checklist.length === 0) return;

  UI.checklistContainer.innerHTML = '';
  
  const wrapper = document.createElement('div');
  wrapper.className = 'deconstruct-checklist';

  checklist.forEach((item, index) => {
    const card = document.createElement('div');
    card.className = 'checklist-card';
    card.id = `checklist-task-${index}`;

    card.innerHTML = `
      <input type="checkbox" class="checklist-cb" id="cb-${index}">
      <div class="checklist-details">
        <div class="checklist-title-row">
          <h4>${escapeHTML(item.task)}</h4>
          <span class="checklist-duration"><i class="fa-regular fa-clock"></i> ${escapeHTML(item.duration)}</span>
        </div>
        <p class="checklist-tip">💡 Tip: ${escapeHTML(item.tip)}</p>
      </div>
    `;

    // Click checkbox callback
    const cb = card.querySelector('.checklist-cb');
    cb.addEventListener('change', (e) => {
      if (e.target.checked) {
        card.classList.add('done');
        
        // Trigger a tiny mini confetti from target card position
        triggerConfettiFromElement(e.target);
      } else {
        card.classList.remove('done');
      }

      // Check if all are completed to celebrate
      const allCbs = wrapper.querySelectorAll('.checklist-cb');
      const allChecked = Array.from(allCbs).every(box => box.checked);
      if (allChecked) {
        showToast("Checklist fully completed! Amazing focus!");
        triggerDashboardConfetti();
      }
    });

    wrapper.appendChild(card);
  });

  UI.checklistContainer.appendChild(wrapper);
}

// ==========================================================================
// Helper Utilities
// ==========================================================================
function setLoadingState(buttonEl, isLoading) {
  const text = buttonEl.querySelector('.btn-text');
  const spinner = buttonEl.querySelector('.spinner');

  if (isLoading) {
    buttonEl.disabled = true;
    if (text) text.classList.add('hidden');
    if (spinner) spinner.classList.remove('hidden');
  } else {
    buttonEl.disabled = false;
    if (text) text.classList.remove('hidden');
    if (spinner) spinner.classList.add('hidden');
  }
}

function showToast(message) {
  // Simple toast alert
  const toast = document.createElement('div');
  toast.style.position = 'fixed';
  toast.style.bottom = '20px';
  toast.style.left = '50%';
  toast.style.transform = 'translateX(-50%) translateY(20px)';
  toast.style.background = 'rgba(99, 102, 241, 0.95)';
  toast.style.color = '#fff';
  toast.style.padding = '12px 24px';
  toast.style.borderRadius = '30px';
  toast.style.fontSize = '0.9rem';
  toast.style.fontWeight = '600';
  toast.style.boxShadow = '0 10px 25px rgba(0,0,0,0.3)';
  toast.style.zIndex = '99999';
  toast.style.transition = 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
  toast.style.opacity = '0';
  toast.textContent = message;

  document.body.appendChild(toast);

  // Force reflow
  toast.offsetHeight;

  toast.style.transform = 'translateX(-50%) translateY(0)';
  toast.style.opacity = '1';

  setTimeout(() => {
    toast.style.transform = 'translateX(-50%) translateY(20px)';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 300);
  }, 2500);
}

// Celebratory Confetti triggers
function triggerDashboardConfetti() {
  const container = document.createElement('div');
  container.id = 'confetti-container';
  document.body.appendChild(container);
  
  const colors = ['#10b981', '#a855f7', '#6366f1', '#f43f5e', '#f59e0b', '#0ea5e9'];
  
  for (let i = 0; i < 70; i++) {
    const piece = document.createElement('div');
    piece.className = 'confetti-piece';
    piece.style.left = `${Math.random() * 100}vw`;
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    
    const size = Math.random() * 7 + 5;
    piece.style.width = `${size}px`;
    piece.style.height = `${size}px`;
    piece.style.borderRadius = Math.random() > 0.5 ? '50%' : '0%';
    
    piece.style.animationDuration = `${Math.random() * 2 + 1.2}s`;
    piece.style.animationDelay = `${Math.random() * 0.3}s`;
    
    container.appendChild(piece);
  }

  // Remove container after animation finishes
  setTimeout(() => container.remove(), 3500);
}

function triggerConfettiFromElement(element) {
  const rect = element.getBoundingClientRect();
  const colors = ['#10b981', '#34d399', '#059669'];
  
  const container = document.createElement('div');
  container.style.position = 'fixed';
  container.style.top = '0';
  container.style.left = '0';
  container.style.width = '100%';
  container.style.height = '100%';
  container.style.pointerEvents = 'none';
  container.style.zIndex = '99999';
  document.body.appendChild(container);

  for (let i = 0; i < 15; i++) {
    const piece = document.createElement('div');
    piece.style.position = 'absolute';
    piece.style.width = '6px';
    piece.style.height = '6px';
    piece.style.borderRadius = '50%';
    piece.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
    piece.style.left = `${rect.left + rect.width / 2}px`;
    piece.style.top = `${rect.top + rect.height / 2}px`;
    
    const angle = Math.random() * Math.PI * 2;
    const velocity = Math.random() * 40 + 20;
    const destX = Math.cos(angle) * velocity;
    const destY = Math.sin(angle) * velocity - 30; // initial pop upwards

    piece.animate([
      { transform: 'translate(0, 0)', opacity: 1 },
      { transform: `translate(${destX}px, ${destY}px)`, opacity: 0 }
    ], {
      duration: 600 + Math.random() * 400,
      easing: 'cubic-bezier(0.1, 0.8, 0.3, 1)',
      fill: 'forwards'
    });

    container.appendChild(piece);
  }

  setTimeout(() => container.remove(), 1200);
}

// Start application
document.addEventListener('DOMContentLoaded', init);
