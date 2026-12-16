import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowDown, ArrowUpRight, Upload } from "lucide-react";
import { Navbar } from "./components/Navbar.tsx";
import { UploadAndResultsWorkspace } from "./components/UploadAndResultsWorkspace.tsx";
import { HistoryAndSavedSection } from "./components/HistoryAndSavedSection.tsx";
import {
  CapabilitiesSection,
  Footer,
  HowItWorksSection,
} from "./components/MarketingSections.tsx";
import { ToastContainer, type ToastMessage } from "./components/ToastContainer.tsx";
import CinematicIntro from "./components/CinematicIntro.tsx";
import type { AnalysisResult, PromptHistoryEntry } from "./types/promptify.ts";

const HolographicSphereScene = lazy(
  () => import("./components/HolographicSphereScene.tsx"),
);

const HISTORY_STORAGE_KEY = "promptify_history_v1";
const INTRO_SESSION_KEY = "promptify_intro_played_v1";
const MAX_HISTORY_ITEMS = 24;

function loadHistoryFromStorage(): PromptHistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [showIntro, setShowIntro] = useState<boolean>(() => {
    try {
      const played = sessionStorage.getItem(INTRO_SESSION_KEY);
      return !played;
    } catch {
      return true;
    }
  });

  const [uploadTriggerCount, setUploadTriggerCount] = useState(0);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [historyEntries, setHistoryEntries] = useState<PromptHistoryEntry[]>(() =>
    loadHistoryFromStorage(),
  );
  const [selectedHistoryEntry, setSelectedHistoryEntry] =
    useState<PromptHistoryEntry | null>(null);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const glowRef = useRef<HTMLDivElement | null>(null);

  const handleIntroComplete = useCallback(() => {
    setShowIntro(false);
    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, "true");
    } catch {
      // Ignore
    }
  }, []);

  const handleReplayIntro = useCallback(() => {
    setShowIntro(true);
  }, []);

  // Persist history safely to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(
        HISTORY_STORAGE_KEY,
        JSON.stringify(historyEntries.slice(0, MAX_HISTORY_ITEMS)),
      );
    } catch {
      // If quota exceeded, trim older unsaved entries
      const trimmed = historyEntries.filter((e) => e.saved).slice(0, 8);
      try {
        localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
      } catch {
        // Ignore storage error
      }
    }
  }, [historyEntries]);

  // Smooth mouse-following ambient radial glow (compositor-friendly transform)
  useEffect(() => {
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    let targetX = window.innerWidth * 0.5;
    let targetY = window.innerHeight * 0.28;

    const handleMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!rafId) {
        rafId = requestAnimationFrame(() => {
          rafId = 0;
          if (glowRef.current) {
            glowRef.current.style.transform = `translate3d(${targetX - 320}px, ${targetY - 320}px, 0)`;
          }
        });
      }
    };

    window.addEventListener("pointermove", handleMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", handleMove);
      cancelAnimationFrame(rafId);
    };
  }, []);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastMessage, "id">) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast],
  );

  const triggerUploadFlow = useCallback(() => {
    const analyzerEl = document.getElementById("analyzer");
    if (analyzerEl) {
      analyzerEl.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    setUploadTriggerCount((c) => c + 1);
  }, []);

  const handleAnalysisComplete = useCallback(
    (payload: {
      fileName: string;
      thumbnailDataUrl: string;
      result: AnalysisResult;
    }) => {
      const id = `prm_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
      const entry: PromptHistoryEntry = {
        id,
        fileName: payload.fileName,
        thumbnailDataUrl: payload.thumbnailDataUrl,
        result: payload.result,
        createdAt: new Date().toISOString(),
        saved: false,
      };
      setHistoryEntries((prev) => [entry, ...prev].slice(0, MAX_HISTORY_ITEMS));
      return id;
    },
    [],
  );

  const handleToggleSave = useCallback((id: string) => {
    setHistoryEntries((prev) =>
      prev.map((entry) =>
        entry.id === id ? { ...entry, saved: !entry.saved } : entry,
      ),
    );
  }, []);

  const isEntrySaved = useCallback(
    (id: string) => historyEntries.some((entry) => entry.id === id && entry.saved),
    [historyEntries],
  );

  const handleDeleteEntry = useCallback((id: string) => {
    setHistoryEntries((prev) => prev.filter((entry) => entry.id !== id));
  }, []);

  const handleClearAll = useCallback(() => {
    setHistoryEntries([]);
    notify({ type: "info", title: "Local prompt history cleared" });
  }, [notify]);

  const handleSelectHistoryEntry = useCallback((entry: PromptHistoryEntry) => {
    setSelectedHistoryEntry({ ...entry });
    const analyzerEl = document.getElementById("analyzer");
    analyzerEl?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const savedCount = historyEntries.filter((e) => e.saved).length;

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[#05060b] text-slate-100">
      {/* Cinematic 3D Intro Sequence */}
      <AnimatePresence>
        {showIntro && <CinematicIntro onComplete={handleIntroComplete} />}
      </AnimatePresence>

      {/* Ambient Neon Gradient Backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden"
      >
        <div className="absolute -left-48 -top-48 h-[560px] w-[560px] rounded-full bg-violet-700/18 blur-[120px]" />
        <div className="absolute -right-40 top-24 h-[520px] w-[520px] rounded-full bg-blue-600/16 blur-[120px]" />
        <div
          ref={glowRef}
          className="hidden md:block absolute h-[640px] w-[640px] rounded-full bg-[radial-gradient(circle,rgba(124,58,237,0.12)_0%,rgba(56,189,248,0.06)_35%,transparent_70%)] will-change-transform"
        />
      </div>

      <Navbar
        onUploadClick={triggerUploadFlow}
        onReplayIntro={handleReplayIntro}
        savedCount={savedCount}
      />

      <main className="relative z-10">
        {/* Hero Section with 3D Holographic AI Sphere */}
        <section className="mx-auto max-w-7xl px-5 pb-12 pt-10 sm:px-8 lg:pb-16 lg:pt-14">
          <div className="grid items-center gap-10 lg:grid-cols-12 lg:gap-8">
            <motion.div
              initial={{ opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <p className="text-xs font-semibold tracking-wider uppercase text-grad-animated text-grad-accent">
                AI Vision to Prompt Engineering
              </p>

              <h1
                className="mt-3 font-display font-bold tracking-tight text-balance"
                style={{ fontSize: "clamp(2.35rem, 4.2vw, 3.85rem)", lineHeight: 1.08 }}
              >
                <span className="text-grad-animated text-grad-platinum">
                  Upload Any Image.{" "}
                </span>
                <span className="text-grad-animated text-grad-brand">
                  Discover Its Perfect Prompt.
                </span>
              </h1>

              <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-300">
                Transform any photograph, illustration, 3D render, or architectural scene into{" "}
                <span className="font-semibold text-grad-animated text-grad-accent">
                  accurate natural-language prompts
                </span>
                , 15-field structured JSON, and tailored negative prompts ready for Midjourney, Flux, Stable Diffusion, and DALL-E.
              </p>

              <div className="mt-8 flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={triggerUploadFlow}
                  className="btn-luxury-hover inline-flex items-center gap-2.5 rounded-xl bg-gradient-to-r from-violet-600 via-indigo-600 to-blue-600 px-6 py-3.5 text-sm font-semibold text-white shadow-[0_0_32px_rgba(124,58,237,0.45)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
                >
                  <Upload className="h-4 w-4" />
                  Upload &amp; Analyze Image
                </button>

                <a
                  href="#how-it-works"
                  className="btn-luxury-hover inline-flex items-center gap-1.5 rounded-xl border border-white/12 bg-white/5 px-5 py-3.5 text-sm font-medium text-slate-200 hover:border-sky-400/45 hover:bg-sky-500/10 hover:text-sky-200 whitespace-nowrap shrink-0"
                >
                  How It Works
                  <ArrowDown className="h-4 w-4 text-sky-300/85" />
                </a>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 text-xs text-slate-400">
                <span className="font-medium text-grad-animated text-grad-platinum">Midjourney v6</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-grad-animated text-grad-cosmos">Flux.1</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-grad-animated text-grad-prism">Stable Diffusion XL</span>
                <span aria-hidden="true">·</span>
                <span className="font-medium text-grad-animated text-grad-brand">DALL-E 3</span>
                <span aria-hidden="true">·</span>
                <a
                  href="#analyzer"
                  className="nav-link-luxury inline-flex items-center gap-1 font-medium text-sky-300"
                >
                  Open Studio <ArrowUpRight className="h-3 w-3" />
                </a>
              </div>
            </motion.div>

            {/* Unobstructed 3D Holographic AI Sphere Viewport */}
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="lg:col-span-6"
            >
              <div className="relative h-[340px] w-full sm:h-[420px] lg:h-[480px]">
                <Suspense
                  fallback={
                    <div className="flex h-full w-full items-center justify-center rounded-3xl border border-violet-500/20 bg-[#080b14]">
                      <div className="h-32 w-32 rounded-full border border-violet-500/30 bg-gradient-to-tr from-violet-600/30 to-sky-500/20 shadow-[0_0_60px_rgba(124,58,237,0.35)]" />
                    </div>
                  }
                >
                  <HolographicSphereScene isAnalyzing={isAnalyzing} />
                </Suspense>
              </div>
            </motion.div>
          </div>
        </section>

        {/* Interactive Image Upload & AI Prompt Studio */}
        <UploadAndResultsWorkspace
          externalTriggerCount={uploadTriggerCount}
          selectedHistoryEntry={selectedHistoryEntry}
          onAnalysisComplete={handleAnalysisComplete}
          onToggleSave={handleToggleSave}
          isEntrySaved={isEntrySaved}
          onAnalyzingStateChange={setIsAnalyzing}
          onNotify={notify}
        />

        {/* Local Prompt History & Saved Prompts */}
        <HistoryAndSavedSection
          entries={historyEntries}
          onSelectEntry={handleSelectHistoryEntry}
          onToggleSave={handleToggleSave}
          onDeleteEntry={handleDeleteEntry}
          onClearAll={handleClearAll}
          onUploadClick={triggerUploadFlow}
          onNotify={notify}
        />

        {/* Capabilities & Workflow Sections */}
        <CapabilitiesSection />
        <HowItWorksSection onUploadClick={triggerUploadFlow} />
      </main>

      <Footer />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
}
