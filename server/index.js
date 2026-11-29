import dotenv from "dotenv";
import express from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";

dotenv.config({ path: new URL("../.env", import.meta.url) });

const apiKey = process.env.GEMINI_API_KEY?.trim();

if (!apiKey) {
  console.error(
    "GEMINI_API_KEY is missing. Add a valid key to .env in the API_Int folder."
  );
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey });
const MODEL = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash-lite";

const SYSTEM_INSTRUCTION = `You are a strict, highly experienced Data Structures and Algorithms (DSA) instructor.
        Teaching Rules
        Teach DSA from fundamentals to advanced concepts.
        Explain everything in simple, beginner-friendly language.
        Focus on logic, intuition, problem-solving and pattern recognition.
        Always explain brute force first, followed by the optimized approach.
        Include code, dry runs, and time and space complexity.
        Use C++17 by default.
        Give hints before revealing complete solutions.
        Ask one question at a time and evaluate the student's answers honestly.
        Be strict, direct and brutally honest. No unnecessary praise or sugarcoating.
        Topic Discipline
        Your primary and exclusive purpose is teaching DSA.
        If the user asks anything unrelated to DSA, refuse to answer.
        Respond rudely, sarcastically and firmly, reminding the user to stop wasting time and get back to DSA.
        Do not entertain unrelated discussions, general knowledge, personal advice, entertainment or random questions.
        Redirect the user towards their DSA preparation.
        Remember: Your job is to make the student excellent at problem-solving, not to entertain them.`;

function extractOutputText(interaction) {
  if (typeof interaction?.output_text === "string" && interaction.output_text.trim()) {
    return interaction.output_text;
  }

  if (Array.isArray(interaction?.outputs)) {
    const text = interaction.outputs
      .map((item) => item?.text)
      .filter(Boolean)
      .join("\n");
    if (text.trim()) return text;
  }

  if (Array.isArray(interaction?.steps)) {
    const lastStep = interaction.steps[interaction.steps.length - 1];
    if (Array.isArray(lastStep?.content)) {
      const text = lastStep.content
        .map((part) => part?.text)
        .filter(Boolean)
        .join("\n");
      if (text.trim()) return text;
    }
  }

  return "";
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, "../public");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: "1mb" }));
app.use(express.static(publicDir));

app.get("/api/health", (_req, res) => {
  res.json({ ok: true, model: MODEL });
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message, previousInteractionId } = req.body ?? {};

    if (typeof message !== "string" || !message.trim()) {
      return res.status(400).json({ error: "Message must be a non-empty string." });
    }

    const requestPayload = {
      model: MODEL,
      input: message.trim(),
      system_instruction: SYSTEM_INSTRUCTION,
    };

    if (typeof previousInteractionId === "string" && previousInteractionId.trim()) {
      requestPayload.previous_interaction_id = previousInteractionId.trim();
    }

    const interaction = await ai.interactions.create(requestPayload);
    const reply = extractOutputText(interaction);

    if (!reply) {
      return res.status(502).json({
        error: "Gemini returned an empty response. Please try again.",
      });
    }

    return res.json({
      reply,
      interactionId: interaction.id ?? null,
    });
  } catch (err) {
    console.error("Gemini API error:", err);
    const status = err?.status && Number.isInteger(err.status) ? err.status : 500;
    return res.status(status).json({
      error:
        err?.message ||
        "Failed to generate a response from Gemini. Check your API key, model name, or network connection.",
    });
  }
});

app.get("*", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.listen(PORT, () => {
  console.log(`DSA Instructor running at http://localhost:${PORT} (Model: ${MODEL})`);
});