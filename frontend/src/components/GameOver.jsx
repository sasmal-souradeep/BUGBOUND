import React from 'react';
import { Skull, RotateCcw, Home } from 'lucide-react';

export default function GameOver({ onReboot, onMainMenu }) {
  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/82 backdrop-blur-sm p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Kernel Integrity Depleted"
    >
      <div className="w-full max-w-md bg-[#120612] border-2 border-rose-500 pixel-box-red p-6 sm:p-7 text-center space-y-5">
        <div className="space-y-2">
          <div className="inline-flex p-3 bg-rose-500/20 border border-rose-400/70 text-rose-400">
            <Skull className="w-8 h-8" />
          </div>
          <h2 className="font-pixel text-lg sm:text-xl text-rose-400 neon-text-red animate-glitch">
            KERNEL PANIC
          </h2>
          <p className="text-xs sm:text-sm text-rose-100/85 leading-relaxed">
            The corrupted firewall drained your integrity shields. Your active debugging progress
            is preserved at the last safe checkpoint.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onReboot}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 text-[#03120b] font-pixel text-[11px] tracking-wider transition cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>REBOOT CHECKPOINT</span>
          </button>

          <button
            type="button"
            onClick={onMainMenu}
            className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#1a0d24] hover:bg-rose-500/20 border border-rose-400/50 text-rose-200 text-xs uppercase tracking-wider font-semibold transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>Main Menu</span>
          </button>
        </div>
      </div>
    </div>
  );
}
