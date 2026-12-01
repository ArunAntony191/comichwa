"use client";

import Link from "next/link";
import { useAuth, LIBRARY_STATUSES } from "@/app/context/AuthContext";

export default function TitleActions({ manga, totalChapters = 0 }) {
  const { user, library, setMangaStatus, openAuthModal } = useAuth();
  const entry = user ? library[manga.id] : null;
  const currentStatus = entry?.status || "";
  const readCount = entry?.read_chapters?.length || 0;
  const pct = totalChapters > 0 ? Math.min(100, Math.round((readCount / totalChapters) * 100)) : 0;

  const activeStatusMeta = LIBRARY_STATUSES.find((s) => s.value === currentStatus);

  const handleWatchLater = () => {
    if (!user) {
      openAuthModal("login");
      return;
    }
    setMangaStatus(manga, currentStatus === "watch_later" ? null : "watch_later");
  };

  const handleStatusChange = (e) => {
    const val = e.target.value;
    if (!user) {
      openAuthModal("login");
      return;
    }
    setMangaStatus(manga, val || null);
  };

  return (
    <div className="mt-3 space-y-3">
      <div className="flex flex-wrap items-center gap-2.5">
        {/* Watch Later Quick Button */}
        <button
          type="button"
          onClick={handleWatchLater}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition-all flex items-center gap-1.5 cursor-pointer ${
            currentStatus === "watch_later"
              ? "bg-indigo-500/20 border-indigo-500 text-indigo-300"
              : "bg-card border-border hover:border-primary text-zinc-200"
          }`}
        >
          <span>{currentStatus === "watch_later" ? "✓ In Watch Later" : "+ Watch Later"}</span>
        </button>

        {/* Status Selector */}
        <select
          value={currentStatus}
          onChange={handleStatusChange}
          aria-label="Reading status"
          className={`rounded-xl px-3.5 py-2 text-xs font-bold border focus:outline-none cursor-pointer transition-colors ${
            activeStatusMeta
              ? `${activeStatusMeta.color} bg-card`
              : "bg-card border-border text-zinc-300 hover:border-primary"
          }`}
        >
          <option value="" className="bg-[#111315] text-zinc-300">
            + Set Status...
          </option>
          {LIBRARY_STATUSES.map((st) => (
            <option key={st.value} value={st.value} className="bg-[#111315] text-zinc-200">
              {st.label}
            </option>
          ))}
        </select>

        {/* Continue Reading Button */}
        {user && entry?.last_chapter_id && (
          <Link
            href={`/read/${entry.last_chapter_id}`}
            className="px-4 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors"
          >
            Continue {entry.last_chapter_num ? `Ch.${entry.last_chapter_num}` : "Reading"} →
          </Link>
        )}
      </div>

      {/* Chapters Read Progress */}
      {user ? (
        <div className="max-w-sm space-y-1">
          <div className="flex items-center justify-between text-xs text-zinc-400">
            <span>
              <strong className="text-zinc-200">{readCount}</strong>
              {totalChapters > 0 ? ` / ${totalChapters}` : ""} chapters read
            </span>
            {totalChapters > 0 && <span className="text-[11px] text-zinc-500">{pct}%</span>}
          </div>
          {totalChapters > 0 && (
            <div className="h-1.5 w-full rounded-full bg-zinc-800 overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{ width: `${pct}%` }}
              />
            </div>
          )}
        </div>
      ) : (
        <p className="text-xs text-zinc-500">
          <button
            type="button"
            onClick={() => openAuthModal("login")}
            className="text-primary hover:underline font-medium cursor-pointer"
          >
            Login
          </button>{" "}
          to save to Watch Later, track chapters read, or set status.
        </p>
      )}
    </div>
  );
}

