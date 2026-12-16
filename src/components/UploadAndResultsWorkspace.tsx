import { useCallback, useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bookmark,
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  ImagePlus,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import type {
  AnalysisResult,
  PromptMode,
  TargetEngine,
} from "../types/promptify.ts";
import {
  createThumbnailDataUrl,
  downloadTextFile,
  fileToDataUrl,
  formatFileSize,
  urlToImagePayload,
  validateImageFile,
} from "../utils/imageHelpers.ts";

interface SampleImageItem {
  id: string;
  label: string;
  category: string;
  src: string;
}

const SAMPLE_IMAGES: SampleImageItem[] = [
  {
    id: "portrait",
    label: "Editorial Portrait",
    category: "Fashion Studio",
    src: "/src/assets/images/sample_editorial_portrait_1797416808942.jpg",
  },
  {
    id: "architecture",
    label: "Museum Atrium",
    category: "Architecture",
    src: "/src/assets/images/sample_cyber_architecture_1797416806552.jpg",
  },
  {
    id: "character",
    label: "3D Explorer",
    category: "Stylized 3D",
    src: "/src/assets/images/sample_3d_character_1797416807713.jpg",
  },
  {
    id: "watch",
    label: "Titanium Chrono",
    category: "Product Macro",
    src: "/src/assets/images/sample_luxury_watch_1797416808731.jpg",
  },
];

const TARGET_ENGINES: Array<{ value: TargetEngine; label: string }> = [
  { value: "universal", label: "Universal" },
  { value: "midjourney", label: "Midjourney" },
  { value: "flux", label: "Flux" },
  { value: "stable-diffusion", label: "Stable Diffusion" },
  { value: "dalle", label: "DALL-E" },
];

const ANALYSIS_STAGES = [
  "Validating image payload and visual structure...",
  "Inspecting subject, pose, textures, and lighting...",
  "Synthesizing natural-language, JSON, and negative prompts...",
];

interface SelectedImageState {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  dataUrl: string;
  base64: string;
}

interface UploadAndResultsWorkspaceProps {
  externalTriggerCount: number;
  selectedHistoryEntry: {
    id: string;
    fileName: string;
    thumbnailDataUrl: string;
    result: AnalysisResult;
    saved: boolean;
  } | null;
  onAnalysisComplete: (payload: {
    fileName: string;
    thumbnailDataUrl: string;
    result: AnalysisResult;
  }) => string;
  onToggleSave: (id: string) => void;
  isEntrySaved: (id: string) => boolean;
  onAnalyzingStateChange: (analyzing: boolean) => void;
  onNotify: (toast: {
    type: "success" | "error" | "info";
    title: string;
    description?: string;
  }) => void;
}

export function UploadAndResultsWorkspace({
  externalTriggerCount,
  selectedHistoryEntry,
  onAnalysisComplete,
  onToggleSave,
  isEntrySaved,
  onAnalyzingStateChange,
  onNotify,
}: UploadAndResultsWorkspaceProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const resultsRef = useRef<HTMLDivElement | null>(null);

  const [selectedImage, setSelectedImage] = useState<SelectedImageState | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const [promptMode, setPromptMode] = useState<PromptMode>("detailed");
  const [targetEngine, setTargetEngine] = useState<TargetEngine>("universal");

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [stageIndex, setStageIndex] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);

  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [activeEntryId, setActiveEntryId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"text" | "json" | "negative">("text");
  const [copiedTab, setCopiedTab] = useState<"text" | "json" | "negative" | null>(null);
  const [showJsonBreakdown, setShowJsonBreakdown] = useState(false);
  const [failedSamples, setFailedSamples] = useState<Record<string, boolean>>({});

  // Trigger file picker when navbar or hero CTA requests upload
  useEffect(() => {
    if (externalTriggerCount > 0) {
      fileInputRef.current?.click();
    }
  }, [externalTriggerCount]);

  // Load selected history entry into viewer
  useEffect(() => {
    if (!selectedHistoryEntry) return;
    setResult(selectedHistoryEntry.result);
    setActiveEntryId(selectedHistoryEntry.id);
    setPromptMode(selectedHistoryEntry.result.mode);
    setTargetEngine(selectedHistoryEntry.result.target_engine);
    setSelectedImage({
      fileName: selectedHistoryEntry.fileName,
      mimeType: "image/jpeg",
      sizeBytes: 0,
      dataUrl: selectedHistoryEntry.thumbnailDataUrl,
      base64: "",
    });
    setValidationError(null);
    setAnalysisError(null);
    setActiveTab("text");
  }, [selectedHistoryEntry]);

  // Cycle progress stages smoothly while analyzing
  useEffect(() => {
    onAnalyzingStateChange(isAnalyzing);
    if (!isAnalyzing) {
      setStageIndex(0);
      return;
    }
    const timer = window.setInterval(() => {
      setStageIndex((prev) => (prev + 1) % ANALYSIS_STAGES.length);
    }, 1800);
    return () => window.clearInterval(timer);
  }, [isAnalyzing, onAnalyzingStateChange]);

  const handleFile = useCallback(
    async (file: File) => {
      setValidationError(null);
      setAnalysisError(null);

      const errorMsg = validateImageFile(file);
      if (errorMsg) {
        setValidationError(errorMsg);
        onNotify({
          type: "error",
          title: "Invalid image file",
          description: errorMsg,
        });
        return;
      }

      try {
        const dataUrl = await fileToDataUrl(file);
        const base64 = dataUrl.split(",")[1] || "";
        const mime =
          file.type && file.type.startsWith("image/")
            ? file.type.toLowerCase()
            : file.name.toLowerCase().endsWith(".png")
              ? "image/png"
              : file.name.toLowerCase().endsWith(".webp")
                ? "image/webp"
                : "image/jpeg";

        setSelectedImage({
          fileName: file.name,
          mimeType: mime,
          sizeBytes: file.size,
          dataUrl,
          base64,
        });
        setResult(null);
        setActiveEntryId(null);
      } catch (err) {
        const msg = err instanceof Error ? err.message : "Could not read image.";
        setValidationError(msg);
        onNotify({ type: "error", title: "Upload failed", description: msg });
      }
    },
    [onNotify],
  );

  // Support pasting images directly from clipboard
  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            void handleFile(file);
            onNotify({
              type: "info",
              title: "Image pasted from clipboard",
              description: "Ready to generate prompt.",
            });
            break;
          }
        }
      }
    };
    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [handleFile, onNotify]);

  const handleSampleSelect = async (sample: SampleImageItem) => {
    setValidationError(null);
    setAnalysisError(null);
    try {
      const payload = await urlToImagePayload(sample.src);
      setSelectedImage({
        fileName: `${sample.id}.jpg`,
        mimeType: payload.mimeType,
        sizeBytes: payload.sizeBytes,
        dataUrl: payload.dataUrl,
        base64: payload.base64,
      });
      setResult(null);
      setActiveEntryId(null);
    } catch {
      onNotify({
        type: "error",
        title: "Sample unavailable",
        description: "Please upload an image from your device.",
      });
    }
  };

  const runAnalysis = async (overrideMode?: PromptMode, overrideEngine?: TargetEngine) => {
    if (!selectedImage || !selectedImage.base64) {
      onNotify({
        type: "info",
        title: "Upload an image first",
        description: "Choose or drop an image file to regenerate its prompt.",
      });
      return;
    }

    const activeMode = overrideMode ?? promptMode;
    const activeEngine = overrideEngine ?? targetEngine;

    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64: selectedImage.base64,
          mimeType: selectedImage.mimeType,
          mode: activeMode,
          targetEngine: activeEngine,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data?.error || "Analysis failed. Please try again.");
      }

      const analysisData = data as AnalysisResult;
      setResult(analysisData);
      setActiveTab("text");

      const thumbUrl = await createThumbnailDataUrl(selectedImage.dataUrl);
      const entryId = onAnalysisComplete({
        fileName: selectedImage.fileName,
        thumbnailDataUrl: thumbUrl,
        result: analysisData,
      });
      setActiveEntryId(entryId);

      onNotify({
        type: "success",
        title: "Prompt generated",
        description: `Detected ${analysisData.detected_category} · Ready to copy or export.`,
      });

      window.setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }, 120);
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Could not analyze image.";
      setAnalysisError(msg);
      onNotify({
        type: "error",
        title: "Analysis error",
        description: msg,
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleCopy = async (tab: "text" | "json" | "negative") => {
    if (!result) return;
    const content =
      tab === "text"
        ? result.text_prompt
        : tab === "json"
          ? JSON.stringify(result.structured_prompt, null, 2)
          : result.structured_prompt.negative_prompt;

    try {
      await navigator.clipboard.writeText(content);
      setCopiedTab(tab);
      window.setTimeout(() => setCopiedTab(null), 1800);
      onNotify({
        type: "success",
        title:
          tab === "text"
            ? "Text prompt copied"
            : tab === "json"
              ? "JSON prompt copied"
              : "Negative prompt copied",
      });
    } catch {
      onNotify({
        type: "error",
        title: "Copy failed",
        description: "Please select and copy the text manually.",
      });
    }
  };

  const handleDownloadTxt = () => {
    if (!result || !selectedImage) return;
    const baseName = selectedImage.fileName.replace(/\.[^.]+$/, "") || "promptify";
    const txtContent = [
      `Promptify AI — Image Prompt Export`,
      `Category: ${result.detected_category}`,
      `Mode: ${result.mode} | Target: ${result.target_engine}`,
      `Generated: ${new Date(result.analyzed_at).toLocaleString()}`,
      ``,
      `=== TEXT PROMPT ===`,
      result.text_prompt,
      ``,
      `=== NEGATIVE PROMPT ===`,
      result.structured_prompt.negative_prompt,
    ].join("\n");

    downloadTextFile(`${baseName}-prompt.txt`, txtContent, "text/plain;charset=utf-8");
    onNotify({ type: "success", title: "Downloaded TXT prompt" });
  };

  const handleDownloadJson = () => {
    if (!result || !selectedImage) return;
    const baseName = selectedImage.fileName.replace(/\.[^.]+$/, "") || "promptify";
    downloadTextFile(
      `${baseName}-prompt.json`,
      JSON.stringify(result.structured_prompt, null, 2),
      "application/json;charset=utf-8",
    );
    onNotify({ type: "success", title: "Downloaded JSON schema" });
  };

  const handleReset = () => {
    setSelectedImage(null);
    setResult(null);
    setActiveEntryId(null);
    setValidationError(null);
    setAnalysisError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const jsonFormatted = result ? JSON.stringify(result.structured_prompt, null, 2) : "";
  const wordCount = result ? result.text_prompt.trim().split(/\s+/).filter(Boolean).length : 0;
  const saved = activeEntryId ? isEntrySaved(activeEntryId) : false;

  return (
    <section id="analyzer" className="relative mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) void handleFile(file);
        }}
      />

      {/* Section Heading & Controls Header */}
      <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-grad-animated text-grad-cosmos">
            Visual Prompt Studio
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight sm:text-4xl text-balance text-grad-animated text-grad-cosmos">
            Reverse-engineer any image into precision prompts
          </h2>
        </div>

        {/* Mode + Engine Controls */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Prompt Mode Segmented Control */}
          <div
            role="group"
            aria-label="Prompt detail level"
            className="inline-flex items-center rounded-lg border border-white/10 bg-[#0b0e19] p-1"
          >
            {(["detailed", "concise"] as const).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setPromptMode(mode)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-all whitespace-nowrap shrink-0 ${
                  promptMode === mode
                    ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {mode} Mode
              </button>
            ))}
          </div>

          {/* Target Generator Selector */}
          <label className="sr-only" htmlFor="target-engine-select">
            Target AI generator
          </label>
          <select
            id="target-engine-select"
            value={targetEngine}
            onChange={(e) => setTargetEngine(e.target.value as TargetEngine)}
            className="rounded-lg border border-white/10 bg-[#0b0e19] px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:border-violet-500/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500"
          >
            {TARGET_ENGINES.map((engine) => (
              <option key={engine.value} value={engine.value}>
                Target: {engine.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Main Workspace Grid */}
      <div
        className={`grid gap-7 ${
          result ? "lg:grid-cols-12 lg:items-start" : "grid-cols-1"
        }`}
      >
        {/* Left / Primary Upload Portal Column */}
        <div className={result ? "lg:col-span-5" : "mx-auto w-full max-w-4xl"}>
          <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
            {!selectedImage ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  const file = e.dataTransfer.files?.[0];
                  if (file) void handleFile(file);
                }}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                role="button"
                tabIndex={0}
                aria-label="Drop or select an image to analyze"
                className={`group relative flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-14 text-center transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 ${
                  isDragging
                    ? "border-sky-400 bg-sky-500/10 scale-[0.995]"
                    : "border-violet-500/30 bg-[#070912]/70 hover:border-violet-400/60 hover:bg-violet-500/[0.04]"
                }`}
              >
                {/* Animated glowing portal ring */}
                <div className="relative mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-violet-400/30 bg-gradient-to-br from-violet-600/20 to-sky-500/20 shadow-[0_0_32px_rgba(124,58,237,0.28)] transition-transform duration-300 group-hover:scale-105">
                  <Upload className="h-7 w-7 text-sky-300" />
                </div>

                <h3 className="font-display text-xl font-semibold text-grad-animated text-grad-platinum">
                  Drop your image here, or browse
                </h3>
                <p className="mt-2 max-w-md text-sm text-slate-400 leading-relaxed">
                  Supports JPG, JPEG, PNG, and WEBP up to 10 MB. You can also paste an image directly from your clipboard.
                </p>

                <span className="mt-5 inline-flex items-center gap-2 rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-slate-100 transition-colors group-hover:border-violet-400/40 group-hover:bg-violet-500/15">
                  <ImagePlus className="h-4 w-4 text-violet-300" />
                  Select Image File
                </span>
              </div>
            ) : (
              <div>
                {/* Preview Container */}
                <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#05060b]">
                  <img
                    src={selectedImage.dataUrl}
                    alt={`Preview of ${selectedImage.fileName}`}
                    referrerPolicy="no-referrer"
                    className="max-h-[420px] w-full object-contain mx-auto"
                  />

                  {/* Futuristic Scanning Overlay during AI Analysis */}
                  <AnimatePresence>
                    {isAnalyzing && (
                      <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="absolute inset-0 flex flex-col items-center justify-center bg-[#05060b]/75 px-6 text-center"
                      >
                        <motion.div
                          animate={{ y: ["-140%", "140%"] }}
                          transition={{
                            duration: 1.9,
                            repeat: Infinity,
                            ease: "easeInOut",
                          }}
                          className="pointer-events-none absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-sky-400 to-transparent shadow-[0_0_24px_rgba(56,189,248,0.9)]"
                        />
                        <div className="relative flex h-12 w-12 items-center justify-center rounded-full border border-violet-400/40 bg-violet-600/20">
                          <RefreshCw className="h-5 w-5 animate-spin text-sky-300" />
                        </div>
                        <p className="mt-4 text-sm font-medium text-white">
                          Analyzing visual details
                        </p>
                        <p className="mt-1 text-xs text-sky-300/90">
                          {ANALYSIS_STAGES[stageIndex]}
                        </p>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

                {/* Unboxed File Metadata & Preview Controls */}
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-2 text-xs text-slate-400 min-w-0">
                    <span className="truncate max-w-[180px] font-medium text-slate-200">
                      {selectedImage.fileName}
                    </span>
                    {selectedImage.sizeBytes > 0 && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          {formatFileSize(selectedImage.sizeBytes)}
                        </span>
                      </>
                    )}
                    {result && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-sky-300">{result.detected_category}</span>
                      </>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <ImagePlus className="h-3.5 w-3.5" />
                      Replace
                    </button>
                    <button
                      type="button"
                      disabled={isAnalyzing}
                      onClick={handleReset}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-slate-300 transition-colors hover:border-rose-500/40 hover:text-rose-200 disabled:opacity-50 whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>

                {/* Primary AI Analysis CTA */}
                <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                  <button
                    type="button"
                    disabled={isAnalyzing || !selectedImage.base64}
                    onClick={() => void runAnalysis()}
                    className="btn-luxury-hover flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_28px_rgba(124,58,237,0.4)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-55 whitespace-nowrap"
                  >
                    <Sparkles className="h-4 w-4" />
                    {isAnalyzing
                      ? "Analyzing Image..."
                      : result
                        ? "Regenerate AI Prompt"
                        : "Generate AI Prompt"}
                  </button>

                  {result && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 py-3.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                    >
                      Analyze Another Image
                    </button>
                  )}
                </div>
              </div>
            )}

            {/* Inline Error Alert */}
            {(validationError || analysisError) && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-500/35 bg-rose-950/35 p-3.5 text-xs text-rose-200"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
                <span>{validationError || analysisError}</span>
              </div>
            )}

            {/* Quick Sample Gallery */}
            {!result && (
              <div className="mt-6 border-t border-white/10 pt-5">
                <div className="mb-3 flex items-center justify-between">
                  <p className="text-xs font-medium text-slate-400">
                    Or load a sample image to test instantly
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {SAMPLE_IMAGES.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      disabled={isAnalyzing}
                      onClick={() => void handleSampleSelect(sample)}
                      className="group relative overflow-hidden rounded-xl border border-white/10 bg-[#070912] text-left transition-all hover:border-violet-400/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                    >
                      <div className="aspect-square w-full overflow-hidden bg-gradient-to-br from-violet-950/60 to-sky-950/40">
                        {!failedSamples[sample.id] ? (
                          <img
                            src={sample.src}
                            alt={sample.label}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setFailedSamples((prev) => ({
                                ...prev,
                                [sample.id]: true,
                              }))
                            }
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        ) : (
                          <div className="flex h-full w-full items-center justify-center p-2 text-center text-xs text-slate-400">
                            {sample.label}
                          </div>
                        )}
                      </div>
                      <div className="p-2">
                        <p className="truncate text-xs font-medium text-slate-200">
                          {sample.label}
                        </p>
                        <p className="truncate text-[11px] text-slate-400">
                          {sample.category}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right / Results Dashboard Column */}
        {result && (
          <motion.div
            ref={resultsRef}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7"
          >
            <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/95 p-5 sm:p-6 shadow-[0_24px_60px_rgba(0,0,0,0.45)]">
              {/* Top Results Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
                <div>
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span className="font-medium text-sky-300">
                      {result.detected_category}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="capitalize">{result.mode} mode</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{wordCount} words</span>
                  </div>
                  <h3 className="mt-1 font-display text-xl font-bold flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-sky-300" />
                    <span className="text-grad-animated text-grad-brand">Your AI Prompt</span>
                  </h3>
                </div>

                {/* Bookmark / Save Action */}
                {activeEntryId && (
                  <button
                    type="button"
                    onClick={() => onToggleSave(activeEntryId)}
                    className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      saved
                        ? "border-violet-400/50 bg-violet-500/20 text-violet-200"
                        : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    <Bookmark className={`h-3.5 w-3.5 ${saved ? "fill-violet-300" : ""}`} />
                    {saved ? "Saved" : "Save Prompt"}
                  </button>
                )}
              </div>

              {/* Tabs: Text Prompt | JSON Prompt | Negative Prompt */}
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                <div
                  role="tablist"
                  aria-label="Prompt output format"
                  className="inline-flex items-center rounded-xl border border-white/10 bg-[#060811] p-1"
                >
                  <button
                    role="tab"
                    type="button"
                    aria-selected={activeTab === "text"}
                    onClick={() => setActiveTab("text")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                      activeTab === "text"
                        ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <FileText className="h-3.5 w-3.5" />
                    Text Prompt
                  </button>
                  <button
                    role="tab"
                    type="button"
                    aria-selected={activeTab === "json"}
                    onClick={() => setActiveTab("json")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                      activeTab === "json"
                        ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Code2 className="h-3.5 w-3.5" />
                    JSON Prompt
                  </button>
                  <button
                    role="tab"
                    type="button"
                    aria-selected={activeTab === "negative"}
                    onClick={() => setActiveTab("negative")}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-medium transition-all whitespace-nowrap shrink-0 ${
                      activeTab === "negative"
                        ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white shadow-sm"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <ShieldAlert className="h-3.5 w-3.5" />
                    Negative Prompt
                  </button>
                </div>

                {/* One-click Copy Button */}
                <button
                  type="button"
                  onClick={() => void handleCopy(activeTab)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-sky-400/30 bg-sky-500/10 px-3.5 py-2 text-xs font-semibold text-sky-200 transition-colors hover:bg-sky-500/20 whitespace-nowrap shrink-0"
                >
                  {copiedTab === activeTab ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      {activeTab === "text"
                        ? "Copy Prompt"
                        : activeTab === "json"
                          ? "Copy JSON"
                          : "Copy Negative"}
                    </>
                  )}
                </button>
              </div>

              {/* Tab Content Surface */}
              <div className="mt-4">
                {activeTab === "text" && (
                  <div className="rounded-xl border border-white/10 bg-[#060811] p-4 sm:p-5">
                    <p className="text-[15px] leading-7 text-slate-100 select-all">
                      {result.text_prompt}
                    </p>
                  </div>
                )}

                {activeTab === "json" && (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">
                        15-field structured visual breakdown
                      </span>
                      <button
                        type="button"
                        onClick={() => setShowJsonBreakdown((v) => !v)}
                        className="text-xs font-medium text-sky-300 hover:text-sky-200"
                      >
                        {showJsonBreakdown ? "View Raw JSON" : "View Table Breakdown"}
                      </button>
                    </div>

                    {!showJsonBreakdown ? (
                      <pre className="custom-scrollbar max-h-[380px] overflow-auto rounded-xl border border-white/10 bg-[#060811] p-4 font-mono text-xs leading-6 text-sky-200">
                        <code>{jsonFormatted}</code>
                      </pre>
                    ) : (
                      <div className="custom-scrollbar max-h-[380px] overflow-auto rounded-xl border border-white/10 bg-[#060811] divide-y divide-white/5">
                        {Object.entries(result.structured_prompt).map(([key, val]) => (
                          <div key={key} className="grid grid-cols-1 gap-1 px-4 py-2.5 sm:grid-cols-12 sm:gap-4">
                            <span className="font-mono text-xs text-violet-300 sm:col-span-4">
                              {key}
                            </span>
                            <span className="text-xs leading-relaxed text-slate-200 sm:col-span-8">
                              {val}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                {activeTab === "negative" && (
                  <div className="rounded-xl border border-white/10 bg-[#060811] p-4 sm:p-5">
                    <p className="text-xs font-medium text-slate-400 mb-2">
                      Excluded artifacts & quality safeguards tailored to {result.detected_category}
                    </p>
                    <p className="font-mono text-xs leading-6 text-rose-200/90 select-all">
                      {result.structured_prompt.negative_prompt}
                    </p>
                  </div>
                )}
              </div>

              {/* Export & Regenerate Footer Toolbar */}
              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadTxt}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5 text-sky-300" />
                    Download TXT
                  </button>
                  <button
                    type="button"
                    onClick={handleDownloadJson}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 whitespace-nowrap shrink-0"
                  >
                    <Download className="h-3.5 w-3.5 text-violet-300" />
                    Download JSON
                  </button>
                </div>

                {selectedImage?.base64 && (
                  <button
                    type="button"
                    disabled={isAnalyzing}
                    onClick={() => void runAnalysis()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-violet-500/35 bg-violet-500/10 px-3.5 py-2 text-xs font-semibold text-violet-200 transition-colors hover:bg-violet-500/20 disabled:opacity-50 whitespace-nowrap shrink-0"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${isAnalyzing ? "animate-spin" : ""}`} />
                    Regenerate
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </div>
    </section>
  );
}
