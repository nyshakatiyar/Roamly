const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');

const router = express.Router();

// Access your API key (ensure dotenv.config() is called in your main index.js)
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// POST /api/ai/chat endpoint
router.post('/chat', async (req, res) => {
  const { message } = req.body; // Get the user's message from the request

  if (!message) {
    return res.status(400).json({ error: 'Message is required.' });
  }

  try {
    // --- Initialize the Gemini Model ---
    // For text-only input, use the gemini-pro model
    const model = genAI.getGenerativeModel({ model: 'gemini-pro-latest' }); // <-- Try this name

    // --- Create a tailored prompt ---
    // Add context to guide the AI towards safety advice
    const prompt = `You are a helpful AI assistant for Roamly, a tourist safety app.
                   Answer the following user query with helpful and concise safety information relevant to tourists.
                   If the question is unrelated to travel or safety, politely decline to answer.
                   User query: "${message}"`;

    // --- Call the Gemini API ---
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const aiText = response.text();

    // --- Send the AI's response back to the frontend ---
    res.json({ reply: aiText });

  } catch (error) {
    console.error('--- AI CHAT FAILED ---', error);
    res.status(500).json({ error: 'Failed to get response from AI.' });
  }
});

module.exports = router;