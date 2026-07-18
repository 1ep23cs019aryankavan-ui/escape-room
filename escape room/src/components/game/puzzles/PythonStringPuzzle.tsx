'use client';

import { useState, useCallback, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, RotateCcw, Terminal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';

interface PuzzleProps {
  onComplete: () => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

const CODE_LINES = [
  'text = "Campus"',
  'result = text[1::2] + text[-1] + text[:3][::-1]',
  'print(result)',
];

const HINTS = [
  'Pay close attention to Python slice notation: [start:stop:step]. The step parameter determines the stride.',
  '`text[1::2]` takes every 2nd character starting from index 1: \'a\'(1), \'p\'(3), \'u\'(5) → \'apu\'. `text[-1]` is the last character. `text[:3][::-1]` reverses the first 3 characters.',
  'The output is: apusmaC',
];

export default function PythonStringPuzzle({
  onComplete,
  hintsUsed,
  disabled,
}: PuzzleProps) {
  const [answer, setAnswer] = useState('');
  const [error, setError] = useState('');
  const [shakeKey, setShakeKey] = useState(0);
  const [solved, setSolved] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const handleSubmit = useCallback(() => {
    if (solved || disabled) return;
    const trimmed = answer.trim();
    if (trimmed === 'apusmaC') {
      setSolved(true);
      setShowSuccess(true);
      setTimeout(() => onComplete(), 1500);
    } else {
      setError('Incorrect output! Try again.');
      setShakeKey(k => k + 1);
      setTimeout(() => setError(''), 3000);
    }
  }, [answer, solved, disabled, onComplete]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === 'Enter') handleSubmit();
    },
    [handleSubmit]
  );

  const handleReset = useCallback(() => {
    setAnswer('');
    setError('');
    setShakeKey(k => k + 1);
  }, []);

  useEffect(() => {
    if (disabled) return;
    const handleGlobalKey = (e: KeyboardEvent) => {
      if (e.key === 'Enter') handleSubmit();
    };
    window.addEventListener('keydown', handleGlobalKey);
    return () => window.removeEventListener('keydown', handleGlobalKey);
  }, [disabled, handleSubmit]);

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
              <motion.div
                animate={{ rotate: [0, 360] }}
                transition={{ duration: 0.6 }}
              >
                <Check className="w-16 h-16 text-green-400" />
              </motion.div>
              <span className="text-green-400 text-xl font-bold">Correct!</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-6">
        {/* Code Block */}
        <div className="relative">
          <div className="flex items-center gap-2 mb-3">
            <Terminal className="w-4 h-4 text-purple-400" />
            <span className="text-sm text-muted-foreground font-mono">python3 string_ops.py</span>
          </div>
          <Card className="bg-zinc-950 border-zinc-800 overflow-hidden">
            <CardContent className="p-0">
              {/* Title bar */}
              <div className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border-b border-zinc-800">
                <div className="w-3 h-3 rounded-full bg-red-500/80" />
                <div className="w-3 h-3 rounded-full bg-yellow-500/80" />
                <div className="w-3 h-3 rounded-full bg-green-500/80" />
                <span className="ml-2 text-xs text-zinc-500 font-mono">string_ops.py</span>
              </div>
              {/* Code */}
              <div className="p-4 font-mono text-sm leading-relaxed">
                {CODE_LINES.map((line, i) => (
                  <div key={i} className="flex">
                    <span className="select-none text-zinc-600 w-8 text-right mr-4 shrink-0">
                      {i + 1}
                    </span>
                    <span className="text-zinc-300">
                      {highlightCode(line)}
                    </span>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Question */}
        <div className="text-center">
          <p className="text-lg text-foreground font-medium">
            What will this code <span className="text-purple-400">print</span>?
          </p>
        </div>

        {/* Input & Submit */}
        <motion.div
          key={shakeKey}
          animate={
            shakeKey > 0
              ? { x: [0, -8, 8, -8, 8, 0] }
              : { x: 0 }
          }
          transition={{ duration: 0.4 }}
          className="flex flex-col sm:flex-row items-center gap-3"
        >
          <Input
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Enter the output..."
            disabled={solved || disabled}
            className="font-mono text-center text-lg tracking-wider bg-zinc-950 border-zinc-700 text-purple-300 placeholder:text-zinc-600 h-11"
          />
          <Button
            onClick={handleSubmit}
            disabled={solved || disabled || !answer.trim()}
            className="bg-purple-600 hover:bg-purple-700 text-white font-semibold px-6 h-11"
          >
            SUBMIT
          </Button>
        </motion.div>

        {/* Error message */}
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

        {/* Reset */}
        {!solved && !disabled && (
          <div className="flex justify-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              className="text-zinc-500 hover:text-zinc-300"
            >
              <RotateCcw className="w-3 h-3 mr-1" />
              Clear
            </Button>
          </div>
        )}

        {/* Hints */}
        {hintsUsed > 0 && (
          <div className="space-y-2">
            {HINTS.slice(0, hintsUsed).map((hint, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: i * 0.2 }}
                className="flex items-start gap-2 p-3 rounded-lg bg-purple-950/40 border border-purple-800/40 text-sm text-purple-200"
              >
                <span className="font-bold text-purple-400 shrink-0">Hint {i + 1}:</span>
                <span>{hint}</span>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function highlightCode(line: string) {
  // Simple syntax highlighting for Python
  const parts: React.ReactNode[] = [];
  let key = 0;

  // Tokenize the line
  const tokens = line.split(/(text|result|print|"[^"]*"|\[\d*::-?\d*\]|\[\d*:-?\d*\]|\+|\[::2\]|::-1|:3|1::2|-1)/g);

  tokens.forEach((token) => {
    if (!token) return;

    if (token === 'text' || token === 'result') {
      parts.push(
        <span key={key++} className="text-cyan-300">
          {token}
        </span>
      );
    } else if (token === 'print') {
      parts.push(
        <span key={key++} className="text-yellow-300">
          {token}
        </span>
      );
    } else if (token.startsWith('"')) {
      parts.push(
        <span key={key++} className="text-green-400">
          {token}
        </span>
      );
    } else if (token === '+') {
      parts.push(
        <span key={key++} className="text-purple-400 font-bold">
          {token}
        </span>
      );
    } else if (token.includes('::2') || token.includes('::-1') || token.includes(':3') || token.includes('-1') || token.includes('[')) {
      parts.push(
        <span key={key++} className="text-orange-300">
          {token}
        </span>
      );
    } else if (token === '=') {
      parts.push(
        <span key={key++} className="text-purple-400">
          {token}
        </span>
      );
    } else {
      parts.push(<span key={key++}>{token}</span>);
    }
  });

  return parts;
}