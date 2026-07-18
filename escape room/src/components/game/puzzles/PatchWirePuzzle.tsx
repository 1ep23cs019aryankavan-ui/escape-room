'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, RotateCcw, Bug, AlertTriangle, Code, FileWarning } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

interface PuzzleProps {
  onComplete: () => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

type ErrorType = 'RUNTIME' | 'LOGIC' | 'SYNTAX';

interface ErrorTag {
  id: string;
  name: string;
  correctCategory: ErrorType;
}

interface BucketConfig {
  type: ErrorType;
  label: string;
  color: string;
  bgColor: string;
  borderColor: string;
  textColor: string;
  headerBg: string;
  icon: React.ReactNode;
}

const ERROR_TAGS: ErrorTag[] = [
  { id: 'null-pointer', name: 'NullPointerException', correctCategory: 'RUNTIME' },
  { id: 'stack-overflow', name: 'Stack overflow', correctCategory: 'RUNTIME' },
  { id: 'wrong-loop', name: 'Wrong loop condition', correctCategory: 'LOGIC' },
  { id: 'missing-semi', name: 'Missing Semicolon', correctCategory: 'SYNTAX' },
];

const BUCKETS: BucketConfig[] = [
  {
    type: 'RUNTIME',
    label: 'RUNTIME ERROR',
    color: 'red',
    bgColor: 'bg-red-950/40',
    borderColor: 'border-red-800/50',
    textColor: 'text-red-300',
    headerBg: 'bg-red-900/60',
    icon: <AlertTriangle className="w-4 h-4" />,
  },
  {
    type: 'LOGIC',
    label: 'LOGIC ERROR',
    color: 'amber',
    bgColor: 'bg-amber-950/40',
    borderColor: 'border-amber-800/50',
    textColor: 'text-amber-300',
    headerBg: 'bg-amber-900/60',
    icon: <Bug className="w-4 h-4" />,
  },
  {
    type: 'SYNTAX',
    label: 'SYNTAX ERROR',
    color: 'purple',
    bgColor: 'bg-purple-950/40',
    borderColor: 'border-purple-800/50',
    textColor: 'text-purple-300',
    headerBg: 'bg-purple-900/60',
    icon: <Code className="w-4 h-4" />,
  },
];

const HINTS = [
  'Runtime errors occur during program execution (the program crashes). Logic errors produce wrong results but don\'t crash. Syntax errors are caught before the program runs.',
  'NullPointerException and Stack overflow both cause the program to crash at runtime. A wrong loop condition produces incorrect output. Missing semicolons are caught by the compiler.',
  'ANSWER: NullPointerException → RUNTIME | Stack overflow → RUNTIME | Wrong loop condition → LOGIC | Missing Semicolon → SYNTAX',
];

export default function PatchWirePuzzle({
  onComplete,
  hintsUsed,
  disabled,
}: PuzzleProps) {
  // Map from error id to its placed bucket type (null if unplaced)
  const [placements, setPlacements] = useState<Record<string, ErrorType | null>>(() => {
    const init: Record<string, ErrorType | null> = {};
    ERROR_TAGS.forEach(tag => (init[tag.id] = null));
    return init;
  });

  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [results, setResults] = useState<Record<string, 'correct' | 'wrong' | null> | null>(null);
  const [solved, setSolved] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const unplacedTags = useMemo(
    () => ERROR_TAGS.filter(tag => placements[tag.id] === null),
    [placements]
  );

  const allPlaced = useMemo(
    () => ERROR_TAGS.every(tag => placements[tag.id] !== null),
    [placements]
  );

  const handleTagClick = useCallback(
    (tagId: string) => {
      if (disabled || solved) return;

      if (results) {
        // After showing results, clicking does nothing
        return;
      }

      // If tag is already placed, return it to unplaced
      if (placements[tagId] !== null) {
        setPlacements(prev => ({ ...prev, [tagId]: null }));
        setSelectedTag(null);
        return;
      }

      // Toggle selection
      setSelectedTag(prev => (prev === tagId ? null : tagId));
    },
    [disabled, solved, placements, results]
  );

  const handleBucketClick = useCallback(
    (bucketType: ErrorType) => {
      if (disabled || solved || !selectedTag || results) return;
      setPlacements(prev => ({ ...prev, [selectedTag]: bucketType }));
      setSelectedTag(null);
    },
    [disabled, solved, selectedTag, results]
  );

  const handleSubmit = useCallback(() => {
    if (disabled || solved || !allPlaced) return;

    // Check correctness
    const checkResults: Record<string, 'correct' | 'wrong' | null> = {};
    let allCorrect = true;
    ERROR_TAGS.forEach(tag => {
      const isCorrect = placements[tag.id] === tag.correctCategory;
      checkResults[tag.id] = isCorrect ? 'correct' : 'wrong';
      if (!isCorrect) allCorrect = false;
    });

    setResults(checkResults);

    if (allCorrect) {
      setSolved(true);
      setShowSuccess(true);
      setTimeout(() => onComplete(), 1500);
    } else {
      // Auto-clear after showing results
      setTimeout(() => {
        setResults(null);
      }, 2500);
    }
  }, [disabled, solved, allPlaced, placements, onComplete]);

  const handleReset = useCallback(() => {
    if (disabled || solved) return;
    const init: Record<string, ErrorType | null> = {};
    ERROR_TAGS.forEach(tag => (init[tag.id] = null));
    setPlacements(init);
    setSelectedTag(null);
    setResults(null);
  }, [disabled, solved]);

  return (
    <div className="relative">
      {/* Game Over Overlay */}
      {disabled && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 rounded-xl backdrop-blur-sm">
          <div className="text-red-400 text-2xl font-bold">Game Over</div>
        </div>
      )}

      {/* Success Overlay */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-green-500/20 rounded-xl backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="flex flex-col items-center gap-3"
            >
              <motion.div animate={{ rotate: [0, 360] }} transition={{ duration: 0.6 }}>
                <Check className="w-16 h-16 text-green-400" />
              </motion.div>
              <span className="text-green-400 text-xl font-bold">Patched!</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-5">
        {/* Error Tags Pool */}
        <div>
          <div className="flex items-center gap-2 mb-3">
            <FileWarning className="w-4 h-4 text-red-400" />
            <h3 className="text-sm font-semibold text-zinc-300 uppercase tracking-wider">
              Error Tags
            </h3>
            <span className="text-xs text-zinc-500">
              ({unplacedTags.length} unsorted)
            </span>
          </div>

          {/* Unplaced tags */}
          <div className="flex flex-wrap gap-2 mb-3 min-h-[42px]">
            <AnimatePresence mode="popLayout">
              {unplacedTags.map(tag => {
                const isSelected = selectedTag === tag.id;
                const resultStatus = results?.[tag.id];

                return (
                  <motion.button
                    key={tag.id}
                    layout
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    whileHover={!disabled && !solved ? { scale: 1.05 } : {}}
                    whileTap={!disabled && !solved ? { scale: 0.95 } : {}}
                    onClick={() => handleTagClick(tag.id)}
                    disabled={disabled || solved}
                    className={`px-3 py-2 rounded-lg font-mono text-sm border-2 transition-all
                      ${
                        resultStatus === 'correct'
                          ? 'border-green-500 bg-green-950/60 text-green-300'
                          : resultStatus === 'wrong'
                            ? 'border-red-500 bg-red-950/60 text-red-300'
                            : isSelected
                              ? 'border-cyan-400 bg-cyan-950/40 text-cyan-200 shadow-[0_0_10px_rgba(34,211,238,0.3)]'
                              : 'border-orange-700/60 bg-orange-950/30 text-orange-300 hover:border-orange-500'
                      }
                      disabled:opacity-40 disabled:pointer-events-none`}
                  >
                    {tag.name}
                  </motion.button>
                );
              })}
            </AnimatePresence>
            {unplacedTags.length === 0 && !solved && (
              <div className="text-zinc-600 text-sm py-2">
                All tags placed! Click a placed tag to return it, or submit.
              </div>
            )}
          </div>
        </div>

        {/* Buckets */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {BUCKETS.map(bucket => {
            const placedInBucket = ERROR_TAGS.filter(
              tag => placements[tag.id] === bucket.type
            );

            return (
              <motion.div
                key={bucket.type}
                whileHover={!disabled && !solved ? { scale: 1.02 } : {}}
                onClick={() => handleBucketClick(bucket.type)}
                className={`rounded-xl border-2 ${bucket.borderColor} ${bucket.bgColor} overflow-hidden cursor-pointer transition-all
                  ${!disabled && !solved && selectedTag ? 'ring-2 ring-cyan-500/40' : ''}
                  disabled:cursor-default`}
              >
                {/* Bucket Header */}
                <div className={`flex items-center gap-2 px-3 py-2 ${bucket.headerBg} ${bucket.textColor}`}>
                  {bucket.icon}
                  <span className="font-bold text-xs uppercase tracking-wider">
                    {bucket.label}
                  </span>
                  <span className="ml-auto text-xs opacity-70">
                    {placedInBucket.length}/?
                  </span>
                </div>

                {/* Bucket Content */}
                <div className="p-2 min-h-[48px] space-y-1.5">
                  <AnimatePresence mode="popLayout">
                    {placedInBucket.map(tag => {
                      const resultStatus = results?.[tag.id];

                      return (
                        <motion.div
                          key={tag.id}
                          layout
                          initial={{ opacity: 0, y: -10 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0, scale: 0.8 }}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleTagClick(tag.id);
                          }}
                          className={`flex items-center justify-between px-2.5 py-1.5 rounded-md font-mono text-xs border transition-colors
                            ${!disabled && !solved ? 'cursor-pointer' : ''}
                            ${
                              resultStatus === 'correct'
                                ? 'border-green-600 bg-green-900/40 text-green-300'
                                : resultStatus === 'wrong'
                                  ? 'border-red-600 bg-red-900/40 text-red-300'
                                  : `border-zinc-700 bg-zinc-900/60 ${bucket.textColor} hover:bg-zinc-800/80`
                            }`}
                        >
                          <span className="truncate">{tag.name}</span>
                          {resultStatus && (
                            resultStatus === 'correct' ? (
                              <Check className="w-3.5 h-3.5 text-green-400 shrink-0" />
                            ) : (
                              <X className="w-3.5 h-3.5 text-red-400 shrink-0" />
                            )
                          )}
                        </motion.div>
                      );
                    })}
                  </AnimatePresence>
                  {placedInBucket.length === 0 && !results && (
                    <div className="text-center text-xs text-zinc-600 py-2">
                      {selectedTag ? 'Click to place here' : 'Drop zone'}
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Submit & Reset */}
        <div className="flex items-center justify-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={solved || disabled}
            className="text-zinc-400 hover:text-zinc-200"
          >
            <RotateCcw className="w-3 h-3 mr-1" />
            RESET
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={solved || disabled || !allPlaced}
            className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold px-6"
          >
            SUBMIT PATCH
          </Button>
        </div>

        {/* Wrong answer feedback */}
        <AnimatePresence>
          {results && !solved && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 p-3 rounded-lg bg-red-950/40 border border-red-800/40 text-sm text-red-300"
            >
              <X className="w-4 h-4 shrink-0" />
              Some errors are in the wrong category! Red items are misplaced. Click them to return and try again.
            </motion.div>
          )}
        </AnimatePresence>

        {/* Hints */}
        {hintsUsed > 0 && (
          <div className="space-y-2">
            {HINTS.slice(0, hintsUsed).map((hint, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.2 }}
                className="flex items-start gap-2 p-3 rounded-lg bg-emerald-950/40 border border-emerald-800/40 text-sm text-emerald-200"
              >
                <span className="font-bold text-emerald-400 shrink-0">Hint {i + 1}:</span>
                <span>{hint}</span>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}