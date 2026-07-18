'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { Check, X, Lock, RotateCcw } from 'lucide-react';

interface PuzzleProps {
  onComplete: (scoreOverride?: number) => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

interface Disk {
  size: number;
  label: string;
  color: string;
  glowColor: string;
}

const DISKS: Disk[] = [
  { size: 5, label: 'XL', color: 'bg-amber-700', glowColor: 'shadow-amber-500/50' },
  { size: 4, label: 'L', color: 'bg-indigo-700', glowColor: 'shadow-indigo-500/50' },
  { size: 3, label: 'M', color: 'bg-purple-700', glowColor: 'shadow-purple-500/50' },
  { size: 2, label: 'S', color: 'bg-violet-600', glowColor: 'shadow-violet-500/50' },
  { size: 1, label: 'XS', color: 'bg-fuchsia-600', glowColor: 'shadow-fuchsia-500/50' },
];

const MIN_MOVES = 31; // 2^5 - 1

export default function SpaceDockPuzzle({
  onComplete,
  hintsUsed,
  currentScore,
  baseScore,
  disabled,
  teamId,
}: PuzzleProps) {
  const [pads, setPads] = useState<number[][]>([[5, 4, 3, 2, 1], [], []]);
  const [selectedPad, setSelectedPad] = useState<number | null>(null);
  const [moves, setMoves] = useState(0);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'error' | ''>('');
  const [solved, setSolved] = useState(false);
  const [shakingPad, setShakingPad] = useState<number | null>(null);
  const [finalMoves, setFinalMoves] = useState(0);

  const getHints = () => [
    'This is a Tower of Hanoi puzzle with 5 planks. Only one plank can be moved at a time, and you can\'t place a larger plank on a smaller one.',
    `For 5 planks, the minimum number of moves is ${MIN_MOVES}. Strategy: move top 4 to middle pad, move XL to right pad, then move 4 from middle to right.`,
    'Key insight: Always move the smallest disk. If you want it to go to pad A, move it there. For the other disk, move to the pad that is NOT the smallest disk\'s target.',
  ];

  const handlePadClick = (padIndex: number) => {
    if (disabled || solved) return;

    if (selectedPad === null) {
      if (pads[padIndex].length === 0) {
        setMessage('No planks on this pad!');
        setMessageType('error');
        setTimeout(() => { setMessage(''); setMessageType(''); }, 2000);
        return;
      }
      setSelectedPad(padIndex);
    } else if (selectedPad === padIndex) {
      setSelectedPad(null);
    } else {
      const sourceDisks = [...pads[selectedPad]];
      const targetDisks = [...pads[padIndex]];
      const diskToMove = sourceDisks[sourceDisks.length - 1];

      if (targetDisks.length > 0 && targetDisks[targetDisks.length - 1] < diskToMove) {
        setMessage("Invalid move! Can't place larger on smaller.");
        setMessageType('error');
        setShakingPad(padIndex);
        setTimeout(() => setShakingPad(null), 500);
        setTimeout(() => { setMessage(''); setMessageType(''); }, 3000);
        setSelectedPad(null);
        return;
      }

      sourceDisks.pop();
      targetDisks.push(diskToMove);
      const newPads = [...pads];
      newPads[selectedPad] = sourceDisks;
      newPads[padIndex] = targetDisks;
      setPads(newPads);
      const newMoves = moves + 1;
      setMoves(newMoves);
      setSelectedPad(null);

      // Check win: all 5 planks on pad 3
      if (newPads[2].length === 5) {
        const score = getMoveScore(newMoves, hintDeduction);
        setSolved(true);
        setFinalMoves(newMoves);
        setTimeout(() => onComplete(score), 1500);
      }
    }
  };

  const handleReset = () => {
    if (disabled || solved) return;
    setPads([[5, 4, 3, 2, 1], [], []]);
    setSelectedPad(null);
    setMoves(0);
    setMessage('');
    setMessageType('');
  };

  const getDiskInfo = (size: number) => DISKS.find((d) => d.size === size)!;

  // Calculate move-based score: full score at min moves, decreasing linearly
  const getMoveScore = (moveCount: number, hintDeduction: number): number => {
    const rawBase = baseScore - hintDeduction;
    if (moveCount <= MIN_MOVES) return rawBase;
    // Lose 3 points per extra move beyond minimum, min 10% of base
    const penalty = (moveCount - MIN_MOVES) * 3;
    return Math.max(Math.floor(rawBase * 0.1), rawBase - penalty);
  };

  const hintDeduction = hintsUsed === 1 ? 10 : hintsUsed === 2 ? 30 : hintsUsed === 3 ? 60 : 0;
  const projectedScore = moves > 0 ? getMoveScore(moves, hintDeduction) : currentScore;

  const renderDisk = (size: number, isSelected: boolean, padIndex: number, stackIndex: number) => {
    const disk = getDiskInfo(size);
    const widthPercent = 30 + size * 14; // XS=44%, S=58%, M=72%, L=86%, XL=100%

    return (
      <motion.div
        key={`${padIndex}-${stackIndex}`}
        layout
        initial={false}
        animate={{
          y: isSelected ? -12 : 0,
          scale: isSelected ? 1.05 : 1,
        }}
        transition={{ type: 'spring', stiffness: 400, damping: 25 }}
        className={`h-7 rounded-md ${disk.color} flex items-center justify-center shadow-lg ${isSelected ? disk.glowColor + ' shadow-lg' : ''} border border-white/10`}
        style={{ width: `${widthPercent}%` }}
      >
        <span className="text-white text-[10px] sm:text-xs font-bold font-mono">{disk.label}</span>
      </motion.div>
    );
  };

  const movesColor = moves <= MIN_MOVES ? 'text-green-400' : moves <= MIN_MOVES + 10 ? 'text-amber-400' : 'text-red-400';

  return (
    <div className="relative w-full max-w-xl mx-auto">
      {disabled && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 rounded-xl backdrop-blur-sm">
          <div className="text-center">
            <Lock className="w-10 h-10 mx-auto text-red-400 mb-2" />
            <p className="text-red-400 font-bold text-lg">Game Over</p>
          </div>
        </div>
      )}

      <Card className="bg-gray-950 border-gray-800 shadow-[0_0_40px_rgba(139,92,246,0.15)]">
        <CardContent className="p-4 sm:p-6">
          {/* Move counter & Score */}
          <div className="flex justify-between items-center mb-3 flex-wrap gap-2">
            <div className="flex items-center gap-3">
              <span className="text-sm font-mono text-gray-400">
                Moves: <span className={`font-bold ${movesColor}`}>{moves}</span> / {MIN_MOVES} min
              </span>
            </div>
            <div className="flex items-center gap-3">
              {moves > 0 && (
                <span className="text-xs font-mono text-zinc-500">
                  Score: ~{projectedScore}
                </span>
              )}
              <Button
                onClick={handleReset}
                disabled={disabled || solved}
                variant="outline"
                size="sm"
                className="border-gray-700 text-gray-400 hover:text-white hover:border-gray-500"
              >
                <RotateCcw className="w-3 h-3 mr-1" />
                Reset
              </Button>
            </div>
          </div>

          {/* Score bar */}
          {moves > 0 && (
            <div className="mb-4">
              <div className="w-full h-1.5 bg-gray-800 rounded-full overflow-hidden">
                <motion.div
                  className={`h-full rounded-full ${
                    moves <= MIN_MOVES ? 'bg-green-500' : moves <= MIN_MOVES + 10 ? 'bg-amber-500' : 'bg-red-500'
                  }`}
                  animate={{ width: `${Math.max(10, Math.min(100, (1 - Math.max(0, moves - MIN_MOVES) / 30) * 100))}%` }}
                  transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              </div>
            </div>
          )}

          {/* Pads */}
          <div className="flex justify-center gap-2 sm:gap-4 mb-4">
            {pads.map((pad, padIdx) => {
              const isSelected = selectedPad === padIdx;
              const isShaking = shakingPad === padIdx;
              const isComplete = solved && padIdx === 2;

              return (
                <motion.div
                  key={padIdx}
                  animate={isShaking ? { x: [0, -8, 8, -8, 8, 0] } : {}}
                  transition={{ duration: 0.4 }}
                  className="flex-1 max-w-[160px]"
                >
                  {/* Pad label */}
                  <div className="text-center text-xs font-mono text-gray-500 mb-2">
                    PAD {padIdx + 1}
                    {isSelected && (
                      <span className="ml-1 text-purple-400">▲</span>
                    )}
                  </div>

                  {/* Pad area */}
                  <div
                    className={`relative cursor-pointer rounded-lg border-2 transition-colors min-h-[220px] ${
                      isSelected
                        ? 'border-purple-500 bg-purple-950/20'
                        : isComplete
                        ? 'border-green-500 bg-green-950/20'
                        : 'border-gray-800 bg-gray-900/50 hover:border-gray-600'
                    }`}
                    onClick={() => handlePadClick(padIdx)}
                  >
                    {/* Base line */}
                    <div className="absolute bottom-0 inset-x-2 h-1 bg-gray-700 rounded-full" />

                    {/* Stacked disks */}
                    <div className="flex flex-col-reverse items-center justify-start h-full p-2 pt-3 gap-0.5">
                      {pad.map((diskSize, stackIdx) => {
                        const isTop = stackIdx === pad.length - 1;
                        return renderDisk(diskSize, isSelected && isTop, padIdx, stackIdx);
                      })}
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </div>

          {/* Message */}
          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-sm text-center mb-3 text-red-400"
              >
                <X className="w-4 h-4 inline mr-1" />
                {message}
              </motion.div>
            )}
          </AnimatePresence>

          {/* Success */}
          <AnimatePresence>
            {solved && (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="text-green-400 text-center font-bold text-lg mb-3"
              >
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: 2, duration: 0.4 }}
                  className="inline-block"
                >
                  <Check className="w-8 h-8 text-green-400 inline mr-2" />
                </motion.div>
                {finalMoves <= MIN_MOVES
                  ? 'Perfect! Minimum moves!'
                  : `Cargo Relocated in ${finalMoves} moves! (${finalMoves - MIN_MOVES} extra)`
                }
                <div className="text-sm text-green-300/70 mt-1">
                  Score: {getMoveScore(finalMoves, hintDeduction)} pts
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Hints */}
          {hintsUsed > 0 && (
            <div className="mt-4 space-y-2">
              {getHints().slice(0, hintsUsed).map((hint, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.1 }}
                  className="flex items-start gap-2 p-3 rounded-lg bg-yellow-500/10 border border-yellow-600/30 text-sm text-yellow-300"
                >
                  <span className="font-bold shrink-0">💡 Hint {i + 1}:</span>
                  <span className="break-words">{hint}</span>
                </motion.div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}