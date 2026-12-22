import React from 'react';
import { Play, Volume2, VolumeX, RotateCcw, Home, Pause } from 'lucide-react';

export default function PauseMenu({
  onResume,
  onRestart,
  onMainMenu,
  muted,
  onToggleMute,
}) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Game Paused"
    >
      <div className="w-full max-w-sm bg-[#070e24] border-2 border-purple-400/80 pixel-box-purple p-6 text-center space-y-5">
        <div className="space-y-1.5">
          <div className="inline-flex p-2.5 bg-purple-500/20 border border-purple-400/50 text-purple-300">
            <Pause className="w-6 h-6" />
          </div>
          <h2 className="font-pixel text-base text-purple-200 neon-text-purple tracking-wider">
            PAUSED
          </h2>
          <p className="text-xs text-slate-400">System clock suspended</p>
        </div>

        <div className="flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onResume}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-[#03120b] font-pixel text-[11px] tracking-wider transition cursor-pointer"
          >
            <Play className="w-4 h-4 fill-current" />
            <span>RESUME</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0d1736] hover:bg-cyan-500/20 border border-cyan-400/50 text-cyan-200 text-xs uppercase tracking-wider font-semibold transition cursor-pointer"
          >
            {muted ? (
              <>
                <VolumeX className="w-4 h-4 text-rose-400" />
                <span>Unmute Audio</span>
              </>
            ) : (
              <>
                <Volume2 className="w-4 h-4 text-emerald-400" />
                <span>Mute Audio</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onRestart}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0d1736] hover:bg-amber-500/20 border border-amber-400/50 text-amber-200 text-xs uppercase tracking-wider font-semibold transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restart Session</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0d1736] hover:bg-rose-500/20 border border-slate-600 text-slate-300 hover:text-white text-xs uppercase tracking-wider font-semibold transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>

        <div className="pt-2 border-t border-slate-700/60 grid grid-cols-2 gap-2 text-[10px] text-slate-400 text-left">
          <span>[A / D / ← / →] Move</span>
          <span>[SPACE / W] Jump</span>
          <span>[E] Interact</span>
          <span>[ESC] Resume</span>
        </div>
      </div>
    </div>
  );
}
