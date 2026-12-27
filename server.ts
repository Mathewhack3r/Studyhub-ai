import express from "express";
import path from "path";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import mammoth from "mammoth";
import { db } from "./src/server/db";

const app = express();
const PORT = 3000;

// In-memory persistent accounts store for the server (and fallback)
interface ServerUserAccount {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  salt: string;
  createdAt: string;
}

const DEMO_STUDENT = {
  id: "usr_demo_student_01",
  email: "student@university.edu.ng",
  name: "Tunde Adeleke",
  createdAt: "2026-08-20T08:00:00.000Z",
};

// Generate salt and hash
function hashPassword(password: string, salt: string): string {
  return crypto.pbkdf2Sync(password, salt, 10000, 64, "sha512").toString("hex");
}

function generateSalt(): string {
  return crypto.randomBytes(16).toString("hex");
}

const demoSalt = "demo_student_salt_fixed_2026";
const registeredAccounts: Map<string, ServerUserAccount> = new Map([
  [
    DEMO_STUDENT.email.toLowerCase(),
    {
      ...DEMO_STUDENT,
      salt: demoSalt,
      passwordHash: hashPassword("demo123", demoSalt),
    },
  ],
]);

// In-memory fallback stores for study documents, summaries, quizzes, and attempts
const inMemoryDocs: Map<string, any[]> = new Map();
const inMemorySummaries: Map<string, any[]> = new Map();
const inMemoryQuizzes: Map<string, any[]> = new Map();
const inMemoryAttempts: Map<string, any[]> = new Map();

// Body parsers with generous limits for study document payloads (up to 25MB)
app.use(express.json({ limit: "25mb" }));
app.use(express.urlencoded({ extended: true, limit: "25mb" }));

// ----------------- AUTHENTICATION API ROUTES ----------------- //

// Register a new student account
app.post("/api/auth/register", async (req, res) => {
  try {
    const { name, email, password, confirmPassword } = req.body;

    // Field presence checks
    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({ error: "Please enter your full name." });
    }

    if (!email || typeof email !== "string" || !email.trim()) {
      return res.status(400).json({ error: "Please enter your email address." });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const cleanEmail = email.trim().toLowerCase();
    if (!emailRegex.test(cleanEmail)) {
      return res.status(400).json({ error: "Please enter a valid email address." });
    }

    if (!password || typeof password !== "string") {
      return res.status(400).json({ error: "Please enter a password." });
    }

    if (password.length < 6) {
      return res.status(400).json({ error: "Password must be at least 6 characters in length." });
    }

    if (confirmPassword !== undefined && password !== confirmPassword) {
      return res.status(400).json({ error: "Password confirmation does not match." });
    }

    // Check for duplicate account in DB or in-memory
    const existingDbUser = await db.findUserByEmail(cleanEmail);
    if (existingDbUser || registeredAccounts.has(cleanEmail)) {
      return res.status(409).json({
        error: "An account with this email address already exists. Please sign in instead.",
      });
    }

    // Hash password securely with fresh salt
    const salt = generateSalt();
    const passwordHash = hashPassword(password, salt);
    const userId = `usr_${Date.now()}_${crypto.randomBytes(3).toString("hex")}`;

    const newUser: ServerUserAccount = {
      id: userId,
      email: cleanEmail,
      name: name.trim(),
      passwordHash,
      salt,
      createdAt: new Date().toISOString(),
    };

    // Save to PostgreSQL if available
    await db.createUser(newUser);

    // Save in memory
    registeredAccounts.set(cleanEmail, newUser);

    console.log(`[Auth] Registered new user account: ${cleanEmail} (${newUser.id})`);

    const userProfile = {
      id: newUser.id,
      email: newUser.email,
      name: newUser.name,
      createdAt: newUser.createdAt,
    };

    return res.status(201).json({
      message: "Account created successfully.",
      user: userProfile,
      token: `tok_${newUser.id}_${Date.now()}`,
    });
  } catch (err: any) {
    console.error("[Auth] Registration error:", err);
    return res.status(500).json({
      error: "Unable to create your account. Please check your details and try again.",
    });
  }
});

// Authenticate and Sign In
app.post("/api/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Please provide both email and password." });
    }

    const cleanEmail = email.trim().toLowerCase();

    // Check DB first, fallback to in-memory accounts
    let account = registeredAccounts.get(cleanEmail);
    if (!account) {
      const dbUser = await db.findUserByEmail(cleanEmail);
      if (dbUser) {
        account = {
          id: dbUser.id,
          email: dbUser.email,
          name: dbUser.name,
          passwordHash: dbUser.password_hash,
          salt: dbUser.salt,
          createdAt: dbUser.created_at,
        };
        registeredAccounts.set(cleanEmail, account);
      }
    }

    if (!account) {
      return res.status(401).json({
        error: "Invalid email or password. Please check your credentials and try again.",
      });
    }

    // Check hashed password
    const computedHash = hashPassword(password, account.salt);
    if (computedHash !== account.passwordHash) {
      return res.status(401).json({
        error: "Invalid email or password. Please check your credentials and try again.",
      });
    }

    console.log(`[Auth] User authenticated successfully: ${cleanEmail}`);

    const userProfile = {
      id: account.id,
      email: account.email,
      name: account.name,
      createdAt: account.createdAt,
    };

    return res.json({
      message: "Signed in successfully.",
      user: userProfile,
      token: `tok_${account.id}_${Date.now()}`,
    });
  } catch (err: any) {
    console.error("[Auth] Login error:", err);
    return res.status(500).json({
      error: "Unable to complete sign in. Please try again in a few moments.",
    });
  }
});

// Fast Demo account endpoint
app.post("/api/auth/demo", (_req, res) => {
  return res.json({
    user: DEMO_STUDENT,
    token: `tok_demo_${Date.now()}`,
  });
});

// List available student profiles (without sensitive credentials)
app.get("/api/auth/users", (_req, res) => {
  const users = Array.from(registeredAccounts.values()).map((a) => ({
    id: a.id,
    email: a.email,
    name: a.name,
    createdAt: a.createdAt,
  }));
  return res.json(users);
});

// ----------------- STUDY DATA REST API ROUTES ----------------- //

// Documents: Get all for user
app.get("/api/documents", async (req, res) => {
  try {
    const userId = (req.query.userId as string) || DEMO_STUDENT.id;
    const dbDocs = await db.getDocumentsByUser(userId);
    if (dbDocs && dbDocs.length > 0) {
      return res.json(dbDocs);
    }
    const memDocs = inMemoryDocs.get(userId) || [];
    return res.json(memDocs);
  } catch (err: any) {
    console.error("[API] get documents error:", err);
    return res.status(500).json({ error: "Failed to load documents." });
  }
});

// Documents: Save / Upload
app.post("/api/documents", async (req, res) => {
  try {
    const doc = req.body;
    if (!doc || !doc.id || !doc.userId) {
      return res.status(400).json({ error: "Invalid document data." });
    }

    // Persist to DB
    await db.saveDocument(doc);

    // Save in memory
    const userDocs = inMemoryDocs.get(doc.userId) || [];
    const idx = userDocs.findIndex((d) => d.id === doc.id);
    if (idx >= 0) {
      userDocs[idx] = doc;
    } else {
      userDocs.unshift(doc);
    }
    inMemoryDocs.set(doc.userId, userDocs);

    return res.status(201).json(doc);
  } catch (err: any) {
    console.error("[API] save document error:", err);
    return res.status(500).json({ error: "Failed to save document." });
  }
});

// Documents: Delete
app.delete("/api/documents/:id", async (req, res) => {
  try {
    const docId = req.params.id;
    const userId = (req.query.userId as string) || "";
    if (!docId || !userId) {
      return res.status(400).json({ error: "Missing documentId or userId." });
    }

    await db.deleteDocument(docId, userId);

    const userDocs = inMemoryDocs.get(userId) || [];
    inMemoryDocs.set(userId, userDocs.filter((d) => d.id !== docId));

    return res.json({ success: true, message: "Document deleted." });
  } catch (err: any) {
    console.error("[API] delete document error:", err);
    return res.status(500).json({ error: "Failed to delete document." });
  }
});

// Summaries: Get for user
app.get("/api/summaries", async (req, res) => {
  try {
    const userId = (req.query.userId as string) || DEMO_STUDENT.id;
    const dbSummaries = await db.getSummariesByUser(userId);
    if (dbSummaries && dbSummaries.length > 0) {
      return res.json(dbSummaries);
    }
    return res.json(inMemorySummaries.get(userId) || []);
  } catch (err: any) {
    console.error("[API] get summaries error:", err);
    return res.status(500).json({ error: "Failed to load summaries." });
  }
});

// Summaries: Save
app.post("/api/summaries", async (req, res) => {
  try {
    const summary = req.body;
    if (!summary || !summary.id || !summary.userId) {
      return res.status(400).json({ error: "Invalid summary payload." });
    }

    await db.saveSummary(summary);

    const userSummaries = inMemorySummaries.get(summary.userId) || [];
    const idx = userSummaries.findIndex((s) => s.id === summary.id);
    if (idx >= 0) {
      userSummaries[idx] = summary;
    } else {
      userSummaries.unshift(summary);
    }
    inMemorySummaries.set(summary.userId, userSummaries);

    return res.status(201).json(summary);
  } catch (err: any) {
    console.error("[API] save summary error:", err);
    return res.status(500).json({ error: "Failed to save summary." });
  }
});

// Quizzes: Get for user
app.get("/api/quizzes", async (req, res) => {
  try {
    const userId = (req.query.userId as string) || DEMO_STUDENT.id;
    const dbQuizzes = await db.getQuizzesByUser(userId);
    if (dbQuizzes && dbQuizzes.length > 0) {
      return res.json(dbQuizzes);
    }
    return res.json(inMemoryQuizzes.get(userId) || []);
  } catch (err: any) {
    console.error("[API] get quizzes error:", err);
    return res.status(500).json({ error: "Failed to load quizzes." });
  }
});

// Quizzes: Save
app.post("/api/quizzes", async (req, res) => {
  try {
    const quiz = req.body;
    if (!quiz || !quiz.id || !quiz.userId) {
      return res.status(400).json({ error: "Invalid quiz payload." });
    }

    await db.saveQuiz(quiz);

    const userQuizzes = inMemoryQuizzes.get(quiz.userId) || [];
    const idx = userQuizzes.findIndex((q) => q.id === quiz.id);
    if (idx >= 0) {
      userQuizzes[idx] = quiz;
    } else {
      userQuizzes.unshift(quiz);
    }
    inMemoryQuizzes.set(quiz.userId, userQuizzes);

    return res.status(201).json(quiz);
  } catch (err: any) {
    console.error("[API] save quiz error:", err);
    return res.status(500).json({ error: "Failed to save quiz." });
  }
});

// Attempts: Get for user
app.get("/api/attempts", async (req, res) => {
  try {
    const userId = (req.query.userId as string) || DEMO_STUDENT.id;
    const dbAttempts = await db.getAttemptsByUser(userId);
    if (dbAttempts && dbAttempts.length > 0) {
      return res.json(dbAttempts);
    }
    return res.json(inMemoryAttempts.get(userId) || []);
  } catch (err: any) {
    console.error("[API] get attempts error:", err);
    return res.status(500).json({ error: "Failed to load attempts." });
  }
});

// Attempts: Save
app.post("/api/attempts", async (req, res) => {
  try {
    const attempt = req.body;
    if (!attempt || !attempt.id || !attempt.userId) {
      return res.status(400).json({ error: "Invalid attempt payload." });
    }

    await db.saveAttempt(attempt);

    const userAttempts = inMemoryAttempts.get(attempt.userId) || [];
    userAttempts.unshift(attempt);
    inMemoryAttempts.set(attempt.userId, userAttempts);

    return res.status(201).json(attempt);
  } catch (err: any) {
    console.error("[API] save attempt error:", err);
    return res.status(500).json({ error: "Failed to save attempt." });
  }
});


// Helper to initialize Google Gen AI safely
function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY environment variable is not configured.");
  }
  return new GoogleGenAI({ apiKey });
}

// Resilient helper to call Gemini with exponential backoff and model fallback
async function generateContentWithRetry(
  ai: GoogleGenAI,
  params: {
    contents: string;
    config?: any;
    primaryModel?: string;
  }
): Promise<string> {
  const candidateModels = [
    params.primaryModel || "gemini-3.7-flash",
    "gemini-3.1-pro-preview",
    "gemini-3.6-flash",
    "gemini-3.1-flash-lite",
  ];

  let lastError: any = null;

  for (const model of candidateModels) {
    const maxRetriesPerModel = 2; // Up to 2 retries (3 total attempts) per model
    for (let attempt = 0; attempt <= maxRetriesPerModel; attempt++) {
      try {
        if (attempt > 0) {
          const delay = Math.pow(2, attempt - 1) * 1000 + Math.random() * 500;
          console.log(`[Gemini API] Retrying ${model} (attempt ${attempt + 1}/${maxRetriesPerModel + 1}) after ${Math.round(delay)}ms...`);
          await new Promise((resolve) => setTimeout(resolve, delay));
        }

        const response = await ai.models.generateContent({
          model,
          contents: params.contents,
          config: params.config,
        });

        if (response.text) {
          return response.text;
        }
      } catch (err: any) {
        lastError = err;
        const errMsg = err?.message || "";
        const errCode = err?.status || err?.code || (err?.error && err.error.code);
        const is404 = errCode === 404 || errCode === "NOT_FOUND" || errMsg.includes("404") || errMsg.includes("not found") || errMsg.includes("no longer available");
        const isHighDemand =
          errCode === 503 ||
          errCode === 429 ||
          errCode === "UNAVAILABLE" ||
          errCode === "RESOURCE_EXHAUSTED" ||
          errMsg.includes("503") ||
          errMsg.includes("429") ||
          errMsg.includes("high demand") ||
          errMsg.includes("overloaded") ||
          errMsg.includes("temporarily unavailable") ||
          errMsg.includes("Spikes in demand");

        console.warn(`[Gemini API] Error with ${model} on attempt ${attempt + 1}: ${errMsg} (high demand: ${isHighDemand}, is404: ${is404})`);

        // If the model does not exist (404), immediately move to the next model without retrying
        if (is404) {
          break;
        }

        // If it's not a transient high-demand issue (e.g., 400 Bad Request), don't retry same model
        if (!isHighDemand) {
          break;
        }
      }
    }
  }

  const cleanMessage =
    lastError?.message?.includes("503") || lastError?.message?.includes("high demand")
      ? "The AI model is experiencing peak demand. Please wait a moment and click Retry."
      : lastError?.message || "Failed to generate content from AI model.";

  throw new Error(cleanMessage);
}

// Clean JSON response from potential markdown formatting
function cleanJsonString(raw: string): string {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
  }
  return cleaned.trim();
}

// Health check endpoint
app.get("/api/health", (_req, res) => {
  res.json({ status: "ok", service: "StudyHub AI Backend", timestamp: new Date().toISOString() });
});

// Endpoint: Extract text from uploaded base64 / docx
app.post("/api/extract-text", async (req, res) => {
  try {
    const { fileBase64, fileType, fileName } = req.body;
    if (!fileBase64 || !fileType) {
      return res.status(400).json({ error: "Missing fileBase64 or fileType in request body." });
    }

    const buffer = Buffer.from(fileBase64, "base64");

    if (fileType === "docx") {
      const result = await mammoth.extractRawText({ buffer });
      const text = result.value.trim();
      const wordCount = text.split(/\s+/).filter(Boolean).length;
      return res.json({ text, wordCount, fileName });
    } else if (fileType === "txt") {
      const text = buffer.toString("utf-8").trim();
      const wordCount = text.split(/\s+/).filter(Boolean).length;
      return res.json({ text, wordCount, fileName });
    }

    return res.status(400).json({ error: `Unsupported direct server extraction for type: ${fileType}` });
  } catch (error: any) {
    console.error("Text extraction error:", error);
    return res.status(500).json({ error: error.message || "Failed to extract text from document." });
  }
});

// Endpoint: Generate structured AI study summary
app.post("/api/gemini/summarize", async (req, res) => {
  try {
    const { text, title, documentId, userId } = req.body;

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ error: "Document text is required to generate a summary." });
    }

    const ai = getGeminiClient();

    // Limit text sample if exceedingly large to stay within optimal context windows
    const sampleText = text.length > 50000 ? text.substring(0, 50000) + "\n\n[Text truncated for summary]" : text;

    const prompt = `You are an expert academic study assistant and pedagogy specialist.
Analyze the following study material titled "${title || 'Untitled Document'}" and create a comprehensive, structured study summary designed to help students understand, retain, and revise the material effectively.

Guidelines:
1. Provide an insightful Executive Overview explaining what the material is about and its main thesis or purpose.
2. Extract the core key concepts, detailing each concept clearly with high academic clarity and assigning an importance level ("core", "high", or "medium").
3. Extract essential definitions and key terminology with their clear definitions and context.
4. Provide a numbered/bulleted list of high-yield Quick Revision Takeaways for rapid review before exams.
5. Estimate realistic active study time in minutes to master this material.

Document Material:
"""
${sampleText}
"""`;

    const rawText = await generateContentWithRetry(ai, {
      primaryModel: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            overview: {
              type: Type.STRING,
              description: "A cohesive executive summary of the document's main themes and objectives.",
            },
            keyConcepts: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING, description: "Name of the concept or topic" },
                  details: { type: Type.STRING, description: "Clear, comprehensive explanation of this concept" },
                  importance: {
                    type: Type.STRING,
                    enum: ["core", "high", "medium"],
                    description: "Importance level for examinations",
                  },
                },
                required: ["topic", "details", "importance"],
              },
            },
            definitions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  term: { type: Type.STRING, description: "Technical term or keyword" },
                  definition: { type: Type.STRING, description: "Precise academic definition" },
                  context: { type: Type.STRING, description: "Where or how this term is applied" },
                },
                required: ["term", "definition"],
              },
            },
            takeaways: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "Key high-yield revision points",
            },
            estimatedStudyTimeMinutes: {
              type: Type.INTEGER,
              description: "Estimated study time in minutes",
            },
          },
          required: ["overview", "keyConcepts", "definitions", "takeaways", "estimatedStudyTimeMinutes"],
        },
      },
    });

    const cleanedJson = cleanJsonString(rawText);
    const parsedData = JSON.parse(cleanedJson || "{}");

    const summary = {
      id: `sum_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      documentId: documentId || "",
      userId: userId || "",
      overview: parsedData.overview || "Overview not available.",
      keyConcepts: parsedData.keyConcepts || [],
      definitions: parsedData.definitions || [],
      takeaways: parsedData.takeaways || [],
      estimatedStudyTimeMinutes: parsedData.estimatedStudyTimeMinutes || 15,
      createdAt: new Date().toISOString(),
    };

    return res.json(summary);
  } catch (error: any) {
    console.error("Gemini summarize error:", error);
    return res.status(500).json({ error: error.message || "Failed to generate study summary." });
  }
});

// Endpoint: Generate multiple-choice quiz
app.post("/api/gemini/quiz", async (req, res) => {
  try {
    const { text, title, questionCount = 5, focus = "comprehensive", documentId, userId } = req.body;

    if (!text || typeof text !== "string" || text.trim().length === 0) {
      return res.status(400).json({ error: "Document text is required to generate a quiz." });
    }

    const count = Math.min(Math.max(Number(questionCount) || 5, 3), 20);
    const ai = getGeminiClient();

    const sampleText = text.length > 50000 ? text.substring(0, 50000) + "\n\n[Text truncated for quiz generation]" : text;

    let focusInstruction = "Cover all major topics evenly across the text.";
    if (focus === "core_concepts") {
      focusInstruction = "Focus strictly on the fundamental theories, core definitions, and overarching principles.";
    } else if (focus === "exam_prep") {
      focusInstruction = "Focus on rigorous, challenging test-level questions, critical application of concepts, and distinguishing subtle differences.";
    }

    const prompt = `You are a university examination board designer and academic assessor.
Create a high-quality, authentic multiple-choice practice quiz with exactly ${count} questions based strictly on the provided study material titled "${title || 'Study Document'}".

Focus: ${focusInstruction}

Requirements for each question:
1. The question stem must be clear, precise, and test meaningful understanding rather than trivial word trivia.
2. Provide exactly 4 plausible options (index 0, 1, 2, 3).
3. The correct answer index must be accurate (0, 1, 2, or 3).
4. Provide a thorough, pedagogically sound explanation that clarifies why the correct choice is right and why the main misconceptions are incorrect.
5. Identify the conceptTested (the specific topic or principle being assessed).

Document Material:
"""
${sampleText}
"""`;

    const rawText = await generateContentWithRetry(ai, {
      primaryModel: "gemini-3.7-flash",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            title: { type: Type.STRING, description: "Title of the quiz" },
            questions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING, description: "Question stem" },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                    description: "Array of exactly 4 choices",
                  },
                  correctAnswerIndex: {
                    type: Type.INTEGER,
                    description: "0-based index of the correct option (0 for first, 1 for second, 2 for third, 3 for fourth)",
                  },
                  explanation: {
                    type: Type.STRING,
                    description: "Detailed educational rationale and explanation",
                  },
                  conceptTested: {
                    type: Type.STRING,
                    description: "The topic or concept being evaluated",
                  },
                },
                required: ["question", "options", "correctAnswerIndex", "explanation", "conceptTested"],
              },
            },
          },
          required: ["title", "questions"],
        },
      },
    });

    const cleanedJson = cleanJsonString(rawText);
    const parsedData = JSON.parse(cleanedJson || "{}");

    const formattedQuestions = (parsedData.questions || []).map((q: any, idx: number) => ({
      id: `q_${Date.now()}_${idx}_${Math.random().toString(36).substring(2, 6)}`,
      question: q.question || `Question ${idx + 1}`,
      options: Array.isArray(q.options) && q.options.length >= 4 ? q.options.slice(0, 4) : ["Option A", "Option B", "Option C", "Option D"],
      correctAnswerIndex: typeof q.correctAnswerIndex === "number" && q.correctAnswerIndex >= 0 && q.correctAnswerIndex <= 3 ? q.correctAnswerIndex : 0,
      explanation: q.explanation || "No explanation provided.",
      conceptTested: q.conceptTested || "General Topic",
    }));

    const quiz = {
      id: `quiz_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      documentId: documentId || "",
      userId: userId || "",
      title: parsedData.title || `${title || 'Document'} Practice Quiz`,
      questionCount: formattedQuestions.length,
      focus,
      questions: formattedQuestions,
      createdAt: new Date().toISOString(),
    };

    return res.json(quiz);
  } catch (error: any) {
    console.error("Gemini quiz error:", error);
    return res.status(500).json({ error: error.message || "Failed to generate practice quiz." });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`StudyHub AI server running on http://localhost:${PORT}`);
  });
}

startServer();
