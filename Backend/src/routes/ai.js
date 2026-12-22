import express from 'express';
import jwt from 'jsonwebtoken';
import { GoogleGenAI } from '@google/genai';
import pool from '../db.js'; // Match the db import used in routes/goals.js

const router = express.Router();

function getUserIdFromHeader(req) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token || !process.env.JWT_SECRET) return null;
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return decoded?.id || decoded?.userId || null;
  } catch {
    return null;
  }
}

async function getUserFitnessContext(userId) {
  if (!userId) return '';
  try {
    const [[goals]] = await pool.query(
      'SELECT active_minutes, active_target, calories, calories_target, water_glasses, water_target, steps, steps_target FROM daily_goals WHERE user_id = ? AND date = CURDATE() LIMIT 1',
      [userId]
    );

    const [activities] = await pool.query(
      'SELECT type, duration, intensity, calories, DATE(logged_at) AS date FROM activities WHERE user_id = ? ORDER BY logged_at DESC LIMIT 5',
      [userId]
    );

    const [plans] = await pool.query(
      'SELECT name, description FROM workout_plans WHERE user_id = ? LIMIT 5',
      [userId]
    );

    const parts = [];
    if (goals) {
      parts.push(
        `Today's Progress: Active Minutes ${goals.active_minutes}/${goals.active_target || 60} min, Calories Burned ${goals.calories}/${goals.calories_target || 500} kcal, Water ${goals.water_glasses}/${goals.water_target || 8} glasses, Steps ${goals.steps}/${goals.steps_target || 10000}.`
      );
    }
    if (activities?.length) {
      const list = activities
        .map((a) => `${a.type} (${a.duration} min, ${a.intensity}, ${a.calories} kcal)`)
        .join('; ');
      parts.push(`Recent Workouts: ${list}.`);
    }
    if (plans?.length) {
      parts.push(`User's Saved Plans: ${plans.map((p) => p.name).join(', ')}.`);
    }

    return parts.length ? `\n\n[User's Live Fitness_Stage Data]\n${parts.join('\n')}` : '';
  } catch (dbErr) {
    console.warn('AI context lookup skipped:', dbErr.message);
    return '';
  }
}

router.post('/chat', async (req, res) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === 'your_gemini_api_key_here') {
      return res.status(503).json({
        error: 'GEMINI_API_KEY is missing in server/.env. Add your key and restart the server.',
      });
    }

    const { message, history = [], language = 'en' } = req.body;
    if (!message || !message.trim()) {
      return res.status(400).json({ error: 'Message is required' });
    }

    const userId = getUserIdFromHeader(req);
    const liveContext = await getUserFitnessContext(userId);

    const conversationHistory = history
      .filter((m) => !m.isError && m.text)
      .slice(-8)
      .map((m) => `${m.role === 'user' ? 'User' : 'Coach'}: ${m.text}`)
      .join('\n');

    const fullPrompt = conversationHistory
      ? `Conversation so far:\n${conversationHistory}\n\nUser's new question: ${message}`
      : message;

    const languageInstruction =
      language === 'hi'
        ? 'Answer in clear, natural, everyday Hindi (Devanagari script) that is easy for Indian users to understand, keeping standard fitness terms like Sets, Reps, Protein, Calories, HIIT clear.'
        : 'Answer in clear English, unless the user writes in Hindi or Hinglish—in which case reply naturally in their language.';

    const ai = new GoogleGenAI({ apiKey });

    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: fullPrompt,
      config: {
        temperature: 0.7,
        systemInstruction: `You are Fitness_Stage AI, an expert personal fitness, workout programming, and Indian/global nutrition coach built into the Fitness_Stage tracking app.
${languageInstruction}
Rules:
- Tailor your advice directly to the user's specific question and their live Fitness_Stage metrics if provided below.
- Give practical, actionable Indian-friendly food options (e.g., paneer, eggs, dal, curd, soya chunks, chicken, bananas, oats) when asked about diet/nutrition, alongside general options.
- Format cleanly with short bullet points and bold key numbers. Keep responses concise (under 200 words) unless the user asks for a full multi-day plan.${liveContext}`,
      },
    });

    const replyText = response?.text?.trim();
    if (!replyText) {
      throw new Error('Gemini returned an empty response.');
    }

    res.json({ reply: replyText });
  } catch (err) {
    console.error('❌ Gemini AI Error:', err);
    res.status(500).json({
      error: err?.message || 'Gemini API request failed. Check your API key and server logs.',
    });
  }
});

export default router;