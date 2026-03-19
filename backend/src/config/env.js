import dotenv from "dotenv";

dotenv.config();

const requiredKeys = ["DATABASE_URL", "JWT_SECRET"];

for (const key of requiredKeys) {
  if (!process.env[key]) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 4000),
  databaseUrl: process.env.DATABASE_URL,
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "1d",
  corsOrigin: process.env.CORS_ORIGIN || "http://localhost:5173",
  aiAnalystProvider:
    process.env.AI_ANALYST_PROVIDER || (process.env.GROQ_API_KEY ? "groq" : "openai"),
  aiAnalystMaxOutputTokens: Number(process.env.AI_ANALYST_MAX_OUTPUT_TOKENS || 1200),
  openaiApiKey: process.env.OPENAI_API_KEY || "",
  openaiModel: process.env.OPENAI_MODEL || "gpt-5-mini",
  openaiReasoningEffort: process.env.OPENAI_REASONING_EFFORT || "low",
  groqApiKey: process.env.GROQ_API_KEY || "",
  groqBaseUrl: process.env.GROQ_BASE_URL || "https://api.groq.com/openai/v1",
  groqModel: process.env.GROQ_MODEL || "openai/gpt-oss-20b",
  groqReasoningEffort: process.env.GROQ_REASONING_EFFORT || "low"
};
