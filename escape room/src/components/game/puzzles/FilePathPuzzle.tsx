'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Folder, File, FolderOpen, ChevronRight, RotateCcw, Check, X, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { FOLDER_TREE, type FolderNode } from '@/lib/gameStore';

interface PuzzleProps {
  onComplete: () => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

const CORRECT_PATH = ['Root', 'documents', 'work', 'reports', '2024', 'projects'];
const DECOY_PATHS = [
  ['Root', 'downloads'],
  ['Root', 'documents', 'personal', 'notes'],
  ['Root', 'games', 'strategy'],
];

const HINTS = [
  'The password.txt file is hidden deep in the documents folder. Navigate through the folder structure carefully.',
  'The path goes: documents → work → reports → 2024 → projects → password.txt',
  'Navigate to: Root > documents > work > reports > 2024 > projects. The password.txt file is there at depth 5.',
];

export default function FilePathPuzzle({
  onComplete,
  hintsUsed,
  disabled,
}: PuzzleProps) {
  const [path, setPath] = useState<string[]>(['Root']);
  const [solved, setSolved] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const [wrongDepthMsg, setWrongDepthMsg] = useState('');
  const [justFound, setJustFound] = useState(false);

  const depth = path.length - 1; // Root is depth 0, so folders deep = path.length - 1

  const getCurrentChildren = useCallback((): FolderNode[] => {
    let node: FolderNode = FOLDER_TREE;
    for (let i = 1; i < path.length; i++) {
      const child = node.children?.find(c => c.name === path[i]);
      if (!child || child.type === 'file') return [];
      node = child;
    }
    return node.children || [];
  }, [path]);

  const children = useMemo(() => getCurrentChildren(), [getCurrentChildren]);

  const hasPasswordFile = useMemo(() => {
    return children.some(c => c.type === 'file' && c.name === 'password.txt');
  }, [children]);

  const isCorrectDepth = depth === 5;

  const navigateTo = useCallback(
    (name: string, isFolder: boolean) => {
      if (!isFolder || disabled || solved) return;
      setPath(prev => [...prev, name]);
      setWrongDepthMsg('');
      setJustFound(false);
    },
    [disabled, solved]
  );

  const navigateToBreadcrumb = useCallback(
    (index: number) => {
      if (disabled || solved) return;
      setPath(prev => prev.slice(0, index + 1));
      setWrongDepthMsg('');
      setJustFound(false);
    },
    [disabled, solved]
  );

  const handleFoundIt = useCallback(() => {
    if (disabled || solved) return;

    if (!isCorrectDepth) {
      setWrongDepthMsg(`Wrong depth! You are ${depth} folders deep. Must be exactly 5 folders deep.`);
      setTimeout(() => setWrongDepthMsg(''), 3000);
      return;
    }

    // Verify it's the correct path
    const pathStr = path.join('/');
    if (pathStr === CORRECT_PATH.join('/')) {
      setSolved(true);
      setJustFound(true);
      setShowSuccess(true);
      setTimeout(() => onComplete(), 1500);
    } else {
      setWrongDepthMsg('Wrong location! This is not the correct password.txt. Keep searching!');
      setTimeout(() => setWrongDepthMsg(''), 3000);
    }
  }, [disabled, solved, isCorrectDepth, depth, path, onComplete]);

  const handleReset = useCallback(() => {
    if (disabled || solved) return;
    setPath(['Root']);
    setWrongDepthMsg('');
    setJustFound(false);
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
              <span className="text-green-400 text-xl font-bold">File Found!</span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="space-y-4">
        {/* Depth Indicator */}
        <div className="flex items-center justify-between">
          <Badge
            variant={isCorrectDepth ? 'default' : 'outline'}
            className={`text-sm px-3 py-1 ${
              isCorrectDepth
                ? 'bg-green-600 border-green-500 text-white'
                : depth >= 6
                  ? 'border-yellow-600 text-yellow-400'
                  : 'border-zinc-600 text-zinc-400'
            }`}
          >
            Depth: {depth}/5
          </Badge>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            disabled={solved || disabled}
            className="text-zinc-400 hover:text-zinc-200"
          >
            <RotateCcw className="w-3 h-3 mr-1" />
            RESET PATH
          </Button>
        </div>

        {/* Breadcrumb */}
        <div className="flex items-center gap-1 flex-wrap text-sm overflow-x-auto pb-1">
          {path.map((segment, i) => (
            <div key={i} className="flex items-center gap-1 shrink-0">
              {i > 0 && <ChevronRight className="w-3 h-3 text-zinc-600" />}
              <button
                onClick={() => navigateToBreadcrumb(i)}
                disabled={disabled || solved}
                className={`font-mono hover:text-white transition-colors px-1.5 py-0.5 rounded ${
                  i === path.length - 1
                    ? 'text-cyan-400 font-bold'
                    : 'text-zinc-400 hover:bg-zinc-800'
                } ${disabled ? 'pointer-events-none' : ''}`}
              >
                {segment}
              </button>
            </div>
          ))}
        </div>

        {/* File Explorer */}
        <Card className="bg-zinc-950 border-zinc-800 overflow-hidden">
          <CardContent className="p-0">
            {/* Explorer Header */}
            <div className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border-b border-zinc-800">
              <FolderOpen className="w-4 h-4 text-yellow-500" />
              <span className="text-xs text-zinc-400 font-mono">
                {path[path.length - 1]}
              </span>
              <span className="text-xs text-zinc-600 ml-auto font-mono">
                {children.length} item{children.length !== 1 ? 's' : ''}
              </span>
            </div>

            {/* File List */}
            <div className="divide-y divide-zinc-800/50 max-h-[400px] overflow-y-auto">
              <AnimatePresence mode="popLayout">
                {children.map((child) => {
                  const isFile = child.type === 'file';
                  const isPassword = child.name === 'password.txt';
                  const Icon = isFile ? File : Folder;

                  return (
                    <motion.div
                      key={child.name}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 10 }}
                      transition={{ duration: 0.15 }}
                      className={`flex items-center gap-3 px-4 py-3 transition-colors ${
                        isPassword
                          ? 'bg-red-950/30'
                          : 'hover:bg-zinc-900/60'
                      } ${!isFile && !disabled && !solved ? 'cursor-pointer' : ''}`}
                      onClick={() => navigateTo(child.name, !isFile)}
                    >
                      <Icon
                        className={`w-4 h-4 shrink-0 ${
                          isFile
                            ? isPassword
                              ? 'text-red-400'
                              : 'text-zinc-500'
                            : 'text-yellow-500'
                        }`}
                      />
                      <span
                        className={`font-mono text-sm ${
                          isFile
                            ? isPassword
                              ? 'text-red-300 font-bold'
                              : 'text-zinc-400'
                            : 'text-zinc-200'
                        }`}
                      >
                        {child.name}
                      </span>
                      {!isFile && (
                        <ChevronRight className="w-3 h-3 text-zinc-600 ml-auto shrink-0" />
                      )}
                      {isPassword && (
                        <Button
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleFoundIt();
                          }}
                          disabled={solved || disabled || justFound}
                          className="ml-auto bg-red-600 hover:bg-red-700 text-white text-xs px-3 h-7 shrink-0"
                        >
                          FOUND IT!
                        </Button>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>

              {children.length === 0 && (
                <div className="px-4 py-8 text-center text-zinc-600 text-sm">
                  Empty folder
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Wrong depth error */}
        <AnimatePresence>
          {wrongDepthMsg && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              className="flex items-center gap-2 p-3 rounded-lg bg-red-950/40 border border-red-800/40 text-sm text-red-300"
            >
              <AlertTriangle className="w-4 h-4 shrink-0" />
              {wrongDepthMsg}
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
                className="flex items-start gap-2 p-3 rounded-lg bg-cyan-950/40 border border-cyan-800/40 text-sm text-cyan-200"
              >
                <span className="font-bold text-cyan-400 shrink-0">Hint {i + 1}:</span>
                <span>{hint}</span>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}