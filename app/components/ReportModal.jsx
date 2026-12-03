"use client";

import { useState } from "react";
import { useAuth } from "@/app/context/AuthContext";

const ISSUE_OPTIONS = [
  "Broken Images",
  "Missing Chapters",
  "Wrong Title / Info",
  "Slow / Loading Error",
  "Account / Library Issue",
  "UI / Layout Bug",
  "Feature Request",
  "Other",
];

export default function ReportModal({ isOpen, onClose }) {
  const { user } = useAuth();
  const [selectedCategories, setSelectedCategories] = useState([]);
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [sent, setSent] = useState(false);

  if (!isOpen) return null;

  const toggleCategory = (cat) => {
    setSelectedCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
    );
  };

  const handleClose = () => {
    setErrorMsg("");
    setSent(false);
    onClose();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");

    if (selectedCategories.length === 0) {
      setErrorMsg("Please select at least one issue option.");
      return;
    }
    if (!message.trim()) {
      setErrorMsg("Please describe the bug or issue.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: user?.id || null,
          userEmail: user?.email || "Guest",
          categories: selectedCategories,
          message: message.trim(),
          pageUrl: typeof window !== "undefined" ? window.location.href : "",
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || "Failed to send message.");
      } else {
        setSent(true);
        setSelectedCategories([]);
        setMessage("");
      }
    } catch {
      setErrorMsg("Failed to send message. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={handleClose}
    >
      <div
        className="relative w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-5 text-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">Report a Bug / Message Admin</h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {user ? `Sending as ${user.email}` : "Sending as Guest — select all issues that apply."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-border transition-colors cursor-pointer"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {sent ? (
          <div className="py-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto text-xl">
              ✓
            </div>
            <div className="space-y-1">
              <h3 className="text-base font-bold text-zinc-100">Message Sent to Admin</h3>
              <p className="text-xs text-zinc-400">
                Thank you for reporting this! The admin will review and fix it.
              </p>
            </div>
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2 rounded-xl bg-primary hover:bg-primary-hover text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Close
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {/* Multiple Option Checkboxes */}
            <div className="space-y-2">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                What issue are you facing? (Select one or more)
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ISSUE_OPTIONS.map((option) => {
                  const checked = selectedCategories.includes(option);
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => toggleCategory(option)}
                      className={`flex items-center gap-2 px-3 py-2 rounded-xl border text-xs text-left transition-all cursor-pointer ${
                        checked
                          ? "border-primary bg-primary/15 text-white font-semibold"
                          : "border-border bg-background/60 text-zinc-400 hover:border-zinc-600 hover:text-zinc-200"
                      }`}
                    >
                      <span
                        className={`w-4 h-4 rounded-[4px] shrink-0 flex items-center justify-center ${
                          checked
                            ? "bg-primary text-white"
                            : "border border-zinc-600 bg-transparent"
                        }`}
                      >
                        {checked && (
                          <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                          </svg>
                        )}
                      </span>
                      <span className="truncate">{option}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Textarea */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
                Details
              </label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Describe the bug or issue you found (e.g., which manga, chapter number, what happened)..."
                className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-primary transition-colors resize-y"
              />
            </div>

            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
                {errorMsg}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={handleClose}
                className="px-4 py-2 rounded-xl bg-background border border-border hover:border-zinc-500 text-xs font-semibold text-zinc-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-5 py-2 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-xs font-bold transition-colors cursor-pointer shadow-md"
              >
                {submitting ? "Sending..." : "Send to Admin"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
