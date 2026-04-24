require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
app.use(cors());
app.use(express.json());

// Serve the frontend static files automatically
app.use(express.static(path.join(__dirname, '../frontend')));

const PORT = process.env.PORT || 8080;
const GROQ_API_KEY = process.env.GROQ_API_KEY;

// Health check endpoint
app.get('/health', (req, res) => {
    res.json({
        status: 'ok',
        keyLoaded: !!GROQ_API_KEY && GROQ_API_KEY !== 'REPLACE_WITH_ENV_VARIABLE'
    });
});

app.post('/api/meal-plan', async (req, res) => {
    const { weight, height, goal, location, foodType } = req.body;

    if (!weight || !height || !goal || !location || !foodType) {
        return res.status(400).json({ error: 'Missing required fields: weight, height, goal, location, foodType' });
    }

    if (!GROQ_API_KEY || GROQ_API_KEY === 'REPLACE_WITH_ENV_VARIABLE') {
        return res.status(500).json({ error: 'GROQ_API_KEY is not configured in .env' });
    }

    const prompt = `Create a 7-day meal plan.

User:
Weight: ${weight}kg
Height: ${height}cm
Goal: ${goal}
Location: ${location}
Food type: ${foodType}

For each day include:
- Breakfast
- Lunch
- Dinner
- Total Calories
- Short Reason

Rules:
- Use local foods from the user's location
- Keep meals simple and realistic
- Match food source: ${foodType} (mess = canteen food, home = home-cooked, outside = restaurant)
- Avoid extreme dieting or unsafe advice
- Ensure balanced nutrition

Return ONLY clean structured text in this exact format, no markdown, no bold, no asterisks:

Day 1:
Breakfast: [meal]
Lunch: [meal]
Dinner: [meal]
Calories: [number]
Reason: [one sentence]

Day 2:
Breakfast: [meal]
Lunch: [meal]
Dinner: [meal]
Calories: [number]
Reason: [one sentence]

(repeat exactly for all 7 days)`;

    try {
        console.log(`[${new Date().toISOString()}] Calling Groq API for ${location}, goal: ${goal}`);

        const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${GROQ_API_KEY}`,
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                model: 'llama-3.1-8b-instant',
                messages: [
                    {
                        role: 'system',
                        content: 'You are a helpful and responsible AI nutritionist. Always respond in plain text only — no markdown, no asterisks, no bold formatting. Follow the exact format requested.'
                    },
                    {
                        role: 'user',
                        content: prompt
                    }
                ],
                temperature: 0.7,
                max_tokens: 2048
            })
        });

        if (!groqRes.ok) {
            const errText = await groqRes.text();
            console.error(`[Groq Error] ${groqRes.status}: ${errText}`);
            return res.status(502).json({ error: `Groq API error: ${groqRes.status}`, details: errText });
        }

        const data = await groqRes.json();
        const aiText = data.choices?.[0]?.message?.content;

        if (!aiText) {
            console.error('[Error] No content in Groq response:', JSON.stringify(data));
            return res.status(502).json({ error: 'Empty response from Groq API' });
        }

        console.log(`[${new Date().toISOString()}] Success — ${aiText.length} chars returned`);
        res.json({ response: aiText });

    } catch (err) {
        console.error('[Server Error]', err.message);
        res.status(500).json({ error: err.message });
    }
});

app.listen(PORT, () => {
    console.log(`SmartMeal AI backend running on http://localhost:${PORT}`);
    console.log(`API key loaded: ${!!GROQ_API_KEY && GROQ_API_KEY !== 'REPLACE_WITH_ENV_VARIABLE'}`);
});
