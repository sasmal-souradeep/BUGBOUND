import React from 'react';
import { Trophy, X, RefreshCw, AlertTriangle, Loader2 } from 'lucide-react';

export default function LeaderboardModal({
  isOpen,
  onClose,
  entries,
  loading,
  error,
  onRefresh,
  currentPlayerName,
}) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Global Leaderboard"
    >
      <div className="relative w-full max-w-xl bg-[#070d20] border-2 border-cyan-400/70 pixel-box overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#0b1533] border-b border-cyan-400/30">
          <div className="flex items-center gap-3">
            <Trophy className="w-5 h-5 text-amber-400" />
            <h2 className="font-pixel text-xs sm:text-sm text-cyan-300 tracking-wide">
              LEADERBOARD
            </h2>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefresh}
              disabled={loading}
              className="p-2 text-cyan-300 hover:text-white hover:bg-cyan-500/20 border border-cyan-500/30 transition cursor-pointer disabled:opacity-50"
              title="Refresh leaderboard"
              aria-label="Refresh leaderboard"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-300 hover:text-white hover:bg-rose-500/20 border border-slate-600/50 transition cursor-pointer"
              aria-label="Close leaderboard"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 max-h-[65vh] overflow-y-auto cyber-scroll">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3 text-cyan-300">
              <Loader2 className="w-7 h-7 animate-spin" />
              <p className="text-xs tracking-wider uppercase">Fetching rankings from server...</p>
            </div>
          ) : error ? (
            <div className="flex flex-col items-center justify-center py-8 gap-3 text-center">
              <AlertTriangle className="w-8 h-8 text-rose-400" />
              <p className="text-sm text-rose-300">{error}</p>
              <button
                type="button"
                onClick={onRefresh}
                className="mt-2 px-4 py-2 text-xs font-semibold uppercase tracking-wider bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 border border-rose-400/60 transition cursor-pointer"
              >
                Retry Connection
              </button>
            </div>
          ) : !entries || entries.length === 0 ? (
            <div className="text-center py-12 space-y-2">
              <p className="font-pixel text-[11px] text-slate-400">NO COMMITS RECORDED</p>
              <p className="text-xs text-slate-500">
                Conquer all 10 dungeon floors and push The Last Commit to claim #1.
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="grid grid-cols-[56px_1fr_92px] px-3 py-1.5 text-[10px] uppercase tracking-widest text-slate-400 border-b border-slate-700/60">
                <span>Rank</span>
                <span>Developer</span>
                <span className="text-right">Score</span>
              </div>
              {entries.map((entry, idx) => {
                const rank = entry.rank ?? idx + 1;
                const isTop = rank === 1;
                const isSecond = rank === 2;
                const isThird = rank === 3;
                const isCurrent =
                  currentPlayerName &&
                  entry.playerName?.toLowerCase() === currentPlayerName.toLowerCase();

                return (
                  <div
                    key={`${entry.playerName}-${rank}-${idx}`}
                    className={`grid grid-cols-[56px_1fr_92px] items-center px-3 py-2.5 border transition ${
                      isCurrent
                        ? 'bg-emerald-500/15 border-emerald-400/60 text-emerald-200'
                        : isTop
                        ? 'bg-amber-500/10 border-amber-400/40 text-amber-100'
                        : 'bg-[#0b132b]/80 border-slate-700/60 text-slate-200'
                    }`}
                  >
                    <span
                      className={`font-pixel text-[11px] ${
                        isTop
                          ? 'text-amber-400'
                          : isSecond
                          ? 'text-slate-200'
                          : isThird
                          ? 'text-orange-400'
                          : 'text-cyan-400'
                      }`}
                    >
                      #{rank}
                    </span>
                    <span className="text-sm font-medium truncate pr-2">
                      {entry.playerName}
                      {isCurrent && (
                        <span className="ml-2 text-[9px] uppercase tracking-wider px-1.5 py-0.5 bg-emerald-500/25 text-emerald-300 border border-emerald-400/40">
                          YOU
                        </span>
                      )}
                    </span>
                    <span className="text-right font-pixel text-[11px] text-emerald-400">
                      {entry.score}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end px-5 py-3 bg-[#0b1533] border-t border-cyan-400/25">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs uppercase tracking-wider font-semibold text-cyan-200 bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/50 transition cursor-pointer"
          >
            Close [Esc]
          </button>
        </div>
      </div>
    </div>
  );
}
