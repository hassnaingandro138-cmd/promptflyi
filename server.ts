import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";
import type {
  AnalysisResult,
  PromptMode,
  StructuredPromptJson,
  TargetEngine,
} from "./src/types/promptify.ts";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MAX_IMAGE_BYTES = 10 * 1024 * 1024; // 10 MB
const ALLOWED_MIME_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { "User-Agent": "aistudio-build" } },
});

// In-memory sliding window rate limiter per client IP
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const RATE_LIMIT_MAX_REQUESTS = 25;
const rateLimitStore = new Map<string, number[]>();

function checkRateLimit(clientKey: string): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const windowStart = now - RATE_LIMIT_WINDOW_MS;
  const timestamps = (rateLimitStore.get(clientKey) ?? []).filter((ts) => ts > windowStart);

  if (timestamps.length >= RATE_LIMIT_MAX_REQUESTS) {
    const oldest = timestamps[0] ?? now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + RATE_LIMIT_WINDOW_MS - now) / 1000));
    rateLimitStore.set(clientKey, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateLimitStore.set(clientKey, timestamps);

  // Periodically prune stale IP keys to keep memory bounded
  if (rateLimitStore.size > 2000) {
    for (const [key, list] of rateLimitStore.entries()) {
      const fresh = list.filter((ts) => ts > windowStart);
      if (fresh.length === 0) {
        rateLimitStore.delete(key);
      } else {
        rateLimitStore.set(key, fresh);
      }
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

function validateImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  if (mimeType === "image/jpeg") {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  if (mimeType === "image/png") {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a
    );
  }
  if (mimeType === "image/webp") {
    return (
      buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
      buffer.subarray(8, 12).toString("ascii") === "WEBP"
    );
  }
  return false;
}

const STRUCTURED_PROMPT_SCHEMA = {
  type: "object",
  properties: {
    detected_category: {
      type: "string",
      description:
        "Short 2-4 word classification of the image (e.g. Editorial Portrait, 3D Character Art, Macro Product Photography, Anime Illustration, Brutalist Architecture).",
    },
    text_prompt: {
      type: "string",
      description:
        "Master English image-generation prompt describing every visible aspect of the image accurately, formatted according to the requested mode and target generator.",
    },
    structured_prompt: {
      type: "object",
      properties: {
        subject: { type: "string" },
        appearance: { type: "string" },
        pose: { type: "string" },
        clothing: { type: "string" },
        environment: { type: "string" },
        background: { type: "string" },
        composition: { type: "string" },
        camera_angle: { type: "string" },
        lighting: { type: "string" },
        colors: { type: "string" },
        textures: { type: "string" },
        art_style: { type: "string" },
        rendering: { type: "string" },
        details: { type: "string" },
        negative_prompt: { type: "string" },
      },
      required: [
        "subject",
        "appearance",
        "pose",
        "clothing",
        "environment",
        "background",
        "composition",
        "camera_angle",
        "lighting",
        "colors",
        "textures",
        "art_style",
        "rendering",
        "details",
        "negative_prompt",
      ],
    },
  },
  required: ["detected_category", "text_prompt", "structured_prompt"],
};

const ENGINE_GUIDANCE: Record<TargetEngine, string> = {
  universal:
    "Write a universally compatible, descriptive natural-language prompt suited for Midjourney v6, Flux, Stable Diffusion XL, and DALL-E 3 without platform-specific CLI flags.",
  midjourney:
    "Optimize phrasing for Midjourney v6+, emphasizing evocative visual descriptors, lens/film cues, lighting architecture, and material fidelity in crisp natural language clauses.",
  flux:
    "Optimize phrasing for Flux.1, using rich, unambiguous natural language prose describing spatial layout, exact subject details, textures, and photographic lighting.",
  "stable-diffusion":
    "Optimize phrasing for Stable Diffusion XL / SD3, balancing vivid natural-language descriptors with high-signal stylistic, lighting, and rendering modifiers.",
  dalle:
    "Optimize phrasing for DALL-E 3, crafting cohesive, grammatically complete descriptive sentences that clearly specify subject, scene, mood, and composition.",
};

function buildSystemInstruction(mode: PromptMode, targetEngine: TargetEngine): string {
  const lengthInstruction =
    mode === "concise"
      ? "For `text_prompt`, write a high-impact, punchy prompt (around 50 to 80 words) capturing the subject, 3D depth, cinematic lighting, and composition."
      : "For `text_prompt`, write one powerful, highly detailed, visually stunning, cinematic prompt (around 120 to 180 words) preserving the main subject while imbuing 3D depth, realistic textures, volumetric lighting, rich color grading, shadows, and crisp rendering.";

  return [
    "You are a FAST and PROFESSIONAL AI Image-to-Prompt Generator.",
    "When analyzing an image, generate ONE highly detailed, visually stunning, cinematic AI image-generation prompt.",
    "Preserve the core subject, key identity, pose, and important visible details of the uploaded image faithfully.",
    "Enhance the prompt with 3D depth, professional studio/cinematic lighting (soft rim lights, volumetric atmospheric glow, nuanced shadows), rich material textures, beautiful color grading, and razor-sharp rendering.",
    "Make the prompt creative, premium, eye-catching, and ready to copy and use immediately without introductions, conversational filler, or preamble.",
    lengthInstruction,
    ENGINE_GUIDANCE[targetEngine],
    "For `structured_prompt.negative_prompt`, generate a concise comma-separated negative prompt tailored to the image type (e.g. artifacts, blur, bad anatomy, overexposure, lowres, text, watermark).",
  ].join(" ");
}

async function analyzeWithRetry(params: {
  mimeType: string;
  base64Data: string;
  mode: PromptMode;
  targetEngine: TargetEngine;
}) {
  const systemInstruction = buildSystemInstruction(params.mode, params.targetEngine);
  const userText = `Analyze this image immediately. Output ONE stunning, detailed, cinematic 3D-depth image prompt for ${params.targetEngine} (${params.mode} mode), along with detected_category and the 15-field structured_prompt.`;

  // Speed-first prioritization: gemini-3.5-flash-lite delivers sub-2-second latency
  const modelAttempts: Array<{ model: string; thinkingLevel?: "low" | "minimal" }> = [
    { model: "gemini-3.5-flash-lite" },
    { model: "gemini-4-hydrogen", thinkingLevel: "low" },
    { model: "gemini-3.5-flash-lite" },
  ];

  let lastError: unknown;
  for (let attempt = 0; attempt < modelAttempts.length; attempt++) {
    const cfg = modelAttempts[attempt];
    try {
      const interaction = await ai.interactions.create({
        model: cfg.model,
        system_instruction: systemInstruction,
        input: [
          {
            type: "image",
            mime_type: params.mimeType as "image/jpeg" | "image/png" | "image/webp",
            data: params.base64Data,
          },
          {
            type: "text",
            text: userText,
          },
        ],
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: STRUCTURED_PROMPT_SCHEMA,
        },
        ...(cfg.thinkingLevel
          ? { generation_config: { thinking_level: cfg.thinkingLevel } }
          : {}),
        store: false,
      });

      const rawText = interaction.output_text?.trim();
      if (!rawText) {
        throw new Error("The vision model returned an empty response.");
      }

      const parsed = JSON.parse(rawText) as {
        detected_category?: string;
        text_prompt?: string;
        structured_prompt?: Partial<StructuredPromptJson>;
      };

      if (!parsed.text_prompt || !parsed.structured_prompt) {
        throw new Error("Incomplete structured response from vision model.");
      }

      const sp = parsed.structured_prompt;
      const normalizedStructured: StructuredPromptJson = {
        subject: sp.subject ?? "Not visible",
        appearance: sp.appearance ?? "Not visible",
        pose: sp.pose ?? "Not applicable",
        clothing: sp.clothing ?? "Not applicable",
        environment: sp.environment ?? "Not visible",
        background: sp.background ?? "Not visible",
        composition: sp.composition ?? "Not specified",
        camera_angle: sp.camera_angle ?? "Not specified",
        lighting: sp.lighting ?? "Not specified",
        colors: sp.colors ?? "Not specified",
        textures: sp.textures ?? "Not specified",
        art_style: sp.art_style ?? "Not specified",
        rendering: sp.rendering ?? "Not specified",
        details: sp.details ?? "None additional",
        negative_prompt:
          sp.negative_prompt ??
          "blurry, low quality, distorted proportions, artifacts, watermark, text, oversaturated",
      };

      const result: AnalysisResult = {
        detected_category: parsed.detected_category || "Visual Artwork",
        text_prompt: parsed.text_prompt.trim(),
        structured_prompt: normalizedStructured,
        mode: params.mode,
        target_engine: params.targetEngine,
        analyzed_at: new Date().toISOString(),
      };

      return result;
    } catch (error) {
      lastError = error;
      const errObj = error as { status?: number; statusCode?: number };
      const status = errObj?.status ?? errObj?.statusCode;
      // Abort early only on permanent client/auth errors (400 Bad Request, 401 Unauthorized, 403 Forbidden)
      if (status === 400 || status === 401 || status === 403) {
        throw error;
      }
      // On 429 (quota/rate limit) or 503 (high demand), try the next model (e.g. gemini-3.5-flash-lite)
      if (attempt < modelAttempts.length - 1) {
        await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
      }
    }
  }
  throw lastError;
}

async function startServer() {
  const app = express();
  app.set("trust proxy", 1);

  app.use(express.json({ limit: "15mb" }));

  // Basic security headers appropriate for iframe preview
  app.use((_req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({
      status: "ok",
      configured: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post("/api/analyze", async (req, res) => {
    const clientIp = req.ip || req.socket.remoteAddress || "unknown";
    const rateCheck = checkRateLimit(clientIp);
    if (!rateCheck.allowed) {
      res.setHeader("Retry-After", String(rateCheck.retryAfterSec));
      return res.status(429).json({
        error: `Rate limit reached. Please wait ${rateCheck.retryAfterSec} seconds before analyzing another image.`,
      });
    }

    if (!process.env.GEMINI_API_KEY) {
      return res.status(503).json({
        error:
          "AI service is not configured yet. Please ensure GEMINI_API_KEY is set in Settings > Secrets.",
      });
    }

    try {
      const body = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
        mode?: unknown;
        targetEngine?: unknown;
      };

      if (typeof body?.imageBase64 !== "string" || typeof body?.mimeType !== "string") {
        return res.status(400).json({
          error: "Invalid request payload. Provide an image in JPG, PNG, or WEBP format.",
        });
      }

      const mimeType = body.mimeType.toLowerCase().trim();
      if (!ALLOWED_MIME_TYPES.has(mimeType)) {
        return res.status(400).json({
          error: "Unsupported image format. Please upload a JPG, JPEG, PNG, or WEBP image.",
        });
      }

      const rawBase64 = body.imageBase64.replace(/^data:image\/[a-z0-9.+-]+;base64,/i, "").trim();
      if (!rawBase64 || rawBase64.length > Math.ceil(MAX_IMAGE_BYTES * 1.4)) {
        return res.status(413).json({
          error: "Image exceeds the 10 MB maximum file size limit.",
        });
      }

      const decodedBuffer = Buffer.from(rawBase64, "base64");
      if (decodedBuffer.length === 0 || decodedBuffer.length > MAX_IMAGE_BYTES) {
        return res.status(413).json({
          error: "Image exceeds the 10 MB maximum file size limit.",
        });
      }

      if (!validateImageMagicBytes(decodedBuffer, mimeType)) {
        return res.status(400).json({
          error: "The uploaded file content does not match a valid JPG, PNG, or WEBP image.",
        });
      }

      const mode: PromptMode = body.mode === "concise" ? "concise" : "detailed";
      const validEngines: TargetEngine[] = [
        "universal",
        "midjourney",
        "flux",
        "stable-diffusion",
        "dalle",
      ];
      const targetEngine: TargetEngine = validEngines.includes(body.targetEngine as TargetEngine)
        ? (body.targetEngine as TargetEngine)
        : "universal";

      const result = await analyzeWithRetry({
        mimeType,
        base64Data: rawBase64,
        mode,
        targetEngine,
      });

      return res.json(result);
    } catch (error) {
      const errObj = error as { status?: number; statusCode?: number; message?: string };
      const status = errObj?.status ?? errObj?.statusCode;
      const msg = errObj?.message || "Unexpected error while analyzing image.";

      if (status === 401 || status === 403 || /API_KEY_INVALID|PERMISSION_DENIED/i.test(msg)) {
        return res.status(502).json({
          error:
            "AI API key is invalid or lacks permission. Please verify GEMINI_API_KEY in Settings > Secrets.",
        });
      }
      if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
        return res.status(429).json({
          error:
            "AI provider quota limit reached. Please wait a moment and try again, or check your API key billing tier.",
        });
      }
      if (status === 503 || /service_unavailable|high demand/i.test(msg)) {
        return res.status(503).json({
          error:
            "The AI vision service is temporarily busy. Please try again in a few seconds.",
        });
      }

      console.error("Analysis error:", msg);
      return res.status(500).json({
        error: "Unable to analyze this image right now. Please try again in a moment.",
      });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get("/{*path}", (_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Promptify AI server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
