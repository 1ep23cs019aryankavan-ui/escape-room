'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Check, X, Lock, RotateCcw, Grid3x3, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { KENKEN_CAGES, type KenKenCage } from '@/lib/gameStore';

interface PuzzleProps {
  onComplete: (scoreOverride?: number) => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

const GRID_SIZE = 4;
const DIGITS = [1, 2, 3, 4] as const;

const HINTS = [
  'Each row and column must contain 1, 2, 3, 4 exactly once (like Sudoku). The numbers in each cage must produce the target using the given operation.',
  'Start with single-cell cages and cages that have few possibilities. The "4" cage in the top-right must be 4. The "3+" cage (two cells summing to 3) can only be {1,2}.',
  'Solution: Row 1: 1-2-3-4, Row 2: 2-1-4-3, Row 3: 3-4-1-2, Row 4: 4-3-2-1. Verify each cage constraint to confirm.',
];

// Build a lookup: cell (r,c) → cage id
function buildCellCageMap(): Map<string, number> {
  const map = new Map<string, number>();
  for (const cage of KENKEN_CAGES) {
    for (const cell of cage.cells) {
      map.set(`${cell.row},${cell.col}`, cage.id);
    }
  }
  return map;
}
const CELL_CAGE_MAP = buildCellCageMap();

// Find the top-left cell of each cage (for label placement)
function buildCageLabelCell(): Map<number, { row: number; col: number }> {
  const map = new Map<number, { row: number; col: number }>();
  for (const cage of KENKEN_CAGES) {
    const sorted = [...cage.cells].sort((a, b) => a.row - b.row || a.col - b.col);
    map.set(cage.id, sorted[0]);
  }
  return map;
}
const CAGE_LABEL_CELL = buildCageLabelCell();

// Validate a cage given the user grid values
function validateCage(cage: KenKenCage, grid: (number | null)[][]): boolean {
  const values = cage.cells.map(c => grid[c.row][c.col]).filter((v): v is number => v !== null);
  if (values.length < cage.cells.length) return false; // incomplete

  if (cage.operation === '' || cage.cells.length === 1) {
    return values[0] === cage.target;
  }

  switch (cage.operation) {
    case '+':
      return values.reduce((a, b) => a + b, 0) === cage.target;
    case '×':
      return values.reduce((a, b) => a * b, 1) === cage.target;
    case '-': {
      const max = Math.max(...values);
      const min = Math.min(...values);
      return max - min === cage.target;
    }
    case '÷': {
      const max = Math.max(...values);
      const min = Math.min(...values);
      return min !== 0 && max / min === cage.target;
    }
    default:
      return false;
  }
}

// Check if a value has a conflict in its row or col
function getConflicts(grid: (number | null)[][]): Set<string> {
  const conflicts = new Set<string>();
  for (let r = 0; r < GRID_SIZE; r++) {
    for (let c = 0; c < GRID_SIZE; c++) {
      const v = grid[r][c];
      if (v === null) continue;
      // Row check
      for (let c2 = 0; c2 < GRID_SIZE; c2++) {
        if (c2 !== c && grid[r][c2] === v) {
          conflicts.add(`${r},${c}`);
          conflicts.add(`${r},${c2}`);
        }
      }
      // Col check
      for (let r2 = 0; r2 < GRID_SIZE; r2++) {
        if (r2 !== r && grid[r2][c] === v) {
          conflicts.add(`${r},${c}`);
          conflicts.add(`${r2},${c}`);
        }
      }
    }
  }
  return conflicts;
}

export default function KenKenPuzzle({
  onComplete,
  hintsUsed,
  disabled,
}: PuzzleProps) {
  const [grid, setGrid] = useState<(number | null)[][]>(
    Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null))
  );
  const [selected, setSelected] = useState<{ row: number; col: number } | null>(null);
  const [solved, setSolved] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [error, setError] = useState('');
  const [cageErrors, setCageErrors] = useState<Set<number>>(new Set());

  const conflicts = useMemo(() => getConflicts(grid), [grid]);

  const handleCellClick = useCallback((row: number, col: number) => {
    if (disabled || solved) return;
    setSelected({ row, col });
    setError('');
  }, [disabled, solved]);

  const handleNumberInput = useCallback((num: number) => {
    if (disabled || solved || !selected) return;
    const { row, col } = selected;
    setGrid(prev => {
      const next = prev.map(r => [...r]);
      // Toggle: if already this number, clear it
      next[row][col] = next[row][col] === num ? null : num;
      return next;
    });
    setError('');
  }, [disabled, solved, selected]);

  const handleClear = useCallback(() => {
    if (disabled || solved || !selected) return;
    setGrid(prev => {
      const next = prev.map(r => [...r]);
      next[selected.row][selected.col] = null;
      return next;
    });
  }, [disabled, solved, selected]);

  const handleReset = useCallback(() => {
    if (disabled || solved) return;
    setGrid(Array.from({ length: GRID_SIZE }, () => Array(GRID_SIZE).fill(null)));
    setSelected(null);
    setError('');
    setCageErrors(new Set());
  }, [disabled, solved]);

  const handleSubmit = useCallback(() => {
    if (disabled || solved) return;

    // Check all cells filled
    for (let r = 0; r < GRID_SIZE; r++) {
      for (let c = 0; c < GRID_SIZE; c++) {
        if (grid[r][c] === null) {
          setError('Fill all cells before submitting!');
          return;
        }
      }
    }

    // Check row/col uniqueness
    if (conflicts.size > 0) {
      setError('Duplicate numbers in a row or column!');
      return;
    }

    // Check all cages
    const badCages = new Set<number>();
    for (const cage of KENKEN_CAGES) {
      if (!validateCage(cage, grid)) {
        badCages.add(cage.id);
      }
    }

    if (badCages.size > 0) {
      setCageErrors(badCages);
      setError(`${badCages.size} cage(s) have incorrect values!`);
      return;
    }

    // All correct!
    setSolved(true);
    setShowSuccess(true);
    setTimeout(() => onComplete(), 1500);
  }, [disabled, solved, grid, conflicts, onComplete]);

  // Determine cage borders for each cell
  const getCellBorders = (row: number, col: number) => {
    const myCageId = CELL_CAGE_MAP.get(`${row},${col}`);
    const top = row === 0 || CELL_CAGE_MAP.get(`${row - 1},${col}`) !== myCageId;
    const bottom = row === GRID_SIZE - 1 || CELL_CAGE_MAP.get(`${row + 1},${col}`) !== myCageId;
    const left = col === 0 || CELL_CAGE_MAP.get(`${row},${col - 1}`) !== myCageId;
    const right = col === GRID_SIZE - 1 || CELL_CAGE_MAP.get(`${row},${col + 1}`) !== myCageId;
    return { top, bottom, left, right };
  };

  const cageForCell = (row: number, col: number): KenKenCage | undefined => {
    const id = CELL_CAGE_MAP.get(`${row},${col}`);
    return id !== undefined ? KENKEN_CAGES[id] : undefined;
  };

  const isCageLabelCell = (row: number, col: number): KenKenCage | undefined => {
    for (const cage of KENKEN_CAGES) {
      const label = CAGE_LABEL_CELL.get(cage.id);
      if (label && label.row === row && label.col === col) return cage;
    }
    return undefined;
  };

  const hasError = (row: number, col: number) =>
    conflicts.has(`${row},${col}`) || cageErrors.has(CELL_CAGE_MAP.get(`${row},${col}`) ?? -1);

  const borderW = (cond: boolean) => cond ? '3px' : '1px';

  return (
    <div className="relative">
      {disabled && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 rounded-xl backdrop-blur-sm">
          <div className="text-center">
            <Lock className="w-10 h-10 mx-auto text-red-400 mb-2" />
            <p className="text-red-400 font-bold text-lg">Game Over</p>
          </div>
        </div>
      )}

      {/* Success Overlay */}
      <AnimatePresence>
        {showSuccess && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="absolute inset-0 z-40 flex items-center justify-center bg-emerald-500/10 rounded-xl backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, damping: 15 }}
              className="flex flex-col items-center gap-3"
            >
              <motion.div animate={{ rotate: [0, 360] }} transition={{ duration: 0.6 }}>
                <Check className="w-16 h-16 text-emerald-400" />
              </motion.div>
              <span className="text-emerald-400 text-xl font-bold drop-shadow-[0_0_12px_rgba(16,185,129,0.6)]">
                KenKen Solved!
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-5">
        {/* Header */}
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-amber-500/30 to-amber-700/30 border border-amber-500/40 flex items-center justify-center">
              <Grid3x3 className="w-4 h-4 text-amber-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-amber-300 drop-shadow-[0_0_8px_rgba(245,158,11,0.4)]">
                4×4 KENKEN
              </h3>
              <p className="text-[10px] text-zinc-500 font-mono">Rows & cols: 1–4 once each</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline" className="border-amber-700/50 text-amber-400/80 text-[10px] font-mono bg-amber-500/5">
              <Sparkles className="w-3 h-3 mr-1" />
              {KENKEN_CAGES.length} CAGES
            </Badge>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleReset}
              disabled={solved || disabled}
              className="text-zinc-500 hover:text-zinc-200 text-xs"
            >
              <RotateCcw className="w-3 h-3 mr-1" />
              CLEAR
            </Button>
          </div>
        </div>

        {/* === KENKEN GRID === */}
        <div className="flex justify-center">
          <div
            className="inline-grid rounded-lg overflow-hidden"
            style={{
              gridTemplateColumns: `repeat(${GRID_SIZE}, minmax(0, 1fr))`,
              width: 'min(100%, 360px)',
              boxShadow: '0 0 30px rgba(212,168,67,0.1), 0 8px 32px rgba(0,0,0,0.5), inset 0 0 1px rgba(212,168,67,0.3)',
              border: '3px solid #d4a843',
            }}
          >
            {Array.from({ length: GRID_SIZE }).map((_, r) =>
              Array.from({ length: GRID_SIZE }).map((_, c) => {
                const val = grid[r][c];
                const sel = selected?.row === r && selected?.col === c;
                const err = hasError(r, c);
                const borders = getCellBorders(r, c);
                const cageLabel = isCageLabelCell(r, c);
                const cage = cageForCell(r, c);
                const cageHasError = cage ? cageErrors.has(cage.id) : false;

                // Maximalist cell styling
                let cellBg = 'bg-gradient-to-br from-zinc-900/80 via-zinc-800/60 to-zinc-900/80';
                if (err) cellBg = 'bg-gradient-to-br from-red-950/60 via-red-900/40 to-red-950/60';
                else if (sel) cellBg = 'bg-gradient-to-br from-purple-950/70 via-violet-900/50 to-purple-950/70';
                else if (val !== null) cellBg = 'bg-gradient-to-br from-indigo-950/40 via-slate-900/50 to-indigo-950/40';

                return (
                  <div
                    key={`${r}-${c}`}
                    onClick={() => handleCellClick(r, c)}
                    className={`
                      relative aspect-square flex flex-col justify-between p-1 cursor-pointer
                      transition-all duration-200 select-none
                      ${cellBg}
                      ${sel ? 'ring-2 ring-purple-400/60 ring-offset-1 ring-offset-zinc-950 z-10' : ''}
                      hover:brightness-125
                    `}
                    style={{
                      borderTop: `${borderW(borders.top)} solid ${borders.top ? '#d4a843' : 'rgba(212,168,67,0.2)'}`,
                      borderBottom: `${borderW(borders.bottom)} solid ${borders.bottom ? '#d4a843' : 'rgba(212,168,67,0.2)'}`,
                      borderLeft: `${borderW(borders.left)} solid ${borders.left ? '#d4a843' : 'rgba(212,168,67,0.2)'}`,
                      borderRight: `${borderW(borders.right)} solid ${borders.right ? '#d4a843' : 'rgba(212,168,67,0.2)'}`,
                      boxShadow: sel
                        ? '0 0 20px rgba(168,85,247,0.3), inset 0 0 15px rgba(168,85,247,0.1)'
                        : cageHasError
                        ? '0 0 12px rgba(239,68,68,0.15), inset 0 0 8px rgba(239,68,68,0.05)'
                        : 'inset 0 1px 0 rgba(212,168,67,0.06)',
                    }}
                  >
                    {/* Cage label (top-left) */}
                    {cageLabel && (
                      <div className="self-start">
                        <span className="text-[11px] font-black text-amber-400/90 leading-none drop-shadow-[0_0_4px_rgba(245,158,11,0.5)]">
                          {cageLabel.target}
                        </span>
                        {cageLabel.operation && (
                          <span className="text-[10px] font-bold text-amber-500/60 ml-0.5 leading-none">
                            {cageLabel.operation}
                          </span>
                        )}
                      </div>
                    )}

                    {/* Cell value (center) */}
                    <div className="flex-1 flex items-center justify-center">
                      {val !== null && (
                        <motion.span
                          initial={{ scale: 0, rotate: -90 }}
                          animate={{ scale: 1, rotate: 0 }}
                          transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                          className={`
                            text-2xl sm:text-3xl font-black font-mono leading-none
                            ${err ? 'text-red-400 drop-shadow-[0_0_8px_rgba(239,68,68,0.6)]' : 'text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.3)]'}
                          `}
                        >
                          {val}
                        </motion.span>
                      )}
                    </div>

                    {/* Bottom spacer for alignment */}
                    <div className="h-4" />
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* === NUMBER BUTTONS === */}
        <div className="flex items-center justify-center gap-3">
          {DIGITS.map(num => {
            const isActive = selected !== null && grid[selected.row][selected.col] === num;
            return (
              <motion.button
                key={num}
                whileHover={{ scale: 1.08 }}
                whileTap={{ scale: 0.92 }}
                onClick={() => handleNumberInput(num)}
                disabled={disabled || solved || !selected}
                className={`
                  w-14 h-14 rounded-xl font-black text-2xl font-mono
                  transition-all duration-200
                  ${isActive
                    ? 'bg-gradient-to-br from-purple-600 to-violet-700 text-white shadow-[0_0_20px_rgba(168,85,247,0.5),0_4px_15px_rgba(0,0,0,0.4)] border-2 border-purple-400/60'
                    : 'bg-gradient-to-br from-zinc-800 to-zinc-900 text-zinc-200 shadow-[0_4px_12px_rgba(0,0,0,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] border-2 border-zinc-700/60 hover:border-amber-500/40 hover:shadow-[0_0_15px_rgba(212,168,67,0.2),0_4px_15px_rgba(0,0,0,0.4)]'
                  }
                  disabled:opacity-40 disabled:cursor-not-allowed
                `}
              >
                {num}
              </motion.button>
            );
          })}
          <motion.button
            whileHover={{ scale: 1.08 }}
            whileTap={{ scale: 0.92 }}
            onClick={handleClear}
            disabled={disabled || solved || !selected}
            className="w-14 h-14 rounded-xl bg-gradient-to-br from-red-950/50 to-zinc-900 text-red-400 border-2 border-red-800/40 font-bold text-lg shadow-[0_4px_12px_rgba(0,0,0,0.4)] hover:border-red-500/50 hover:bg-red-950/70 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <X className="w-6 h-6 mx-auto" />
          </motion.button>
        </div>

        {/* Submit */}
        <div className="flex justify-center">
          <Button
            onClick={handleSubmit}
            disabled={disabled || solved}
            className="bg-gradient-to-r from-amber-600 via-amber-500 to-yellow-500 hover:from-amber-500 hover:via-amber-400 hover:to-yellow-400 text-zinc-950 font-black text-base tracking-wider px-10 h-12 shadow-[0_0_25px_rgba(245,158,11,0.3),0_4px_20px_rgba(0,0,0,0.5)] border-2 border-amber-400/40 transition-all hover:shadow-[0_0_35px_rgba(245,158,11,0.5),0_4px_20px_rgba(0,0,0,0.5)] disabled:opacity-40"
          >
            <Sparkles className="w-4 h-4 mr-2" />
            SUBMIT SOLUTION
          </Button>
        </div>

        {/* Error message */}
        <AnimatePresence>
          {error && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="text-center text-sm text-red-400 font-medium drop-shadow-[0_0_8px_rgba(239,68,68,0.4)]"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Legend */}
        <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-zinc-500">
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded bg-gradient-to-br from-zinc-900 to-zinc-800 border-2 border-amber-500/60" />
            <span>Cage border</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded bg-gradient-to-br from-purple-950 to-violet-900 border-2 border-purple-400/60" />
            <span>Selected</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-5 h-5 rounded bg-gradient-to-br from-red-950 to-red-900 border-2 border-red-500/60" />
            <span>Conflict</span>
          </div>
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
                className="flex items-start gap-2 p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 text-sm text-amber-200/90"
              >
                <span className="font-bold text-amber-400 shrink-0">💡 Hint {i + 1}:</span>
                <span>{hint}</span>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}