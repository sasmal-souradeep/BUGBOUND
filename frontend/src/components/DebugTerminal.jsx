import React, { useEffect, useState } from 'react';
import {
  Terminal,
  X,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Loader2,
  Send,
  GitCommit,
  ArrowRight,
  Code2,
  Briefcase,
} from 'lucide-react';
import audioManager from '../game/systems/audioManager.js';

const CATEGORY_STYLE = {
  syntax: {
    badge: 'bg-cyan-500/20 border-cyan-400/60 text-cyan-300',
    border: 'border-cyan-400/70',
    label: 'SYNTAX BUG',
    headerLabel: 'bug_snippet.js',
    isWorkplace: false,
  },
  logic: {
    badge: 'bg-purple-500/20 border-purple-400/60 text-purple-300',
    border: 'border-purple-400/70',
    label: 'LOGIC BUG',
    headerLabel: 'logic_check.js',
    isWorkplace: false,
  },
  runtime: {
    badge: 'bg-rose-500/20 border-rose-400/60 text-rose-300',
    border: 'border-rose-400/70',
    label: 'RUNTIME BUG',
    headerLabel: 'runtime_trace.js',
    isWorkplace: false,
  },
  workplace: {
    badge: 'bg-amber-500/20 border-amber-400/70 text-amber-200',
    border: 'border-amber-400/70',
    label: 'HR / MANAGER',
    headerLabel: 'office_message.txt',
    isWorkplace: true,
  },
};

export default function DebugTerminal({
  challenge,
  existingAttempt,
  onSubmitAttempt,
  onClose,
  isSubmitting,
  submitError,
  levelReadyToCommit,
  isFinalLevel,
  onCommitLevel,
  isCommitting,
}) {
  const options = challenge?.options || [];
  const [selectedId, setSelectedId] = useState(
    existingAttempt?.selectedOptionId || options[0]?.id || ''
  );

  useEffect(() => {
    setSelectedId(existingAttempt?.selectedOptionId || challenge?.options?.[0]?.id || '');
  }, [challenge?.id, existingAttempt?.selectedOptionId]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
        return;
      }

      if (existingAttempt || isSubmitting) {
        if (e.key === 'Enter' && existingAttempt && !isCommitting) {
          e.preventDefault();
          if (levelReadyToCommit && onCommitLevel) {
            onCommitLevel();
          } else {
            onClose();
          }
        }
        return;
      }

      if (!options.length) return;

      const currentIdx = options.findIndex((o) => o.id === selectedId);

      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        const nextIdx = (currentIdx + 1) % options.length;
        setSelectedId(options[nextIdx].id);
        audioManager.playOptionTick();
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        const prevIdx = (currentIdx - 1 + options.length) % options.length;
        setSelectedId(options[prevIdx].id);
        audioManager.playOptionTick();
      } else if (/^[1-9]$/.test(e.key)) {
        const idx = parseInt(e.key, 10) - 1;
        if (options[idx]) {
          e.preventDefault();
          setSelectedId(options[idx].id);
          audioManager.playOptionTick();
        }
      } else if (e.key === 'Enter' && selectedId) {
        e.preventDefault();
        onSubmitAttempt(challenge.id, selectedId);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [
    challenge?.id,
    options,
    selectedId,
    existingAttempt,
    isSubmitting,
    isCommitting,
    levelReadyToCommit,
    onClose,
    onSubmitAttempt,
    onCommitLevel,
  ]);

  if (!challenge) return null;

  const catStyle =
    CATEGORY_STYLE[challenge.category?.toLowerCase()] || CATEGORY_STYLE.syntax;

  const codeLines = String(challenge.codeSnippet || '').split('\n');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!selectedId || existingAttempt || isSubmitting) return;
    onSubmitAttempt(challenge.id, selectedId);
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/78 backdrop-blur-sm p-3 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-labelledby="terminal-title"
    >
      <div
        className={`relative w-full max-w-2xl max-h-[92vh] flex flex-col bg-[#060b1d] border-2 ${
          existingAttempt
            ? existingAttempt.correct
              ? 'border-emerald-400 pixel-box-green'
              : 'border-amber-400'
            : `${catStyle.border} pixel-box`
        } overflow-hidden`}
      >
        {/* Terminal Title Bar */}
        <div className="flex items-center justify-between px-4 sm:px-5 py-3 bg-[#0a132e] border-b border-slate-700/80">
          <div className="flex items-center gap-2.5 min-w-0">
            {catStyle.isWorkplace ? (
              <Briefcase className="w-4 h-4 text-amber-400 shrink-0" />
            ) : (
              <Terminal className="w-4 h-4 text-emerald-400 shrink-0" />
            )}
            <span
              id="terminal-title"
              className="font-pixel text-[10px] sm:text-xs text-slate-100 truncate"
            >
              {challenge.title}
            </span>
            <span
              className={`hidden sm:inline-block px-2 py-0.5 text-[9px] font-bold tracking-wider uppercase border ${catStyle.badge}`}
            >
              {catStyle.label}
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span className="text-[10px] font-semibold text-emerald-300 tracking-wider">
              +{challenge.points ?? 100} PTS
            </span>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-rose-500/20 border border-slate-700 transition cursor-pointer"
              aria-label="Close terminal"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-5 overflow-y-auto cyber-scroll space-y-4">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-[10px] text-slate-400 uppercase tracking-[0.2em]">
              <span>
                LVL {challenge.level ?? 1} // {challenge.id.toUpperCase()}
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-200 leading-relaxed">
              {challenge.description}
            </p>
          </div>

          {/* Code Snippet or Office Message Box */}
          <div
            className={`bg-[#030611] border overflow-hidden ${
              catStyle.isWorkplace ? 'border-amber-400/40' : 'border-cyan-500/35'
            }`}
          >
            <div
              className={`flex items-center justify-between px-3 py-1.5 border-b ${
                catStyle.isWorkplace
                  ? 'bg-[#1f1606] border-amber-400/30'
                  : 'bg-[#091229] border-cyan-500/25'
              }`}
            >
              <div
                className={`flex items-center gap-2 text-[10px] tracking-wider uppercase ${
                  catStyle.isWorkplace ? 'text-amber-300' : 'text-cyan-300'
                }`}
              >
                {catStyle.isWorkplace ? (
                  <Briefcase className="w-3.5 h-3.5" />
                ) : (
                  <Code2 className="w-3.5 h-3.5" />
                )}
                <span>{catStyle.headerLabel}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-rose-500" />
                <span className="w-2 h-2 rounded-full bg-amber-400" />
                <span className="w-2 h-2 rounded-full bg-emerald-400" />
              </div>
            </div>
            <pre
              className={`p-3.5 overflow-x-auto text-xs sm:text-[13px] leading-relaxed font-mono-code ${
                catStyle.isWorkplace ? 'text-amber-100 whitespace-pre-wrap' : 'text-cyan-100'
              }`}
            >
              {catStyle.isWorkplace
                ? challenge.codeSnippet
                : codeLines.map((line, i) => (
                    <div key={i} className="flex">
                      <span className="w-7 shrink-0 select-none text-slate-600 text-right pr-3">
                        {i + 1}
                      </span>
                      <code className="whitespace-pre">{line}</code>
                    </div>
                  ))}
            </pre>
          </div>

          <p className="text-xs sm:text-sm font-semibold text-emerald-300">
            &gt; {challenge.question}
          </p>

          <form onSubmit={handleSubmit} className="space-y-2.5">
            {options.map((opt, idx) => {
              const isSelected = selectedId === opt.id;
              const isCorrectAnswer =
                existingAttempt && existingAttempt.correctOptionId === opt.id;
              const isWrongPicked =
                existingAttempt &&
                !existingAttempt.correct &&
                existingAttempt.selectedOptionId === opt.id;

              let optClasses =
                'bg-[#0a1228] border-slate-700 text-slate-200 hover:border-cyan-400/70 hover:bg-[#0e1938]';

              if (existingAttempt) {
                if (isCorrectAnswer) {
                  optClasses = 'bg-emerald-950/70 border-emerald-400 text-emerald-100';
                } else if (isWrongPicked) {
                  optClasses = 'bg-rose-950/70 border-rose-400 text-rose-100';
                } else {
                  optClasses = 'bg-[#070c1c] border-slate-800 text-slate-500';
                }
              } else if (isSelected) {
                optClasses =
                  'bg-cyan-950/70 border-cyan-400 text-white shadow-[0_0_16px_rgba(34,211,238,0.22)]';
              }

              return (
                <button
                  key={opt.id}
                  type="button"
                  disabled={Boolean(existingAttempt) || isSubmitting}
                  onClick={() => {
                    setSelectedId(opt.id);
                    audioManager.playOptionTick();
                  }}
                  className={`w-full flex items-start gap-3 p-3 text-left border-2 transition ${optClasses} ${
                    existingAttempt || isSubmitting ? 'cursor-default' : 'cursor-pointer'
                  }`}
                >
                  <span
                    className={`mt-0.5 flex items-center justify-center w-6 h-6 shrink-0 font-pixel text-[9px] border ${
                      existingAttempt && isCorrectAnswer
                        ? 'bg-emerald-400 border-emerald-300 text-[#02120a]'
                        : existingAttempt && isWrongPicked
                        ? 'bg-rose-500 border-rose-300 text-white'
                        : isSelected && !existingAttempt
                        ? 'bg-cyan-400 border-cyan-200 text-[#02101a]'
                        : 'bg-[#040814] border-slate-600 text-slate-400'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="flex-1 text-xs sm:text-sm leading-snug pt-0.5">
                    {opt.text}
                  </span>
                  {existingAttempt && isCorrectAnswer && (
                    <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  )}
                  {existingAttempt && isWrongPicked && (
                    <XCircle className="w-5 h-5 text-rose-400 shrink-0" />
                  )}
                </button>
              );
            })}

            {submitError && (
              <div className="flex items-start gap-2.5 p-3 bg-rose-950/70 border border-rose-400 text-xs text-rose-200">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
                <span>{submitError}</span>
              </div>
            )}

            {existingAttempt && (
              <div
                className={`p-4 border-2 space-y-2 ${
                  existingAttempt.correct
                    ? 'bg-emerald-950/60 border-emerald-400'
                    : 'bg-rose-950/55 border-rose-400'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    {existingAttempt.correct ? (
                      <CheckCircle2 className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <XCircle className="w-5 h-5 text-rose-400" />
                    )}
                    <span
                      className={`font-pixel text-[10px] sm:text-xs ${
                        existingAttempt.correct ? 'text-emerald-300' : 'text-rose-300'
                      }`}
                    >
                      {existingAttempt.correct
                        ? catStyle.isWorkplace
                          ? 'GREAT RESPONSE!'
                          : 'PATCH VERIFIED!'
                        : 'WRONG PICK'}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-[11px] font-semibold">
                    <span className="px-2 py-0.5 bg-black/40 border border-white/15 text-emerald-300">
                      +{existingAttempt.awardedPoints ?? 0} PTS
                    </span>
                    <span className="px-2 py-0.5 bg-black/40 border border-white/15 text-cyan-300">
                      TOTAL: {existingAttempt.totalScore ?? 0}
                    </span>
                  </div>
                </div>

                {existingAttempt.alreadyAttempted && (
                  <p className="text-[11px] text-amber-300 font-semibold">
                    Already submitted in this session. No duplicate points awarded.
                  </p>
                )}

                <p className="text-xs sm:text-sm text-slate-100 leading-relaxed">
                  {existingAttempt.explanation}
                </p>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <span className="hidden sm:inline text-[10px] text-slate-500 tracking-wider">
                {existingAttempt
                  ? '[ENTER] Continue · [ESC] Close'
                  : '[↑/↓ or 1-3] Select · [ENTER] Submit · [ESC] Close'}
              </span>

              <div className="flex items-center gap-2.5 ml-auto">
                {!existingAttempt ? (
                  <>
                    <button
                      type="button"
                      onClick={onClose}
                      className="px-4 py-2 text-xs uppercase tracking-wider text-slate-300 hover:text-white bg-slate-800/80 border border-slate-600 transition cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={!selectedId || isSubmitting}
                      className="flex items-center gap-2 px-5 py-2 bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-700 text-[#03120b] font-pixel text-[10px] tracking-wider transition cursor-pointer disabled:cursor-not-allowed"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>VERIFYING...</span>
                        </>
                      ) : (
                        <>
                          <Send className="w-3.5 h-3.5" />
                          <span>{catStyle.isWorkplace ? 'SEND REPLY' : 'EXECUTE FIX'}</span>
                        </>
                      )}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={onClose}
                      className="flex items-center gap-2 px-4 py-2 text-xs uppercase tracking-wider text-cyan-200 hover:text-white bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-400/50 transition cursor-pointer"
                    >
                      <span>Close</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>

                    {levelReadyToCommit && onCommitLevel && (
                      <button
                        type="button"
                        onClick={onCommitLevel}
                        disabled={isCommitting}
                        className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-400 text-[#03120b] font-pixel text-[10px] tracking-wider transition cursor-pointer disabled:opacity-60"
                      >
                        {isCommitting ? (
                          <>
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            <span>PUSHING...</span>
                          </>
                        ) : (
                          <>
                            <GitCommit className="w-3.5 h-3.5" />
                            <span>{isFinalLevel ? 'LAST COMMIT' : 'PUSH COMMIT'}</span>
                          </>
                        )}
                      </button>
                    )}
                  </>
                )}
              </div>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
