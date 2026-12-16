export type PromptMode = "detailed" | "concise";

export type TargetEngine =
  | "universal"
  | "midjourney"
  | "flux"
  | "stable-diffusion"
  | "dalle";

export interface StructuredPromptJson {
  subject: string;
  appearance: string;
  pose: string;
  clothing: string;
  environment: string;
  background: string;
  composition: string;
  camera_angle: string;
  lighting: string;
  colors: string;
  textures: string;
  art_style: string;
  rendering: string;
  details: string;
  negative_prompt: string;
}

export interface AnalysisResult {
  text_prompt: string;
  detected_category: string;
  structured_prompt: StructuredPromptJson;
  mode: PromptMode;
  target_engine: TargetEngine;
  analyzed_at: string;
}

export interface PromptHistoryEntry {
  id: string;
  fileName: string;
  thumbnailDataUrl: string;
  result: AnalysisResult;
  createdAt: string;
  saved: boolean;
}
