import { create } from 'zustand';

// ==================== TYPES ====================
export interface PuzzleState {
  completed: boolean;
  hintsUsed: number;
  score: number;
}

export interface TeamData {
  teamId: string;
  teamName: string;
  startTime: number;
  endTime: number | null;
  status: 'in_progress' | 'escaped' | 'timeout';
  currentLevel: number;
  currentPuzzle: number;
  levelCodes: string[];
  puzzles: Record<string, PuzzleState>;
  puzzleData: Record<string, unknown>;
}

export type GamePhase = 'landing' | 'playing' | 'admin' | 'timesup' | 'escaped';

// ==================== CONSTANTS ====================
export const GAME_DURATION = 7200; // 2 hours
export const STORAGE_KEY = 'escape_room_teams';
export const ADMIN_PASSWORD = 'Aryan#3';

export const LEVEL_CONFIG = [
  { level: 1, name: 'The Binary Gateway', code: 'Hackoverse:', puzzles: ['L1.1', 'L1.2'] },
  { level: 2, name: 'The Memory Maze', code: 'campus', puzzles: ['L2.1', 'L2.2', 'L2.3'] },
  { level: 3, name: 'The Network Corridor', code: 'To', puzzles: ['L3.1', 'L3.2', 'L3.3'] },
  { level: 4, name: 'The Core Processor', code: 'Corporate.', puzzles: ['L4.1', 'L4.2'] },
];

export const HINT_COSTS = [10, 20, 30];

export interface PuzzleConfig {
  baseScore: number;
  title: string;
  description: string;
}

export const PUZZLE_CONFIGS: Record<string, PuzzleConfig> = {
  'L1.1': { baseScore: 150, title: 'Binary Clock Decoder', description: 'Decode the binary clock display and enter the time in HH:MM:SS format.' },
  'L1.2': { baseScore: 175, title: 'Network Necromancer', description: 'Find a path from Node A to Node G with total mana cost ≤ 30. G is in the center of the grid.' },
  'L2.1': { baseScore: 175, title: 'Conveyor Belt Sort', description: 'Sort 6 boxes in ascending order using 2 holding zones.' },
  'L2.2': { baseScore: 200, title: 'Space Dock Architect', description: 'Move 5 cargo planks (XS,S,M,L,XL) from Pad 1 to Pad 3. Fewer moves = more points! Min: 31 moves.' },
  'L2.3': { baseScore: 150, title: 'Python Debug Challenge', description: 'Find and fix 3 bugs in the Python code.' },
  'L3.1': { baseScore: 150, title: 'String Sorcery', description: 'Predict the output of the Python string operations code.' },
  'L3.2': { baseScore: 150, title: 'Lost File Path', description: 'Navigate the folder tree to find password.txt exactly 5 folders deep.' },
  'L3.3': { baseScore: 150, title: 'KenKen Cipher', description: 'Fill the 4×4 grid with digits 1–4. Each row and column must contain 1–4 exactly once. Cages must satisfy their target operation.' },
  'L4.1': { baseScore: 175, title: 'Keypad Cracker', description: 'Deduce the 4-digit code from 4 clues using a 3×3 keypad.' },
  'L4.2': { baseScore: 200, title: 'Patch the Wire', description: 'Categorize 4 error types into RUNTIME, LOGIC, or SYNTAX error buckets.' },
};

// ==================== PUZZLE DATA ====================

// Network Graph (L1.2) - 20 nodes, edges with weights
export const GRAPH_NODES = [
  { id: 'A', x: 60, y: 60 }, { id: 'B', x: 220, y: 40 }, { id: 'C', x: 400, y: 60 },
  { id: 'D', x: 580, y: 40 }, { id: 'E', x: 740, y: 60 }, { id: 'F', x: 100, y: 200 },
  { id: 'G', x: 400, y: 360 }, { id: 'H', x: 260, y: 200 }, { id: 'I', x: 400, y: 200 },
  { id: 'J', x: 560, y: 200 }, { id: 'K', x: 60, y: 360 }, { id: 'L', x: 220, y: 360 },
  { id: 'M', x: 720, y: 200 }, { id: 'N', x: 580, y: 360 }, { id: 'O', x: 720, y: 360 },
  { id: 'P', x: 100, y: 500 }, { id: 'Q', x: 260, y: 500 }, { id: 'R', x: 400, y: 500 },
  { id: 'S', x: 560, y: 500 }, { id: 'T', x: 720, y: 500 },
];

export const GRAPH_EDGES = [
  { from: 'A', to: 'B', weight: 5 }, { from: 'A', to: 'F', weight: 4 },
  { from: 'B', to: 'C', weight: 6 }, { from: 'B', to: 'H', weight: 3 },
  { from: 'C', to: 'D', weight: 8 }, { from: 'C', to: 'I', weight: 5 },
  { from: 'D', to: 'E', weight: 4 }, { from: 'D', to: 'J', weight: 7 },
  { from: 'E', to: 'G', weight: 12 }, { from: 'F', to: 'H', weight: 2 },
  { from: 'F', to: 'K', weight: 6 }, { from: 'G', to: 'J', weight: 5 },
  { from: 'G', to: 'O', weight: 3 }, { from: 'H', to: 'I', weight: 4 },
  { from: 'H', to: 'L', weight: 5 }, { from: 'I', to: 'J', weight: 6 },
  { from: 'I', to: 'M', weight: 3 }, { from: 'J', to: 'N', weight: 5 },
  { from: 'K', to: 'L', weight: 3 }, { from: 'L', to: 'M', weight: 7 },
  { from: 'L', to: 'Q', weight: 4 }, { from: 'M', to: 'N', weight: 4 },
  { from: 'M', to: 'R', weight: 5 }, { from: 'N', to: 'O', weight: 6 },
  { from: 'N', to: 'S', weight: 3 }, { from: 'O', to: 'T', weight: 4 },
  { from: 'P', to: 'Q', weight: 2 }, { from: 'Q', to: 'R', weight: 5 },
  { from: 'R', to: 'S', weight: 4 }, { from: 'S', to: 'T', weight: 3 },
];

export const GRAPH_MAX_MANA = 30;

// KenKen Puzzle Data (L3.3) - 4x4 grid
// Solution:
// 1 2 3 4
// 2 1 4 3
// 3 4 1 2
// 4 3 2 1
export interface KenKenCage {
  id: number;
  cells: { row: number; col: number }[];
  target: number;
  operation: '+' | '-' | '×' | '÷' | '';
}

export const KENKEN_CAGES: KenKenCage[] = [
  { id: 0, cells: [{ row: 0, col: 0 }, { row: 1, col: 0 }], target: 3, operation: '+' },
  { id: 1, cells: [{ row: 0, col: 1 }, { row: 0, col: 2 }], target: 5, operation: '+' },
  { id: 2, cells: [{ row: 0, col: 3 }], target: 4, operation: '' },
  { id: 3, cells: [{ row: 1, col: 1 }, { row: 2, col: 1 }], target: 4, operation: '×' },
  { id: 4, cells: [{ row: 1, col: 2 }, { row: 1, col: 3 }], target: 7, operation: '+' },
  { id: 5, cells: [{ row: 2, col: 0 }, { row: 3, col: 0 }], target: 7, operation: '+' },
  { id: 6, cells: [{ row: 2, col: 2 }, { row: 2, col: 3 }], target: 2, operation: '÷' },
  { id: 7, cells: [{ row: 3, col: 1 }, { row: 3, col: 2 }, { row: 3, col: 3 }], target: 6, operation: '+' },
];

// Folder Tree (L3.2)
export interface FolderNode {
  name: string;
  type: 'folder' | 'file';
  children?: FolderNode[];
}

export const FOLDER_TREE: FolderNode = {
  name: 'Root',
  type: 'folder',
  children: [
    {
      name: 'system', type: 'folder', children: [
        { name: 'config', type: 'folder', children: [{ name: 'settings.ini', type: 'file' }] },
        { name: 'logs', type: 'folder', children: [{ name: 'error.log', type: 'file' }, { name: 'access.log', type: 'file' }] },
        { name: 'drivers', type: 'folder', children: [{ name: 'gpu.sys', type: 'file' }] },
      ],
    },
    {
      name: 'documents', type: 'folder', children: [
        {
          name: 'personal', type: 'folder', children: [
            { name: 'photos', type: 'folder', children: [{ name: 'vacation.jpg', type: 'file' }] },
            { name: 'notes', type: 'folder', children: [{ name: 'todo.txt', type: 'file' }] },
          ],
        },
        {
          name: 'work', type: 'folder', children: [
            {
              name: 'reports', type: 'folder', children: [
                {
                  name: '2024', type: 'folder', children: [
                    {
                      name: 'projects', type: 'folder', children: [
                        { name: 'password.txt', type: 'file' },
                        {
                          name: 'active', type: 'folder', children: [
                            { name: 'roadmap.pdf', type: 'file' },
                          ],
                        },
                      ],
                    },
                    {
                      name: 'financial', type: 'folder', children: [
                        { name: 'budget.xlsx', type: 'file' },
                      ],
                    },
                  ],
                },
                {
                  name: '2023', type: 'folder', children: [
                    { name: 'annual.pdf', type: 'file' },
                  ],
                },
              ],
            },
            {
              name: 'presentations', type: 'folder', children: [
                { name: 'pitch.pptx', type: 'file' },
              ],
            },
            {
              name: 'spreadsheets', type: 'folder', children: [
                { name: 'data.csv', type: 'file' },
              ],
            },
          ],
        },
        {
          name: 'academic', type: 'folder', children: [
            { name: 'research', type: 'folder', children: [{ name: 'thesis.pdf', type: 'file' }] },
            { name: 'assignments', type: 'folder', children: [{ name: 'hw1.py', type: 'file' }, { name: 'hw2.py', type: 'file' }] },
          ],
        },
      ],
    },
    {
      name: 'games', type: 'folder', children: [
        { name: 'rpg', type: 'folder', children: [{ name: 'save.dat', type: 'file' }] },
        { name: 'strategy', type: 'folder', children: [{ name: 'map.json', type: 'file' }] },
      ],
    },
    {
      name: 'downloads', type: 'folder', children: [
        { name: 'images', type: 'folder', children: [{ name: 'photo.png', type: 'file' }] },
        { name: 'videos', type: 'folder', children: [{ name: 'tutorial.mp4', type: 'file' }] },
        { name: 'software', type: 'folder', children: [{ name: 'setup.exe', type: 'file' }] },
      ],
    },
    {
      name: 'music', type: 'folder', children: [
        { name: 'rock', type: 'folder', children: [{ name: 'song1.mp3', type: 'file' }] },
        { name: 'jazz', type: 'folder', children: [{ name: 'song2.mp3', type: 'file' }] },
        { name: 'electronic', type: 'folder', children: [{ name: 'song3.mp3', type: 'file' }] },
      ],
    },
  ],
};

// Python Debug Code (L2.3)
export const PYTHON_DEBUG_CODE = [
  { lineNum: 1, code: 'def binary_search(arr, target):', isBug: false, correctCode: '' },
  { lineNum: 2, code: '    left = 0', isBug: false, correctCode: '' },
  { lineNum: 3, code: '    right = len(arr) - 1', isBug: false, correctCode: '' },
  { lineNum: 4, code: '    while left <= right:', isBug: false, correctCode: '' },
  { lineNum: 5, code: '        mid = (left + right) // 2', isBug: false, correctCode: '' },
  { lineNum: 6, code: '        if arr[mid] == target:', isBug: false, correctCode: '' },
  { lineNum: 7, code: '            return mid', isBug: false, correctCode: '' },
  { lineNum: 8, code: '        elif arr[mid] < target:', isBug: false, correctCode: '' },
  { lineNum: 9, code: '            left = mid + 1', isBug: false, correctCode: '' },
  { lineNum: 10, code: '        else:', isBug: false, correctCode: '' },
  { lineNum: 11, code: '            right = mid - 1', isBug: false, correctCode: '' },
  { lineNum: 12, code: '    return -1', isBug: false, correctCode: '' },
  { lineNum: 13, code: '', isBug: false, correctCode: '' },
  { lineNum: 14, code: 'def sort_and_search(numbers, target):', isBug: false, correctCode: '' },
  { lineNum: 15, code: '    sorted_nums = numbers.sort()', isBug: true, correctCode: '    sorted_nums = sorted(numbers)', bugDesc: '.sort() returns None' },
  { lineNum: 16, code: '    index = binary_search(sorted_nums, target)', isBug: false, correctCode: '' },
  { lineNum: 17, code: '    if index != -1:', isBug: false, correctCode: '' },
  { lineNum: 18, code: '        return f"Found {target} at index {index}"', isBug: false, correctCode: '' },
  { lineNum: 19, code: '    else', isBug: true, correctCode: '    else:', bugDesc: 'Missing colon after else' },
  { lineNum: 20, code: '        return f"{target} not found"', isBug: false, correctCode: '' },
  { lineNum: 21, code: '', isBug: false, correctCode: '' },
  { lineNum: 22, code: 'data = [64, 34, 25, 12, 22, 11, 90]', isBug: false, correctCode: '' },
  { lineNum: 23, code: 'target = 25', isBug: false, correctCode: '' },
  { lineNum: 24, code: 'print(sort_and_search(data, target)', isBug: true, correctCode: 'print(sort_and_search(data, target))', bugDesc: 'Missing closing parenthesis' },
];

// ==================== HELPER FUNCTIONS ====================

export function generateBinaryTime(teamId: string): { hours: number; minutes: number; seconds: number } {
  let hash = 0;
  for (let i = 0; i < teamId.length; i++) {
    hash = ((hash << 5) - hash + teamId.charCodeAt(i)) | 0;
  }
  const hours = 5 + Math.abs(hash % 18); // 5-22
  const minutes = Math.abs((hash >> 4) % 60);
  const seconds = Math.abs((hash >> 8) % 60);
  return { hours, minutes, seconds };
}

export function generateConveyorNumbers(teamId: string): number[] {
  let hash = 0;
  for (let i = 0; i < teamId.length; i++) {
    hash = ((hash << 5) - hash + teamId.charCodeAt(i)) | 0;
  }
  const nums: number[] = [];
  const used = new Set<number>();
  while (nums.length < 6) {
    const n = 10 + Math.abs((hash >> nums.length) % 90); // 10-99
    if (!used.has(n)) {
      used.add(n);
      nums.push(n);
    }
    hash = (hash * 1103515245 + 12345) | 0;
  }
  return nums;
}

export function formatTime(totalSeconds: number): string {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getTotalScore(puzzles: Record<string, PuzzleState>): number {
  return Object.values(puzzles).reduce((sum, p) => sum + (p.completed ? p.score : 0), 0);
}

export function getTotalHintsUsed(puzzles: Record<string, PuzzleState>): number {
  return Object.values(puzzles).reduce((sum, p) => sum + p.hintsUsed, 0);
}

export function getCurrentPuzzleId(currentLevel: number, currentPuzzle: number): string {
  const lvl = LEVEL_CONFIG[currentLevel - 1];
  if (!lvl) return '';
  return lvl.puzzles[currentPuzzle] || '';
}

// ==================== LOCAL STORAGE ====================

export function getAllTeams(): TeamData[] {
  if (typeof window === 'undefined') return [];
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

export function saveAllTeams(teams: TeamData[]): void {
  if (typeof window === 'undefined') return;
  localStorage.setItem(STORAGE_KEY, JSON.stringify(teams));
}

export function updateTeamInStorage(teamData: TeamData): void {
  const teams = getAllTeams();
  const idx = teams.findIndex(t => t.teamId === teamData.teamId);
  if (idx >= 0) {
    teams[idx] = teamData;
  } else {
    teams.push(teamData);
  }
  saveAllTeams(teams);
}

export function deleteTeamFromStorage(teamId: string): void {
  const teams = getAllTeams().filter(t => t.teamId !== teamId);
  saveAllTeams(teams);
}

export function createInitialPuzzles(): Record<string, PuzzleState> {
  const puzzles: Record<string, PuzzleState> = {};
  for (const level of LEVEL_CONFIG) {
    for (const pid of level.puzzles) {
      puzzles[pid] = {
        completed: false,
        hintsUsed: 0,
        score: PUZZLE_CONFIGS[pid].baseScore,
      };
    }
  }
  return puzzles;
}

// ==================== ZUSTAND STORE ====================

interface GameStore {
  // Session state
  phase: GamePhase;
  teamId: string | null;
  teamName: string;
  startTime: number | null;

  // Progress
  currentLevel: number;
  currentPuzzle: number;
  levelCodes: string[];
  showLevelCode: number | null;
  showFinalVault: boolean;

  // Puzzles
  puzzles: Record<string, PuzzleState>;

  // Other teams (for marquee)
  allTeams: TeamData[];

  // Actions
  startGame: (name: string) => void;
  useHint: (puzzleId: string) => string | null;
  completePuzzle: (puzzleId: string, scoreOverride?: number) => void;
  advanceToNext: () => void;
  goToLevel: (level: number) => void;
  submitVault: (code: string) => boolean;
  handleTimeout: () => void;
  setPhase: (phase: GamePhase) => void;
  setShowLevelCode: (level: number | null) => void;
  setShowFinalVault: (show: boolean) => void;
  refreshTeams: () => void;
  deleteTeam: (teamId: string) => void;
  getCurrentTeamData: () => TeamData | null;
}

export const useGameStore = create<GameStore>((set, get) => ({
  phase: 'landing',
  teamId: null,
  teamName: '',
  startTime: null,
  currentLevel: 1,
  currentPuzzle: 0,
  levelCodes: ['', '', '', ''],
  showLevelCode: null,
  showFinalVault: false,
  puzzles: createInitialPuzzles(),
  allTeams: [],

  startGame: (name: string) => {
    const teamId = 'team_' + Date.now() + '_' + Math.random().toString(36).substring(2, 8);
    const puzzles = createInitialPuzzles();
    const teamData: TeamData = {
      teamId,
      teamName: name,
      startTime: Date.now(),
      endTime: null,
      status: 'in_progress',
      currentLevel: 1,
      currentPuzzle: 0,
      levelCodes: ['', '', '', ''],
      puzzles,
      puzzleData: {},
    };
    updateTeamInStorage(teamData);
    set({
      phase: 'playing',
      teamId,
      teamName: name,
      startTime: Date.now(),
      currentLevel: 1,
      currentPuzzle: 0,
      levelCodes: ['', '', '', ''],
      puzzles,
      showLevelCode: null,
      showFinalVault: false,
      allTeams: getAllTeams(),
    });
  },

  useHint: (puzzleId: string) => {
    const state = get();
    const puzzle = state.puzzles[puzzleId];
    if (!puzzle || puzzle.completed || puzzle.hintsUsed >= 3) return null;

    const hintIndex = puzzle.hintsUsed;
    const cost = HINT_COSTS[hintIndex];
    const newScore = Math.max(0, puzzle.score - cost);
    const newHintsUsed = puzzle.hintsUsed + 1;

    const newPuzzles = { ...state.puzzles };
    newPuzzles[puzzleId] = { ...puzzle, hintsUsed: newHintsUsed, score: newScore };

    set({ puzzles: newPuzzles });
    _syncToStorage();
    return `hint_${hintIndex}`; // Return hint index, component provides text
  },

  completePuzzle: (puzzleId: string, scoreOverride?: number) => {
    const state = get();
    if (state.puzzles[puzzleId]?.completed) return;

    const newPuzzles = { ...state.puzzles };
    const finalScore = scoreOverride !== undefined ? scoreOverride : state.puzzles[puzzleId].score;
    newPuzzles[puzzleId] = { ...state.puzzles[puzzleId], completed: true, score: finalScore };

    const levelIdx = state.currentLevel - 1;
    const levelPuzzles = LEVEL_CONFIG[levelIdx].puzzles;
    const allLevelComplete = levelPuzzles.every(pid => newPuzzles[pid].completed);

    let newLevelCodes = [...state.levelCodes];
    let newShowLevelCode = state.showLevelCode;
    let newShowFinalVault = state.showFinalVault;
    let newCurrentLevel = state.currentLevel;
    let newCurrentPuzzle = state.currentPuzzle;

    if (allLevelComplete && !state.levelCodes[levelIdx]) {
      newLevelCodes[levelIdx] = LEVEL_CONFIG[levelIdx].code;
      newShowLevelCode = state.currentLevel;

      if (levelIdx === LEVEL_CONFIG.length - 1) {
        // All levels complete, show final vault
        newShowFinalVault = true;
      }
    }

    // Auto-advance to next puzzle
    const currentIdxInLevel = levelPuzzles.indexOf(puzzleId);
    if (currentIdxInLevel >= 0 && currentIdxInLevel < levelPuzzles.length - 1) {
      newCurrentPuzzle = currentIdxInLevel + 1;
    }

    set({
      puzzles: newPuzzles,
      levelCodes: newLevelCodes,
      showLevelCode: newShowLevelCode,
      showFinalVault: newShowFinalVault,
      currentPuzzle: newCurrentPuzzle,
    });
    _syncToStorage();
  },

  advanceToNext: () => {
    const state = get();
    const nextLevel = state.currentLevel + 1;
    if (nextLevel <= LEVEL_CONFIG.length) {
      set({
        currentLevel: nextLevel,
        currentPuzzle: 0,
        showLevelCode: null,
      });
      _syncToStorage();
    }
  },

  goToLevel: (level: number) => {
    const state = get();
    const levelIdx = level - 1;
    if (levelIdx >= 0 && levelIdx < LEVEL_CONFIG.length) {
      const levelPuzzles = LEVEL_CONFIG[levelIdx].puzzles;
      const firstIncomplete = levelPuzzles.findIndex(pid => !state.puzzles[pid]?.completed);
      set({
        currentLevel: level,
        currentPuzzle: firstIncomplete >= 0 ? firstIncomplete : 0,
        showLevelCode: null,
        showFinalVault: false,
      });
    }
  },

  submitVault: (code: string) => {
    const state = get();
    const expected = 'Hackoverse:campusToCorporate';
    if (code === expected) {
      const teamData = state.getCurrentTeamData();
      set({
        phase: 'escaped',
        showFinalVault: false,
      });
      if (teamData) {
        teamData.status = 'escaped';
        teamData.endTime = Date.now();
        updateTeamInStorage(teamData);
      }
      return true;
    }
    return false;
  },

  handleTimeout: () => {
    const state = get();
    const teamData = state.getCurrentTeamData();
    set({ phase: 'timesup' });
    if (teamData) {
      teamData.status = 'timeout';
      teamData.endTime = Date.now();
      updateTeamInStorage(teamData);
    }
  },

  setPhase: (phase: GamePhase) => set({ phase }),
  setShowLevelCode: (level: number | null) => set({ showLevelCode: level }),
  setShowFinalVault: (show: boolean) => set({ showFinalVault: show }),

  refreshTeams: () => {
    set({ allTeams: getAllTeams() });
  },

  deleteTeam: (teamId: string) => {
    deleteTeamFromStorage(teamId);
    set({ allTeams: getAllTeams() });
  },

  getCurrentTeamData: () => {
    const state = get();
    if (!state.teamId) return null;
    const teams = getAllTeams();
    return teams.find(t => t.teamId === state.teamId) || null;
  },
}));

function _syncToStorage() {
  // Called after state mutations to sync to localStorage
  // This is a side effect that should be called within store actions
  setTimeout(() => {
    const state = useGameStore.getState();
    if (!state.teamId) return;
    const teams = getAllTeams();
    const idx = teams.findIndex(t => t.teamId === state.teamId);
    if (idx >= 0) {
      teams[idx] = {
        ...teams[idx],
        currentLevel: state.currentLevel,
        currentPuzzle: state.currentPuzzle,
        levelCodes: state.levelCodes,
        puzzles: state.puzzles,
        status: teams[idx].status, // preserve status
        startTime: teams[idx].startTime,
        endTime: teams[idx].endTime,
      };
      saveAllTeams(teams);
    }
  }, 0);
}