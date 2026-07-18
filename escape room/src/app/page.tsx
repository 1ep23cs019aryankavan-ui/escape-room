'use client';

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Settings, CheckCircle2, Trash2, Shield, Zap, Clock,
  Lock, ChevronRight, Trophy, AlertTriangle, ArrowLeft,
  Eye, EyeOff, Sparkles, Terminal, BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from '@/components/ui/table';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import dynamic from 'next/dynamic';

// ==================== STORE IMPORTS ====================
import {
  useGameStore,
  LEVEL_CONFIG,
  PUZZLE_CONFIGS,
  HINT_COSTS,
  GAME_DURATION,
  ADMIN_PASSWORD,
  formatTime,
  getTotalScore,
  getTotalHintsUsed,
  type TeamData,
} from '@/lib/gameStore';

// PuzzleProps defined locally since puzzle components are external
interface PuzzleProps {
  onComplete: (scoreOverride?: number) => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

// ==================== PUZZLE COMPONENTS (DYNAMIC) ====================

function PuzzleLoading() {
  return (
    <div className="flex items-center justify-center h-48 text-muted-foreground gap-3">
      <div className="animate-spin h-6 w-6 border-2 border-purple-500 border-t-transparent rounded-full" />
      <span className="font-terminal text-sm">Initializing puzzle module...</span>
    </div>
  );
}

function PuzzleFallback({ puzzleId }: { puzzleId: string }) {
  return (
    <div className="flex flex-col items-center justify-center h-48 text-muted-foreground gap-2">
      <Terminal className="h-8 w-8 opacity-40" />
      <span className="font-terminal text-sm">Puzzle [{puzzleId}] not yet loaded</span>
    </div>
  );
}

const loadPuzzle = (name: string) =>
  dynamic<PuzzleProps>(
    () =>
      import(`@/components/game/puzzles/${name}`).then((m) => {
        if (m.default) return m;
        throw new Error('No default export');
      }).catch(() => () => <PuzzleFallback puzzleId={name} />),
    { ssr: false, loading: () => <PuzzleLoading /> }
  );

const BinaryClockPuzzle = loadPuzzle('BinaryClockPuzzle');
const NetworkPathPuzzle = loadPuzzle('NetworkPathPuzzle');
const ConveyorBeltPuzzle = loadPuzzle('ConveyorBeltPuzzle');
const SpaceDockPuzzle = loadPuzzle('SpaceDockPuzzle');
const PythonDebugPuzzle = loadPuzzle('PythonDebugPuzzle');
const PythonStringPuzzle = loadPuzzle('PythonStringPuzzle');
const FilePathPuzzle = loadPuzzle('FilePathPuzzle');
const KenKenPuzzle = loadPuzzle('KenKenPuzzle');
const KeypadCrackerPuzzle = loadPuzzle('KeypadCrackerPuzzle');
const PatchWirePuzzle = loadPuzzle('PatchWirePuzzle');

const PUZZLE_MAP: Record<string, React.ComponentType<PuzzleProps>> = {
  'L1.1': BinaryClockPuzzle,
  'L1.2': NetworkPathPuzzle,
  'L2.1': ConveyorBeltPuzzle,
  'L2.2': SpaceDockPuzzle,
  'L2.3': PythonDebugPuzzle,
  'L3.1': PythonStringPuzzle,
  'L3.2': FilePathPuzzle,
  'L3.3': KenKenPuzzle,
  'L4.1': KeypadCrackerPuzzle,
  'L4.2': PatchWirePuzzle,
};

// ==================== ANIMATION VARIANTS ====================

const pageVariants = {
  initial: { opacity: 0, y: 20 },
  animate: { opacity: 1, y: 0, transition: { duration: 0.4, ease: 'easeOut' as const } },
  exit: { opacity: 0, y: -20, transition: { duration: 0.25 } },
};

const modalVariants = {
  initial: { opacity: 0, scale: 0.9 },
  animate: { opacity: 1, scale: 1, transition: { duration: 0.35, ease: 'easeOut' as const } },
  exit: { opacity: 0, scale: 0.9, transition: { duration: 0.2 } },
};

const overlayVariants = {
  initial: { opacity: 0 },
  animate: { opacity: 1, transition: { duration: 0.3 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};

// ==================== HELPER: MAX SCORE ====================
const MAX_SCORE = Object.values(PUZZLE_CONFIGS).reduce((sum, p) => sum + p.baseScore, 0);

// ==================== MAIN PAGE COMPONENT ====================

export default function Home() {
  // ---- Store State ----
  const phase = useGameStore((s) => s.phase);
  const teamId = useGameStore((s) => s.teamId);
  const teamName = useGameStore((s) => s.teamName);
  const startTime = useGameStore((s) => s.startTime);
  const currentLevel = useGameStore((s) => s.currentLevel);
  const currentPuzzle = useGameStore((s) => s.currentPuzzle);
  const levelCodes = useGameStore((s) => s.levelCodes);
  const showLevelCode = useGameStore((s) => s.showLevelCode);
  const showFinalVault = useGameStore((s) => s.showFinalVault);
  const puzzles = useGameStore((s) => s.puzzles);
  const allTeams = useGameStore((s) => s.allTeams);

  // ---- Store Actions ----
  const startGame = useGameStore((s) => s.startGame);
  const requestHint = useGameStore((s) => s.useHint);
  const completePuzzle = useGameStore((s) => s.completePuzzle);
  const advanceToNext = useGameStore((s) => s.advanceToNext);
  const goToLevel = useGameStore((s) => s.goToLevel);
  const submitVault = useGameStore((s) => s.submitVault);
  const handleTimeout = useGameStore((s) => s.handleTimeout);
  const setPhase = useGameStore((s) => s.setPhase);
  const setShowLevelCode = useGameStore((s) => s.setShowLevelCode);
  const refreshTeams = useGameStore((s) => s.refreshTeams);
  const deleteTeam = useGameStore((s) => s.deleteTeam);

  // ---- Local State ----
  const [teamNameInput, setTeamNameInput] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [vaultCode, setVaultCode] = useState('');
  const [vaultError, setVaultError] = useState(false);
  const [timeRemaining, setTimeRemaining] = useState(GAME_DURATION);
  const timeoutHandledRef = useRef(false);

  // ---- Derived Values ----
  const levelIdx = currentLevel - 1;
  const currentLevelConfig = LEVEL_CONFIG[levelIdx];
  const currentPuzzleId = currentLevelConfig?.puzzles[currentPuzzle] || '';
  const currentPuzzleConfig = PUZZLE_CONFIGS[currentPuzzleId];
  const currentPuzzleState = puzzles[currentPuzzleId];

  const isLevelCompleted = useCallback(
    (idx: number) => {
      const lvl = LEVEL_CONFIG[idx];
      if (!lvl) return false;
      return lvl.puzzles.every((pid) => puzzles[pid]?.completed);
    },
    [puzzles]
  );

  const isLevelLocked = useCallback(
    (idx: number) => {
      if (idx === 0) return false;
      return !isLevelCompleted(idx - 1);
    },
    [isLevelCompleted]
  );

  // ---- Particles for Landing (client-only to avoid hydration mismatch) ----
  const [landingParticles, setLandingParticles] = useState<Array<{id:number;left:number;top:number;delay:number;duration:number;size:number;opacity:number}> | null>(null);
  const [confettiParticles, setConfettiParticles] = useState<Array<{id:number;left:number;delay:number;duration:number;color:string;size:number}> | null>(null);

  useEffect(() => {
    setLandingParticles(
      Array.from({ length: 25 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        top: Math.random() * 100,
        delay: Math.random() * 5,
        duration: 3 + Math.random() * 4,
        size: 3 + Math.random() * 10,
        opacity: 0.08 + Math.random() * 0.2,
      }))
    );
    setConfettiParticles(
      Array.from({ length: 60 }, (_, i) => ({
        id: i,
        left: Math.random() * 100,
        delay: Math.random() * 4,
        duration: 2 + Math.random() * 3,
        color: ['#a855f7', '#22d3ee', '#f59e0b', '#10b981', '#f43f5e', '#8b5cf6'][i % 6],
        size: 5 + Math.random() * 8,
      }))
    );
  }, []);

  // ==================== TIMER EFFECT ====================
  useEffect(() => {
    if (phase !== 'playing' || !startTime) {
      setTimeRemaining(GAME_DURATION);
      return;
    }

    timeoutHandledRef.current = false;

    const update = () => {
      const remaining = GAME_DURATION - (Date.now() - startTime) / 1000;
      if (remaining <= 0 && !timeoutHandledRef.current) {
        timeoutHandledRef.current = true;
        setTimeRemaining(0);
        handleTimeout();
        return;
      }
      setTimeRemaining(Math.max(0, remaining));
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [phase, startTime, handleTimeout]);

  // ==================== CROSS-TAB MARQUEE EFFECT ====================
  useEffect(() => {
    refreshTeams();
    const handler = () => refreshTeams();
    window.addEventListener('storage', handler);
    return () => window.removeEventListener('storage', handler);
  }, [refreshTeams]);

  // ==================== ADMIN PASSWORD HANDLER ====================
  const handleAdminLogin = () => {
    if (adminPassword === ADMIN_PASSWORD) {
      setAdminAuthenticated(true);
      refreshTeams();
    }
  };

  // ==================== VAULT SUBMIT HANDLER ====================
  const handleVaultSubmit = () => {
    if (submitVault(vaultCode)) {
      setVaultError(false);
    } else {
      setVaultError(true);
      setTimeout(() => setVaultError(false), 600);
    }
  };

  // ==================== LEVEL CODE PROCEED HANDLER ====================
  const handleLevelCodeProceed = () => {
    if (showLevelCode === LEVEL_CONFIG.length) {
      // Last level → close popup, final vault shows automatically
      setShowLevelCode(null);
    } else {
      advanceToNext();
    }
  };

  // ==================== RETURN TO LOBBY ====================
  const handleReturnToLobby = () => {
    setPhase('landing');
  };

  // ==================== MARQUEE DATA ====================
  const otherTeams = useMemo(() => {
    return allTeams.filter((t) => t.teamId !== teamId);
  }, [allTeams, teamId]);

  const marqueeText = useMemo(() => {
    if (otherTeams.length === 0) return '';
    return otherTeams
      .map((t) => {
        const score = getTotalScore(t.puzzles);
        return `${t.teamName} — ${score}pts`;
      })
      .join('  |  ');
  }, [otherTeams]);

  // ==================== RENDER ====================
  return (
    <TooltipProvider delayDuration={200}>
      <div className="min-h-screen flex flex-col bg-grid-pattern relative overflow-hidden">
        <AnimatePresence mode="wait">

          {/* ============================================================ */}
          {/*                    LANDING PAGE                              */}
          {/* ============================================================ */}
          {phase === 'landing' && (
            <motion.div
              key="landing"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="flex-1 flex flex-col items-center justify-center px-4 py-12 relative"
            >
              {/* Background particles */}
              {landingParticles?.map((p) => (
                <div
                  key={p.id}
                  className="absolute rounded-full bg-purple-500 animate-float-slow pointer-events-none"
                  style={{
                    left: `${p.left}%`,
                    top: `${p.top}%`,
                    width: p.size,
                    height: p.size,
                    opacity: p.opacity,
                    animationDelay: `${p.delay}s`,
                    animationDuration: `${p.duration}s`,
                  }}
                />
              ))}

              {/* Main content */}
              <div className="relative z-10 flex flex-col items-center gap-8 max-w-2xl w-full">
                {/* Logo / Icon */}
                <motion.div
                  initial={{ scale: 0, rotate: -180 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.7, type: 'spring', stiffness: 150 }}
                  className="mb-2"
                >
                  <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-purple-600 to-violet-800 flex items-center justify-center shadow-lg shadow-purple-500/30">
                    <Terminal className="w-10 h-10 text-white" />
                  </div>
                </motion.div>

                {/* Title */}
                <div className="text-center">
                  <h1 className="text-4xl sm:text-5xl md:text-6xl font-bold tracking-tight animate-glow text-neon-purple leading-tight">
                    HACKOVERSE
                  </h1>
                  <div className="h-2" />
                  <h2 className="text-xl sm:text-2xl md:text-3xl font-semibold text-purple-300/80 tracking-widest">
                    CAMPUS TO CORPORATE
                  </h2>
                  <div className="h-4" />
                  <p className="text-sm sm:text-base text-muted-foreground tracking-wide">
                    A Technical Escape Room Challenge
                  </p>
                </div>

                {/* Divider */}
                <Separator className="w-48 bg-purple-500/20" />

                {/* Team Name Input */}
                <div className="w-full max-w-sm flex flex-col gap-3">
                  <label className="text-sm text-muted-foreground text-center tracking-wide">
                    Enter your team name to begin
                  </label>
                  <Input
                    value={teamNameInput}
                    onChange={(e) => setTeamNameInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && teamNameInput.trim().length >= 2) {
                        startGame(teamNameInput.trim());
                      }
                    }}
                    placeholder="Team Name..."
                    className="font-terminal text-center text-lg h-12 bg-secondary/50 border-purple-500/20 focus:border-purple-500/50 placeholder:text-muted-foreground/40"
                    maxLength={30}
                  />
                  <Button
                    onClick={() => startGame(teamNameInput.trim())}
                    disabled={teamNameInput.trim().length < 2}
                    className="btn-glow h-12 text-base font-semibold tracking-wider"
                  >
                    <Zap className="w-4 h-4 mr-2" />
                    ENTER THE VERSE
                  </Button>
                </div>

                {/* Info badges */}
                <div className="flex flex-wrap justify-center gap-2 text-xs text-muted-foreground">
                  <span className="px-3 py-1 rounded-full border border-purple-500/20 bg-purple-500/5">
                    10 Puzzles
                  </span>
                  <span className="px-3 py-1 rounded-full border border-purple-500/20 bg-purple-500/5">
                    4 Levels
                  </span>
                  <span className="px-3 py-1 rounded-full border border-purple-500/20 bg-purple-500/5">
                    2 Hours
                  </span>
                  <span className="px-3 py-1 rounded-full border border-purple-500/20 bg-purple-500/5">
                    1600 Max Points
                  </span>
                </div>
              </div>

              {/* Settings gear - bottom right */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    onClick={() => {
                      setAdminAuthenticated(false);
                      setAdminPassword('');
                      setPhase('admin');
                    }}
                    className="absolute bottom-6 right-6 p-3 rounded-xl bg-secondary/50 border border-purple-500/10 hover:border-purple-500/30 transition-all hover:bg-secondary/80 text-muted-foreground hover:text-purple-400"
                  >
                    <Settings className="w-5 h-5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p>Admin Dashboard</p>
                </TooltipContent>
              </Tooltip>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/*                    PLAYING PHASE                             */}
          {/* ============================================================ */}
          {phase === 'playing' && (
            <motion.div
              key="playing"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="flex-1 flex flex-col"
            >
              {/* ---- TIMER BAR (Sticky) ---- */}
              <div className="sticky top-0 z-40 bg-background/90 backdrop-blur-md border-b border-purple-500/15 px-4 py-2">
                <div className="max-w-6xl mx-auto flex items-center justify-between">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Shield className="w-4 h-4 text-purple-400" />
                    <span className="font-terminal text-xs hidden sm:inline">{teamName}</span>
                  </div>
                  <div
                    className={`font-terminal text-2xl sm:text-3xl font-bold tracking-wider ${
                      timeRemaining <= 600 ? 'timer-danger' : 'timer-glow text-foreground'
                    }`}
                  >
                    {formatTime(Math.floor(timeRemaining))}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Trophy className="w-4 h-4 text-amber-400" />
                    <span className="font-terminal text-xs">
                      {getTotalScore(puzzles)}/{MAX_SCORE}
                    </span>
                  </div>
                </div>
              </div>

              {/* ---- SCORE MARQUEE ---- */}
              <div className="bg-secondary/30 border-b border-purple-500/10 overflow-hidden h-8 flex items-center">
                {otherTeams.length > 0 ? (
                  <div className="animate-marquee whitespace-nowrap font-terminal text-xs text-muted-foreground">
                    {marqueeText}
                    {'  |  '}
                    {marqueeText}
                  </div>
                ) : (
                  <div className="flex items-center justify-center w-full font-terminal text-xs text-muted-foreground/50">
                    Be the first team to enter the verse...
                  </div>
                )}
              </div>

              {/* ---- LEVEL NAVIGATION BAR ---- */}
              <div className="border-b border-purple-500/10 bg-secondary/20 px-4 py-3">
                <div className="max-w-4xl mx-auto flex items-center justify-center gap-2 sm:gap-4">
                  {LEVEL_CONFIG.map((lvl, idx) => {
                    const isCurrent = idx + 1 === currentLevel && !showLevelCode && !showFinalVault;
                    const isCompleted = isLevelCompleted(idx);
                    const isLocked = isLevelLocked(idx);
                    const isClickable = !isLocked && !isCurrent;

                    return (
                      <Tooltip key={lvl.level}>
                        <TooltipTrigger asChild>
                          <button
                            disabled={!isClickable && !isCurrent}
                            onClick={() => {
                              if (isLocked) return;
                              if (isCurrent) return;
                              if (isCompleted) goToLevel(lvl.level);
                            }}
                            className={`
                              flex items-center gap-1.5 sm:gap-2 px-3 py-2 sm:px-4 sm:py-2.5 rounded-lg border text-xs sm:text-sm font-medium transition-all
                              ${isCurrent
                                ? 'border-purple-500/60 bg-purple-500/15 text-purple-300 animate-border-glow shadow-lg shadow-purple-500/10'
                                : isCompleted
                                ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400 hover:bg-emerald-500/10 cursor-pointer'
                                : isLocked
                                ? 'border-border/30 bg-secondary/20 text-muted-foreground/30 cursor-not-allowed'
                                : 'border-border/30 bg-secondary/20 text-muted-foreground hover:bg-secondary/40 cursor-pointer'
                              }
                            `}
                          >
                            {isCompleted ? (
                              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                            ) : isLocked ? (
                              <Lock className="w-3.5 h-3.5 shrink-0" />
                            ) : (
                              <BookOpen className="w-3.5 h-3.5 shrink-0" />
                            )}
                            <span className="hidden sm:inline">{lvl.name}</span>
                            <span className="sm:hidden">L{lvl.level}</span>
                          </button>
                        </TooltipTrigger>
                        <TooltipContent>
                          <p>{lvl.name}</p>
                          <p className="text-xs text-muted-foreground">
                            {lvl.puzzles.length} puzzle{lvl.puzzles.length > 1 ? 's' : ''} •{' '}
                            {lvl.puzzles.reduce((s, pid) => s + (PUZZLE_CONFIGS[pid]?.baseScore || 0), 0)} pts
                          </p>
                        </TooltipContent>
                      </Tooltip>
                    );
                  })}
                </div>
              </div>

              {/* ---- MAIN PUZZLE AREA ---- */}
              <div className="flex-1 px-4 py-6 sm:py-8">
                <div className="max-w-4xl mx-auto">
                  {/* Puzzle wrapper card */}
                  {currentPuzzleConfig && (
                    <div className="card-3d p-5 sm:p-8">
                      {/* Puzzle Header */}
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="outline" className="text-purple-400 border-purple-500/30 text-xs font-terminal">
                              {currentPuzzleId}
                            </Badge>
                            <Badge variant="secondary" className="text-xs font-terminal">
                              L{currentLevel} • P{currentPuzzle + 1}
                            </Badge>
                          </div>
                          <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                            {currentPuzzleConfig.title}
                          </h2>
                          <p className="text-sm text-muted-foreground mt-1">
                            {currentPuzzleConfig.description}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-xs text-muted-foreground mb-1">Puzzle Score</p>
                          <p className="font-terminal text-lg text-amber-400">
                            {currentPuzzleState?.score ?? currentPuzzleConfig.baseScore}
                            <span className="text-muted-foreground/50">/{currentPuzzleConfig.baseScore}</span>
                            <span className="text-muted-foreground/40 text-sm ml-1">pts</span>
                          </p>
                        </div>
                      </div>

                      <Separator className="mb-6 bg-purple-500/10" />

                      {/* Hint Section */}
                      <div className="mb-6">
                        <div className="flex items-center gap-3 flex-wrap">
                          {currentPuzzleState && !currentPuzzleState.completed && currentPuzzleState.hintsUsed < 3 && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => requestHint(currentPuzzleId)}
                              className="border-amber-500/30 text-amber-400 hover:bg-amber-500/10 hover:text-amber-300"
                            >
                              <Sparkles className="w-3.5 h-3.5 mr-1.5" />
                              Use Hint {currentPuzzleState.hintsUsed + 1}{' '}
                              <span className="text-red-400/80">(−{HINT_COSTS[currentPuzzleState.hintsUsed]} pts)</span>
                            </Button>
                          )}
                          {currentPuzzleState && currentPuzzleState.hintsUsed > 0 && (
                            <span className="text-xs text-muted-foreground font-terminal">
                              {currentPuzzleState.hintsUsed}/3 hints used
                            </span>
                          )}
                          {currentPuzzleState?.completed && (
                            <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                              Completed
                            </Badge>
                          )}
                        </div>
                        {/* Revealed hints placeholders */}
                        {currentPuzzleState &&
                          currentPuzzleState.hintsUsed > 0 &&
                          Array.from({ length: currentPuzzleState.hintsUsed }, (_, i) => (
                            <div
                              key={i}
                              className="mt-2 px-3 py-2 rounded-md bg-amber-500/5 border border-amber-500/15 text-xs text-amber-300/80"
                            >
                              💡 Hint {i + 1} revealed
                              <span className="text-muted-foreground/50 ml-2">
                                (−{HINT_COSTS[i]} pts)
                              </span>
                            </div>
                          ))}
                      </div>

                      {/* Puzzle Component */}
                      <div className={currentPuzzleState?.completed ? 'opacity-60 pointer-events-none' : ''}>
                        {(() => {
                          const PuzzleComponent = PUZZLE_MAP[currentPuzzleId];
                          if (!PuzzleComponent) {
                            return (
                              <PuzzleFallback puzzleId={currentPuzzleId} />
                            );
                          }
                          return (
                            <PuzzleComponent
                              onComplete={(scoreOverride) => completePuzzle(currentPuzzleId, scoreOverride)}
                              hintsUsed={currentPuzzleState?.hintsUsed ?? 0}
                              currentScore={currentPuzzleState?.score ?? currentPuzzleConfig.baseScore}
                              baseScore={currentPuzzleConfig.baseScore}
                              disabled={currentPuzzleState?.completed ?? false}
                              teamId={teamId || ''}
                            />
                          );
                        })()}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* ---- LEVEL CODE POPUP (MODAL) ---- */}
              <AnimatePresence>
                {showLevelCode !== null && (
                  <motion.div
                    key="level-code-popup"
                    variants={overlayVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="fixed inset-0 z-50 overlay-backdrop flex items-center justify-center p-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <motion.div
                      variants={modalVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="card-3d p-8 sm:p-10 max-w-lg w-full text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="mb-6">
                        <Trophy className="w-12 h-12 text-amber-400 mx-auto mb-4 animate-float" />
                        <h2 className="text-2xl sm:text-3xl font-bold text-neon-amber mb-2">
                          LEVEL {showLevelCode} COMPLETE!
                        </h2>
                        <p className="text-sm text-muted-foreground">
                          {LEVEL_CONFIG[showLevelCode - 1]?.name}
                        </p>
                      </div>

                      <Separator className="my-6 bg-amber-500/20" />

                      <div className="mb-6">
                        <p className="text-xs text-muted-foreground mb-2 tracking-wider uppercase">
                          Your Level Code
                        </p>
                        <div className="animate-reveal-code">
                          <p className="font-terminal text-2xl sm:text-3xl text-neon-purple font-bold tracking-widest px-4 py-3 rounded-lg bg-purple-500/5 border border-purple-500/20">
                            &quot;{levelCodes[showLevelCode - 1]}&quot;
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-center gap-2 text-red-400 text-sm font-semibold mb-6">
                        <AlertTriangle className="w-4 h-4" />
                        <span>WRITE THIS DOWN!</span>
                        <AlertTriangle className="w-4 h-4" />
                      </div>

                      <Button onClick={handleLevelCodeProceed} className="btn-glow w-full h-11 text-sm tracking-wider">
                        {showLevelCode === LEVEL_CONFIG.length ? (
                          <>
                            <Lock className="w-4 h-4 mr-2" />
                            Enter the Final Vault
                          </>
                        ) : (
                          <>
                            Proceed to Level {showLevelCode + 1}
                            <ChevronRight className="w-4 h-4 ml-1" />
                          </>
                        )}
                      </Button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* ---- FINAL VAULT (MODAL) ---- */}
              <AnimatePresence>
                {showFinalVault && phase === 'playing' && (
                  <motion.div
                    key="final-vault"
                    variants={overlayVariants}
                    initial="initial"
                    animate="animate"
                    exit="exit"
                    className="fixed inset-0 z-50 overlay-backdrop flex items-center justify-center p-4"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <motion.div
                      variants={modalVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      className="card-3d p-8 sm:p-10 max-w-xl w-full text-center"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="mb-6">
                        <Lock className="w-14 h-14 text-purple-400 mx-auto mb-4 animate-pulse-ring" />
                        <h2 className="text-2xl sm:text-3xl font-bold text-neon-purple mb-2">
                          THE FINAL VAULT
                        </h2>
                        <p className="text-sm text-muted-foreground">
                          Enter the 4 Level Codes in order to escape!
                        </p>
                      </div>

                      {/* Code slots visual guide - no codes shown */}
                      <div className="grid grid-cols-2 gap-3 mb-6">
                        {LEVEL_CONFIG.map((lvl, idx) => (
                          <div
                            key={lvl.level}
                            className={`code-slot ${levelCodes[idx] ? 'filled' : ''}`}
                          >
                            <p className="text-[10px] uppercase tracking-wider text-muted-foreground mb-1">
                              Code {idx + 1}
                            </p>
                            <p className="text-sm font-bold">
                              {levelCodes[idx] ? (
                                <span className="text-green-400">✓ Unlocked</span>
                              ) : (
                                <span className="text-muted-foreground/40">🔒 Locked</span>
                              )}
                            </p>
                          </div>
                        ))}
                      </div>

                      <Separator className="my-5 bg-purple-500/10" />

                      {/* Combined code input */}
                      <div className="mb-4">
                        <label className="text-xs text-muted-foreground mb-2 block tracking-wider uppercase">
                          Combined Code
                        </label>
                        <Input
                          value={vaultCode}
                          onChange={(e) => {
                            setVaultCode(e.target.value);
                            setVaultError(false);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') handleVaultSubmit();
                          }}
                          placeholder="Enter the full code here..."
                          className={`font-terminal text-center text-lg h-12 bg-secondary/50 border-purple-500/20 focus:border-purple-500/50 placeholder:text-muted-foreground/40 ${
                            vaultError ? 'animate-shake border-red-500/60!' : ''
                          }`}
                        />
                      </div>

                      {vaultError && (
                        <motion.p
                          initial={{ opacity: 0, y: -5 }}
                          animate={{ opacity: 1, y: 0 }}
                          className="text-red-400 text-sm font-semibold mb-4"
                        >
                          INCORRECT CODE!
                        </motion.p>
                      )}

                      <Button
                        onClick={handleVaultSubmit}
                        disabled={!vaultCode.trim()}
                        className="btn-glow w-full h-11 text-sm tracking-wider"
                      >
                        <Lock className="w-4 h-4 mr-2" />
                        UNLOCK
                      </Button>
                    </motion.div>
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/*                    ADMIN PHASE                               */}
          {/* ============================================================ */}
          {phase === 'admin' && (
            <motion.div
              key="admin"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="flex-1 flex flex-col items-center justify-center px-4 py-12"
            >
              <div className="w-full max-w-4xl">
                {/* Back button */}
                <Button
                  variant="ghost"
                  onClick={handleReturnToLobby}
                  className="mb-6 text-muted-foreground hover:text-foreground"
                >
                  <ArrowLeft className="w-4 h-4 mr-2" />
                  Back to Game
                </Button>

                {!adminAuthenticated ? (
                  /* ---- PASSWORD SCREEN ---- */
                  <div className="card-3d p-8 sm:p-10 max-w-md mx-auto text-center">
                    <Shield className="w-12 h-12 text-purple-400 mx-auto mb-4" />
                    <h1 className="text-2xl font-bold text-foreground mb-2">ADMIN LOGIN</h1>
                    <p className="text-sm text-muted-foreground mb-6">
                      Enter the admin password to access the dashboard.
                    </p>
                    <div className="relative mb-4">
                      <Input
                        type={showAdminPassword ? 'text' : 'password'}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') handleAdminLogin();
                        }}
                        placeholder="Password..."
                        className="font-terminal h-12 bg-secondary/50 border-purple-500/20 focus:border-purple-500/50 pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPassword(!showAdminPassword)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                    <Button
                      onClick={handleAdminLogin}
                      disabled={!adminPassword}
                      className="btn-glow w-full h-11"
                    >
                      <Shield className="w-4 h-4 mr-2" />
                      Authenticate
                    </Button>
                  </div>
                ) : (
                  /* ---- ADMIN DASHBOARD ---- */
                  <div>
                    <div className="flex items-center gap-3 mb-6">
                      <Shield className="w-6 h-6 text-purple-400" />
                      <h1 className="text-2xl font-bold text-foreground">ADMIN DASHBOARD</h1>
                      <Badge variant="outline" className="ml-auto text-xs font-terminal text-muted-foreground">
                        {allTeams.length} team{allTeams.length !== 1 ? 's' : ''}
                      </Badge>
                    </div>

                    {allTeams.length === 0 ? (
                      <div className="card-3d p-12 text-center text-muted-foreground">
                        <Clock className="w-10 h-10 mx-auto mb-3 opacity-30" />
                        <p>No teams have entered yet.</p>
                      </div>
                    ) : (
                      <div className="card-3d overflow-hidden">
                        <div className="overflow-x-auto">
                          <Table>
                            <TableHeader>
                              <TableRow className="border-purple-500/10 hover:bg-transparent">
                                <TableHead className="text-purple-300 text-xs">Team Name</TableHead>
                                <TableHead className="text-purple-300 text-xs text-right">Score</TableHead>
                                <TableHead className="text-purple-300 text-xs text-right">Time</TableHead>
                                <TableHead className="text-purple-300 text-xs text-center">Status</TableHead>
                                <TableHead className="text-purple-300 text-xs text-right">Hints</TableHead>
                                <TableHead className="text-purple-300 text-xs text-right">Actions</TableHead>
                              </TableRow>
                            </TableHeader>
                            <TableBody>
                              {allTeams.map((team) => (
                                <TableRow key={team.teamId} className="border-purple-500/5">
                                  <TableCell className="font-medium text-foreground text-sm">
                                    {team.teamName}
                                  </TableCell>
                                  <TableCell className="text-right font-terminal text-amber-400 text-sm">
                                    {getTotalScore(team.puzzles)}/{MAX_SCORE}
                                  </TableCell>
                                  <TableCell className="text-right font-terminal text-xs text-muted-foreground">
                                    {team.status === 'in_progress' ? (
                                      (() => {
                                        const rem = Math.max(
                                          0,
                                          GAME_DURATION - (Date.now() - team.startTime) / 1000
                                        );
                                        return formatTime(Math.floor(rem));
                                      })()
                                    ) : team.endTime ? (
                                      formatTime(Math.floor((team.endTime - team.startTime) / 1000))
                                    ) : (
                                      '--:--:--'
                                    )}
                                  </TableCell>
                                  <TableCell className="text-center">
                                    {team.status === 'in_progress' && (
                                      <Badge className="bg-amber-500/15 text-amber-400 border border-amber-500/30 text-xs">
                                        In Progress
                                      </Badge>
                                    )}
                                    {team.status === 'escaped' && (
                                      <Badge className="bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 text-xs">
                                        Escaped
                                      </Badge>
                                    )}
                                    {team.status === 'timeout' && (
                                      <Badge className="bg-red-500/15 text-red-400 border border-red-500/30 text-xs">
                                        Time Out
                                      </Badge>
                                    )}
                                  </TableCell>
                                  <TableCell className="text-right font-terminal text-xs text-muted-foreground">
                                    {getTotalHintsUsed(team.puzzles)}
                                  </TableCell>
                                  <TableCell className="text-right">
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          onClick={() => deleteTeam(team.teamId)}
                                          className="text-red-400/60 hover:text-red-400 hover:bg-red-500/10 h-8 w-8 p-0"
                                        >
                                          <Trash2 className="w-4 h-4" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>Delete team</TooltipContent>
                                    </Tooltip>
                                  </TableCell>
                                </TableRow>
                              ))}
                            </TableBody>
                          </Table>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/*                    TIME'S UP PHASE                           */}
          {/* ============================================================ */}
          {phase === 'timesup' && (
            <motion.div
              key="timesup"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="flex-1 flex flex-col items-center justify-center px-4 py-12 overlay-backdrop fixed inset-0 z-50"
            >
              <div className="text-center max-w-lg">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ duration: 0.6, type: 'spring', stiffness: 100 }}
                >
                  <Clock className="w-20 h-20 text-red-500 mx-auto mb-6 animate-glow-red" />
                </motion.div>
                <h1 className="text-5xl sm:text-7xl font-bold text-neon-red mb-4 animate-glow-red">
                  TIME&apos;S UP
                </h1>
                <p className="text-xl text-red-300/60 font-semibold mb-8 tracking-wider">
                  GAME OVER
                </p>
                <Separator className="w-48 mx-auto mb-8 bg-red-500/20" />
                <div className="mb-8">
                  <p className="text-sm text-muted-foreground mb-2 uppercase tracking-wider">
                    Final Score
                  </p>
                  <p className="font-terminal text-3xl sm:text-4xl font-bold text-amber-400">
                    {getTotalScore(puzzles)}
                    <span className="text-muted-foreground/40 text-lg ml-1">/ {MAX_SCORE}</span>
                  </p>
                </div>
                <Button
                  onClick={handleReturnToLobby}
                  variant="outline"
                  className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10 h-11 px-8"
                >
                  Return to Lobby
                </Button>
              </div>
            </motion.div>
          )}

          {/* ============================================================ */}
          {/*                    ESCAPED PHASE                             */}
          {/* ============================================================ */}
          {phase === 'escaped' && (
            <motion.div
              key="escaped"
              variants={pageVariants}
              initial="initial"
              animate="animate"
              exit="exit"
              className="flex-1 flex flex-col items-center justify-center px-4 py-12 fixed inset-0 z-50 overflow-hidden"
              style={{ background: 'radial-gradient(ellipse at center, #0a1a0f 0%, #0a0a0f 70%)' }}
            >
              {/* Confetti particles */}
              {confettiParticles?.map((p) => (
                <div
                  key={p.id}
                  className="fixed top-0 rounded-sm pointer-events-none"
                  style={{
                    left: `${p.left}%`,
                    width: p.size,
                    height: p.size * 1.5,
                    backgroundColor: p.color,
                    animation: `confetti ${p.duration}s ease-in ${p.delay}s infinite`,
                    opacity: 0.8,
                    zIndex: 0,
                  }}
                />
              ))}

              {/* Content */}
              <div className="text-center max-w-lg relative z-10">
                <motion.div
                  initial={{ scale: 0, rotate: -360 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ duration: 0.8, type: 'spring', stiffness: 80 }}
                >
                  <Trophy className="w-24 h-24 text-emerald-400 mx-auto mb-6 animate-float" />
                </motion.div>

                <motion.h1
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="text-4xl sm:text-6xl font-bold text-neon-green mb-3"
                >
                  ESCAPE SUCCESSFUL!
                </motion.h1>

                <motion.p
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.5 }}
                  className="text-lg text-emerald-300/60 font-semibold mb-8 tracking-wider"
                >
                  You cracked the Hackoverse!
                </motion.p>

                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.7 }}
                >
                  <Separator className="w-48 mx-auto mb-8 bg-emerald-500/20" />

                  {/* Completion Time */}
                  {startTime && (() => {
                    // endTime is not directly in store state, compute from localStorage
                    const teams = allTeams;
                    const myTeam = teams.find((t) => t.teamId === teamId);
                    const endTime = myTeam?.endTime || Date.now();
                    const elapsed = Math.floor((endTime - startTime) / 1000);
                    return (
                      <div className="mb-6">
                        <p className="text-sm text-muted-foreground mb-2 uppercase tracking-wider">
                          Completion Time
                        </p>
                        <p className="font-terminal text-2xl sm:text-3xl font-bold text-cyan-400 text-neon-cyan">
                          {formatTime(elapsed)}
                        </p>
                      </div>
                    );
                  })()}

                  {/* Final Score */}
                  <div className="mb-8">
                    <p className="text-sm text-muted-foreground mb-2 uppercase tracking-wider">
                      Final Score
                    </p>
                    <p className="font-terminal text-3xl sm:text-4xl font-bold text-amber-400">
                      {getTotalScore(puzzles)}
                      <span className="text-muted-foreground/40 text-lg ml-1">/ {MAX_SCORE}</span>
                    </p>
                  </div>
                </motion.div>

                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 1.0 }}
                >
                  <Button
                    onClick={handleReturnToLobby}
                    className="btn-glow h-11 px-8 text-sm tracking-wider"
                    style={{
                      background: 'linear-gradient(135deg, #059669, #10b981) !important',
                      boxShadow: '0 0 15px rgba(16, 185, 129, 0.3), 0 4px 15px rgba(0, 0, 0, 0.3)',
                    }}
                  >
                    Return to Lobby
                  </Button>
                </motion.div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </TooltipProvider>
  );
}