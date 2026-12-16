# Promptify AI

**Upload Any Image. Discover Its Perfect Prompt.**

Promptify AI is a full-stack AI image-to-prompt engineering platform that analyzes any uploaded image—including photography, editorial portraits, anime, 3D renders, architecture, logos, and product shots—and generates:

- **Natural-Language Text Prompts** (Detailed & Concise modes, tuned for Midjourney, Flux, Stable Diffusion, and DALL-E)
- **Structured 15-Field JSON Prompts** (`subject`, `appearance`, `pose`, `clothing`, `environment`, `background`, `composition`, `camera_angle`, `lighting`, `colors`, `textures`, `art_style`, `rendering`, `details`, `negative_prompt`)
- **Context-Aware Negative Prompts**
- **Interactive 3D Holographic AI Sphere** powered by Three.js + Framer Motion
- **Browser-Local Prompt History & Saved Prompts**

## Environment Variables

Configure the following environment variables (see `.env.example`):

- `GEMINI_API_KEY`: Server-side Gemini API key (never exposed to browser bundles).
- `APP_URL`: Public URL of the deployed application.

## Local Development

```bash
npm install
npm run dev
```

The Express + Vite server listens on `http://localhost:3000`.

## Production Build & Deployment

```bash
npm run build
NODE_ENV=production npm start
```

The production Express server serves the compiled `dist/` frontend alongside the `/api/analyze` and `/api/health` endpoints on port `3000` (or `process.env.PORT`).
