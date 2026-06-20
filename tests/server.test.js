const request = require('supertest');
const app = require('../server');

// Mock fetch globally to prevent actual external Gemini API calls during tests
global.fetch = jest.fn();

describe('Aura Mental Wellness Tracker API Endpoints', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('POST /api/analyze-journal', () => {
    it('should return a 400 error if journal text is missing', async () => {
      const response = await request(app)
        .post('/api/analyze-journal')
        .send({ mood: 'balanced' });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return fallback analysis if Gemini API fails or is not mocked', async () => {
      // Mock fetch rejection
      global.fetch.mockRejectedValueOnce(new Error('Network error'));

      const response = await request(app)
        .post('/api/analyze-journal')
        .send({ text: 'I am so stressed about my math mock test tomorrow. I cannot sleep.', mood: 'overwhelmed' });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('stressScore');
      expect(response.body).toHaveProperty('sentiment');
      expect(response.body.triggers).toContain('Mock Test Anxiety');
      expect(response.body.triggers).toContain('Sleep Deprivation');
    });

    it('should return successful analysis if Gemini API resolves successfully', async () => {
      const mockResult = {
        sentiment: "You're feeling confident and focused.",
        stressScore: 2,
        triggers: ["None"],
        recommendations: ["Keep up the good pacing!"]
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(mockResult) }]
              }
            }
          ]
        })
      });

      const response = await request(app)
        .post('/api/analyze-journal')
        .send({ text: 'I completed all my physics target chapters today! Feeling ready.', mood: 'radiant' });

      expect(response.status).toBe(200);
      expect(response.body.stressScore).toBe(2);
      expect(response.body.triggers).toContain('None');
    });
  });

  describe('POST /api/chat', () => {
    it('should return a 400 error if chat message is missing', async () => {
      const response = await request(app)
        .post('/api/chat')
        .send({ history: [] });

      expect(response.status).toBe(400);
      expect(response.body).toHaveProperty('error');
    });

    it('should return a valid reply and distressFlag', async () => {
      const mockReply = {
        reply: "I'm sorry you feel overwhelmed. Let's take a quick walk together.",
        distressFlag: false
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(mockReply) }]
              }
            }
          ]
        })
      });

      const response = await request(app)
        .post('/api/chat')
        .send({ history: [], message: 'I feel stressed' });

      expect(response.status).toBe(200);
      expect(response.body.reply).toBe(mockReply.reply);
      expect(response.body.distressFlag).toBe(false);
    });
  });

  describe('POST /api/coping/deconstruct-syllabus', () => {
    it('should return 400 if subject or topic is missing', async () => {
      const response = await request(app)
        .post('/api/coping/deconstruct-syllabus')
        .send({ subject: 'Physics' });

      expect(response.status).toBe(400);
    });

    it('should return a structured checklist array', async () => {
      const mockChecklist = {
        checklist: [
          { task: "Do 3 solved sums", duration: "15 mins", tip: "Take it slow" }
        ]
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(mockChecklist) }]
              }
            }
          ]
        })
      });

      const response = await request(app)
        .post('/api/coping/deconstruct-syllabus')
        .send({ subject: 'Math', topic: 'Calculus Integrals' });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('checklist');
      expect(response.body.checklist[0].task).toBe("Do 3 solved sums");
    });

    it('should return 400 if subject or topic is not a string', async () => {
      const response = await request(app)
        .post('/api/coping/deconstruct-syllabus')
        .send({ subject: 123, topic: null });

      expect(response.status).toBe(400);
    });
  });

  describe('POST /api/coping/generate-meditation', () => {
    it('should generate a customized guided meditation script successfully', async () => {
      const mockMeditation = {
        title: "Soothing Wave Calm",
        script: "Breathe in the calm energy... let out exam fears... focus on your breath..."
      };

      global.fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          candidates: [
            {
              content: {
                parts: [{ text: JSON.stringify(mockMeditation) }]
              }
            }
          ]
        })
      });

      const response = await request(app)
        .post('/api/coping/generate-meditation')
        .send({ stressScore: 7, triggers: ['Mock Exam Anxiety', 'Sleep Deprivation'] });

      expect(response.status).toBe(200);
      expect(response.body.title).toBe(mockMeditation.title);
      expect(response.body.script).toBe(mockMeditation.script);
    });

    it('should gracefully fall back to local meditation script if API fails', async () => {
      global.fetch.mockRejectedValueOnce(new Error('API failure'));

      const response = await request(app)
        .post('/api/coping/generate-meditation')
        .send({ stressScore: 8, triggers: ['Mock Exam Anxiety'] });

      expect(response.status).toBe(200);
      expect(response.body).toHaveProperty('title');
      expect(response.body).toHaveProperty('script');
      expect(typeof response.body.script).toBe('string');
      expect(response.body.script.length).toBeGreaterThan(0);
    });
  });
});

