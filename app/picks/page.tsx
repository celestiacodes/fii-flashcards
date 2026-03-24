"use client";

import { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Attendee } from "@/lib/types";
import { getPicks, removePick } from "@/lib/utils";

export default function PicksPage() {
  const router = useRouter();
  const [attendees, setAttendees] = useState<Attendee[]>([]);
  const [picks, setPicks] = useState<{ attendeeNumber: number; timestamp: number }[]>([]);
  const [authChecked, setAuthChecked] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<"recent" | "name">("recent");

  useEffect(() => {
    if (!sessionStorage.getItem("fii-auth")) {
      router.replace("/");
    } else {
      setAuthChecked(true);
    }
  }, [router]);

  useEffect(() => {
    fetch("/data/attendees.json")
      .then(r => r.json())
      .then((data: Attendee[]) => {
        setAttendees(data);
        setPicks(getPicks());
        setIsLoading(false);
      })
      .catch(() => setIsLoading(false));
  }, []);

  const handleRemove = useCallback((num: number) => {
    removePick(num);
    setPicks(getPicks());
  }, []);

  const handleClearAll = useCallback(() => {
    if (confirm("Remove all picks? This cannot be undone.")) {
      localStorage.removeItem("fii-flashcards-picks");
      setPicks([]);
    }
  }, []);

  const pickMap = new Map(picks.map(p => [p.attendeeNumber, p]));
  const pickedAttendees = picks
    .map(p => attendees.find(a => a.number === p.attendeeNumber))
    .filter(Boolean) as Attendee[];

  const filtered = pickedAttendees.filter(a => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      a.name.toLowerCase().includes(q) ||
      a.company.toLowerCase().includes(q) ||
      a.title.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q)
    );
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sortBy === "name") return a.name.localeCompare(b.name);
    const ta = pickMap.get(a.number)?.timestamp ?? 0;
    const tb = pickMap.get(b.number)?.timestamp ?? 0;
    return tb - ta;
  });

  if (!authChecked || isLoading) {
    return (
      <main className="min-h-screen flex items-center justify-center bg-gray-950">
        <p className="text-gray-500 animate-pulse">Loading picks…</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-950 pb-20">
      {/* Header */}
      <header className="sticky top-0 z-20 bg-gray-950/95 backdrop-blur-sm border-b border-gray-800 px-4 pt-4 pb-3">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h1 className="text-xl font-bold text-white">★ My Picks</h1>
            <p className="text-xs text-gray-500">{picks.length} contacts saved</p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => router.push("/swipe")}
              className="px-3 py-1.5 rounded-xl bg-indigo-950 border border-indigo-800 text-indigo-300 text-xs font-semibold hover:bg-indigo-900 transition-colors"
            >
              ← Swipe
            </button>
            {picks.length > 0 && (
              <button
                onClick={handleClearAll}
                className="px-3 py-1.5 rounded-xl bg-red-950/50 border border-red-800 text-red-400 text-xs font-medium hover:bg-red-900/50 transition-colors"
              >
                Clear all
              </button>
            )}
          </div>
        </div>

        {/* Search */}
        <input
          type="text"
          placeholder="Search name, company, category…"
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          className="w-full px-4 py-2.5 rounded-xl bg-gray-900 border border-gray-700 text-white text-sm placeholder-gray-600 outline-none focus:border-indigo-500 transition-colors"
        />

        {/* Sort */}
        <div className="flex gap-2 mt-2">
          <button
            onClick={() => setSortBy("recent")}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${sortBy === "recent" ? "bg-indigo-600 border-indigo-500 text-white" : "bg-gray-900 border-gray-700 text-gray-400"}`}
          >
            Recent
          </button>
          <button
            onClick={() => setSortBy("name")}
            className={`px-3 py-1 rounded-full text-xs font-medium border transition-colors ${sortBy === "name" ? "bg-indigo-600 border-indigo-500 text-white" : "bg-gray-900 border-gray-700 text-gray-400"}`}
          >
            A–Z
          </button>
        </div>
      </header>

      {/* Picks list */}
      <div className="px-4 pt-4 space-y-3">
        {sorted.length === 0 ? (
          <div className="text-center py-20">
            <div className="text-5xl mb-4">💳</div>
            <h2 className="text-lg font-bold text-white mb-2">
              {searchQuery ? "No matches found" : "No picks yet"}
            </h2>
            <p className="text-gray-500 text-sm mb-6">
              {searchQuery ? "Try a different search term" : "Start swiping to build your list"}
            </p>
            {!searchQuery && (
              <button
                onClick={() => router.push("/swipe")}
                className="px-6 py-3 rounded-2xl bg-indigo-600 text-white font-semibold text-sm hover:bg-indigo-500 transition-colors"
              >
                Start Swiping
              </button>
            )}
          </div>
        ) : (
          sorted.map(attendee => {
            const pick = pickMap.get(attendee.number);
            const addedAt = pick ? new Date(pick.timestamp).toLocaleDateString("en-US", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }) : "";
            return (
              <div
                key={attendee.number}
                className="bg-gray-900 border border-gray-800 rounded-2xl p-4 animate-fade-in"
              >
                <div className="flex items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap mb-1">
                      <h3 className="font-semibold text-white text-sm">{attendee.name}</h3>
                      {attendee.isTopTarget && (
                        <span className="text-xs bg-yellow-500/20 text-yellow-400 border border-yellow-500/40 px-1.5 py-0.5 rounded-full">
                          ★
                        </span>
                      )}
                    </div>
                    <p className="text-gray-400 text-xs">{attendee.title}</p>
                    <p className="text-indigo-400 text-xs mt-0.5">{attendee.company}</p>
                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs bg-gray-800 text-gray-500 px-2 py-0.5 rounded-full border border-gray-700">
                        {attendee.category}
                      </span>
                      {attendee.enriched?.primer_relevance && (
                        <span className="text-xs text-indigo-400 truncate max-w-[160px]" title={attendee.enriched.primer_relevance}>
                          🎯 Primer
                        </span>
                      )}
                    </div>
                    {addedAt && (
                      <p className="text-gray-600 text-xs mt-1.5">Added {addedAt}</p>
                    )}
                  </div>
                  <div className="flex flex-col gap-1.5 shrink-0">
                    <a
                      href={attendee.linkedin_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-medium text-center transition-colors"
                    >
                      LinkedIn
                    </a>
                    <button
                      onClick={() => handleRemove(attendee.number)}
                      className="px-3 py-1.5 rounded-lg bg-gray-800 hover:bg-red-900/50 text-gray-500 hover:text-red-400 text-xs font-medium border border-gray-700 hover:border-red-700 transition-colors"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </main>
  );
}
