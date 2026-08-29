// server.js
// Backend for the Nutrition Recommendation System.
// Talks to the Claude API to turn a user's profile into a personalized
// diet plan, daily nutrition summary, health benefits, and foods to avoid.

require('dotenv').config();

const express = require('express');
const cors = require('cors');
const path = require('path');
const Anthropic = require('@anthropic-ai/sdk');

const app = express();
const PORT = process.env.PORT || 5000;

if (!process.env.ANTHROPIC_API_KEY) {
  console.warn(
    '\n[WARNING] ANTHROPIC_API_KEY is not set. Copy backend/.env.example to backend/.env ' +
    'and add your key from https://console.anthropic.com/ before making requests.\n'
  );
}

const anthropic = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY,
});

app.use(cors());
app.use(express.json());

// Serve the frontend as static files, so the whole app runs from one server.
app.use(cors());
app.use(express.json());

// Serve the frontend from the root folder
app.use(express.static(__dirname));

app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "index.html"));
});
// ---- Helpers ---------------------------------------------------------

function bmi(weightKg, heightCm) {
  const heightM = heightCm / 100;
  if (!heightM) return null;
  return +(weightKg / (heightM * heightM)).toFixed(1);
}

function validateProfile(body) {
  const required = [
    'fullName', 'gender', 'age', 'height', 'weight',
    'lifestyle', 'healthGoal', 'foodPreference', 'exercise',
  ];
  const missing = required.filter((field) => {
    const val = body[field];
    return val === undefined || val === null || String(val).trim() === '';
  });
  return missing;
}

function buildPrompt(profile) {
  const {
    fullName, gender, age, height, weight,
    lifestyle, healthGoal, foodPreference, exercise,
  } = profile;

  const bmiValue = bmi(Number(weight), Number(height));

  return `You are a certified nutritionist and dietitian assistant. Build a personalized, safe, and practical nutrition recommendation for the person described below. Use the metric units given. Do not diagnose medical conditions or replace professional medical advice.

Person profile:
- Full name: ${fullName}
- Gender: ${gender}
- Age: ${age} years
- Height: ${height} cm
- Weight: ${weight} kg
- Approximate BMI: ${bmiValue ?? 'unknown'}
- Lifestyle / activity level: ${lifestyle}
- Health goal: ${healthGoal}
- Food preference: ${foodPreference}
- Exercise routine: ${exercise}

Respond with ONLY a valid JSON object (no markdown fences, no commentary before or after) matching exactly this shape:

{
  "greetingName": "first name to greet the user with",
  "estimatedCalories": "e.g. 2100 kcal/day",
  "macros": {
    "protein": "e.g. 120g (23%)",
    "carbs": "e.g. 240g (46%)",
    "fats": "e.g. 65g (28%)",
    "fiber": "e.g. 30g",
    "water": "e.g. 2.5 L/day"
  },
  "dietPlan": {
    "breakfast": "specific meal suggestion(s), respecting the food preference",
    "lunch": "specific meal suggestion(s)",
    "dinner": "specific meal suggestion(s)",
    "snacks": "specific snack suggestion(s)"
  },
  "dailyNutritionSummary": "a 2-4 sentence plain-language summary of the day's nutrition targets and why they fit this person's goal",
  "healthBenefits": ["benefit 1", "benefit 2", "benefit 3", "benefit 4"],
  "foodsToAvoid": ["food/category 1", "food/category 2", "food/category 3", "food/category 4"],
  "exerciseNote": "1-2 sentences connecting the exercise routine to the nutrition plan (e.g. timing of meals around workouts)",
  "disclaimer": "one sentence reminding the user this is general guidance, not medical advice"
}

Keep every string concise (max ~2 sentences). Tailor meals strictly to the stated food preference (e.g. vegetarian, vegan, non-vegetarian, eggetarian, etc). Ground calorie and macro estimates in the person's age, gender, height, weight, lifestyle, and goal using standard nutrition science (e.g. Mifflin-St Jeor for BMR, adjusted for activity level and goal).`;
}

function extractJson(text) {
  // Claude is asked to return raw JSON, but strip code fences defensively.
  const cleaned = text.replace(/```json/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('No JSON object found in model response.');
  return JSON.parse(cleaned.slice(start, end + 1));
}

// ---- Routes ------------------------------------------------------------

app.post('/api/recommend', async (req, res) => {
  try {
    const missing = validateProfile(req.body);
    if (missing.length) {
      return res.status(400).json({ error: `Missing required field(s): ${missing.join(', ')}` });
    }

    if (!process.env.ANTHROPIC_API_KEY) {
      return res.status(500).json({
        error: 'Server is missing ANTHROPIC_API_KEY. Add it to backend/.env and restart the server.',
      });
    }

    const prompt = buildPrompt(req.body);

    const message = await anthropic.messages.create({
      model: 'claude-sonnet-5',
      max_tokens: 1500,
      messages: [{ role: 'user', content: prompt }],
    });

    const textBlock = message.content.find((block) => block.type === 'text');
    if (!textBlock) throw new Error('Model returned no text content.');

    const recommendation = extractJson(textBlock.text);

    return res.json({
      bmi: bmi(Number(req.body.weight), Number(req.body.height)),
      recommendation,
    });
  } catch (err) {
    console.error('Error generating recommendation:', err);
    return res.status(500).json({
      error: 'Failed to generate a recommendation. Please check the server logs and try again.',
    });
  }
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', apiKeyConfigured: Boolean(process.env.ANTHROPIC_API_KEY) });
});

app.listen(PORT, () => {
  console.log(`\nNutrition Recommendation System running at http://localhost:${PORT}\n`);
});
