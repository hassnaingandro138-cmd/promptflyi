import { Code2, Eye, Layers, Lock, ShieldCheck, Sliders } from "lucide-react";

export function CapabilitiesSection() {
  return (
    <section
      id="capabilities"
      className="mx-auto max-w-7xl border-t border-white/10 px-5 py-16 sm:px-8 lg:py-20"
    >
      <div className="max-w-2xl">
        <p className="text-xs font-medium tracking-wider uppercase text-grad-animated text-grad-cosmos">
          Capabilities
        </p>
        <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight sm:text-4xl text-balance text-grad-animated text-grad-platinum">
          Built for every visual medium, from studio portraits to stylized 3D
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-slate-400">
          Promptify AI inspects composition, material physics, lighting geometry, and artistic style without inventing unseen details.
        </p>
      </div>

      {/* Asymmetric Bento Grid */}
      <div className="mt-10 grid gap-5 lg:grid-cols-12">
        <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6 sm:p-7 lg:col-span-7">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-violet-500/30 bg-violet-500/10 text-violet-300">
            <Eye className="h-5 w-5" />
          </div>
          <h3 className="mt-5 font-display text-xl font-semibold text-grad-animated text-grad-brand">
            Universal Visual Recognition
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
            Accurately decomposes editorial photography, human portraits, anime and manga panels, Pixar-inspired 3D renders, architectural spaces, product macro shots, logos, and abstract paintings.
          </p>
          <div className="mt-5 flex flex-wrap gap-x-3 gap-y-1.5 text-xs text-slate-400">
            <span>Portraits &amp; Fashion</span>
            <span aria-hidden="true">·</span>
            <span>Anime &amp; 2D Illustration</span>
            <span aria-hidden="true">·</span>
            <span>3D &amp; Pixar-Style Renders</span>
            <span aria-hidden="true">·</span>
            <span>Product &amp; Architecture</span>
          </div>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6 sm:p-7 lg:col-span-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-sky-500/30 bg-sky-500/10 text-sky-300">
            <Code2 className="h-5 w-5" />
          </div>
          <h3 className="mt-5 font-display text-xl font-semibold text-grad-animated text-grad-cosmos">
            15-Field JSON Prompt Schema
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-slate-300">
            Every analysis produces a clean, validated JSON object separating subject, pose, wardrobe, camera angle, lighting, textures, and rendering cues for automated creative pipelines.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6 sm:p-7 lg:col-span-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/10 text-indigo-300">
            <Sliders className="h-5 w-5" />
          </div>
          <h3 className="mt-5 font-display text-lg font-semibold text-grad-animated text-grad-prism">
            Detailed &amp; Concise Modes
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Switch between exhaustive scene breakdowns and compact, high-signal prompts tailored for Midjourney, Flux, Stable Diffusion, and DALL-E.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6 sm:p-7 lg:col-span-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/10 text-rose-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h3 className="mt-5 font-display text-lg font-semibold text-grad-animated text-grad-accent">
            Tailored Negative Prompts
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Automatically synthesizes negative prompts targeting medium-specific artifacts such as anatomical distortion, plastic skin, muddy lettering, or compression noise.
          </p>
        </div>

        <div className="rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-6 sm:p-7 lg:col-span-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-300">
            <Lock className="h-5 w-5" />
          </div>
          <h3 className="mt-5 font-display text-lg font-semibold text-grad-animated text-grad-platinum">
            Private Transient Processing
          </h3>
          <p className="mt-2 text-sm leading-relaxed text-slate-300">
            Uploaded images are validated server-side, analyzed transiently without retention, and saved strictly to your local browser history.
          </p>
        </div>
      </div>
    </section>
  );
}

export function HowItWorksSection({ onUploadClick }: { onUploadClick: () => void }) {
  const steps = [
    {
      num: "01.",
      title: "Upload Any Reference Image",
      description:
        "Drag and drop, paste from clipboard, or browse any JPG, JPEG, PNG, or WEBP file up to 10 MB. Preview and verify your frame instantly.",
    },
    {
      num: "02.",
      title: "Select Detail & Generator Target",
      description:
        "Choose Detailed or Concise mode and tune phrasing for Universal, Midjourney, Flux, Stable Diffusion, or DALL-E before running vision analysis.",
    },
    {
      num: "03.",
      title: "Copy, Export & Iterate",
      description:
        "Switch between Natural Text, Structured 15-Key JSON, and Negative Prompt tabs. Copy in one click, download as TXT/JSON, or save to your library.",
    },
  ];

  return (
    <section
      id="how-it-works"
      className="mx-auto max-w-7xl border-t border-white/10 px-5 py-16 sm:px-8 lg:py-20"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-grad-animated text-grad-accent">
            Workflow
          </p>
          <h2 className="mt-1.5 font-display text-3xl font-bold tracking-tight sm:text-4xl text-grad-animated text-grad-brand">
            How Promptify AI works
          </h2>
        </div>

        <button
          type="button"
          onClick={onUploadClick}
          className="btn-luxury-hover inline-flex items-center gap-2 self-start rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-xs font-semibold text-white hover:border-sky-400/50 hover:bg-sky-500/10 hover:text-sky-200 whitespace-nowrap shrink-0"
        >
          <Layers className="h-4 w-4 text-sky-300" />
          Try the Analyzer
        </button>
      </div>

      <div className="mt-10 grid gap-6 md:grid-cols-3">
        {steps.map((step) => (
          <div
            key={step.num}
            className="rounded-2xl border border-white/10 bg-[#0a0d18]/80 p-6"
          >
            <span className="font-mono text-sm font-medium text-grad-animated text-grad-cosmos tabular-nums">
              {step.num}
            </span>
            <h3 className="mt-3 font-display text-lg font-semibold text-grad-animated text-grad-platinum">
              {step.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-400">
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#040509]">
      <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-8">
        <div>
          <span className="font-display text-base font-bold tracking-tight text-grad-animated text-grad-brand">
            Promptify AI
          </span>
          <p className="mt-1 text-xs text-slate-400">
            Upload Any Image. Discover Its Perfect Prompt.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-6 text-xs text-slate-400"
        >
          <a href="#analyzer" className="nav-link-luxury">
            Analyzer
          </a>
          <a href="#capabilities" className="nav-link-luxury">
            Capabilities
          </a>
          <a href="#how-it-works" className="nav-link-luxury">
            How It Works
          </a>
          <a href="#history" className="nav-link-luxury">
            History
          </a>
        </nav>

        <p className="text-xs text-slate-500">
          © {new Date().getFullYear()} Promptify AI. Transient image analysis.
        </p>
      </div>
    </footer>
  );
}
