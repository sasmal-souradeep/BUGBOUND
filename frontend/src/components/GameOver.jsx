import React from 'react';
import { Skull, Home } from 'lucide-react';

export default function GameOver({ onMainMenu }) {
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
            The corrupted firewall drained all 3 integrity shields. Return to the main menu to
            start a new run.
          </p>
        </div>

        <div className="flex flex-col gap-2.5 pt-1">
          <button
            type="button"
            onClick={onMainMenu}
            className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-rose-500 hover:bg-rose-400 text-[#120612] font-pixel text-[11px] tracking-wider transition cursor-pointer"
          >
            <Home className="w-4 h-4" />
            <span>MAIN MENU</span>
          </button>
        </div>
      </div>
    </div>
  );
}
