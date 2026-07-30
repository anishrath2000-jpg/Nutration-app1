# Plate & Ledger — Nutrition Recommendation System

A full-stack web app that takes a user's profile (name, gender, height, weight,
age, lifestyle, health goal, food preference, exercise routine) and calls the
Claude API to generate:

- A personalized **diet plan** (breakfast / lunch / dinner / snacks)
- A **daily nutrition summary** (calories + macros: protein, carbs, fats, fiber, water)
- **Health benefits** of the plan
- **Foods to avoid**

The backend (Node/Express) calls the Claude API and serves the frontend
(plain HTML/CSS/JS) as static files, so the whole thing runs from **one
server** on `http://localhost:5000`.

```
nutrition-app/
├── backend/
│   ├── server.js        ← Express server + Claude API call
│   ├── package.json
│   └── .env.example     ← rename to .env and add your API key
├── frontend/
│   ├── index.html
│   ├── style.css
│   └── script.js
└── README.md
```

## 1. Prerequisites

- [Node.js](https://nodejs.org/) v18 or newer (v18+ has native `fetch`,
  required by the Anthropic SDK)
- An Anthropic API key: https://console.anthropic.com/ → **Get API Keys**

## 2. Setup

Open this folder in VS Code, then open a terminal (`` Ctrl+` ``) and run:

```bash
cd backend
npm install
```

Then create your environment file:

```bash
# Windows (PowerShell)
copy .env.example .env

# macOS / Linux
cp .env.example .env
```

Open `backend/.env` and paste in your real key:

```
ANTHROPIC_API_KEY=sk-ant-xxxxxxxxxxxxxxxx
PORT=5000
```

## 3. Run it

Still inside `backend/`:

```bash
npm start
```

You should see:

```
Nutrition Recommendation System running at http://localhost:5000
```

Open that URL in your browser. The Express server serves the frontend
directly, so you don't need a separate frontend server or build step.

(Optional, for auto-reload while editing: `npm run dev` instead of `npm start`.)

## 4. Using the app

1. Fill in the intake form: full name, gender, age, height, weight, lifestyle,
   health goal, food preference, and exercise routine.
2. Click **Generate my plan**.
3. The right-hand panel fills in with a nutrition-label-style card showing
   your estimated calories, macros, diet plan, health benefits, and foods to
   avoid.

## How it works

1. The frontend (`script.js`) POSTs the form data as JSON to `POST /api/recommend`.
2. The backend (`server.js`) builds a detailed prompt from that profile
   (including a rough BMI calculation) and calls the Claude API
   (`model: "claude-sonnet-5"`) asking it to return a strict JSON object.
3. The backend parses that JSON and sends it back to the frontend, which
   renders it into the results card.

## Troubleshooting

- **"Server is missing ANTHROPIC_API_KEY"** — you haven't created `.env` yet,
  or it's missing the key. See step 2.
- **CORS or "Failed to fetch" errors** — make sure you're opening the app via
  `http://localhost:5000` (served by the Express backend) rather than double
  clicking `index.html` directly.
- **Model errors / 404 on model name** — if `claude-sonnet-5` isn't available
  on your account, open `backend/server.js` and change the `model` value in
  the `anthropic.messages.create(...)` call to a model your API key has
  access to.
- **Port already in use** — change `PORT` in `backend/.env` to something else,
  e.g. `5050`.

## Notes

- This tool gives general nutrition guidance only — it is not medical advice.
  The disclaimer is also shown in the app itself.
- Your API key stays server-side in `backend/.env` and is never sent to the
  browser.
