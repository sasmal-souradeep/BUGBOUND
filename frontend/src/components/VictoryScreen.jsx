import React from 'react';
import {
  Trophy,
  CheckCircle2,
  XCircle,
  RotateCcw,
  Home,
  Sparkles,
} from 'lucide-react';
import { getCategoryMeta } from '../game/systems/challengeManager.js';

export default function VictoryScreen({
  playerName,
  finalScore,
  maxScore,
  committedLevels,
  attempts,
  challenges,
  onOpenLeaderboard,
  onPlayAgain,
  onMainMenu,
}) {
  const safeMax = maxScore > 0 ? maxScore : Math.max(finalScore, 100);
  const ratio = finalScore / safeMax;

  const rankLabel =
    ratio >= 0.9
      ? 'S-RANK · STAFF ENGINEER'
      : ratio >= 0.7
      ? 'A-RANK · SENIOR DEBUGGER'
      : ratio >= 0.45
      ? 'B-RANK · JUNIOR PATCHER'
      : 'C-RANK · INTERN SURVIVOR';

  const correctCount = challenges.filter((c) => attempts[c.id]?.correct).length;

  return (
    <div className="relative w-full h-full flex items-center justify-center overflow-hidden bg-[#040712] p-4">
      <div className="absolute inset-0 cyber-grid-bg opacity-50" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 50% 35%, rgba(34,245,143,0.22), transparent 55%), radial-gradient(circle at 20% 80%, rgba(34,211,238,0.16), transparent 50%)',
        }}
      />
      <div className="absolute inset-0 crt-scanlines" />
      <div className="absolute inset-0 crt-vignette" />

      <div className="relative z-10 w-full max-w-2xl max-h-[94vh] flex flex-col bg-[#071024]/95 border-2 border-emerald-400 pixel-box-green p-6 sm:p-7 text-center space-y-4">
        <div className="inline-flex self-center items-center gap-2 px-3 py-1 bg-emerald-500/20 border border-emerald-400/60 text-emerald-300 text-[10px] uppercase tracking-[0.2em]">
          <Sparkles className="w-3.5 h-3.5" />
          <span>The Last Commit Pushed</span>
        </div>

        <div>
          <h1 className="font-pixel text-2xl sm:text-3xl text-emerald-400 neon-text-green leading-tight">
            PRODUCTION SAVED
          </h1>
          <p className="mt-2 text-xs sm:text-sm text-cyan-200">
            Developer: <span className="font-semibold text-white">{playerName}</span> ·{' '}
            <span className="text-emerald-300">{committedLevels?.length ?? 10}/10 Levels Committed</span>
          </p>
        </div>

        <div className="bg-[#040a1a] border-2 border-cyan-400/45 py-4 px-5 space-y-1.5">
          <p className="text-[10px] uppercase tracking-[0.22em] text-slate-400">
            Final Verified Score
          </p>
          <p className="font-pixel text-3xl sm:text-4xl text-emerald-400 neon-text-green">
            {finalScore}
            <span className="text-base text-slate-500"> / {safeMax}</span>
          </p>
          <p className="text-[11px] font-semibold text-amber-300 tracking-wider pt-1">
            {rankLabel} ({correctCount}/{challenges.length} Nodes Passed)
          </p>
        </div>

        {/* Scrollable Challenge Breakdown */}
        <div className="max-h-48 overflow-y-auto cyber-scroll space-y-1.5 text-left pr-1">
          {challenges.map((ch) => {
            const att = attempts[ch.id];
            const meta = getCategoryMeta(ch.category);
            return (
              <div
                key={ch.id}
                className={`flex items-center justify-between px-3 py-1.5 border text-xs ${
                  att?.correct
                    ? 'bg-emerald-950/50 border-emerald-400/50 text-emerald-200'
                    : 'bg-rose-950/45 border-rose-400/40 text-rose-200'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  {att?.correct ? (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  ) : (
                    <XCircle className="w-3.5 h-3.5 text-rose-400 shrink-0" />
                  )}
                  <span className="text-[10px] text-slate-400 shrink-0">
                    L{ch.level ?? 1}
                  </span>
                  <span className="truncate font-medium">{ch.title}</span>
                  <span className="hidden sm:inline text-[9px] uppercase text-slate-400 shrink-0">
                    {meta.short}
                  </span>
                </div>
                <span className="font-pixel text-[9px] shrink-0 ml-2">
                  +{att?.awardedPoints ?? 0}
                </span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className="flex items-center justify-center gap-2 py-3 px-4 bg-purple-600 hover:bg-purple-500 text-white font-pixel text-[10px] tracking-wider transition cursor-pointer"
          >
            <Trophy className="w-4 h-4 text-amber-300" />
            <span>LEADERBOARD</span>
          </button>

          <button
            type="button"
            onClick={onPlayAgain}
            className="flex items-center justify-center gap-2 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-[#03120b] font-pixel text-[10px] tracking-wider transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>PLAY AGAIN</span>
          </button>
        </div>

        <button
          type="button"
          onClick={onMainMenu}
          className="inline-flex self-center items-center gap-1.5 text-xs text-slate-400 hover:text-cyan-300 transition cursor-pointer"
        >
          <Home className="w-3.5 h-3.5" />
          <span>Return to Main Menu</span>
        </button>
      </div>
    </div>
  );
}
