const express = require('express');
const path = require('path');
const compression = require('compression');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(compression());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public'), {
  maxAge: '1d', // Cache static assets for 1 day
  etag: true
}));

/**
 * Calls the Gemini API with a given prompt and optional system instructions.
 * Enforces JSON response type.
 * @param {string} prompt The main user instruction prompt.
 * @param {string} systemInstruction The system behavior instruction guidelines.
 * @returns {Promise<Object>} The parsed JSON response object.
 */
async function callGemini(prompt, systemInstruction = '') {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is missing.");
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
  
  const requestBody = {
    contents: [
      {
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      responseMimeType: "application/json"
    }
  };

  if (systemInstruction) {
    requestBody.systemInstruction = {
      parts: [{ text: systemInstruction }]
    };
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(requestBody)
  });

  if (!response.ok) {
    const errorText = await response.text();
    console.error(`Gemini API Error: Status ${response.status}, Details: ${errorText}`);
    throw new Error(`Gemini API returned status ${response.status}`);
  }

  const data = await response.json();
  const responseText = data.candidates?.[0]?.content?.parts?.[0]?.text;
  
  if (!responseText) {
    throw new Error("Empty response received from Gemini API");
  }

  return JSON.parse(responseText.trim());
}

/**
 * POST /api/analyze-journal
 * Analyzes the student's journal entry for stress level, triggers, and recommendations.
 */
app.post('/api/analyze-journal', async (req, res) => {
  const { text, mood } = req.body;

  if (!text || typeof text !== 'string' || !text.trim()) {
    return res.status(400).json({ error: "Journal entry content is required and must be a valid string." });
  }

  const cleanText = text.trim().substring(0, 5000); // Prevent overflow XSS/DDoS payloads
  const cleanMood = typeof mood === 'string' ? mood.substring(0, 50) : 'balanced';

  const prompt = `
  Analyze the following journal entry written by a student preparing for competitive/board exams. The student self-selected mood is: "${cleanMood}".
  
  Student's Journal Entry:
  "${cleanText}"

  You must respond in valid JSON format only, matching this structure:
  {
    "sentiment": "A warm, deeply empathetic 1-2 sentence description of the user's emotional state, acknowledging their struggles without sounding clinical or robotic.",
    "stressScore": 7, // An integer score from 1 (completely calm) to 10 (critical panic/burnout) based on analysis
    "triggers": ["list item 1", "list item 2"], // Identify specific sources of stress (e.g. syllabus overwhelm, exam pressure, mock tests, sleep deprivation, peer comparison, loneliness)
    "recommendations": ["coping strategy 1", "coping strategy 2"] // 2-3 specific, actionable, student-friendly coping strategies
  }
  `;

  const systemInstruction = "You are a professional, empathetic mental wellness analyzer specializing in adolescent and young adult study stress. Your goal is to identify core stressors and provide comforting, actionable coping advice.";

  try {
    const result = await callGemini(prompt, systemInstruction);
    res.json(result);
  } catch (error) {
    console.error("Journal Analysis Request Failed:", error);
    // Graceful fallback mock response to prevent application failure
    const fallbackResponse = getJournalFallback(cleanText, cleanMood);
    res.json(fallbackResponse);
  }
});

/**
 * POST /api/chat
 * Empathetic Wellness Chat Companion API.
 * Detects severe mental distress or self-harm indications.
 */
app.post('/api/chat', async (req, res) => {
  const { history, message } = req.body;

  if (!message || typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ error: "Message is required and must be a valid string." });
  }

  const cleanMessage = message.trim().substring(0, 1000); // Limit input length
  const cleanHistory = Array.isArray(history) ? history.map(h => ({
    role: typeof h.role === 'string' ? h.role.substring(0, 20) : '',
    content: typeof h.content === 'string' ? h.content.substring(0, 1000) : ''
  })).filter(h => h.role && h.content) : [];

  // Construct chat prompt with conversation context
  let historyPrompt = "";
  if (cleanHistory.length > 0) {
    historyPrompt = cleanHistory.map(msg => `${msg.role === 'user' ? 'Student' : 'Aura'}: ${msg.content}`).join('\n') + '\n';
  }
  
  const prompt = `
  You are Aura, an empathetic, positive, and non-judgmental digital wellness companion for students preparing for high-stakes competitive exams (like JEE, NEET, board exams). 
  You speak in a warm, peer-like, encouraging tone. You do not give preachy lectures, medical diagnoses, or study advice. Instead, you validate their emotions, offer calming micro-exercises, and encourage gentle self-care.
  
  Conversation History:
  ${historyPrompt}
  Student: "${cleanMessage}"

  Analyze the student's message and determine if they are in extreme mental distress or indicating self-harm (e.g., feelings of wishing to disappear, severe hopelessness, self-harm keywords).
  
  Respond in valid JSON format matching this structure:
  {
    "reply": "Empathetic chat response goes here. Use friendly, conversational language. Keep it between 2 to 4 sentences.",
    "distressFlag": false // Set to true ONLY if severe clinical distress or self-harm keywords are detected. Otherwise set to false.
  }
  `;

  const systemInstruction = "You are Aura, a friendly, warm, peer-support bot for students. Be encouraging, light-hearted but deeply supportive, and alert to self-harm indicators.";

  try {
    const result = await callGemini(prompt, systemInstruction);
    res.json(result);
  } catch (error) {
    console.error("Chat Request Failed (using dynamic fallback):", error);
    const fallbackResponse = getChatFallback(cleanMessage, cleanHistory);
    res.json(fallbackResponse);
  }
});

/**
 * POST /api/coping/generate-meditation
 * Generates a guided meditation script customized to active stress triggers.
 */
app.post('/api/coping/generate-meditation', async (req, res) => {
  const { stressScore, triggers } = req.body;

  // Input sanitization and bounds check
  const cleanScore = Math.min(Math.max(parseInt(stressScore, 10) || 5, 1), 10);
  const cleanTriggers = Array.isArray(triggers)
    ? triggers.map(t => typeof t === 'string' ? t.substring(0, 100).trim() : '').filter(Boolean)
    : [];

  const prompt = `
  Generate a customized 1-minute guided mindfulness or visualization script for a student.
  - Stress Level: ${cleanScore}/10
  - Stress Triggers: ${cleanTriggers.length > 0 ? cleanTriggers.join(', ') : 'general exam stress'}

  Create a warm, relaxing, and supportive meditation script. Focus on breathing, grounding, and releasing physical tension.
  
  Respond in valid JSON format matching this structure:
  {
    "title": "A short soothing title for the meditation",
    "script": "The full guided script. Keep it around 150-200 words, punctuated with ellipsis (...) for pauses. Use a warm, soothing tone."
  }
  `;

  try {
    const result = await callGemini(prompt, "You are a calming mindfulness and meditation guide.");
    res.json(result);
  } catch (error) {
    console.error("Meditation Generation Failed (using dynamic fallback):", error);
    const fallbackResponse = getMeditationFallback(cleanScore, cleanTriggers);
    res.json(fallbackResponse);
  }
});

/**
 * POST /api/coping/deconstruct-syllabus
 * Breaks a syllabus topic into bite-sized Pomodoro tasks.
 */
app.post('/api/coping/deconstruct-syllabus', async (req, res) => {
  const { subject, topic } = req.body;

  if (!subject || typeof subject !== 'string' || !subject.trim() ||
      !topic || typeof topic !== 'string' || !topic.trim()) {
    return res.status(400).json({ error: "Subject and topic are required and must be valid strings." });
  }

  const cleanSubject = subject.trim().substring(0, 100);
  const cleanTopic = topic.trim().substring(0, 200);

  const prompt = `
  A student is feeling completely overwhelmed by the topic "${cleanTopic}" in "${cleanSubject}".
  Break down this topic into 3-4 micro-tasks that can be completed in under 25 minutes each (Pomodoro style). Make them extremely actionable, simple, and low-friction to build momentum.
  
  Respond in valid JSON format matching this structure:
  {
    "checklist": [
      {
        "task": "Specific, bite-sized study task (e.g. read 2 pages, do 3 solved examples, sketch 1 diagram)",
        "duration": "Estimated time in minutes (e.g. 15 mins)",
        "tip": "A quick tip on how to keep this task easy and focused"
      }
    ]
  }
  `;

  try {
    const result = await callGemini(prompt, "You are an expert academic coach who helps students overcome study block and exam anxiety by breaking down complex concepts.");
    res.json(result);
  } catch (error) {
    console.error("Syllabus Deconstruction Failed:", error);
    res.json({
      checklist: [
        {
          task: `Write down the 3 most essential definitions/formulas of ${cleanTopic} on a single card.`,
          duration: "15 mins",
          tip: "Keep it simple. Don't worry about memorizing, just get it on paper."
        },
        {
          task: `Go through 2 solved practice questions step-by-step.`,
          duration: "20 mins",
          tip: "Analyze the solution steps rather than solving it from scratch."
        },
        {
          task: `Explain the core concept out loud in 2 sentences as if explaining to a 10-year-old.`,
          duration: "10 mins",
          tip: "This uses the Feynman technique to solidify understanding quickly."
        }
      ]
    });
  }
});

// Single Page App wildcard route
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Fallback logic for Journal analysis
function getJournalFallback(text, mood) {
  const lowercaseText = text.toLowerCase();
  let detectedTriggers = [];
  let recommendations = [];
  let score = 5;

  if (lowercaseText.includes('test') || lowercaseText.includes('exam') || lowercaseText.includes('mock')) {
    detectedTriggers.push("Mock Test Anxiety");
    recommendations.push("Remember: Mock tests are diagnostic tools, not final verdicts on your potential.");
    recommendations.push("Schedule a 10-minute review of wrong answers, then close the books.");
    score += 2;
  }
  if (lowercaseText.includes('syllabus') || lowercaseText.includes('portion') || lowercaseText.includes('physics') || lowercaseText.includes('chemistry') || lowercaseText.includes('math')) {
    detectedTriggers.push("Syllabus Overwhelm");
    recommendations.push("Use the Syllabus Micro-Planner in the Coping Hub to break your topics into 15-minute intervals.");
    recommendations.push("Focus on high-weightage chapters first instead of chasing 100% completion.");
    score += 1;
  }
  if (lowercaseText.includes('sleep') || lowercaseText.includes('tired') || lowercaseText.includes('night') || lowercaseText.includes('exhausted')) {
    detectedTriggers.push("Sleep Deprivation");
    recommendations.push("Set a hard screen-curfew 30 minutes before sleep.");
    recommendations.push("Try the Breathe-Sync tool at 4-7-8 setting before closing your eyes.");
    score += 2;
  }
  if (lowercaseText.includes('friend') || lowercaseText.includes('peer') || lowercaseText.includes('marks') || lowercaseText.includes('better')) {
    detectedTriggers.push("Peer Comparison");
    recommendations.push("Limit group-chat exam discussions that trigger comparison.");
    recommendations.push("Write down 2 things you did better today than last week.");
    score += 1;
  }

  if (detectedTriggers.length === 0) {
    detectedTriggers.push("Study Fatigue");
    recommendations.push("Take a physical movement break: step outside or stretch for 5 minutes.");
    recommendations.push("Hydrate and rest your eyes from screens.");
  }

  if (mood === 'exhausted' || mood === 'overwhelmed') {
    score = Math.max(score, 7);
  } else if (mood === 'vibrant' || mood === 'radiant') {
    score = Math.min(score, 3);
  }

  score = Math.min(Math.max(score, 1), 10);

  return {
    sentiment: "You're pouring a lot of effort into your preparation, and it's completely normal to feel the weight of these expectations. Be proud of taking this moment to reflect.",
    stressScore: score,
    triggers: detectedTriggers,
    recommendations: recommendations
  };
}

// Fallback logic for Chat Companion (Aura) when Gemini key is rate-limited or depleted
function getChatFallback(message, history) {
  const lowercase = message.toLowerCase();
  let reply = "";
  let distressFlag = false;

  // Check for severe distress / self-harm triggers
  if (
    lowercase.includes("self-harm") || 
    lowercase.includes("suicide") || 
    lowercase.includes("end my life") || 
    lowercase.includes("kill myself") || 
    lowercase.includes("wish i was dead") ||
    lowercase.includes("give up completely") ||
    lowercase.includes("disappear")
  ) {
    distressFlag = true;
    reply = "I'm hearing how much pain you're in, and I want you to know you don't have to carry this alone. Please take a moment to look at the professional support banner above—there are people who want to listen and help you through this very moment.";
    return { reply, distressFlag };
  }

  // Conversational response mappings based on key stressors
  if (lowercase.includes("test") || lowercase.includes("mock") || lowercase.includes("score") || lowercase.includes("marks") || lowercase.includes("rank")) {
    reply = "Mock test scores can feel like a direct reflection of your worth, but they are truly just diagnostic practice. Let's look at it as a roadmap of what to tweak next, rather than a final grade. You are growing with every single test.";
  } else if (lowercase.includes("burnout") || lowercase.includes("exhausted") || lowercase.includes("tired") || lowercase.includes("break") || lowercase.includes("sleep") || lowercase.includes("fatigue")) {
    reply = "It sounds like study fatigue has set in, and that is a clear signal from your body. Pushing through exhaustion usually hurts more than it helps. What if we schedule a hard screen-off rest for 20 minutes? You've earned it.";
  } else if (lowercase.includes("parent") || lowercase.includes("mother") || lowercase.includes("father") || lowercase.includes("family") || lowercase.includes("expect") || lowercase.includes("pressure")) {
    reply = "Family expectations are one of the heaviest burdens during exam prep. While their pressure often comes from a place of care, it can feel like a constant weight. Remember, your career is a long journey and you are the one walking it. You are doing great.";
  } else if (lowercase.includes("anxious") || lowercase.includes("panic") || lowercase.includes("nervous") || lowercase.includes("scared") || lowercase.includes("scaring")) {
    reply = "Anxiety can feel like a physical wave. When it hits, try checking out our Breathe-Sync tool in the Coping Hub. Setting it to Box Breathing for 2 minutes can help bring your heart rate and racing thoughts back to center.";
  } else if (lowercase.includes("syllabus") || lowercase.includes("physics") || lowercase.includes("chemistry") || lowercase.includes("math") || lowercase.includes("study") || lowercase.includes("topic")) {
    reply = "Paralysis from a huge syllabus is very common. The key is to shrink your focus. Try using the Syllabus Micro-Planner to break the topic down into 15-minute intervals. Let's focus on the first small step together.";
  } else if (lowercase.includes("hello") || lowercase.includes("hi") || lowercase.includes("hey") || lowercase.includes("greetings")) {
    reply = "Hey! I'm Aura, your companion. I'm here to listen to the highs and lows of your exam journey. What's on your mind today?";
  } else {
    // Generate contextual responses based on history size
    const defaultReplies = [
      "I hear you. Preparing for these competitive milestones is a marathon, and the pressure is real. What's one small thing we can do to make things feel lighter today?",
      "That is completely valid. A lot of students tell me they feel the exact same way. How are you holding up physically? Have you had water or stepped outside today?",
      "I'm here with you. Let's take it one day, even one chapter, at a time. What part of your prep is feeling the most manageable right now?"
    ];
    const idx = (history && Array.isArray(history)) ? history.length % defaultReplies.length : 0;
    reply = defaultReplies[idx];
  }

  return { reply, distressFlag };
}

// Fallback logic for Meditation Scripts when Gemini API is rate-limited or depleted
function getMeditationFallback(stressScore, triggers) {
  const activeTriggers = Array.isArray(triggers) ? triggers : [];
  
  // 1. Mock Exam Stress / Scores
  if (activeTriggers.some(t => t.toLowerCase().includes('test') || t.toLowerCase().includes('exam') || t.toLowerCase().includes('mock') || t.toLowerCase().includes('score'))) {
    const mockExamScripts = [
      {
        title: "Mock Test Calming Anchor",
        script: "Find a comfortable seat... let your hands rest on your lap... take a deep breath in through your nose... and let it out with a sigh... release the weight of mock test scores and percentiles... you are not a rank, and you are not a number... you are a person of worth, growing step-by-step... inhale quiet confidence... exhale mock exam panic... feel the steady ground holding you... you are doing fine."
      },
      {
        title: "Test Day Visualization",
        script: "Close your eyes... imagine yourself sitting calmly in the exam hall... feel the cool desk, hear the quiet room... breathe in slowly, hold... and let it out... see yourself turning the pages with ease... you have done the practice... you know how to pace yourself... breathe in clarity... release test-day panic... you are in control."
      },
      {
        title: "Mock Score Detachment",
        script: "Take a quiet centering breath... realize that mock tests are diagnostic guideposts, not final verdicts... release any disappointment from today's scores... they are simply showing us where to review next... inhale patience with yourself... exhale self-doubt... you are doing fine."
      }
    ];
    return mockExamScripts[Math.floor(Math.random() * mockExamScripts.length)];
  }
  
  // 2. Syllabus Overwhelm / Portion Panic
  if (activeTriggers.some(t => t.toLowerCase().includes('syllabus') || t.toLowerCase().includes('overwhelm') || t.toLowerCase().includes('portion') || t.toLowerCase().includes('physics') || t.toLowerCase().includes('chemistry') || t.toLowerCase().includes('math'))) {
    const syllabusOverwhelmScripts = [
      {
        title: "Syllabus Release Meditation",
        script: "Sit back and soften your gaze... close your eyes if it feels safe... take a deep, slow inhale... and release... look at the giant syllabus in your mind, and gently picture it as simple clouds drifting away... you don't have to learn everything in this minute... focus only on this single breath... inhale clarity... exhale the pressure of completion... you are right here, and this present moment is manageable."
      },
      {
        title: "Study Block Release",
        script: "Breathe in deep, expansion... and let it out... when the syllabus feels like a mountain, remember: you only need to climb the next step... let go of the need to finish everything today... choose to focus on just one small topic... inhale focus... exhale syllabus overwhelm... you are safe and steady."
      }
    ];
    return syllabusOverwhelmScripts[Math.floor(Math.random() * syllabusOverwhelmScripts.length)];
  }
  
  // 3. Sleep Deprivation / Burnout / Fatigue
  if (activeTriggers.some(t => t.toLowerCase().includes('sleep') || t.toLowerCase().includes('tired') || t.toLowerCase().includes('night') || t.toLowerCase().includes('exhaust') || t.toLowerCase().includes('burnout'))) {
    const fatigueScripts = [
      {
        title: "Deep Restoration & Fatigue Release",
        script: "Let your shoulders drop away from your ears... unclench your jaw... breathe in slow... and let it carry away physical fatigue... the books can wait... your rest is a part of your study success, not an obstacle... visualize your brain recharging like a warm, soft light... inhale pure peace... exhale exam exhaustion... you have given your best today... let yourself rest."
      },
      {
        title: "Rest & Recharge Breath",
        script: "Close your eyes... rest your arms comfortably... let the strain in your eyes dissolve... breathe in fresh oxygen... and let it flow through your body... rest is not a waste of time... it is essential fuel... let go of any guilt about resting... inhale strength... exhale fatigue... rest now."
      }
    ];
    return fatigueScripts[Math.floor(Math.random() * fatigueScripts.length)];
  }
  
  // 4. Peer Pressure / Parental Expectations
  if (activeTriggers.some(t => t.toLowerCase().includes('parent') || t.toLowerCase().includes('peer') || t.toLowerCase().includes('comparison') || t.toLowerCase().includes('expect') || t.toLowerCase().includes('lonely') || t.toLowerCase().includes('pressure'))) {
    const pressureScripts = [
      {
        title: "Worth & Boundary Sanctuary",
        script: "Take a quiet moment just for yourself... ignore the marks of others, ignore the peer comparison... draw in a deep centering breath... and let go of external expectations... you are running your own race, on your own path... feel your heart beat... inhale self-acceptance... exhale the pressure to prove yourself to anyone else... you are enough, exactly as you are."
      },
      {
        title: "Comparison Release Anchor",
        script: "Inhale slowly, feeling your chest rise... and exhale... let go of what others are studying... let go of their mock scores and ranks... your journey is your own, and it is beautiful... comparison is a thief of joy... focus on your own progress... inhale self-worth... exhale comparison... you are doing fine."
      }
    ];
    return pressureScripts[Math.floor(Math.random() * pressureScripts.length)];
  }

  // 5. Default General Meditation scripts
  const defaultMeditation = [
    {
      title: "Quiet Focus Grounding",
      script: "Close your eyes... take a deep, slow breath in... hold it for three counts... and release... feel the touch of your feet on the ground... hear the quiet sounds around you... you are anchored in this moment... let study blocks and anxiety flow out of your body... inhale peaceful focus... exhale tension... you are ready."
    },
    {
      title: "Breath Space Anchor",
      script: "Find a comfortable position... let your shoulders drop... breathe in slowly through your nose, filling your lungs with fresh energy... and exhale slowly, letting go of mock test anxiety... feel the weight of your feet on the ground, anchoring you to this present moment... you are more than any test score... take another deep, centering breath... you are doing fine."
    },
    {
      title: "Mindfulness Space Anchor",
      script: "Inhale slowly... drop your shoulders... feel the air filling your lungs... exhale completely... focus on the rhythm of your breathing... everything else can wait for a minute... choose to be fully present right now... you are doing fine."
    }
  ];
  
  const idx = Math.floor(Math.random() * defaultMeditation.length);
  return defaultMeditation[idx];
}

if (process.env.NODE_ENV !== 'test') {
  app.listen(PORT, () => {
    console.log(`Aura server is running on port ${PORT}`);
  });
}

module.exports = app; // For testing
