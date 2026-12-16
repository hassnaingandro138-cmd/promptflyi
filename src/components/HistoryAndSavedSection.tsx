import { useMemo, useState } from "react";
import { Bookmark, Check, Copy, Search, Trash2 } from "lucide-react";
import type { PromptHistoryEntry } from "../types/promptify.ts";

interface HistoryAndSavedSectionProps {
  entries: PromptHistoryEntry[];
  onSelectEntry: (entry: PromptHistoryEntry) => void;
  onToggleSave: (id: string) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
  onUploadClick: () => void;
  onNotify: (toast: {
    type: "success" | "error" | "info";
    title: string;
    description?: string;
  }) => void;
}

export function HistoryAndSavedSection({
  entries,
  onSelectEntry,
  onToggleSave,
  onDeleteEntry,
  onClearAll,
  onUploadClick,
  onNotify,
}: HistoryAndSavedSectionProps) {
  const [filterMode, setFilterMode] = useState<"all" | "saved">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const savedCount = useMemo(
    () => entries.filter((item) => item.saved).length,
    [entries],
  );

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return entries.filter((entry) => {
      if (filterMode === "saved" && !entry.saved) return false;
      if (!q) return true;
      return (
        entry.fileName.toLowerCase().includes(q) ||
        entry.result.detected_category.toLowerCase().includes(q) ||
        entry.result.text_prompt.toLowerCase().includes(q)
      );
    });
  }, [entries, filterMode, searchQuery]);

  const handleCopyPrompt = async (entry: PromptHistoryEntry) => {
    try {
      await navigator.clipboard.writeText(entry.result.text_prompt);
      setCopiedId(entry.id);
      window.setTimeout(() => setCopiedId(null), 1600);
      onNotify({ type: "success", title: "Prompt copied from history" });
    } catch {
      onNotify({ type: "error", title: "Could not copy prompt" });
    }
  };

  return (
    <section
      id="history"
      className="mx-auto max-w-7xl border-t border-white/10 px-5 py-16 sm:px-8"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-medium tracking-wider uppercase text-grad-animated text-grad-accent">
            Local Prompt Library
          </p>
          <h2 className="mt-1.5 font-display text-2xl font-bold tracking-tight sm:text-3xl text-grad-animated text-grad-prism">
            Prompt History &amp; Saved Prompts
          </h2>
        </div>

        {entries.length > 0 && (
          <div className="flex flex-wrap items-center gap-3">
            {/* Segmented Filter */}
            <div className="inline-flex items-center rounded-lg border border-white/10 bg-[#0b0e19] p-1">
              <button
                type="button"
                onClick={() => setFilterMode("all")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  filterMode === "all"
                    ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                All ({entries.length})
              </button>
              <button
                type="button"
                onClick={() => setFilterMode("saved")}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                  filterMode === "saved"
                    ? "bg-gradient-to-r from-violet-600 to-blue-600 text-white"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                Saved ({savedCount})
              </button>
            </div>

            {/* Search Input */}
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter prompts..."
                aria-label="Filter prompt history"
                className="w-44 rounded-lg border border-white/10 bg-[#0b0e19] py-1.5 pl-8 pr-3 text-xs text-slate-200 placeholder:text-slate-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-500 sm:w-52"
              />
            </div>

            <button
              type="button"
              onClick={onClearAll}
              className="rounded-lg border border-white/10 px-3 py-1.5 text-xs font-medium text-slate-400 transition-colors hover:border-rose-500/40 hover:text-rose-200 whitespace-nowrap shrink-0"
            >
              Clear All
            </button>
          </div>
        )}
      </div>

      {entries.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-[#0a0d18]/70 p-10 text-center">
          <p className="font-display text-lg font-semibold text-white">
            No generated prompts yet
          </p>
          <p className="mx-auto mt-2 max-w-md text-sm text-slate-400">
            Analyze an image to build your private browser-local prompt library. Saved prompts stay ready to copy or export anytime.
          </p>
          <button
            type="button"
            onClick={onUploadClick}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-blue-600 px-5 py-2.5 text-xs font-semibold text-white transition-all hover:from-violet-500 hover:to-blue-500"
          >
            Analyze First Image
          </button>
        </div>
      ) : filteredEntries.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-white/10 bg-[#0a0d18]/70 p-8 text-center">
          <p className="text-sm text-slate-300">
            No prompts match your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setFilterMode("all");
              setSearchQuery("");
            }}
            className="mt-3 text-xs font-medium text-sky-300 hover:text-sky-200"
          >
            Reset filters
          </button>
        </div>
      ) : (
        <div className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredEntries.map((entry) => (
            <article
              key={entry.id}
              className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#0a0d18]/90 p-4 transition-colors hover:border-violet-500/35"
            >
              <div>
                <div className="flex items-start gap-3.5">
                  <button
                    type="button"
                    onClick={() => onSelectEntry(entry)}
                    className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-white/10 bg-[#05060b] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-400"
                  >
                    <img
                      src={entry.thumbnailDataUrl}
                      alt={entry.fileName}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  </button>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-1.5 text-xs text-slate-400">
                      <span className="truncate font-medium text-sky-300">
                        {entry.result.detected_category}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="capitalize shrink-0">{entry.result.mode}</span>
                    </div>
                    <h3 className="mt-1 truncate text-sm font-semibold text-white">
                      {entry.fileName}
                    </h3>
                    <p className="mt-0.5 text-[11px] text-slate-500 tabular-nums">
                      {new Date(entry.createdAt).toLocaleString()}
                    </p>
                  </div>
                </div>

                <p className="mt-3.5 line-clamp-3 text-xs leading-relaxed text-slate-300">
                  {entry.result.text_prompt}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => onSelectEntry(entry)}
                  className="text-xs font-semibold text-violet-300 transition-colors hover:text-violet-200"
                >
                  Open in Studio
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void handleCopyPrompt(entry)}
                    aria-label="Copy prompt"
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    {copiedId === entry.id ? (
                      <Check className="h-3.5 w-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSave(entry.id)}
                    aria-label={entry.saved ? "Remove from saved" : "Save prompt"}
                    className={`rounded-lg p-1.5 transition-colors hover:bg-white/10 ${
                      entry.saved ? "text-violet-300" : "text-slate-400 hover:text-white"
                    }`}
                  >
                    <Bookmark
                      className={`h-3.5 w-3.5 ${entry.saved ? "fill-violet-300" : ""}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteEntry(entry.id)}
                    aria-label="Delete prompt entry"
                    className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-rose-500/15 hover:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
