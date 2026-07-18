'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { Check, X, Lock, ArrowDown, ArrowUp } from 'lucide-react';
import { generateConveyorNumbers } from '@/lib/gameStore';

interface PuzzleProps {
  onComplete: () => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

interface BeltState {
  belt: (number | null)[];
  zones: (number | null)[];
}

export default function ConveyorBeltPuzzle({
  onComplete,
  hintsUsed,
  currentScore,
  baseScore,
  disabled,
  teamId,
}: PuzzleProps) {
  const originalNumbers = useMemo(() => generateConveyorNumbers(teamId), [teamId]);
  const [state, setState] = useState<BeltState>(() => {
    const nums = generateConveyorNumbers(teamId);
    return { belt: [...nums], zones: [null, null] };
  });
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'error' | 'info' | ''>('');
  const [solved, setSolved] = useState(false);
  const [shaking, setShaking] = useState(false);


  const getHints = useCallback(() => {
    const sorted = [...originalNumbers].sort((a, b) => a - b);
    return [
      'Use the holding zones as temporary storage. Think of it like sorting with only 2 swap registers.',
      'Pick the smallest element first. Move it to a zone, shift the rest, then place it at the beginning.',
      `The correct sorted order is: ${sorted.join(', ')}`,
    ];
  }, [originalNumbers]);

  const handleBeltClick = (index: number) => {
    if (disabled || solved || state.belt[index] === null) return;

    // Find first empty zone
    const emptyZone = state.zones.findIndex((z) => z === null);
    if (emptyZone === -1) {
      setMessage('Zones full! Return a box to the belt first.');
      setMessageType('error');
      setTimeout(() => { setMessage(''); setMessageType(''); }, 2000);
      return;
    }

    const newBelt = [...state.belt];
    const newZones = [...state.zones];
    newZones[emptyZone] = newBelt[index];
    newBelt[index] = null;
    setState({ belt: newBelt, zones: newZones });
  };

  const handleZoneClick = (zoneIndex: number) => {
    if (disabled || solved || state.zones[zoneIndex] === null) return;

    // Move back to belt — find rightmost null position
    const newBelt = [...state.belt];
    const newZones = [...state.zones];
    // Find rightmost null position
    let targetIdx = -1;
    for (let i = newBelt.length - 1; i >= 0; i--) {
      if (newBelt[i] === null) {
        targetIdx = i;
        break;
      }
    }
    if (targetIdx === -1) {
      setMessage('Belt is full!');
      setMessageType('error');
      setTimeout(() => { setMessage(''); setMessageType(''); }, 2000);
      return;
    }
    newBelt[targetIdx] = newZones[zoneIndex];
    newZones[zoneIndex] = null;
    setState({ belt: newBelt, zones: newZones });
  };

  const handleSort = () => {
    if (disabled || solved) return;

    // Check if belt is fully populated (no nulls)
    const beltNumbers = state.belt.filter((b) => b !== null) as number[];
    if (beltNumbers.length !== 6) {
      setMessage('All boxes must be on the belt to check!');
      setMessageType('error');
      setTimeout(() => { setMessage(''); setMessageType(''); }, 2000);
      return;
    }

    // Check ascending order
    const isSorted = beltNumbers.every((num, i) => i === 0 || num >= beltNumbers[i - 1]);
    if (isSorted) {
      setSolved(true);
      setTimeout(() => onComplete(), 1200);
    } else {
      setMessage('Not sorted! Try again.');
      setMessageType('error');
      setShaking(true);
      setTimeout(() => setShaking(false), 500);
      setTimeout(() => { setMessage(''); setMessageType(''); }, 3000);
    }
  };

  const handleReset = () => {
    if (disabled || solved) return;
    setState({ belt: [...originalNumbers], zones: [null, null] });
    setMessage('');
    setMessageType('');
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
          {/* Conveyor Belt */}
          <div className="mb-6">
            <div className="text-xs text-gray-500 font-mono mb-2 flex items-center gap-1">
              <ArrowDown className="w-3 h-3" />
              CONVEYOR BELT
              <span className="text-gray-700 ml-1">— Click a box to move to holding zone</span>
            </div>
            <div className="relative bg-gray-900 rounded-lg border border-gray-800 p-4 overflow-hidden">
              {/* Conveyor line decoration */}
              <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-gray-700 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 h-[2px] bg-gradient-to-r from-transparent via-gray-700 to-transparent" />
              {/* Conveyor chevrons */}
              <div className="absolute inset-0 flex items-center justify-between px-4 pointer-events-none opacity-10">
                {Array.from({ length: 20 }).map((_, i) => (
                  <span key={i} className="text-gray-500 text-xs">›</span>
                ))}
              </div>

              <AnimatePresence mode="popLayout">
                <div className="flex gap-3 justify-center relative">
                  {state.belt.map((num, i) => (
                    <motion.div
                      key={`belt-${i}-${num}`}
                      layout
                      initial={{ opacity: 0, scale: 0.8 }}
                      animate={{ opacity: 1, scale: 1 }}
                      exit={{ opacity: 0, scale: 0.5, y: 20 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 25 }}
                      className={`w-14 h-14 sm:w-16 sm:h-16 rounded-lg border-2 flex items-center justify-center font-bold text-lg font-mono cursor-pointer transition-colors select-none ${
                        num === null
                          ? 'border-dashed border-gray-700 bg-gray-900/50'
                          : 'border-amber-700 bg-amber-950/50 text-amber-300 hover:border-amber-500 hover:bg-amber-900/40'
                      }`}
                      onClick={() => handleBeltClick(i)}
                    >
                      {num !== null ? num : ''}
                    </motion.div>
                  ))}
                </div>
              </AnimatePresence>
            </div>
          </div>

          {/* Holding Zones */}
          <div className="mb-6">
            <div className="text-xs text-gray-500 font-mono mb-2 flex items-center gap-1">
              <ArrowUp className="w-3 h-3" />
              HOLDING ZONES
              <span className="text-gray-700 ml-1">— Click to return box to belt</span>
            </div>
            <div className="flex gap-4 justify-center">
              {state.zones.map((num, i) => (
                <motion.div
                  key={`zone-${i}`}
                  animate={shaking ? { x: [0, -8, 8, -8, 8, 0] } : {}}
                  transition={{ duration: 0.4 }}
                  className={`w-24 h-16 sm:w-28 sm:h-20 rounded-lg border-2 flex flex-col items-center justify-center cursor-pointer transition-colors select-none ${
                    num === null
                      ? 'border-dashed border-gray-700 bg-gray-900/30'
                      : 'border-cyan-700 bg-cyan-950/40 text-cyan-300 hover:border-cyan-500 hover:bg-cyan-900/40'
                  }`}
                  onClick={() => handleZoneClick(i)}
                >
                  {num === null ? (
                    <span className="text-gray-600 text-xs font-mono">Zone {i + 1}</span>
                  ) : (
                    <>
                      <span className="font-bold text-lg font-mono">{num}</span>
                      <span className="text-[10px] text-gray-500">Zone {i + 1}</span>
                    </>
                  )}
                </motion.div>
              ))}
            </div>
          </div>

          {/* Message */}
          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={`text-sm text-center mb-3 ${
                  messageType === 'error' ? 'text-red-400' : 'text-gray-400'
                }`}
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
                Sorted Successfully!
              </motion.div>
            )}
          </AnimatePresence>

          {/* Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={handleSort}
              disabled={disabled || solved}
              className="bg-purple-600 hover:bg-purple-700 text-white flex-1"
            >
              <Check className="w-4 h-4 mr-1" />
              Check Sort
            </Button>
            <Button
              onClick={handleReset}
              disabled={disabled || solved}
              variant="outline"
              className="border-gray-700 text-gray-400 hover:text-white hover:border-gray-500"
            >
              Reset
            </Button>
          </div>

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