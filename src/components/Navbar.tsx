import { useState } from "react";
import { Menu, Upload, X } from "lucide-react";

interface NavbarProps {
  onUploadClick: () => void;
  onReplayIntro: () => void;
  savedCount: number;
}

export function Navbar({ onUploadClick, onReplayIntro, savedCount }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navLinks = [
    { label: "Analyzer", href: "#analyzer" },
    { label: "Capabilities", href: "#capabilities" },
    { label: "How It Works", href: "#how-it-works" },
    {
      label: savedCount > 0 ? `History (${savedCount})` : "History",
      href: "#history",
    },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#05060b]/90">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-5 py-3.5 sm:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#"
          className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400 rounded-md"
        >
          <div className="luxury-logo-frame relative h-8 w-8 overflow-hidden rounded-lg border border-sky-400/50 bg-[#0b0e1a] shrink-0">
            <img
              src="/assets/aistudio/image_0f94b569.png"
              alt="Promptify AI Logo"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </div>
          <span className="font-display text-lg font-bold tracking-tight text-grad-animated text-grad-brand">
            Promptify AI
          </span>
        </a>

        {/* Zone 2: 4 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-300"
        >
          {navLinks.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="nav-link-luxury whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400 rounded-sm tabular-nums"
            >
              {link.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: 1 primary CTA + Replay Intro */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onReplayIntro}
            className="btn-luxury-hover hidden lg:inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-300 hover:border-sky-400/45 hover:bg-sky-500/10 hover:text-sky-200 whitespace-nowrap shrink-0"
            title="Replay Cinematic Intro"
          >
            <span>Replay Intro</span>
          </button>

          <button
            type="button"
            onClick={onUploadClick}
            className="btn-luxury-hover hidden sm:inline-flex items-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-[0_0_24px_rgba(124,58,237,0.35)] hover:from-violet-500 hover:via-blue-500 hover:to-sky-500 active:scale-[0.98] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400"
          >
            <Upload className="h-3.5 w-3.5" />
            Upload Image
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex md:hidden items-center justify-center rounded-lg border border-white/10 p-2 text-slate-200 hover:bg-white/5"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#070912] px-5 py-4 md:hidden">
          <nav className="flex flex-col gap-3">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMobileOpen(false)}
                className="py-1.5 text-sm font-medium text-slate-200 hover:text-white"
              >
                {link.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onUploadClick();
              }}
              className="mt-1 inline-flex items-center justify-center gap-2 rounded-lg bg-gradient-to-r from-violet-600 to-blue-600 px-4 py-2.5 text-sm font-semibold text-white"
            >
              <Upload className="h-4 w-4" />
              Upload Image
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
