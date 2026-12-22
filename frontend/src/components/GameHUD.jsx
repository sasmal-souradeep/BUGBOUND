import React from 'react';
import {
  Heart,
  Pause,
  Volume2,
  VolumeX,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
  Loader2,
} from 'lucide-react';
import { CHALLENGE_ORDER, areAllChallengesAttempted } from '../game/systems/challengeManager.js';

const NODE_SHORT = {
  'syntax-01': 'SYN',
  'logic-01': 'LOG',
  'runtime-01': 'RUN',
};

export default function GameHUD({
  playerName,
  score,
  hp,
  maxHp,
  attempts,
  sector,
  nearbyTerminalId,
  muted,
  onToggleMute,
  onPause,
  onOpenTerminal,
  onFinalizeRun,
  isCompleting,
}) {
  const allDone = areAllChallengesAttempted(attempts);
  const completedCount = CHALLENGE_ORDER.filter((id) => Boolean(attempts[id])).length;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        {/* Left: Player Info & Integrity HP */}
        <div className="pointer-events-auto bg-[#060c1f]/88 border border-cyan-400/45 px-3.5 py-2 backdrop-blur-sm space-y-1.5 min-w-[170px]">
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] font-semibold text-cyan-200 truncate max-w-[130px]">
              {playerName}
            </span>
            <span className="text-[9px] px-1.5 py-0.5 bg-purple-950/90 border border-purple-400/40 text-purple-300 tracking-wider">
              {sector}
            </span>
          </div>
          <div className="flex items-center gap-1.5" aria-label={`Kernel Integrity: ${hp} of ${maxHp}`}>
            <span className="text-[9px] text-slate-400 uppercase tracking-wider mr-1">HP</span>
            {Array.from({ length: maxHp }).map((_, idx) => (
              <Heart
                key={idx}
                className={`w-3.5 h-3.5 transition ${
                  idx < hp
                    ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.8)]'
                    : 'text-slate-700'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Center: Score & Challenge Progress */}
        <div className="pointer-events-auto flex flex-col sm:flex-row items-center gap-2 sm:gap-4 bg-[#060c1f]/88 border border-emerald-400/40 px-4 py-2 backdrop-blur-sm">
          <div className="flex items-baseline gap-2">
            <span className="text-[10px] uppercase tracking-widest text-slate-400">SCORE</span>
            <span className="font-pixel text-xs sm:text-sm text-emerald-400 neon-text-green">
              {String(score).padStart(3, '0')}
            </span>
            <span className="text-[10px] text-slate-500">/300</span>
          </div>

          <div className="hidden sm:block w-px h-5 bg-slate-700" />

          <div className="flex items-center gap-1.5">
            {CHALLENGE_ORDER.map((id) => {
              const att = attempts[id];
              return (
                <div
                  key={id}
                  title={`${id}: ${att ? (att.correct ? 'Solved (+100)' : 'Attempted (0)') : 'Pending'}`}
                  className={`flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold border transition ${
                    att?.correct
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                      : att
                      ? 'bg-amber-500/20 border-amber-400 text-amber-300'
                      : 'bg-slate-900/80 border-slate-600 text-slate-400'
                  }`}
                >
                  {att?.correct ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : att ? (
                    <AlertTriangle className="w-3 h-3" />
                  ) : (
                    <span className="w-2 h-2 rounded-full bg-rose-500/80 animate-pulse" />
                  )}
                  <span>{NODE_SHORT[id]}</span>
                </div>
              );
            })}
            <span className="ml-1 text-[10px] text-slate-400">{completedCount}/3</span>
          </div>
        </div>

        {/* Right: Audio & Pause Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            className="p-2 bg-[#060c1f]/88 border border-cyan-400/45 text-cyan-200 hover:bg-cyan-500/20 hover:text-white transition cursor-pointer"
            title={muted ? 'Unmute audio' : 'Mute audio'}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
          >
            {muted ? (
              <VolumeX className="w-4 h-4 text-rose-400" />
            ) : (
              <Volume2 className="w-4 h-4 text-emerald-400" />
            )}
          </button>
          <button
            type="button"
            onClick={onPause}
            className="flex items-center gap-1.5 px-3 py-2 bg-[#060c1f]/88 border border-purple-400/50 text-purple-200 hover:bg-purple-500/20 hover:text-white text-[11px] uppercase tracking-wider transition cursor-pointer"
            title="Pause Game (ESC)"
            aria-label="Pause Game"
          >
            <Pause className="w-4 h-4" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </div>

      {/* Bottom Action Bar */}
      <div className="flex flex-col items-center gap-2 pb-1">
        {allDone && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 px-4 py-2 bg-emerald-950/90 border-2 border-emerald-400 pixel-box-green backdrop-blur-sm">
            <div className="flex items-center gap-2 text-emerald-200 text-xs">
              <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>All 3 nodes debugged! Walk into the green Core Portal or finalize now.</span>
            </div>
            <button
              type="button"
              onClick={onFinalizeRun}
              disabled={isCompleting}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-[#03120b] font-pixel text-[10px] tracking-wider transition cursor-pointer disabled:opacity-60"
            >
              {isCompleting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>SAVING...</span>
                </>
              ) : (
                <span>FINALIZE COMMIT</span>
              )}
            </button>
          </div>
        )}

        {nearbyTerminalId && !allDone && (
          <button
            type="button"
            onClick={() => onOpenTerminal(nearbyTerminalId)}
            className="pointer-events-auto flex items-center gap-2 px-4 py-2 bg-[#071129]/92 border-2 border-cyan-400 text-cyan-200 hover:bg-cyan-500/20 text-xs font-semibold tracking-wider animate-pulse-glow cursor-pointer"
          >
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>
              Press <kbd className="px-1.5 py-0.5 bg-slate-800 border border-cyan-400/60 text-white">E</kbd>{' '}
              to Debug {nearbyTerminalId.toUpperCase()}
            </span>
          </button>
        )}

        {!nearbyTerminalId && !allDone && (
          <div className="hidden sm:flex items-center gap-4 px-3 py-1 bg-[#040817]/65 border border-slate-700/40 text-[10px] text-slate-400 tracking-wider">
            <span>[A/D] MOVE</span>
            <span>[SPACE] JUMP</span>
            <span>[E] TERMINAL</span>
            <span>[ESC] PAUSE</span>
          </div>
        )}
      </div>
    </div>
  );
}
