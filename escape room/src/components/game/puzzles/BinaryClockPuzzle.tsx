'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

import { Check, X, Lock } from 'lucide-react';
import { generateBinaryTime } from '@/lib/gameStore';

interface PuzzleProps {
  onComplete: () => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

function toBinary(n: number, bits: number): number[] {
  const result: number[] = [];
  for (let i = bits - 1; i >= 0; i--) {
    result.push((n >> i) & 1);
  }
  return result;
}

export default function BinaryClockPuzzle({
  onComplete,
  hintsUsed,
  currentScore,
  baseScore,
  disabled,
  teamId,
}: PuzzleProps) {
  const timeData = useMemo(() => generateBinaryTime(teamId), [teamId]);
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [solved, setSolved] = useState(false);
  const [shaking, setShaking] = useState(false);

  const getHints = useCallback(() => {
    if (!timeData) return [];
    const h = timeData.hours;
    const m = timeData.minutes;
    const s = timeData.seconds;
    return [
      'Read each column from top to bottom. The dots represent binary bits: top row = 8, then 4, 2, 1.',
      'There are 6 columns representing: Tens of Hours, Ones of Hours, Tens of Minutes, Ones of Minutes, Tens of Seconds, Ones of Seconds.',
      `The answer is ${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`,
    ];
  }, [timeData]);

  const handleSubmit = () => {
    if (!timeData || solved || disabled) return;

    const expected = `${String(timeData.hours).padStart(2, '0')}:${String(timeData.minutes).padStart(2, '0')}:${String(timeData.seconds).padStart(2, '0')}`;
    if (answer.trim() === expected) {
      setSolved(true);
      setTimeout(() => onComplete(), 1200);
    } else {
      setError('Incorrect! Try again.');
      setShaking(true);
      setTimeout(() => setShaking(false), 500);
      setTimeout(() => setError(''), 3000);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleSubmit();
  };

  if (!timeData) return null;

  const columns = [
    { value: Math.floor(timeData.hours / 10), label: 'H', maxBits: 2 },
    { value: timeData.hours % 10, label: 'H', maxBits: 4 },
    { value: Math.floor(timeData.minutes / 10), label: 'M', maxBits: 3 },
    { value: timeData.minutes % 10, label: 'M', maxBits: 4 },
    { value: Math.floor(timeData.seconds / 10), label: 'S', maxBits: 3 },
    { value: timeData.seconds % 10, label: 'S', maxBits: 4 },
  ];

  const bitRows = [8, 4, 2, 1];

  return (
    <div className="relative w-full max-w-lg mx-auto">
      {disabled && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 rounded-xl backdrop-blur-sm">
          <div className="text-center">
            <Lock className="w-10 h-10 mx-auto text-red-400 mb-2" />
            <p className="text-red-400 font-bold text-lg">Game Over</p>
          </div>
        </div>
      )}

      <Card className="bg-gray-950 border-gray-800 shadow-[0_0_40px_rgba(139,92,246,0.15)]">
        <CardContent className="p-6">
          {/* Binary Clock Grid */}
          <div className="flex items-center justify-center gap-1 mb-6">
            {/* Row labels */}
            <div className="flex flex-col gap-1.5 mr-2">
              {bitRows.map((val) => (
                <div key={val} className="w-4 h-6 flex items-center justify-center text-gray-500 text-[10px] font-mono">
                  {val}
                </div>
              ))}
            </div>

            {/* Columns */}
            {columns.map((col, colIdx) => {
              const bits = toBinary(col.value, 4);
              return (
                <div key={colIdx} className="flex flex-col gap-1.5 items-center">
                  {bitRows.map((bitVal, rowIdx) => {
                    const bitIndex = rowIdx; // 0=8, 1=4, 2=2, 3=1
                    // Hide rows that exceed the column's max bits
                    if (bitVal > Math.pow(2, col.maxBits) - 1 && col.maxBits < 4) {
                      // Actually we want to show 4 rows for all, but dim the ones that can't be set
                      // For tens of hours (max 2), rows for 4 and 8 are always off
                    }
                    const isActive = bits[bitIndex] === 1;
                    const isPossible = bitVal < Math.pow(2, col.maxBits);
                    return (
                      <motion.div
                        key={rowIdx}
                        initial={false}
                        animate={{
                          scale: isActive ? 1.1 : 1,
                          boxShadow: isActive
                            ? '0 0 12px 2px rgba(168, 85, 247, 0.6)'
                            : 'none',
                        }}
                        className={`w-7 h-7 rounded-full flex items-center justify-center transition-colors duration-300 ${
                          !isPossible
                            ? 'bg-gray-900/30 border border-gray-900/20'
                            : isActive
                            ? 'bg-purple-500 border-2 border-purple-300'
                            : 'bg-gray-800 border-2 border-gray-700'
                        }`}
                      >
                        {isActive && (
                          <div className="w-2 h-2 rounded-full bg-purple-200" />
                        )}
                      </motion.div>
                    );
                  })}
                  {/* Column label */}
                  <div className="text-[10px] text-gray-500 font-mono mt-0.5">
                    {col.label}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Separator lines between HH:MM:SS */}
          <div className="flex items-center justify-center gap-3 mb-6 -mt-5">
            <div className="w-px h-6 bg-gray-700" />
            <div className="text-gray-600 text-xs">:</div>
            <div className="w-px h-6 bg-gray-700" />
            <div className="text-gray-600 text-xs">:</div>
            <div className="w-px h-6 bg-gray-700" />
          </div>

          {/* Input */}
          <div className="flex gap-2 mb-4">
            <Input
              type="text"
              placeholder="HH:MM:SS"
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={disabled || solved}
              className="font-mono text-center text-lg bg-gray-900 border-gray-700 text-white placeholder:text-gray-600 focus:border-purple-500"
              maxLength={8}
            />
            <Button
              onClick={handleSubmit}
              disabled={disabled || solved || !answer.trim()}
              className="bg-purple-600 hover:bg-purple-700 text-white shrink-0"
            >
              <Check className="w-4 h-4 mr-1" />
              Submit
            </Button>
          </div>

          {/* Error */}
          <AnimatePresence>
            {error && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-red-400 text-sm text-center mb-3"
              >
                <X className="w-4 h-4 inline mr-1" />
                {error}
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
                Decoded Successfully!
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

          {/* Score indicator */}
          {baseScore !== currentScore && (
            <div className="mt-3 text-center text-xs text-gray-500">
              Score: {currentScore} / {baseScore} (after hints)
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}