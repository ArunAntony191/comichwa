"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useAuth, LIBRARY_STATUSES } from "@/app/context/AuthContext";

export default function LibraryPage() {
  const { user, loading, library, setMangaStatus, openAuthModal } = useAuth();
  const [activeTab, setActiveTab] = useState("all");

  const entries = useMemo(() => {
    return Object.values(library).sort(
      (a, b) => new Date(b.updated_at || 0) - new Date(a.updated_at || 0)
    );
  }, [library]);

  const counts = useMemo(() => {
    const map = { all: entries.length };
    for (const st of LIBRARY_STATUSES) map[st.value] = 0;
    for (const item of entries) {
      if (map[item.status] !== undefined) map[item.status] += 1;
    }
    return map;
  }, [entries]);

  const filtered = useMemo(() => {
    if (activeTab === "all") return entries;
    return entries.filter((item) => item.status === activeTab);
  }, [entries, activeTab]);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-16 max-w-6xl text-center text-zinc-400 text-sm">
        Loading your library...
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto px-4 py-20 max-w-md text-center space-y-4">
        <div className="text-4xl">📚</div>
        <h1 className="text-2xl font-extrabold">Your Manga Library</h1>
        <p className="text-sm text-zinc-400">
          Login or register with your email and password to save comics to Watch Later, track chapters read, and organize by status.
        </p>
        <div className="flex items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={() => openAuthModal("login")}
            className="px-6 py-2.5 rounded-full bg-primary hover:bg-primary-hover text-white text-sm font-bold transition-colors cursor-pointer"
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => openAuthModal("register")}
            className="px-6 py-2.5 rounded-full bg-card border border-border hover:border-primary text-zinc-200 text-sm font-bold transition-colors cursor-pointer"
          >
            Register
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight">My Library</h1>
          <p className="text-xs text-zinc-400 mt-1">Signed in as {user.email}</p>
        </div>
        <Link
          href="/browse"
          className="self-start sm:self-auto px-4 py-2 rounded-xl bg-card border border-border hover:border-primary text-xs font-bold text-zinc-200 transition-colors"
        >
          + Browse More Titles
        </Link>
      </div>

      {/* Status Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setActiveTab("all")}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
            activeTab === "all"
              ? "bg-primary border-primary text-white"
              : "bg-card border-border text-zinc-400 hover:text-white"
          }`}
        >
          All ({counts.all})
        </button>
        {LIBRARY_STATUSES.map((st) => (
          <button
            key={st.value}
            type="button"
            onClick={() => setActiveTab(st.value)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all cursor-pointer ${
              activeTab === st.value
                ? "bg-primary border-primary text-white"
                : "bg-card border-border text-zinc-400 hover:text-white"
            }`}
          >
            {st.label} ({counts[st.value] || 0})
          </button>
        ))}
      </div>

      {/* Library Grid */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card p-12 text-center space-y-3">
          <p className="text-zinc-400 text-sm">No titles in this list yet.</p>
          <Link
            href="/browse"
            className="inline-block px-5 py-2 rounded-full bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors"
          >
            Discover Manga & Manhwa
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((item) => {
            const readCount = item.read_chapters?.length || 0;
            const statusMeta = LIBRARY_STATUSES.find((s) => s.value === item.status);

            return (
              <div
                key={item.manga_id}
                className="flex gap-4 p-3.5 rounded-2xl bg-card border border-border hover:border-primary/50 transition-all"
              >
                <Link href={`/title/${item.manga_id}`} className="w-24 aspect-[2/3] shrink-0 rounded-xl overflow-hidden bg-zinc-900 border border-border">
                  {item.manga_cover ? (
                    <img
                      src={item.manga_cover}
                      alt={item.manga_title}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-xs text-zinc-500">
                      No Cover
                    </div>
                  )}
                </Link>

                <div className="flex-1 flex flex-col justify-between min-w-0 py-0.5">
                  <div className="space-y-1.5">
                    <Link
                      href={`/title/${item.manga_id}`}
                      className="font-bold text-sm text-zinc-100 hover:text-primary transition-colors line-clamp-2 leading-snug"
                    >
                      {item.manga_title}
                    </Link>

                    <div className="flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                      <span className="px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-semibold">
                        {item.manga_type || "Manga"}
                      </span>
                      <span className="text-zinc-300 font-medium">
                        {readCount} {readCount === 1 ? "chapter" : "chapters"} read
                      </span>
                    </div>

                    {item.last_chapter_id && (
                      <Link
                        href={`/read/${item.last_chapter_id}`}
                        className="inline-block text-xs text-primary hover:underline font-semibold"
                      >
                        Continue {item.last_chapter_num ? `Ch.${item.last_chapter_num}` : ""} →
                      </Link>
                    )}
                  </div>

                  <div className="pt-2 flex items-center gap-2">
                    <select
                      value={item.status}
                      onChange={(e) => setMangaStatus(item, e.target.value || null)}
                      className={`w-full rounded-lg px-2.5 py-1.5 text-[11px] font-bold border focus:outline-none cursor-pointer ${
                        statusMeta ? `${statusMeta.color} bg-[#111315]` : "bg-[#111315] border-border text-zinc-300"
                      }`}
                    >
                      {LIBRARY_STATUSES.map((st) => (
                        <option key={st.value} value={st.value} className="bg-[#111315] text-zinc-200">
                          {st.label}
                        </option>
                      ))}
                      <option value="" className="bg-[#111315] text-rose-400">
                        Remove from Library
                      </option>
                    </select>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

