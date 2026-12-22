import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, GitCommit, X } from 'lucide-react';
import {
  checkHealth,
  getChallengePack,
  createSession,
  submitAttempt,
  commitLevel,
  completeSession,
  getLeaderboard,
} from './services/api.js';
import { createPhaserGame } from './game/config.js';
import { getLevelConfig } from './game/levels.js';
import {
  TOTAL_LEVELS,
  sortChallengesBySequence,
  getChallengeById,
  areLevelChallengesAttempted,
  computeMaxScore,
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
  const [screen, setScreen] = useState('menu');

  const [backendStatus, setBackendStatus] = useState('checking');
  const [backendMessage, setBackendMessage] = useState('');

  const [playerName, setPlayerName] = useState('');
  const [sessionId, setSessionId] = useState(null);
  const [score, setScore] = useState(0);
  const [maxScore, setMaxScore] = useState(2500);
  const [finalScore, setFinalScore] = useState(0);
  const [challenges, setChallenges] = useState([]);
  const [attempts, setAttempts] = useState({});
  const [currentLevel, setCurrentLevel] = useState(1);
  const [committedLevels, setCommittedLevels] = useState([]);

  const [hp, setHp] = useState(3);
  const [maxHp, setMaxHp] = useState(3);
  const [nearbyTerminalId, setNearbyTerminalId] = useState(null);
  const [activeTerminalId, setActiveTerminalId] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);

  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [isCommitting, setIsCommitting] = useState(false);
  const [globalError, setGlobalError] = useState('');
  const [commitToast, setCommitToast] = useState(null);

  const [showLeaderboard, setShowLeaderboard] = useState(false);
  const [leaderboardEntries, setLeaderboardEntries] = useState([]);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [leaderboardError, setLeaderboardError] = useState('');

  const [muted, setMuted] = useState(audioManager.isMuted());

  const phaserContainerRef = useRef(null);
  const gameRef = useRef(null);
  const isCommittingRef = useRef(false);
  const toastTimerRef = useRef(null);
  const sessionIdRef = useRef(null);
  const currentLevelRef = useRef(1);
  const committedLevelsRef = useRef([]);
  const challengesRef = useRef([]);
  const attemptsRef = useRef({});
  const screenRef = useRef('menu');

  useEffect(() => {
    sessionIdRef.current = sessionId;
  }, [sessionId]);

  useEffect(() => {
    currentLevelRef.current = currentLevel;
  }, [currentLevel]);

  useEffect(() => {
    committedLevelsRef.current = committedLevels;
  }, [committedLevels]);

  useEffect(() => {
    challengesRef.current = challenges;
  }, [challenges]);

  useEffect(() => {
    attemptsRef.current = attempts;
  }, [attempts]);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    return audioManager.subscribe((isMuted) => setMuted(isMuted));
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message, subtext = '') => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setCommitToast({ message, subtext });
    toastTimerRef.current = setTimeout(() => {
      setCommitToast(null);
    }, 3200);
  }, []);

  const handleToggleMute = useCallback(() => {
    audioManager.toggleMute();
  }, []);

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

  // Commit current level checkpoint (Levels 1-9 unlock portal; Level 10 completes session)
  const handleCommitLevel = useCallback(async () => {
    const activeSessionId = sessionIdRef.current;
    const lvl = currentLevelRef.current;
    if (!activeSessionId || isCommittingRef.current) return;

    const cleared = areLevelChallengesAttempted(
      challengesRef.current,
      lvl,
      attemptsRef.current
    );
    if (!cleared) {
      setGlobalError(`Clear all terminals on Level ${lvl} before pushing your commit.`);
      return;
    }

    isCommittingRef.current = true;
    setIsCommitting(true);
    setGlobalError('');

    try {
      if (lvl >= TOTAL_LEVELS) {
        const completed = await completeSession(activeSessionId);
        const verifiedScore = completed.score ?? 0;
        if (completed.maxScore) setMaxScore(completed.maxScore);
        setScore(verifiedScore);
        setFinalScore(verifiedScore);
        if (Array.isArray(completed.committedLevels)) {
          setCommittedLevels(completed.committedLevels);
        }
        setActiveTerminalId(null);
        setIsPaused(false);
        setIsGameOver(false);
        audioManager.playVictory();
        setScreen('victory');
      } else {
        const { commit, session } = await commitLevel(activeSessionId, lvl);
        setScore(commit.score ?? session?.score ?? 0);
        if (commit.maxScore) setMaxScore(commit.maxScore);
        setCommittedLevels(commit.committedLevels || [lvl]);
        setActiveTerminalId(null);
        audioManager.playCommitPush();
        showToast(
          'Commit Pushed to Branch!',
          `LVL ${lvl} checkpoint saved (${commit.commitHash}) · Portal Unlocked!`
        );
      }
    } catch (err) {
      setGlobalError(`Could not push commit: ${err.message}`);
    } finally {
      isCommittingRef.current = false;
      setIsCommitting(false);
    }
  }, [showToast]);

  // Advance into the unlocked portal to next level
  const handlePortalEnter = useCallback(() => {
    const lvl = currentLevelRef.current;
    if (!committedLevelsRef.current.includes(lvl)) return;

    if (lvl >= TOTAL_LEVELS) {
      handleCommitLevel();
      return;
    }

    const nextLevel = lvl + 1;
    const nextCfg = getLevelConfig(nextLevel);
    setCurrentLevel(nextLevel);
    setNearbyTerminalId(null);
    setActiveTerminalId(null);
    audioManager.playLevelAdvance();
    showToast(`Entered Level ${nextLevel}/${TOTAL_LEVELS}`, nextCfg.name);
  }, [handleCommitLevel, showToast]);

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
      const healthy = await runHealthCheck();
      if (!healthy) {
        setStartError(
          'Backend server is offline. Please start the BUGBOUND backend and try again.'
        );
        return;
      }

      const session = await createSession(cleanName);
      const pack = await getChallengePack();
      const ordered = sortChallengesBySequence(pack.challenges);

      if (ordered.length === 0) {
        throw new Error('No debugging challenges were returned by the backend.');
      }

      const computedMax = pack.maxScore || computeMaxScore(ordered);

      setSessionId(session.sessionId);
      setScore(session.score ?? 0);
      setMaxScore(computedMax);
      setFinalScore(0);
      setChallenges(ordered);
      setAttempts({});
      setCurrentLevel(1);
      setCommittedLevels([]);
      setHp(3);
      setMaxHp(3);
      setNearbyTerminalId(null);
      setActiveTerminalId(null);
      setIsPaused(false);
      setIsGameOver(false);
      setSubmitError('');
      setCommitToast(null);
      setScreen('playing');
    } catch (err) {
      setStartError(err.message);
    } finally {
      setIsStarting(false);
    }
  }, [playerName, runHealthCheck]);

  const destroyPhaser = useCallback(() => {
    if (gameRef.current) {
      gameRef.current.destroy(true);
      gameRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (screen !== 'playing' || !sessionId || !phaserContainerRef.current) {
      destroyPhaser();
      return;
    }

    if (gameRef.current) {
      destroyPhaser();
    }

    const callbacks = {
      onHealthChange: (nextHp, nextMaxHp) => {
        setHp(nextHp);
        setMaxHp(nextMaxHp);
      },
      onSectorChange: () => {},
      onNearbyTerminalChange: (terminalId) => {
        setNearbyTerminalId(terminalId);
      },
      onOpenTerminal: (terminalId) => {
        setSubmitError('');
        setActiveTerminalId(terminalId);
      },
      onCommitLevel: () => {
        handleCommitLevel();
      },
      onGameOver: () => {
        setActiveTerminalId(null);
        setIsGameOver(true);
      },
      onPortalEnter: () => {
        handlePortalEnter();
      },
    };

    const game = createPhaserGame(phaserContainerRef.current, {
      callbacks,
      challenges: challengesRef.current,
      attempts: attemptsRef.current,
      currentLevel: currentLevelRef.current,
      committedLevels: committedLevelsRef.current,
      hp: 3,
      inputLocked: false,
      isPaused: false,
    });

    gameRef.current = game;

    return () => {
      destroyPhaser();
    };
  }, [screen, sessionId, destroyPhaser, handleCommitLevel, handlePortalEnter]);

  // Sync React state -> Phaser registry
  useEffect(() => {
    if (!gameRef.current) return;
    gameRef.current.registry.set('challenges', challenges);
  }, [challenges]);

  useEffect(() => {
    if (!gameRef.current) return;
    gameRef.current.registry.set('attempts', attempts);
  }, [attempts]);

  useEffect(() => {
    if (!gameRef.current) return;
    gameRef.current.registry.set('committedLevels', committedLevels);
  }, [committedLevels]);

  useEffect(() => {
    if (!gameRef.current) return;
    gameRef.current.registry.set('currentLevel', currentLevel);
  }, [currentLevel]);

  useEffect(() => {
    if (!gameRef.current) return;
    const locked = Boolean(
      activeTerminalId || isPaused || isGameOver || showLeaderboard || isCommitting
    );
    gameRef.current.registry.set('inputLocked', locked);
  }, [activeTerminalId, isPaused, isGameOver, showLeaderboard, isCommitting]);

  useEffect(() => {
    if (!gameRef.current) return;
    gameRef.current.registry.set('isPaused', Boolean(isPaused));
  }, [isPaused]);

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
        if (result.maxScore) setMaxScore(result.maxScore);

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
    setCommitToast(null);
    runHealthCheck();
  }, [destroyPhaser, runHealthCheck]);

  const handleRebootCheckpoint = useCallback(() => {
    setIsGameOver(false);
    setHp(3);
    if (gameRef.current) {
      const current = gameRef.current.registry.get('rebootCounter') || 0;
      gameRef.current.registry.set('rebootCounter', current + 1);
    }
  }, []);

  const handleRestartSession = useCallback(() => {
    setIsPaused(false);
    setActiveTerminalId(null);
    setIsGameOver(false);
    destroyPhaser();
    handleStartGame();
  }, [destroyPhaser, handleStartGame]);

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
  const levelConfig = getLevelConfig(currentLevel);
  const levelCleared = areLevelChallengesAttempted(challenges, currentLevel, attempts);
  const levelReadyToCommit = levelCleared && !committedLevels.includes(currentLevel);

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

      {/* Commit Pushed / Level Banner Toast */}
      {commitToast && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 w-[90%] max-w-md px-5 py-3 bg-emerald-950/95 border-2 border-emerald-400 pixel-box-green text-center animate-bounce">
          <div className="flex items-center justify-center gap-2 text-emerald-300 font-pixel text-[11px] tracking-wider">
            <GitCommit className="w-4 h-4 text-emerald-400" />
            <span>{commitToast.message}</span>
          </div>
          {commitToast.subtext && (
            <p className="mt-1 text-[11px] text-cyan-200">{commitToast.subtext}</p>
          )}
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

          <div className="fixed inset-0 crt-scanlines opacity-55 z-10 pointer-events-none" />
          <div className="fixed inset-0 crt-vignette z-10 pointer-events-none" />

          <GameHUD
            playerName={playerName}
            currentLevel={currentLevel}
            levelName={levelConfig.name}
            committedLevels={committedLevels}
            score={score}
            maxScore={maxScore}
            hp={hp}
            maxHp={maxHp}
            challenges={challenges}
            attempts={attempts}
            nearbyTerminalId={nearbyTerminalId}
            muted={muted}
            onToggleMute={handleToggleMute}
            onPause={() => setIsPaused(true)}
            onOpenTerminal={(id) => {
              audioManager.playTerminalOpen();
              setSubmitError('');
              setActiveTerminalId(id);
            }}
            onCommitLevel={handleCommitLevel}
            isCommitting={isCommitting}
          />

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
              levelReadyToCommit={levelReadyToCommit}
              isFinalLevel={currentLevel >= TOTAL_LEVELS}
              onCommitLevel={handleCommitLevel}
              isCommitting={isCommitting}
            />
          )}

          {isPaused && (
            <PauseMenu
              onResume={() => setIsPaused(false)}
              onRestart={handleRestartSession}
              onMainMenu={handleReturnToMenu}
              muted={muted}
              onToggleMute={handleToggleMute}
            />
          )}

          {isGameOver && (
            <GameOver
              onReboot={handleRebootCheckpoint}
              onMainMenu={handleReturnToMenu}
            />
          )}
        </div>
      )}

      {screen === 'victory' && (
        <VictoryScreen
          playerName={playerName}
          finalScore={finalScore}
          maxScore={maxScore}
          committedLevels={committedLevels}
          attempts={attempts}
          challenges={challenges}
          onOpenLeaderboard={handleOpenLeaderboard}
          onPlayAgain={handleStartGame}
          onMainMenu={handleReturnToMenu}
        />
      )}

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
