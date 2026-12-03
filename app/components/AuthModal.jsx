"use client";

import { useState } from "react";
import { useAuth } from "@/app/context/AuthContext";

export default function AuthModal() {
  const { authModalOpen, closeAuthModal, authMode, setAuthMode, signIn, signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [infoMsg, setInfoMsg] = useState("");

  if (!authModalOpen) return null;

  const switchMode = (mode) => {
    setErrorMsg("");
    setInfoMsg("");
    setShowPassword(false);
    setAuthMode(mode);
  };

  const handleClose = () => {
    setErrorMsg("");
    setInfoMsg("");
    setShowPassword(false);
    closeAuthModal();
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setInfoMsg("");
    setSubmitting(true);

    try {
      if (authMode === "login") {
        const { error } = await signIn(email.trim(), password);
        if (error) {
          const msg = error.message && error.message !== "{}" ? error.message : "Failed to sign in.";
          setErrorMsg(msg);
        } else {
          setEmail("");
          setPassword("");
          closeAuthModal();
        }
      } else {
        const { data, error } = await signUp(email.trim(), password);
        if (error) {
          const msg = error.message && error.message !== "{}" ? error.message : "Failed to register.";
          setErrorMsg(msg);
        } else if (data?.session) {
          setEmail("");
          setPassword("");
          closeAuthModal();
        } else {
          setInfoMsg("Account created! Please check your email to confirm your account, then sign in.");
        }
      }
    } catch {
      setErrorMsg("Something went wrong. Please try again.");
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
        className="relative w-full max-w-md bg-card border border-border rounded-2xl shadow-2xl p-6 space-y-5 text-foreground"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border pb-4">
          <div>
            <h2 className="text-lg font-extrabold tracking-tight">
              {authMode === "login" ? "Welcome Back" : "Create Account"}
            </h2>
            <p className="text-xs text-zinc-400 mt-0.5">
              {authMode === "login"
                ? "Sign in to track your manga, watch later list & chapters read."
                : "Register with your email and password to save your library."}
            </p>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-border transition-colors"
          >
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-background border border-border">
          <button
            type="button"
            onClick={() => switchMode("login")}
            className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${authMode === "login"
              ? "bg-primary text-white shadow-sm"
              : "text-zinc-400 hover:text-white"
              }`}
          >
            Login
          </button>
          <button
            type="button"
            onClick={() => switchMode("register")}
            className={`py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${authMode === "register"
              ? "bg-primary text-white shadow-sm"
              : "text-zinc-400 hover:text-white"
              }`}
          >
            Register
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full bg-background border border-border rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-primary transition-colors"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-bold uppercase tracking-wider text-zinc-400">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
                className="w-full bg-background border border-border rounded-xl pl-3.5 pr-11 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-primary transition-colors"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                title={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-white transition-colors cursor-pointer"
              >
                {showPassword ? (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-400 text-xs">
              {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs">
              {infoMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-2.5 rounded-xl bg-primary hover:bg-primary-hover disabled:opacity-60 text-white text-sm font-bold transition-colors shadow-md cursor-pointer"
          >
            {submitting
              ? "Please wait..."
              : authMode === "login"
                ? "Sign In"
                : "Create Account"}
          </button>
        </form>

        <p className="text-[11px] text-center text-zinc-400">
          You don&apos;t need to register or login to read — all comics are free to read without an account.
        </p>
      </div>
    </div>
  );
}

