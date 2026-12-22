import React from 'react';
import {
  Play,
  Trophy,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  Loader2,
  RefreshCw,
  Terminal,
  AlertCircle,
} from 'lucide-react';
import { API_BASE_URL } from '../services/api.js';

export default function MainMenu({
  playerName,
  onPlayerNameChange,
  onStartGame,
  onOpenLeaderboard,
  backendStatus,
  backendMessage,
  onRetryHealth,
  isStarting,
  startError,
  muted,
  onToggleMute,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onStartGame();
  };

  const canSubmit = playerName.trim().length > 0 && !isStarting;

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-center overflow-hidden bg-[#040712]">
      {/* Animated cyberpunk perspective grid backdrop */}
      <div className="absolute inset-0 cyber-grid-bg opacity-65" />
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(circle at 20% 25%, rgba(168,85,247,0.18), transparent 45%), radial-gradient(circle at 80% 70%, rgba(34,211,238,0.16), transparent 45%), radial-gradient(circle at 50% 50%, rgba(34,245,143,0.08), transparent 60%)',
        }}
      />
      <div className="absolute inset-0 crt-scanlines" />
      <div className="absolute inset-0 crt-vignette" />

      {/* Top status bar */}
      <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 sm:px-6 py-4">
        {/* Backend health indicator */}
        <div
          className={`flex items-center gap-2 px-3 py-1.5 text-[11px] border backdrop-blur-sm ${
            backendStatus === 'online'
              ? 'bg-emerald-950/70 border-emerald-400/50 text-emerald-300'
              : backendStatus === 'checking'
              ? 'bg-slate-900/75 border-cyan-400/40 text-cyan-300'
              : 'bg-rose-950/80 border-rose-400/60 text-rose-300'
          }`}
        >
          {backendStatus === 'online' ? (
            <>
              <Wifi className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">BACKEND ONLINE</span>
              <span className="sm:hidden">ONLINE</span>
            </>
          ) : backendStatus === 'checking' ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>CONNECTING...</span>
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5" />
              <span>BACKEND OFFLINE</span>
              <button
                type="button"
                onClick={onRetryHealth}
                className="ml-1 p-0.5 hover:text-white cursor-pointer"
                title="Retry backend connection"
                aria-label="Retry backend connection"
              >
                <RefreshCw className="w-3 h-3" />
              </button>
            </>
          )}
        </div>

        {/* Audio toggle */}
        <button
          type="button"
          onClick={onToggleMute}
          className="flex items-center gap-2 px-3 py-1.5 text-[11px] bg-[#0a1228]/85 border border-cyan-400/40 text-cyan-200 hover:bg-cyan-500/20 hover:text-white transition cursor-pointer"
          aria-label={muted ? 'Unmute audio' : 'Mute audio'}
        >
          {muted ? <VolumeX className="w-4 h-4 text-rose-400" /> : <Volume2 className="w-4 h-4 text-emerald-400" />}
          <span className="hidden sm:inline uppercase tracking-wider">
            {muted ? 'Audio Off' : 'Audio On'}
          </span>
        </button>
      </div>

      {/* Center Menu Container */}
      <div className="relative z-10 w-full max-w-2xl px-4 sm:px-6 flex flex-col items-center text-center">
        {/* Badge */}
        <div className="inline-flex items-center gap-2 px-3 py-1 mb-4 bg-purple-950/60 border border-purple-400/50 text-purple-200 text-[10px] tracking-[0.2em] uppercase">
          <Terminal className="w-3.5 h-3.5 text-purple-400" />
          <span>System Crash Detected // Recovery Mode</span>
        </div>

        {/* Title */}
        <h1 className="font-pixel text-3xl sm:text-5xl text-emerald-400 neon-text-green animate-glitch tracking-wider leading-tight">
          BUGBOUND
        </h1>
        <p className="font-pixel text-xs sm:text-sm text-cyan-300 neon-text-blue mt-3 tracking-[0.25em]">
          THE LAST COMMIT
        </p>

        {/* Tagline */}
        <p className="mt-4 max-w-lg text-xs sm:text-sm text-slate-300/90 leading-relaxed">
          &ldquo;One bug. A thousand errors. One developer against the machine.&rdquo;
        </p>

        {/* Main Card */}
        <form
          onSubmit={handleSubmit}
          className="mt-7 w-full max-w-md bg-[#080f24]/92 border-2 border-cyan-400/50 pixel-box p-5 sm:p-6 backdrop-blur-md text-left space-y-4"
        >
          <div>
            <label
              htmlFor="player-name-input"
              className="block text-[10px] uppercase tracking-[0.2em] text-cyan-300 mb-2 font-semibold"
            >
              Developer Handle
            </label>
            <input
              id="player-name-input"
              type="text"
              maxLength={24}
              value={playerName}
              onChange={(e) => onPlayerNameChange(e.target.value)}
              placeholder="Enter your name..."
              autoComplete="off"
              className="w-full px-3.5 py-2.5 bg-[#040817] border-2 border-slate-600 focus:border-emerald-400 focus:outline-none text-sm text-emerald-200 placeholder-slate-500 transition"
            />
          </div>

          {/* Backend unavailable warning */}
          {backendStatus === 'offline' && (
            <div className="flex items-start gap-2.5 p-3 bg-rose-950/60 border border-rose-500/60 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold text-rose-300">Cannot reach backend server</p>
                <p className="text-[11px] text-rose-200/85 leading-relaxed">
                  {backendMessage || `Expected API at ${API_BASE_URL}.`}
                </p>
                <button
                  type="button"
                  onClick={onRetryHealth}
                  className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold text-cyan-300 hover:text-white underline cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" /> Check again
                </button>
              </div>
            </div>
          )}

          {/* Session creation error */}
          {startError && (
            <div className="flex items-start gap-2.5 p-3 bg-rose-950/70 border border-rose-400/70 text-xs text-rose-200">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{startError}</span>
            </div>
          )}

          {/* Primary Buttons */}
          <div className="flex flex-col gap-2.5 pt-1">
            <button
              type="submit"
              disabled={!canSubmit}
              className="w-full flex items-center justify-center gap-2.5 py-3 px-4 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 disabled:text-slate-400 text-[#03120b] font-pixel text-xs tracking-wider transition cursor-pointer disabled:cursor-not-allowed shadow-[0_0_20px_rgba(34,245,143,0.3)] hover:shadow-[0_0_28px_rgba(34,245,143,0.55)]"
            >
              {isStarting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>INITIALIZING...</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-current" />
                  <span>START GAME</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-[#0d1736] hover:bg-purple-500/20 border border-purple-400/50 text-purple-200 hover:text-white text-xs uppercase tracking-widest font-semibold transition cursor-pointer"
            >
              <Trophy className="w-4 h-4 text-amber-400" />
              <span>Leaderboard</span>
            </button>
          </div>
        </form>

        {/* Controls Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-[11px] text-slate-400">
          <span>
            <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-cyan-300 font-semibold">
              A / D
            </kbd>{' '}
            Move
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-cyan-300 font-semibold">
              SPACE
            </kbd>{' '}
            Jump
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-emerald-300 font-semibold">
              E
            </kbd>{' '}
            Debug Terminal
          </span>
          <span>
            <kbd className="px-1.5 py-0.5 bg-slate-800 border border-slate-600 text-purple-300 font-semibold">
              ESC
            </kbd>{' '}
            Pause
          </span>
        </div>
      </div>

      {/* Subtle footer */}
      <div className="absolute bottom-3 text-[10px] text-slate-600 tracking-widest uppercase">
        BUGBOUND // API: {API_BASE_URL}
      </div>
    </div>
  );
}
