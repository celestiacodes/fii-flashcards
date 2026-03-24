"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Attendee } from "@/lib/types";
import {
  getPicks,
  savePick,
  filterAttendees,
  getPickedNumbers,
  CATEGORIES,
  triggerHaptic,
} from "@/lib/utils";

const MAX_VISIBLE_CARDS = 3;

function CategoryBadge({ category }: { category: string }) {
  const colors: Record<string, string> = {
    "Investors": "bg-amber-900/60 text-amber-300 border-amber-700",
    "Investors/VC": "bg-amber-900/60 text-amber-300 border-amber-700",
    "Investors/Crypto": "bg-amber-900/60 text-amber-300 border-amber-700",
    "Investors/Finance": "bg-amber-900/60 text-amber-300 border-amber-700",
    "Investors/Development": "bg-amber-900/60 text-amber-300 border-amber-700",
    "Tech/AI": "bg-blue-900/60 text-blue-300 border-blue-700",
    "AI/EdTech": "bg-blue-900/60 text-blue-300 border-blue-700",
    "Tech/Crypto": "bg-blue-900/60 text-blue-300 border-blue-700",
    "Tech/Manufacturing": "bg-blue-900/60 text-blue-300 border-blue-700",
    "EdTech": "bg-emerald-900/60 text-emerald-300 border-emerald-700",
    "Middle East": "bg-purple-900/60 text-purple-300 border-purple-700",
    "Middle East/Investors": "bg-purple-900/60 text-purple-300 border-purple-700",
    "Longevity/Health": "bg-pink-900/60 text-pink-300 border-pink-700",
    "Other": "bg-gray-800 text-gray-400 border-gray-700",
  };
  const cls = colors[category] || colors["Other"];
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${cls}`}>
      {category}
    </span>
  );
}

function AttendeeCard({
  attendee,
  onConnect,
  onPass,
}: {
  attendee: Attendee;
  onConnect: () => void;
  onPass: () => void;
}) {
  const enriched = attendee.enriched;

  return (
    <div className="absolute inset-0 rounded-3xl bg-gray-900 border border-gray-700 flex flex-col overflow-hidden">
      {/* Card content — scrollable */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        {/* Header */}
        <div className="p-6 pb-4">
          <div className="flex items-start justify-between mb-3">
            <div className="flex-1 min-w-0">
              <h2 className="text-xl font-bold text-white leading-tight">{attendee.name}</h2>
              <p className="text-gray-300 text-sm mt-0.5 font-medium">{attendee.title}</p>
              <p className="text-indigo-400 text-sm">{attendee.company}</p>
            </div>
            {attendee.isTopTarget && (
              <span className="ml-3 shrink-0 text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 px-2 py-0.5 rounded-full font-medium">
                ★ Target
              </span>
            )}
          </div>
          <CategoryBadge category={attendee.category} />
        </div>

        {/* Enriched content */}
        {enriched ? (
          <div className="px-6 pb-6 space-y-4">
            {enriched.biography && (
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">About</h3>
                <p className="text-sm text-gray-300 leading-relaxed">{enriched.biography}</p>
              </div>
            )}
            {enriched.company_description && (
              <div>
                <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Company</h3>
                <p className="text-sm text-gray-300 leading-relaxed">{enriched.company_description}</p>
              </div>
            )}
            {enriched.primer_relevance && (
              <div className="bg-indigo-950/50 border border-indigo-800/50 rounded-xl p-3">
                <h3 className="text-xs font-semibold text-indigo-400 uppercase tracking-wider mb-1">🎯 Primer Relevance</h3>
                <p className="text-sm text-indigo-200 leading-relaxed">{enriched.primer_relevance}</p>
              </div>
            )}
            {enriched.additional_tags && enriched.additional_tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5">
                {enriched.additional_tags.map(tag => (
                  <span key={tag} className="text-xs bg-gray-800 text-gray-400 px-2 py-0.5 rounded-full border border-gray-700">
                    {tag}
                  </span>
                ))}
              </div>
            )}
          </div>
        ) : (
          <div className="px-6 pb-6">
            <p className="text-gray-500 text-sm italic">Enrichment data pending…</p>
          </div>
        )}
      </div>

      {/* Action row — stays fixed at card bottom */}
      <div className="shrink-0 p-4 border-t border-gray-800 flex gap-3 items-center bg-gray-900/90">
        <a
          href={attendee.linkedin_url}
          target="_blank"
          rel="noopener noreferrer"
          className="py-3 px-4 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold text-center transition-colors"
        >
          LinkedIn ↗
        </a>
        <button
          onClick={onPass}
          className="flex-1 py-4 rounded-2xl bg-gray-800 hover:bg-red-900/60 text-gray-400 hover:text-red-400 text-sm font-semibold border border-gray-700 hover:border-red-700 transition-all active:scale-95"
        >
          ✕ Pass
        </button>
        <button
          onClick={onConnect}
          className="flex-1 py-4 rounded-2xl bg-green-900/60 hover:bg-green-800 text-green-300 text-sm font-semibold border border-green-700 transition-all active:scale-95"
        >
          ★ Pick
        </button>
      </div>
    </div>
  );
}

export default function SwipePage() {
  const router = useRouter();
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [filtered, setFiltered] = useState<Attendee[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [category, setCategory] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [authChecked, setAuthChecked] = useState(false);
  const [cardKey, setCardKey] = useState(0);

  // Auth check
  useEffect(() => {
    if (!sessionStorage.getItem("fii-auth")) {
      router.replace("/");
    } else {
      setAuthChecked(true);
    }
  }, [router]);

  // Load data
  useEffect(() => {
    fetch("/data/attendees.json")
      .then(r => r.json())
      .then((data: Attendee[]) => {
        setAttendees(data);
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  // Filter when category or attendees change
  useEffect(() => {
    if (!attendees.length) return;
    const picked = getPickedNumbers();
    setFiltered(filterAttendees(attendees, category, picked));
    setCurrentIndex(0);
    setCardKey(prev => prev + 1);
  }, [category, attendees]);

  const handleAction = useCallback((dir: "left" | "right") => {
    if (currentIndex >= filtered.length) return;
    const current = filtered[currentIndex];
    savePick({ attendeeNumber: current.number, timestamp: Date.now(), direction: dir });
    setCurrentIndex(prev => prev + 1);
    setCardKey(prev => prev + 1);
  }, [currentIndex, filtered]);

  const handleConnect = useCallback(() => {
    triggerHaptic([30, 50, 30]);
    handleAction("right");
  }, [handleAction]);

  const handlePass = useCallback(() => {
    triggerHaptic(20);
    handleAction("left");
  }, [handleAction]);

  const handleCategoryChange = (cat: string) => {
    setCategory(cat);
  };

  const totalReviewed = getPicks().length;
  const remaining = filtered.length - currentIndex;
  const allReviewed = currentIndex >= filtered.length && filtered.length > 0;
  const totalAttendees = attendees.length;
  const currentAttendee = filtered[currentIndex];

  if (!authChecked || isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-950">
        <div className="text-center">
          <div className="text-4xl mb-4">💳</div>
          <p className="text-gray-500 animate-pulse">Loading attendees…</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen flex flex-col bg-gray-950">
      {/* Top bar */}
      <header className="shrink-0 px-4 pt-4 pb-2 flex items-center justify-between z-10">
        <div>
          <h1 className="text-lg font-bold text-white">FII Flashcards</h1>
          <p className="text-xs text-gray-500">{totalReviewed} of {totalAttendees} reviewed</p>
        </div>
        <button
          onClick={() => router.push("/picks")}
          className="px-3 py-1.5 rounded-xl bg-indigo-950 border border-indigo-800 text-indigo-300 text-xs font-semibold hover:bg-indigo-900 transition-colors"
        >
          ★ My Picks ({totalReviewed})
        </button>
      </header>

      {/* Category filter */}
      <div className="shrink-0 px-4 pb-3">
        <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
          {CATEGORIES.map(cat => (
            <button
              key={cat}
              onClick={() => handleCategoryChange(cat)}
              className={`
                shrink-0 px-3 py-1 rounded-full text-xs font-medium border transition-all
                ${category === cat
                  ? "bg-indigo-600 border-indigo-500 text-white"
                  : "bg-gray-900 border-gray-700 text-gray-400 hover:border-gray-600"
                }
              `}
            >
              {cat === "all" ? "🌐 All" : cat}
            </button>
          ))}
        </div>
      </div>

      {/* Card stack + action area */}
      <div className="flex-1 relative flex flex-col px-4 pb-3">
        {/* Progress bar */}
        <div className="mb-3 shrink-0">
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>{remaining} remaining</span>
            <span>{totalAttendees > 0 ? Math.round(((totalReviewed) / totalAttendees) * 100) : 0}% done</span>
          </div>
          <div className="h-1 bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-indigo-600 rounded-full transition-all duration-300"
              style={{ width: `${totalAttendees > 0 ? (totalReviewed / totalAttendees) * 100 : 0}%` }}
            />
          </div>
        </div>

        {allReviewed ? (
          /* All done state */
          <div className="flex-1 flex flex-col items-center justify-center animate-fade-in">
            <div className="text-6xl mb-4">🎉</div>
            <h2 className="text-xl font-bold text-white mb-2">All caught up!</h2>
            <p className="text-gray-400 text-sm text-center mb-6">
              You&apos;ve reviewed all {filtered.length === 0 ? "attendees" : "in this category"}.
              <br />{totalReviewed} people in your picks.
            </p>
            <button
              onClick={() => setCategory("all")}
              className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-500 transition-colors"
            >
              Browse all categories
            </button>
            <button
              onClick={() => router.push("/picks")}
              className="mt-3 px-6 py-3 rounded-2xl bg-gray-800 border border-gray-700 text-gray-300 font-semibold text-sm hover:bg-gray-700 transition-colors"
            >
              View My Picks ({totalReviewed})
            </button>
          </div>
        ) : (
          <>
            {/* Card stack area */}
            <div className="relative flex-1 min-h-0" style={{ minHeight: "420px" }}>
              {/* Background cards (depth effect) */}
              {filtered.slice(currentIndex + 1, currentIndex + MAX_VISIBLE_CARDS).map((bgAttendee, i) => {
                const depth = i + 1;
                return (
                  <div
                    key={bgAttendee.number}
                    className="absolute inset-0 rounded-3xl bg-gray-800 border border-gray-700/50 overflow-hidden"
                    style={{
                      transform: `translateY(${depth * 6}px) scale(${1 - depth * 0.04})`,
                      zIndex: MAX_VISIBLE_CARDS - depth,
                    }}
                  >
                    <div className="p-6 pt-10 opacity-40 select-none">
                      <h2 className="text-lg font-bold text-white">{bgAttendee.name}</h2>
                      <p className="text-gray-400 text-sm">{bgAttendee.title}</p>
                      <p className="text-indigo-400 text-sm">{bgAttendee.company}</p>
                    </div>
                  </div>
                );
              })}

              {/* Top interactive card */}
              {currentAttendee && (
                <div
                  key={cardKey}
                  className="absolute inset-0 z-10 animate-card-enter"
                >
                  <AttendeeCard
                    attendee={currentAttendee}
                    onConnect={handleConnect}
                    onPass={handlePass}
                  />
                </div>
              )}
            </div>

            {/* Big action buttons — mobile optimized */}
            <div className="shrink-0 pt-3 pb-1 flex gap-3">
              {/* PASS button */}
              <button
                onClick={handlePass}
                className="flex-1 flex items-center justify-center gap-2 py-5 rounded-2xl bg-gray-800 hover:bg-red-900/70 active:bg-red-900/90 text-gray-400 hover:text-red-300 font-bold text-base border-2 border-gray-700 hover:border-red-600 transition-all active:scale-95"
              >
                <span className="text-xl">✕</span>
                <span>PASS</span>
              </button>

              {/* CONNECT button */}
              <button
                onClick={handleConnect}
                className="flex-1 flex items-center justify-center gap-2 py-5 rounded-2xl bg-green-800/80 hover:bg-green-700/90 active:bg-green-700 text-green-200 font-bold text-base border-2 border-green-600/60 hover:border-green-500 transition-all active:scale-95"
              >
                <span className="text-xl">★</span>
                <span>CONNECT</span>
              </button>
            </div>
          </>
        )}
      </div>
    </main>
  );
}
