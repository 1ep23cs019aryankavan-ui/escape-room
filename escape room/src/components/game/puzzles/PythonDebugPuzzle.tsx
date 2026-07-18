'use client';

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { Input } from '@/components/ui/input';
import { Check, X, Lock, Bug } from 'lucide-react';
import { PYTHON_DEBUG_CODE } from '@/lib/gameStore';

interface PuzzleProps {
  onComplete: () => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

interface CodeLine {
  lineNum: number;
  code: string;
  isBug: boolean;
  correctCode: string;
  bugDesc?: string;
}

export default function PythonDebugPuzzle({
  onComplete,
  hintsUsed,
  currentScore,
  baseScore,
  disabled,
  teamId,
}: PuzzleProps) {
  const codeLines: CodeLine[] = PYTHON_DEBUG_CODE;
  const bugLines = codeLines.filter((l) => l.isBug);

  const [fixes, setFixes] = useState<Record<number, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [wrongLines, setWrongLines] = useState<Set<number>>(new Set());
  const [solved, setSolved] = useState(false);
  const [message, setMessage] = useState('');

  const getHints = () => [
    'There are 3 bugs: a logic error on line 15, a syntax error on line 19, and another syntax error on line 24.',
    'Line 15: `.sort()` modifies in-place and returns None. Use `sorted()` instead. Line 19: `else` needs a colon. Line 24: count the parentheses.',
    'Line 15: `sorted_nums = sorted(numbers)` | Line 19: `    else:` | Line 24: `print(sort_and_search(data, target))`',
  ];

  const handleSubmit = () => {
    if (disabled || solved) return;

    const wrong = new Set<number>();
    let allCorrect = true;

    for (const bugLine of bugLines) {
      const fix = (fixes[bugLine.lineNum] || '').trim();
      if (fix !== bugLine.correctCode.trim()) {
        wrong.add(bugLine.lineNum);
        allCorrect = false;
      }
    }

    if (allCorrect) {
      setSolved(true);
      setSubmitted(true);
      setTimeout(() => onComplete(), 1200);
    } else {
      setWrongLines(wrong);
      setSubmitted(true);
      setMessage(`Lines ${Array.from(wrong).sort().join(', ')} still incorrect.`);
      setTimeout(() => setMessage(''), 4000);
    }
  };

  const handleFixChange = (lineNum: number, value: string) => {
    setFixes((prev) => ({ ...prev, [lineNum]: value }));
    // Clear wrong state when user starts editing
    setWrongLines((prev) => {
      const next = new Set(prev);
      next.delete(lineNum);
      return next;
    });
    setSubmitted(false);
  };

  return (
    <div className="relative w-full max-w-2xl mx-auto">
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
          {/* Code editor */}
          <div className="rounded-lg overflow-hidden border border-gray-800 bg-[#1e1e2e] font-mono text-sm">
            {/* Editor header */}
            <div className="flex items-center gap-2 px-4 py-2 bg-[#181825] border-b border-gray-800">
              <div className="flex gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
                <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/70" />
                <div className="w-2.5 h-2.5 rounded-full bg-green-500/70" />
              </div>
              <span className="text-gray-500 text-xs ml-2">binary_search.py</span>
            </div>

            {/* Code lines */}
            <div className="p-2 sm:p-4 overflow-x-auto">
              {codeLines.map((line) => {
                const isBugLine = line.isBug;
                const isFixed = submitted && isBugLine && !wrongLines.has(line.lineNum) && fixes[line.lineNum]?.trim() === line.correctCode.trim();
                const isWrong = submitted && wrongLines.has(line.lineNum);

                return (
                  <div key={line.lineNum}>
                    {/* The code line */}
                    <div
                      className={`flex items-stretch rounded px-1 transition-colors ${
                        isBugLine
                          ? isWrong
                            ? 'bg-red-500/15 border-l-2 border-red-500'
                            : isFixed
                            ? 'bg-green-500/15 border-l-2 border-green-500'
                            : 'bg-yellow-500/5 border-l-2 border-yellow-600/50'
                          : 'border-l-2 border-transparent hover:bg-white/[0.02]'
                      }`}
                    >
                      {/* Line number */}
                      <span className="text-gray-600 select-none text-right pr-3 pl-2 min-w-[2.5rem] text-xs leading-7 flex items-center">
                        {line.lineNum}
                      </span>
                      {/* Bug icon */}
                      <span className="flex items-center w-5 shrink-0">
                        {isBugLine && !isFixed && (
                          <Bug className={`w-3.5 h-3.5 ${isWrong ? 'text-red-400' : 'text-yellow-500'}`} />
                        )}
                        {isFixed && (
                          <Check className="w-3.5 h-3.5 text-green-400" />
                        )}
                      </span>
                      {/* Code */}
                      <pre className="text-gray-300 whitespace-pre leading-7 flex-1 overflow-x-auto">
                        <code>{line.code || '\u00A0'}</code>
                      </pre>
                    </div>

                    {/* Fix input for bug lines */}
                    {isBugLine && (
                      <div className="flex items-stretch px-1 ml-[2.5rem] mb-1">
                        <span className="w-5 shrink-0" />
                        <div className="flex-1 flex flex-col gap-0.5">
                          {submitted && isFixed ? (
                            <div className="text-green-400 text-xs leading-5 px-2 py-1 bg-green-500/10 rounded">
                              <Check className="w-3 h-3 inline mr-1" />
                              {line.correctCode}
                            </div>
                          ) : (
                            <Input
                              type="text"
                              value={fixes[line.lineNum] || ''}
                              onChange={(e) => handleFixChange(line.lineNum, e.target.value)}
                              disabled={disabled || solved}
                              placeholder="Enter corrected line..."
                              className={`font-mono text-xs h-8 bg-gray-900/80 border-2 ${
                                isWrong
                                  ? 'border-red-500/50 text-red-300 focus:border-red-400'
                                  : 'border-gray-700 text-gray-200 focus:border-purple-500'
                              } placeholder:text-gray-600`}
                            />
                          )}
                          <span className="text-[10px] text-yellow-600/80 px-1">
                            Bug: {line.bugDesc}
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Message */}
          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="text-sm text-center mb-3 text-red-400 mt-3"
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
                className="text-green-400 text-center font-bold text-lg mb-3 mt-3"
              >
                <motion.div
                  animate={{ scale: [1, 1.2, 1] }}
                  transition={{ repeat: 2, duration: 0.4 }}
                  className="inline-block"
                >
                  <Check className="w-8 h-8 text-green-400 inline mr-2" />
                </motion.div>
                All Bugs Fixed!
              </motion.div>
            )}
          </AnimatePresence>

          {/* Submit button */}
          {!solved && (
            <div className="mt-4">
              <Button
                onClick={handleSubmit}
                disabled={disabled || solved || bugLines.every((b) => !fixes[b.lineNum]?.trim())}
                className="bg-purple-600 hover:bg-purple-700 text-white w-full"
              >
                <Check className="w-4 h-4 mr-2" />
                Submit Fixes
              </Button>
            </div>
          )}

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