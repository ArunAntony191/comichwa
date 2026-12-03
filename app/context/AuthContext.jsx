"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";

export const LIBRARY_STATUSES = [
  { value: "reading", label: "Reading", color: "text-cyan-400 bg-cyan-500/15 border-cyan-500/40" },
  { value: "watch_later", label: "Watch Later", color: "text-indigo-400 bg-indigo-500/15 border-indigo-500/40" },
  { value: "interested", label: "Interested", color: "text-emerald-400 bg-emerald-500/15 border-emerald-500/40" },
  { value: "break", label: "On Break", color: "text-amber-400 bg-amber-500/15 border-amber-500/40" },
  { value: "dropped", label: "Dropped", color: "text-rose-400 bg-rose-500/15 border-rose-500/40" },
  { value: "completed", label: "Completed", color: "text-blue-400 bg-blue-500/15 border-blue-500/40" },
];

const AuthContext = createContext(null);

function getLocalKey(userId) {
  return `comichwa_library_${userId}`;
}

function readLocalLibrary(userId) {
  if (typeof window === "undefined" || !userId) return {};
  try {
    const raw = localStorage.getItem(getLocalKey(userId));
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeLocalLibrary(userId, map) {
  if (typeof window === "undefined" || !userId) return;
  try {
    localStorage.setItem(getLocalKey(userId), JSON.stringify(map));
  } catch {
    // ignore storage quota errors
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(supabase));
  const [library, setLibrary] = useState({});
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authMode, setAuthMode] = useState("login");

  const openAuthModal = useCallback((mode = "login") => {
    setAuthMode(mode);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const loadUserLibrary = useCallback(async (currentUser) => {
    if (!currentUser) {
      setLibrary({});
      return;
    }

    const localMap = readLocalLibrary(currentUser.id);

    if (supabase) {
      try {
        const { data, error } = await supabase
          .from("user_library")
          .select("*")
          .eq("user_id", currentUser.id);

        if (!error && Array.isArray(data)) {
          const merged = { ...localMap };
          for (const row of data) {
            merged[row.manga_id] = {
              manga_id: row.manga_id,
              manga_title: row.manga_title || "Unknown",
              manga_cover: row.manga_cover || "",
              manga_type: row.manga_type || "Manga",
              status: row.status || "watch_later",
              read_chapters: Array.isArray(row.read_chapters) ? row.read_chapters : [],
              last_chapter_id: row.last_chapter_id || null,
              last_chapter_num: row.last_chapter_num || null,
              updated_at: row.updated_at || new Date().toISOString(),
            };
          }
          setLibrary(merged);
          writeLocalLibrary(currentUser.id, merged);
          return;
        }
      } catch {
        // Fallback to localStorage per-user library if table isn't created yet
      }
    }

    setLibrary(localMap);
  }, []);

  const syncUsersToServer = useCallback(async (activeUser) => {
    try {
      const toSync = [];
      if (activeUser?.email) {
        toSync.push({ id: activeUser.id, email: activeUser.email });
      }
      const localUsers = JSON.parse(localStorage.getItem("comichwa_local_users") || "{}");
      for (const acc of Object.values(localUsers)) {
        if (acc?.email) {
          toSync.push({ id: acc.id, email: acc.email });
        }
      }
      if (toSync.length === 0) return;

      const res = await fetch("/api/auth/sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ users: toSync }),
      });
      if (res.ok) {
        const data = await res.json();
        const deletedSet = new Set(data.deleted || []);
        if (deletedSet.size > 0) {
          let changed = false;
          for (const emailKey of Object.keys(localUsers)) {
            if (deletedSet.has(emailKey.toLowerCase())) {
              delete localUsers[emailKey];
              changed = true;
            }
          }
          if (changed) {
            localStorage.setItem("comichwa_local_users", JSON.stringify(localUsers));
          }
          if (activeUser?.email && deletedSet.has(activeUser.email.toLowerCase())) {
            localStorage.removeItem("comichwa_auth_user");
            setUser(null);
            setLibrary({});
          }
        }
      }
    } catch {
      // ignore sync errors
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const restoreSavedUser = () => {
      try {
        const raw = localStorage.getItem("comichwa_auth_user");
        return raw ? JSON.parse(raw) : null;
      } catch {
        return null;
      }
    };

    if (!supabase) {
      Promise.resolve().then(() => {
        if (!mounted) return;
        const saved = restoreSavedUser();
        if (saved) {
          setUser(saved);
          loadUserLibrary(saved);
        }
        syncUsersToServer(saved);
        setLoading(false);
      });
      return () => {
        mounted = false;
      };
    }

    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const u = data?.session?.user ?? restoreSavedUser();
      setUser(u);
      loadUserLibrary(u);
      syncUsersToServer(u);
      setLoading(false);
    }).catch(() => {
      if (!mounted) return;
      const saved = restoreSavedUser();
      setUser(saved);
      loadUserLibrary(saved);
      syncUsersToServer(saved);
      setLoading(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const u = session?.user ?? null;
      if (u) {
        localStorage.setItem("comichwa_auth_user", JSON.stringify(u));
        setUser(u);
        loadUserLibrary(u);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      listener?.subscription?.unsubscribe();
    };
  }, [loadUserLibrary, syncUsersToServer]);

  const signIn = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();

    // Check local fallback accounts first if present
    try {
      const localUsers = JSON.parse(localStorage.getItem("comichwa_local_users") || "{}");
      const localAccount = localUsers[normalizedEmail];
      if (localAccount && localAccount.password === password) {
        const localUser = { id: localAccount.id, email: localAccount.email };
        localStorage.setItem("comichwa_auth_user", JSON.stringify(localUser));
        setUser(localUser);
        loadUserLibrary(localUser);
        syncUsersToServer(localUser);
        return { data: { user: localUser }, error: null };
      }
    } catch {
      // ignore
    }

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const payload = await res.json();
    if (!res.ok || payload.error) {
      return { error: { message: payload.error || "Invalid email or password." } };
    }
    if (payload.user) {
      localStorage.setItem("comichwa_auth_user", JSON.stringify(payload.user));
      setUser(payload.user);
      loadUserLibrary(payload.user);
    }
    if (supabase && payload.session?.access_token && payload.session?.refresh_token) {
      supabase.auth.setSession({
        access_token: payload.session.access_token,
        refresh_token: payload.session.refresh_token,
      }).catch(() => {});
    }
    return { data: payload, error: null };
  };

  const signUp = async (email, password) => {
    const normalizedEmail = email.trim().toLowerCase();
    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const payload = await res.json();

    // If Supabase hits its free-tier email rate limit, fall back to a per-user local account
    if (!res.ok && payload.code === "email_rate_limit") {
      try {
        const localUsers = JSON.parse(localStorage.getItem("comichwa_local_users") || "{}");
        if (localUsers[normalizedEmail]) {
          return { error: { message: "An account with this email already exists. Please sign in." } };
        }
        const localUser = {
          id: `local_${normalizedEmail}`,
          email: normalizedEmail,
        };
        localUsers[normalizedEmail] = { ...localUser, password };
        localStorage.setItem("comichwa_local_users", JSON.stringify(localUsers));
        localStorage.setItem("comichwa_auth_user", JSON.stringify(localUser));
        setUser(localUser);
        loadUserLibrary(localUser);
        return { data: { user: localUser, session: { local: true } }, error: null };
      } catch {
        return { error: { message: payload.error || "Could not create account." } };
      }
    }

    if (!res.ok || payload.error) {
      return { error: { message: payload.error || "Could not create account." } };
    }
    if (payload.session && payload.user) {
      localStorage.setItem("comichwa_auth_user", JSON.stringify(payload.user));
      setUser(payload.user);
      loadUserLibrary(payload.user);
      if (supabase && payload.session.access_token && payload.session.refresh_token) {
        supabase.auth.setSession({
          access_token: payload.session.access_token,
          refresh_token: payload.session.refresh_token,
        }).catch(() => {});
      }
    }
    return { data: payload, error: null };
  };

  const signOut = async () => {
    localStorage.removeItem("comichwa_auth_user");
    if (supabase) {
      await supabase.auth.signOut().catch(() => {});
    }
    setUser(null);
    setLibrary({});
  };

  const persistEntry = useCallback(async (userId, mangaId, entry) => {
    if (!supabase || !userId) return;
    try {
      if (!entry) {
        await supabase
          .from("user_library")
          .delete()
          .eq("user_id", userId)
          .eq("manga_id", mangaId);
      } else {
        await supabase.from("user_library").upsert(
          {
            user_id: userId,
            manga_id: mangaId,
            manga_title: entry.manga_title,
            manga_cover: entry.manga_cover,
            manga_type: entry.manga_type,
            status: entry.status,
            read_chapters: entry.read_chapters,
            last_chapter_id: entry.last_chapter_id,
            last_chapter_num: entry.last_chapter_num,
            updated_at: entry.updated_at,
          },
          { onConflict: "user_id,manga_id" }
        );
      }
    } catch {
      // Per-user localStorage already persisted
    }
  }, []);

  const setMangaStatus = useCallback(
    async (manga, status) => {
      if (!user) {
        openAuthModal("login");
        return false;
      }

      const mangaId = manga.id || manga.manga_id;
      let nextEntry = null;

      setLibrary((prev) => {
        const updated = { ...prev };
        if (!status) {
          delete updated[mangaId];
        } else {
          const existing = prev[mangaId];
          nextEntry = {
            manga_id: mangaId,
            manga_title: manga.title || manga.manga_title || existing?.manga_title || "Unknown",
            manga_cover: manga.coverUrl || manga.manga_cover || existing?.manga_cover || "",
            manga_type: manga.type || manga.manga_type || existing?.manga_type || "Manga",
            status,
            read_chapters: existing?.read_chapters || [],
            last_chapter_id: existing?.last_chapter_id || null,
            last_chapter_num: existing?.last_chapter_num || null,
            updated_at: new Date().toISOString(),
          };
          updated[mangaId] = nextEntry;
        }
        writeLocalLibrary(user.id, updated);
        return updated;
      });

      await persistEntry(user.id, mangaId, nextEntry);
      return true;
    },
    [user, openAuthModal, persistEntry]
  );

  const markChapterRead = useCallback(
    async (manga, chapterId, chapterNum, isRead = true) => {
      if (!user || !manga) return false;
      const mangaId = manga.id || manga.manga_id;
      if (!mangaId || !chapterId) return false;

      let nextEntry = null;

      setLibrary((prev) => {
        const existing = prev[mangaId] || {
          manga_id: mangaId,
          manga_title: manga.title || manga.manga_title || "Unknown",
          manga_cover: manga.coverUrl || manga.manga_cover || "",
          manga_type: manga.type || manga.manga_type || "Manga",
          status: "reading",
          read_chapters: [],
          last_chapter_id: null,
          last_chapter_num: null,
        };

        const currentSet = new Set(existing.read_chapters || []);
        if (isRead) {
          currentSet.add(chapterId);
        } else {
          currentSet.delete(chapterId);
        }

        nextEntry = {
          ...existing,
          manga_title: manga.title || manga.manga_title || existing.manga_title,
          manga_cover: manga.coverUrl || manga.manga_cover || existing.manga_cover,
          manga_type: manga.type || manga.manga_type || existing.manga_type,
          status: existing.status || "reading",
          read_chapters: Array.from(currentSet),
          last_chapter_id: isRead ? chapterId : existing.last_chapter_id,
          last_chapter_num: isRead ? (chapterNum ?? existing.last_chapter_num) : existing.last_chapter_num,
          updated_at: new Date().toISOString(),
        };

        const updated = { ...prev, [mangaId]: nextEntry };
        writeLocalLibrary(user.id, updated);
        return updated;
      });

      await persistEntry(user.id, mangaId, nextEntry);
      return true;
    },
    [user, persistEntry]
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        library,
        authModalOpen,
        authMode,
        setAuthMode,
        openAuthModal,
        closeAuthModal,
        signIn,
        signUp,
        signOut,
        setMangaStatus,
        markChapterRead,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return ctx;
}

