"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const CORRECT_PASSWORD = "fiimiami26";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState(false);
  const router = useRouter();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (password === CORRECT_PASSWORD) {
      sessionStorage.setItem("fii-auth", "1");
      router.push("/swipe");
    } else {
      setError(true);
      setTimeout(() => setError(false), 1500);
    }
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center px-4 bg-gray-950">
      {/* Hero area */}
      <div className="text-center mb-12 animate-fade-in">
        <div className="text-6xl mb-6">💳</div>
        <h1 className="text-3xl font-bold text-white mb-2 tracking-tight">
          FII Flashcards
        </h1>
        <p className="text-gray-400 text-sm">Miami 2026 · Swipe to meet</p>
      </div>

      {/* Password form */}
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-xs animate-fade-in"
        style={{ animationDelay: "0.1s", animationFillMode: "both" }}
      >
        <div className="mb-4">
          <input
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            placeholder="Enter password"
            autoComplete="current-password"
            autoFocus
            className={`
              w-full px-5 py-4 rounded-2xl bg-gray-900 border text-center text-lg
              text-white placeholder-gray-600 outline-none transition-all duration-200
              ${error
                ? "border-red-500 ring-2 ring-red-500/40"
                : "border-gray-700 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30"
              }
            `}
          />
        </div>
        <button
          type="submit"
          className="w-full py-4 rounded-2xl bg-indigo-600 hover:bg-indigo-500
            text-white font-semibold text-base transition-colors duration-200
            active:scale-95"
        >
          Enter
        </button>
      </form>

      <p className="text-gray-600 text-xs mt-8 animate-fade-in" style={{ animationDelay: "0.2s", animationFillMode: "both" }}>
        Only for FII Miami 2026 attendees
      </p>
    </main>
  );
}
