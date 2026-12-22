import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, X } from 'lucide-react';
import {
  checkHealth,
  getChallenges,
  createSession,
  submitAttempt,
  completeSession,
  getLeaderboard,
} from './services/api.js';
import { createPhaserGame } from './game/config.js';
import {
  sortChallengesBySequence,
  getChallengeById,
  areAllChallengesAttempted,
} from './game/systems/challengeManager.js';
import audioManager from './game/systems/audioManager.js';
import MainMenu from './components/MainMenu.jsx';
import GameHUD from './components/GameHUD.jsx';
import DebugTerminal from './components/DebugTerminal.jsx';
import PauseMenu from './components/PauseMenu.jsx';
import GameOver from './components/GameOver.jsx';
import VictoryScreen from './components/VictoryScreen.jsx';
import LeaderboardModal from './components/LeaderboardModal.jsx';

export default function App() {
  // Navigation screen: 'menu' | 'playing' | 'victory'
  const [screen, setScreen] = useState('menu');

  // Backend health state
  const [backendStatus, setBackendStatus] = useState('checking'); // 'checking' | 'online' | 'offline'
  const [backendMessage, setBackendMessage] = useState('');

  // Player & session state (backend is source of truth for score & session)
  const [playerName, setPlayerName] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [score, setScore] = useState(0);
  const [finalScore, setFinalScore] = useState(0);
  const [challenges, setChallenges] = useState([]);
  const [attempts, setAttempts] = useState({});

  // In-game UI & Phaser mirror state
  const [hp, setHp] = useState(3);
  const [maxHp, setMaxHp] = useState(3);
  const [sector, setSector] = useState('SECTOR 01');
  const [nearbyTerminalId, setNearbyTerminalId] = useState(null);
  const [activeTerminalId, setActiveTerminalId] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  // Loading / error states
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isCompleting, setIsCompleting] = useState(false);
  const [globalError, setGlobalError] = useState('');

  // Leaderboard modal state
  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState('');

  // Audio state
  const [muted, setMuted] = useState(audioManager.isMuted());

  // Refs for Phaser lifecycle & stable callbacks
  const phaserContainerRef = useRef(null);
  const gameRef = useRef(null);
  const isCompletingRef = useRef(false);
  const sessionIdRef = useRef(null);
  const attemptsRef = useRef({});
  const screenRef = useRef('menu');

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    attemptsRef.current = attempts;
  }, [attempts]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  // Subscribe to audio mute state
  useEffect(() => {
    return audioManager.subscribe((isMuted) => setMuted(isMuted));
  }, []);

  const handleToggleMute = useCallback(() => {
    audioManager.toggleMute();
  }, []);

  // Health check helper
  const runHealthCheck = useCallback(async () => {
    setBackendStatus('checking');
    setBackendMessage('');
    try {
      const res = await checkHealth();
      setBackendStatus('online');
      setBackendMessage(res?.message || 'BUGBOUND backend is running');
      return true;
    } catch (err) {
      setBackendStatus('offline');
      setBackendMessage(err.message);
      return false;
    }
  }, []);

  useEffect(() => {
    runHealthCheck();
  }, [runHealthCheck]);

  // Leaderboard fetch
  const fetchLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    setLeaderboardError('');
    try {
      const entries = await getLeaderboard();
      setLeaderboardEntries(entries);
    } catch (err) {
      setLeaderboardError(err.message);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  const handleOpenLeaderboard = useCallback(() => {
    audioManager.unlock();
    setShowLeaderboard(true);
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  // Complete session handler
  const handleFinalizeRun = useCallback(async () => {
    const activeSessionId = sessionIdRef.current;
    if (!activeSessionId || isCompletingRef.current) return;

    isCompletingRef.current = true;
    setIsCompleting(true);
    setGlobalError('');

    try {
      const completed = await completeSession(activeSessionId);
      const verifiedScore = completed.score ?? 0;
      setScore(verifiedScore);
      setFinalScore(verifiedScore);
      setActiveTerminalId(null);
      setIsPaused(false);
      setIsGameOver(false);
      audioManager.playVictory();
      setScreen('victory');
    } catch (err) {
      setGlobalError(
        `Could not finalize session: ${err.message}. Check backend connectivity and try again.`
      );
    } finally {
      isCompletingRef.current = false;
      setIsCompleting(false);
    }
  }, []);

  // Start / restart game session flow
  const handleStartGame = useCallback(async () => {
    const cleanName = playerName.trim();
    if (!cleanName) {
      setStartError('Please enter your developer handle to begin.');
      return;
    }

    audioManager.unlock();
    audioManager.startMusic();
    setStartError('');
    setGlobalError('');
    setIsStarting(true);

    try {
      // 1. Check backend health
      const healthy = await runHealthCheck();
      if (!healthy) {
        setStartError(
          'Backend server is offline. Please start the BUGBOUND backend and try again.'
        );
        return;
      }

      // 2. Create player session
      const session = await createSession(cleanName);

      // 3. Fetch all challenges from backend (no hardcoded questions)
      const fetchedChallenges = await getChallenges();
      const ordered = sortChallengesBySequence(fetchedChallenges);

      if (ordered.length === 0) {
        throw new Error('No debugging challenges were returned by the backend.');
      }

      setSessionId(session.sessionId);
      setScore(session.score ?? 0);
      setFinalScore(0);
      setChallenges(ordered);
      setAttempts({});
      setHp(3);
      setMaxHp(3);
      setSector('SECTOR 01');
      setNearbyTerminalId(null);
      setActiveTerminalId(null);
      setIsPaused(false);
      setIsGameOver(false);
      setSubmitError('');
      setScreen('playing');
    } catch (err) {
      setStartError(err.message);
    } finally {
      setIsStarting(false);
    }
  }, [playerName, runHealthCheck]);

  // Destroy Phaser game cleanly when leaving 'playing' screen
  const destroyPhaser = useCallback(() => {
    if (gameRef.current) {
      gameRef.current.destroy(true);
      gameRef.current = null;
    }
  }, []);

  // Mount Phaser ONLY when in 'playing' screen and sessionId exists
  useEffect(() => {
    if (screen !== 'playing' || !sessionId || !phaserContainerRef.current) {
      destroyPhaser();
      return;
    }

    // Ensure fresh container before initializing Phaser
    if (gameRef.current) {
      destroyPhaser();
    }

    const callbacks = {
      onHealthChange: (nextHp, nextMaxHp) => {
        setHp(nextHp);
        setMaxHp(nextMaxHp);
      },
      onSectorChange: (nextSector) => {
        setSector(nextSector);
      },
      onNearbyTerminalChange: (terminalId) => {
        setNearbyTerminalId(terminalId);
      },
      onOpenTerminal: (terminalId) => {
        setSubmitError('');
        setActiveTerminalId(terminalId);
      },
      onGameOver: () => {
        setActiveTerminalId(null);
        setIsGameOver(true);
      },
      onPortalEnter: () => {
        if (areAllChallengesAttempted(attemptsRef.current)) {
          handleFinalizeRun();
        }
      },
    };

    const game = createPhaserGame(phaserContainerRef.current, {
      callbacks,
      attempts: attemptsRef.current,
      inputLocked: false,
      isPaused: false,
    });

    gameRef.current = game;

    return () => {
      destroyPhaser();
    };
    // Intentionally re-init Phaser only when screen or sessionId changes
  }, [screen, sessionId, destroyPhaser, handleFinalizeRun]);

  // Sync React state -> Phaser registry
  useEffect(() => {
    if (!gameRef.current) return;
    gameRef.current.registry.set('attempts', attempts);
  }, [attempts]);

  useEffect(() => {
    if (!gameRef.current) return;
    const locked = Boolean(
      activeTerminalId || isPaused || isGameOver || showLeaderboard || isCompleting
    );
    gameRef.current.registry.set('inputLocked', locked);
  }, [activeTerminalId, isPaused, isGameOver, showLeaderboard, isCompleting]);

  useEffect(() => {
    if (!gameRef.current) return;
    gameRef.current.registry.set('isPaused', Boolean(isPaused));
  }, [isPaused]);

  // Submit challenge attempt to backend
  const handleSubmitAttempt = useCallback(
    async (challengeId, selectedOptionId) => {
      if (!sessionId) return;
      setIsSubmitting(true);
      setSubmitError('');

      try {
        const result = await submitAttempt(sessionId, challengeId, selectedOptionId);

        setAttempts((prev) => ({
          ...prev,
          [challengeId]: result,
        }));
        setScore(result.totalScore ?? score);

        if (result.correct) {
          audioManager.playCorrect();
        } else {
          audioManager.playIncorrect();
        }
      } catch (err) {
        setSubmitError(err.message);
      } finally {
        setIsSubmitting(false);
      }
    },
    [sessionId, score]
  );

  // Return to main menu cleanly
  const handleReturnToMenu = useCallback(() => {
    destroyPhaser();
    setScreen('menu');
    setSessionId(null);
    setActiveTerminalId(null);
    setIsPaused(false);
    setIsGameOver(false);
    setShowLeaderboard(false);
    setGlobalError('');
    setStartError('');
    setSubmitError('');
    runHealthCheck();
  }, [destroyPhaser, runHealthCheck]);

  // Reboot at last checkpoint preserving active session
  const handleRebootCheckpoint = useCallback(() => {
    setIsGameOver(false);
    setHp(3);
    if (gameRef.current) {
      const current = gameRef.current.registry.get('rebootCounter') || 0;
      gameRef.current.registry.set('rebootCounter', current + 1);
    }
  }, []);

  // Restart with a fresh backend session
  const handleRestartSession = useCallback(() => {
    setIsPaused(false);
    setActiveTerminalId(null);
    setIsGameOver(false);
    destroyPhaser();
    handleStartGame();
  }, [destroyPhaser, handleStartGame]);

  // Global ESC key for pausing/resuming and closing leaderboard
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key !== 'Escape') return;
      if (showLeaderboard) {
        e.preventDefault();
        setShowLeaderboard(false);
        return;
      }
      if (screenRef.current === 'playing' && !activeTerminalId && !isGameOver) {
        e.preventDefault();
        setIsPaused((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [showLeaderboard, activeTerminalId, isGameOver]);

  const activeChallenge = activeTerminalId
    ? getChallengeById(challenges, activeTerminalId)
    : null;
  const activeAttempt = activeTerminalId ? attempts[activeTerminalId] || null : null;
  const allAttempted = areAllChallengesAttempted(attempts);

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-[#040712]">
      {/* Global API Error Toast */}
      {globalError && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-lg flex items-start gap-2.5 px-4 py-3 bg-rose-950/95 border-2 border-rose-400 text-xs text-rose-100 shadow-lg">
          <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
          <span className="flex-1">{globalError}</span>
          <button
            type="button"
            onClick={() => setGlobalError('')}
            className="text-rose-300 hover:text-white cursor-pointer"
            aria-label="Dismiss error"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Menu */}
      {screen === 'menu' && (
        <MainMenu
          playerName={playerName}
          onPlayerNameChange={(val) => {
            setPlayerName(val);
            if (startError) setStartError('');
          }}
          onStartGame={handleStartGame}
          onOpenLeaderboard={handleOpenLeaderboard}
          backendStatus={backendStatus}
          backendMessage={backendMessage}
          onRetryHealth={runHealthCheck}
          isStarting={isStarting}
          startError={startError}
          muted={muted}
          onToggleMute={handleToggleMute}
        />
      )}

      {/* Active Phaser Game View */}
      {screen === 'playing' && (
        <div className="relative w-full h-full bg-[#040712]">
          <div
            id="phaser-root"
            ref={phaserContainerRef}
            className="w-full h-full flex items-center justify-center"
          />

          {/* Subtle CRT arcade atmosphere overlay */}
          <div className="fixed inset-0 crt-scanlines opacity-55 z-10 pointer-events-none" />
          <div className="fixed inset-0 crt-vignette z-10 pointer-events-none" />

          {/* HUD */}
          <GameHUD
            playerName={playerName}
            score={score}
            hp={hp}
            maxHp={maxHp}
            attempts={attempts}
            sector={sector}
            nearbyTerminalId={nearbyTerminalId}
            muted={muted}
            onToggleMute={handleToggleMute}
            onPause={() => setIsPaused(true)}
            onOpenTerminal={(id) => {
              audioManager.playTerminalOpen();
              setSubmitError('');
              setActiveTerminalId(id);
            }}
            onFinalizeRun={handleFinalizeRun}
            isCompleting={isCompleting}
          />

          {/* Debugging Terminal */}
          {activeChallenge && (
            <DebugTerminal
              challenge={activeChallenge}
              existingAttempt={activeAttempt}
              onSubmitAttempt={handleSubmitAttempt}
              onClose={() => {
                setSubmitError('');
                setActiveTerminalId(null);
              }}
              isSubmitting={isSubmitting}
              submitError={submitError}
              allAttemptedAfterThis={allAttempted}
              onFinalizeCommit={handleFinalizeRun}
              isCompleting={isCompleting}
            />
          )}

          {/* Pause Menu */}
          {isPaused && (
            <PauseMenu
              onResume={() => setIsPaused(false)}
              onRestart={handleRestartSession}
              onMainMenu={handleReturnToMenu}
              muted={muted}
              onToggleMute={handleToggleMute}
            />
          )}

          {/* Game Over */}
          {isGameOver && (
            <GameOver
              onReboot={handleRebootCheckpoint}
              onMainMenu={handleReturnToMenu}
            />
          )}
        </div>
      )}

      {/* Victory Screen */}
      {screen === 'victory' && (
        <VictoryScreen
          playerName={playerName}
          finalScore={finalScore}
          attempts={attempts}
          challenges={challenges}
          onOpenLeaderboard={handleOpenLeaderboard}
          onPlayAgain={handleStartGame}
          onMainMenu={handleReturnToMenu}
        />
      )}

      {/* Leaderboard Modal */}
      <LeaderboardModal
        isOpen={showLeaderboard}
        onClose={() => setShowLeaderboard(false)}
        entries={leaderboardEntries}
        loading={leaderboardLoading}
        error={leaderboardError}
        onRefresh={fetchLeaderboard}
        currentPlayerName={playerName}
      />
    </div>
  );
}
