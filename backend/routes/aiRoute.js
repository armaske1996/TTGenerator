import { Router } from "express";
import Groq from "groq-sdk"; // Import Groq instead of Google

export const aiRouter = Router();

// Initialize Groq with your API Key
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY, 
});

aiRouter.post("/chat", async (req, res) => {
  try {
    const { message, context } = req.body;

    const systemPrompt = `You are an AI assistant for a Smart Classroom Scheduler application. 
    Current context: ${JSON.stringify(context || {})}
    Provide helpful responses about scheduling and timetable management.`;

    // Correct Groq SDK syntax
    const chatCompletion = await groq.chat.completions.create({
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: message },
      ],
      model: "llama-3.1-8b-instant", // This works on Groq
    });

    // Extract the text correctly from the Groq response object
    const responseText = chatCompletion.choices[0]?.message?.content || "";

    res.json({ response: responseText });
  } catch (error) {
    console.error("Groq AI Chat error:", error);
    res.status(500).json({ error: "Failed to process AI request" });
  }
});
