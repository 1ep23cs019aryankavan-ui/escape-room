'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, RotateCcw, Lock, Sparkles } from 'lucide-react';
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

const CORRECT_CODE = '3962';

const CLUES = [
  { id: 1, text: 'The 1st digit is the smallest odd prime number.' },
  { id: 2, text: 'All 4 digits sum to 20.' },
  { id: 3, text: 'No digit repeats, and the 3rd digit is twice the 1st digit.' },
  { id: 4, text: 'The 4th digit is the smallest even prime number.' },
];

const HINTS = [
  'Start with clue 1: what is the smallest odd prime? That gives you the 1st digit. Then use clue 4 for the 4th digit.',
  '1st digit = 3 (smallest odd prime). 4th digit = 2 (smallest even prime). Now use clue 3: 3rd = 2 × 1st = 6.',
  'The code is 3962. Digits: 1st=3, 2nd=9 (from sum: 20-3-6-2=9), 3rd=6, 4th=2.',
];

export default function KeypadCrackerPuzzle({
  onComplete,
  hintsUsed,
  disabled,
}: PuzzleProps) {
  const [code, setCode] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [solved, setSolved] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleDigit = useCallback(
    (digit: string) => {
      if (disabled || solved || code.length >= 4) return;
      setCode(prev => [...prev, digit]);
      setError('');
    },
    [disabled, solved, code.length]
  );

  const handleClear = useCallback(() => {
    if (disabled || solved) return;
    setCode([]);
    setError('');
    setShakeKey(k => k + 1);
  }, [disabled, solved]);

  const handleBackspace = useCallback(() => {
    if (disabled || solved) return;
    setCode(prev => prev.slice(0, -1));
    setError('');
  }, [disabled, solved]);

  const handleSubmit = useCallback(() => {
    if (disabled || solved) return;
    if (code.length !== 4) {
      setError('Enter all 4 digits first!');
      return;
    }

    const entered = code.join('');
    if (entered === CORRECT_CODE) {
      setSolved(true);
      setShowSuccess(true);
      setTimeout(() => onComplete(), 1500);
    } else {
      setError('Wrong code! Review the clues.');
      setShakeKey(k => k + 1);
      setTimeout(() => {
        setCode([]);
        setError('');
      }, 1500);
    }
  }, [disabled, solved, code, onComplete]);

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
              <span className="text-green-400 text-xl font-bold">Unlocked!</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-5">
        {/* Clues */}
        <Card className="bg-zinc-950 border-amber-900/50 overflow-hidden">
          <CardContent className="p-4 sm:p-5">
            <div className="flex items-center gap-2 mb-3">
              <Sparkles className="w-4 h-4 text-amber-400" />
              <h3 className="text-amber-400 font-semibold text-sm uppercase tracking-wider">
                Clues
              </h3>
            </div>
            <div className="space-y-2">
              {CLUES.map((clue) => (
                <div
                  key={clue.id}
                  className="flex items-start gap-2 text-sm"
                >
                  <span className="shrink-0 w-5 h-5 rounded-full bg-amber-500/20 border border-amber-600/50 flex items-center justify-center text-amber-400 text-xs font-bold mt-0.5">
                    {clue.id}
                  </span>
                  <span className="text-zinc-300">{clue.text}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Code Display */}
        <motion.div
          key={shakeKey}
          animate={
            shakeKey > 0
              ? { x: [0, -8, 8, -8, 8, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.4 }}
          className="flex items-center justify-center gap-2"
        >
          {code.map((digit, i) => (
            <motion.div
              key={i}
              initial={{ scale: 0, y: -20 }}
              animate={{ scale: 1, y: 0 }}
              transition={{ type: 'spring', stiffness: 300, damping: 15 }}
              className="w-12 h-14 sm:w-14 sm:h-16 rounded-lg bg-zinc-900 border-2 border-cyan-500/60 flex items-center justify-center text-2xl sm:text-3xl font-bold font-mono text-cyan-300 shadow-[0_0_10px_rgba(34,211,238,0.2)]"
            >
              {digit}
            </motion.div>
          ))}
          {Array.from({ length: 4 - code.length }).map((_, i) => (
            <div
              key={`empty-${i}`}
              className="w-12 h-14 sm:w-14 sm:h-16 rounded-lg bg-zinc-900/50 border border-zinc-700 flex items-center justify-center"
            >
              <span className="text-zinc-600 text-2xl">_</span>
            </div>
          ))}
        </motion.div>

        {/* Error */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center justify-center gap-2 text-red-400 text-sm"
            >
              <X className="w-4 h-4" />
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Keypad */}
        <div className="flex flex-col items-center gap-3">
          <div className="grid grid-cols-3 gap-2">
            {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((digit) => (
              <motion.button
                key={digit}
                onClick={() => handleDigit(String(digit))}
                disabled={disabled || solved || code.length >= 4}
                whileHover={!disabled && !solved ? { scale: 1.05 } : {}}
                whileTap={!disabled && !solved ? { scale: 0.92 } : {}}
                className="w-16 h-14 sm:w-20 sm:h-16 rounded-lg font-bold text-xl sm:text-2xl font-mono
                  bg-gradient-to-b from-zinc-700 to-zinc-800
                  border border-zinc-600
                  shadow-[0_4px_0_0_#27272a,0_6px_8px_rgba(0,0,0,0.4)]
                  active:shadow-[0_1px_0_0_#27272a,0_2px_4px_rgba(0,0,0,0.4)]
                  active:translate-y-[3px]
                  text-zinc-100 hover:text-white hover:from-zinc-600 hover:to-zinc-700
                  transition-colors disabled:opacity-40 disabled:pointer-events-none"
              >
                {digit}
              </motion.button>
            ))}
          </div>

          {/* Control buttons */}
          <div className="flex items-center gap-3 mt-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleClear}
              disabled={solved || disabled}
              className="text-zinc-400 hover:text-zinc-200"
            >
              <RotateCcw className="w-3 h-3 mr-1" />
              CLEAR
            </Button>
            <Button
              onClick={handleBackspace}
              disabled={solved || disabled || code.length === 0}
              variant="outline"
              size="sm"
              className="text-zinc-300 border-zinc-600"
            >
              ⌫ Backspace
            </Button>
          </div>

          {/* Unlock button */}
          <Button
            onClick={handleSubmit}
            disabled={solved || disabled || code.length !== 4}
            className="bg-amber-600 hover:bg-amber-700 text-white font-bold px-8 h-11 text-base mt-2"
          >
            <Lock className="w-4 h-4 mr-2" />
            UNLOCK
          </Button>
        </div>

        {/* Hints */}
        {hintsUsed > 0 && (
          <div className="space-y-2">
            {HINTS.slice(0, hintsUsed).map((hint, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.2 }}
                className="flex items-start gap-2 p-3 rounded-lg bg-amber-950/40 border border-amber-800/40 text-sm text-amber-200"
              >
                <span className="font-bold text-amber-400 shrink-0">Hint {i + 1}:</span>
                <span>{hint}</span>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}