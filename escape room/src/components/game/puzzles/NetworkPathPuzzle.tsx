'use client';

import { useState, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { Check, X, Lock, RotateCcw, Zap } from 'lucide-react';
import { GRAPH_NODES, GRAPH_EDGES, GRAPH_MAX_MANA } from '@/lib/gameStore';

interface PuzzleProps {
  onComplete: () => void;
  hintsUsed: number;
  currentScore: number;
  baseScore: number;
  disabled: boolean;
  teamId: string;
}

function getEdgeWeight(from: string, to: string): number | null {
  const edge = GRAPH_EDGES.find(
    (e) => (e.from === from && e.to === to) || (e.from === to && e.to === from)
  );
  return edge ? edge.weight : null;
}

function getAdjacent(nodeId: string): string[] {
  const adj: string[] = [];
  for (const edge of GRAPH_EDGES) {
    if (edge.from === nodeId) adj.push(edge.to);
    else if (edge.to === nodeId) adj.push(edge.from);
  }
  return adj;
}

export default function NetworkPathPuzzle({
  onComplete,
  hintsUsed,
  currentScore,
  baseScore,
  disabled,
  teamId,
}: PuzzleProps) {
  const [path, setPath] = useState<string[]>([]);
  const [message, setMessage] = useState('');
  const [messageType, setMessageType] = useState<'error' | 'corrupted' | ''>('');
  const [solved, setSolved] = useState(false);
  const [corruptedEdge, setCorruptedEdge] = useState<{ from: string; to: string } | null>(null);
  const [flashNode, setFlashNode] = useState<string | null>(null);

  const totalMana = useMemo(() => {
    let total = 0;
    for (let i = 0; i < path.length - 1; i++) {
      const w = getEdgeWeight(path[i], path[i + 1]);
      if (w !== null) total += w;
    }
    return total;
  }, [path]);

  const getPathEdges = useCallback(() => {
    const edges: { from: string; to: string; weight: number }[] = [];
    for (let i = 0; i < path.length - 1; i++) {
      const w = getEdgeWeight(path[i], path[i + 1]);
      if (w !== null) {
        edges.push({ from: path[i], to: path[i + 1], weight: w });
      }
    }
    return edges;
  }, [path]);

  const handleNodeClick = (nodeId: string) => {
    if (disabled || solved) return;

    if (path.length === 0) {
      if (nodeId === 'A') {
        setPath(['A']);
        setMessage('');
        setMessageType('');
      } else {
        setMessage('You must start from Node A!');
        setMessageType('error');
        setFlashNode(nodeId);
        setTimeout(() => setFlashNode(null), 400);
        setTimeout(() => { setMessage(''); setMessageType(''); }, 2000);
      }
      return;
    }

    const lastNode = path[path.length - 1];
    if (nodeId === lastNode) return; // Clicking same node, ignore

    // Check if already in path
    if (path.includes(nodeId)) {
      setMessage(`${nodeId} is already in your path!`);
      setMessageType('error');
      setTimeout(() => { setMessage(''); setMessageType(''); }, 2000);
      return;
    }

    // Check adjacency
    const adj = getAdjacent(lastNode);
    if (!adj.includes(nodeId)) {
      setMessage(`${nodeId} is not adjacent to ${lastNode}!`);
      setMessageType('error');
      setFlashNode(nodeId);
      setTimeout(() => setFlashNode(null), 400);
      setTimeout(() => { setMessage(''); setMessageType(''); }, 2000);
      return;
    }

    const edgeWeight = getEdgeWeight(lastNode, nodeId)!;
    const newTotal = totalMana + edgeWeight;

    if (newTotal > GRAPH_MAX_MANA) {
      // Find highest weight edge in path
      const currentEdges = getPathEdges();
      const maxEdge = currentEdges.reduce((max, e) => (e.weight > max.weight ? e : max), currentEdges[0]);
      setCorruptedEdge({ from: maxEdge.from, to: maxEdge.to });
      setMessage('CORRUPTED! Path reset!');
      setMessageType('corrupted');
      setTimeout(() => {
        setPath([]);
        setCorruptedEdge(null);
        setMessage('');
        setMessageType('');
      }, 1500);
      return;
    }

    const newPath = [...path, nodeId];
    setPath(newPath);
    setMessage('');
    setMessageType('');
  };

  const handleCastSpell = () => {
    if (disabled || solved) return;
    if (path[0] !== 'A' || path[path.length - 1] !== 'G') {
      setMessage('Path must start at A and end at G!');
      setMessageType('error');
      setTimeout(() => { setMessage(''); setMessageType(''); }, 2000);
      return;
    }
    if (totalMana <= GRAPH_MAX_MANA) {
      setSolved(true);
      setTimeout(() => onComplete(), 1200);
    }
  };

  const handleReset = () => {
    if (disabled || solved) return;
    setPath([]);
    setCorruptedEdge(null);
    setMessage('');
    setMessageType('');
  };

  const getHints = () => [
    'Look for the path with the lowest total mana cost. Node G has moved to the center, Node M is now on the right.',
    'Try going through nodes F → H → I → M → N → O → G. These have relatively low individual costs.',
    'Optimal path: A → F(4) → H(2) → I(4) → M(3) → N(4) → O(6) → G(3) = Total 26 mana.',
  ];

  const pathEdges = getPathEdges();

  // Check if an edge is in the path
  const isEdgeInPath = (from: string, to: string) => {
    return pathEdges.some(
      (e) =>
        (e.from === from && e.to === to) || (e.from === to && e.to === from)
    );
  };

  // Check if an edge is corrupted
  const isCorruptedEdge = (from: string, to: string) => {
    if (!corruptedEdge) return false;
    return (
      (corruptedEdge.from === from && corruptedEdge.to === to) ||
      (corruptedEdge.from === to && corruptedEdge.to === from)
    );
  };

  const isNodeInPath = (nodeId: string) => path.includes(nodeId);

  const manaPercent = Math.min(100, (totalMana / GRAPH_MAX_MANA) * 100);
  const manaColor = manaPercent > 90 ? 'text-red-400' : manaPercent > 70 ? 'text-yellow-400' : 'text-green-400';
  const manaBarColor = manaPercent > 90 ? 'bg-red-500' : manaPercent > 70 ? 'bg-yellow-500' : 'bg-purple-500';

  return (
    <div className="relative w-full max-w-3xl mx-auto">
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
          {/* Mana Bar */}
          <div className="mb-4">
            <div className="flex justify-between items-center mb-1">
              <span className="text-xs text-gray-400 font-mono">Mana Cost</span>
              <span className={`text-sm font-bold font-mono ${manaColor}`}>
                {totalMana} / {GRAPH_MAX_MANA}
              </span>
            </div>
            <div className="w-full h-2 bg-gray-800 rounded-full overflow-hidden">
              <motion.div
                className={`h-full ${manaBarColor} rounded-full`}
                animate={{ width: `${manaPercent}%` }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
              />
            </div>
          </div>

          {/* SVG Graph */}
          <div className="w-full overflow-auto mb-4">
            <svg
              viewBox="0 0 800 560"
              className="w-full h-auto max-h-[450px]"
              style={{ minWidth: 400 }}
            >
              {/* Edges */}
              {GRAPH_EDGES.map((edge, i) => {
                const fromNode = GRAPH_NODES.find((n) => n.id === edge.from)!;
                const toNode = GRAPH_NODES.find((n) => n.id === edge.to)!;
                const inPath = isEdgeInPath(edge.from, edge.to);
                const corrupted = isCorruptedEdge(edge.from, edge.to);
                const midX = (fromNode.x + toNode.x) / 2;
                const midY = (fromNode.y + toNode.y) / 2;

                return (
                  <g key={`edge-${i}`}>
                    <line
                      x1={fromNode.x}
                      y1={fromNode.y}
                      x2={toNode.x}
                      y2={toNode.y}
                      className="transition-all duration-300"
                      stroke={corrupted ? '#ef4444' : inPath ? '#a855f7' : '#374151'}
                      strokeWidth={inPath || corrupted ? 2.5 : 1}
                      strokeOpacity={inPath || corrupted ? 1 : 0.5}
                    />
                    {inPath && !corrupted && (
                      <line
                        x1={fromNode.x}
                        y1={fromNode.y}
                        x2={toNode.x}
                        y2={toNode.y}
                        stroke="#a855f7"
                        strokeWidth={6}
                        strokeOpacity={0.2}
                      />
                    )}
                    <text
                      x={midX}
                      y={midY - 5}
                      textAnchor="middle"
                      className="fill-gray-500 text-[9px] font-mono select-none"
                      style={{ fontSize: 9 }}
                    >
                      {edge.weight}
                    </text>
                  </g>
                );
              })}

              {/* Nodes */}
              {GRAPH_NODES.map((node) => {
                const isStart = node.id === 'A';
                const isEnd = node.id === 'G';
                const inPath = isNodeInPath(node.id);
                const isLast = path.length > 0 && path[path.length - 1] === node.id;
                const isFlashing = flashNode === node.id;

                let fillColor = '#1f2937';
                let strokeColor = '#4b5563';
                let glowFilter = '';

                if (isStart) {
                  fillColor = '#064e3b';
                  strokeColor = '#10b981';
                } else if (isEnd) {
                  fillColor = '#450a0a';
                  strokeColor = '#ef4444';
                } else if (inPath) {
                  fillColor = '#3b0764';
                  strokeColor = '#a855f7';
                  glowFilter = 'url(#glow)';
                }

                if (isLast) {
                  glowFilter = 'url(#glow)';
                }

                return (
                  <g
                    key={node.id}
                    onClick={() => handleNodeClick(node.id)}
                    className="cursor-pointer"
                  >
                    <circle
                      cx={node.x}
                      cy={node.y}
                      r={isFlashing ? 22 : 18}
                      fill={fillColor}
                      stroke={strokeColor}
                      strokeWidth={isLast ? 3 : 2}
                      className="transition-all duration-200"
                      style={{ filter: glowFilter }}
                    />
                    <text
                      x={node.x}
                      y={node.y + 4}
                      textAnchor="middle"
                      className="fill-gray-200 font-bold select-none pointer-events-none"
                      style={{ fontSize: 12 }}
                    >
                      {node.id}
                    </text>
                  </g>
                );
              })}

              <defs>
                <filter id="glow">
                  <feGaussianBlur stdDeviation="4" result="coloredBlur" />
                  <feMerge>
                    <feMergeNode in="coloredBlur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>
            </svg>
          </div>

          {/* Path Display */}
          <div className="mb-3 p-3 bg-gray-900 rounded-lg border border-gray-800">
            <div className="text-xs text-gray-500 mb-1 font-mono">CURRENT PATH</div>
            <div className="text-sm font-mono text-gray-300 min-h-[24px]">
              {path.length > 0 ? (
                path.map((node, i) => (
                  <span key={i}>
                    <motion.span
                      initial={{ opacity: 0, scale: 0.5 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className={i === 0 ? 'text-green-400' : i === path.length - 1 && node === 'G' ? 'text-red-400' : 'text-purple-400'}
                    >
                      {node}
                    </motion.span>
                    {i < path.length - 1 && (
                      <span className="text-gray-600 mx-1">→</span>
                    )}
                  </span>
                ))
              ) : (
                <span className="text-gray-600">Click Node A to begin...</span>
              )}
            </div>
          </div>

          {/* Message */}
          <AnimatePresence>
            {message && (
              <motion.div
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className={`text-sm text-center mb-3 font-medium ${
                  messageType === 'corrupted' ? 'text-red-400' : 'text-yellow-400'
                }`}
              >
                {messageType === 'corrupted' && <Zap className="w-4 h-4 inline mr-1" />}
                {messageType === 'error' && <X className="w-4 h-4 inline mr-1" />}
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
                Spell Cast Successfully!
              </motion.div>
            )}
          </AnimatePresence>

          {/* Buttons */}
          <div className="flex gap-2">
            <Button
              onClick={handleCastSpell}
              disabled={disabled || solved || path.length < 2 || path[0] !== 'A' || path[path.length - 1] !== 'G'}
              className="bg-purple-600 hover:bg-purple-700 text-white flex-1"
            >
              <Zap className="w-4 h-4 mr-1" />
              Cast Spell
            </Button>
            <Button
              onClick={handleReset}
              disabled={disabled || solved || path.length === 0}
              variant="outline"
              className="border-gray-700 text-gray-400 hover:text-white hover:border-gray-500"
            >
              <RotateCcw className="w-4 h-4 mr-1" />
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