import React from 'react';
import {
  Heart,
  Pause,
  Volume2,
  VolumeX,
  Terminal,
  CheckCircle2,
  AlertTriangle,
  GitCommit,
  Sparkles,
  Loader2,
} from 'lucide-react';
import {
  TOTAL_LEVELS,
  areLevelChallengesAttempted,
  getCategoryMeta,
  getChallengesForLevel,
} from '../game/systems/challengeManager.js';

export default function GameHUD({
  playerName,
  currentLevel,
  levelName,
  committedLevels,
  score,
  maxScore,
  hp,
  maxHp,
  challenges,
  attempts,
  nearbyTerminalId,
  muted,
  onToggleMute,
  onPause,
  onOpenTerminal,
  onCommitLevel,
  isCommitting,
}) {
  const levelChallenges = getChallengesForLevel(challenges, currentLevel);
  const completedCount = levelChallenges.filter((c) => Boolean(attempts[c.id])).length;
  const levelCleared = areLevelChallengesAttempted(challenges, currentLevel, attempts);
  const levelCommitted = committedLevels.includes(currentLevel);
  const readyToCommit = levelCleared && !levelCommitted;
  const isFinalLevel = currentLevel >= TOTAL_LEVELS;

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-2 sm:gap-3">
        {/* Left: Player Info & HP */}
        <div className="pointer-events-auto bg-[#060c1f]/88 border border-cyan-400/45 px-3 py-2 backdrop-blur-sm space-y-1.5 min-w-[168px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-cyan-200 truncate max-w-[110px]">
              {playerName}
            </span>
            <span className="text-[9px] px-1.5 py-0.5 bg-purple-950/90 border border-purple-400/40 text-purple-300 tracking-wider font-semibold">
              LVL {currentLevel}/{TOTAL_LEVELS}
            </span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1" aria-label={`Lives: ${hp} of ${maxHp}`}>
              <span className="text-[9px] text-slate-400 uppercase mr-0.5">LIVES</span>
              {Array.from({ length: maxHp }).map((_, idx) => (
                <Heart
                  key={idx}
                  className={`w-3.5 h-3.5 transition ${
                    idx < hp
                      ? 'text-rose-500 fill-rose-500 drop-shadow-[0_0_6px_rgba(244,63,94,0.85)]'
                      : 'text-slate-700'
                  }`}
                />
              ))}
              <span className="text-[9px] text-rose-300 ml-0.5 font-semibold">
                {hp}/{maxHp}
              </span>
            </div>
            <span className="hidden md:inline text-[9px] text-slate-400 truncate max-w-[125px]">
              {levelName}
            </span>
          </div>
        </div>

        {/* Center: Score & Current Level Nodes */}
        <div className="pointer-events-auto flex flex-col sm:flex-row items-center gap-1.5 sm:gap-3.5 bg-[#060c1f]/88 border border-emerald-400/40 px-3.5 py-2 backdrop-blur-sm">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[9px] uppercase tracking-widest text-slate-400">SCORE</span>
            <span className="font-pixel text-xs sm:text-sm text-emerald-400 neon-text-green">
              {String(score).padStart(3, '0')}
            </span>
            <span className="text-[10px] text-slate-500">/{maxScore}</span>
          </div>

          <div className="hidden sm:block w-px h-5 bg-slate-700" />

          <div className="flex items-center gap-1.5">
            {levelChallenges.map((ch) => {
              const att = attempts[ch.id];
              const meta = getCategoryMeta(ch.category);
              return (
                <div
                  key={ch.id}
                  title={`${ch.title} (${meta.label})`}
                  className={`flex items-center gap-1 px-1.5 py-0.5 text-[9px] font-semibold border transition ${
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
                    <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                  )}
                  <span>{meta.short}</span>
                </div>
              );
            })}
            <span className="text-[10px] text-slate-400">
              {completedCount}/{levelChallenges.length}
            </span>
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
        {readyToCommit && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-3 px-4 py-2 bg-emerald-950/92 border-2 border-emerald-400 pixel-box-green backdrop-blur-sm">
            <div className="flex items-center gap-2 text-emerald-200 text-xs">
              <GitCommit className="w-4 h-4 text-emerald-400 animate-pulse" />
              <span>
                Level {currentLevel} cleared! Use the Git Commit kiosk or push now to unlock the portal.
              </span>
            </div>
            <button
              type="button"
              onClick={onCommitLevel}
              disabled={isCommitting}
              className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-400 hover:bg-emerald-300 text-[#03120b] font-pixel text-[10px] tracking-wider transition cursor-pointer disabled:opacity-60"
            >
              {isCommitting ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>PUSHING...</span>
                </>
              ) : (
                <span>{isFinalLevel ? 'LAST COMMIT' : 'PUSH COMMIT'}</span>
              )}
            </button>
          </div>
        )}

        {levelCommitted && !isFinalLevel && (
          <div className="pointer-events-auto flex items-center gap-2 px-4 py-2 bg-cyan-950/90 border-2 border-emerald-400 text-emerald-200 text-xs font-semibold tracking-wider">
            <Sparkles className="w-4 h-4 text-emerald-400 animate-pulse" />
            <span>
              Portal Unlocked! Walk right into the green portal to enter Level {currentLevel + 1}.
            </span>
          </div>
        )}

        {nearbyTerminalId && !readyToCommit && !levelCommitted && (
          <button
            type="button"
            onClick={() => onOpenTerminal(nearbyTerminalId)}
            className="pointer-events-auto flex items-center gap-2 px-4 py-2 bg-[#071129]/92 border-2 border-cyan-400 text-cyan-200 hover:bg-cyan-500/20 text-xs font-semibold tracking-wider animate-pulse-glow cursor-pointer"
          >
            <Terminal className="w-4 h-4 text-emerald-400" />
            <span>
              Press{' '}
              <kbd className="px-1.5 py-0.5 bg-slate-800 border border-cyan-400/60 text-white">
                E
              </kbd>{' '}
              to Open Terminal
            </span>
          </button>
        )}

        {!nearbyTerminalId && !readyToCommit && !levelCommitted && (
          <div className="hidden sm:flex items-center gap-4 px-3 py-1 bg-[#040817]/65 border border-slate-700/40 text-[10px] text-slate-400 tracking-wider">
            <span>[A/D] MOVE</span>
            <span>[SPACE] JUMP</span>
            <span>[E] TERMINAL / COMMIT</span>
            <span>[ESC] PAUSE</span>
          </div>
        )}
      </div>
    </div>
  );
}
