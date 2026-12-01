"use client";

import { useEffect, useRef } from "react";
import { useAuth } from "@/app/context/AuthContext";

export default function ReaderTracker({ manga, chapterId, chapterNum }) {
  const { user, loading, markChapterRead } = useAuth();
  const trackedRef = useRef(null);

  useEffect(() => {
    if (loading || !user || !manga?.id || !chapterId) return;
    if (trackedRef.current === chapterId) return;

    trackedRef.current = chapterId;
    markChapterRead(manga, chapterId, chapterNum, true);
  }, [user, loading, manga, chapterId, chapterNum, markChapterRead]);

  return null;
}

