import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Chess } from 'chess.js';
import {
  Plus,
  Volume2,
  VolumeX,
  RotateCcw,
  Lightbulb,
  Eye,
  ArrowRight,
  FlipVertical2,
  Trash2,
  Edit3,
  Download,
  Upload,
  CheckCircle2,
  Flame,
  BookOpen,
  Sparkles,
  RefreshCw,
  Sun,
  Moon,
  Settings,
  Copy,
  Check,
  ExternalLink,
  ChevronDown,
  ChevronRight,
  Search,
  Star,
} from 'lucide-react';
import {
  DrillMode,
  OpeningLine,
  ParsedRepertoire,
  Repertoire,
  Side,
  SrsStore,
} from './types';
import { CUSTOM_REPERTOIRES, STARTER_REPERTOIRES } from './data/repertoires';
import { parsePgnToLines, normalizeFen } from './utils/pgnParser';
import {
  getLineStats,
  getRepertoireSummary,
  isUserColor,
  recordSrsReview,
  selectNextLine,
} from './utils/srs';
import { sound } from './utils/sound';
import { ChessBoard, HintArrow } from './components/ChessBoard';
import { ImportModal } from './components/ImportModal';
import {
  DEFAULT_KEYBINDS,
  formatKeyLabel,
  Keybinds,
  SettingsModal,
  ThemeMode,
} from './components/SettingsModal';

const STORAGE_REPS_KEY = 'opening-lab:repertoires:v2';
const STORAGE_SRS_KEY = 'opening-lab:srs:v1';
const STORAGE_DELETED_BUILTIN_KEY = 'opening-lab:deleted-builtins:v1';
const STORAGE_THEME_KEY = 'opening-lab:theme:v1';
const STORAGE_BOARD_SIZE_KEY = 'opening-lab:board-size:v1';
const STORAGE_KEYBINDS_KEY = 'opening-lab:keybinds:v1';
const STORAGE_SELECTED_LINES_KEY = 'opening-lab:selected-lines:v1';
const STORAGE_STARRED_LINES_KEY = 'opening-lab:starred-lines:v1';

type MoveOutcome = 'perfect' | 'hinted' | 'missed';

function loadInitialRepertoires(): Repertoire[] {
  const codeDefined = [...CUSTOM_REPERTOIRES, ...STARTER_REPERTOIRES];
  try {
    const raw = localStorage.getItem(STORAGE_REPS_KEY);
    const deletedRaw = localStorage.getItem(STORAGE_DELETED_BUILTIN_KEY);
    const deletedIds = new Set<string>(deletedRaw ? JSON.parse(deletedRaw) : []);
    // Strip any previously cached starter-* openings
    const saved: Repertoire[] = (raw ? JSON.parse(raw) : []).filter(
      (r: Repertoire) => !r.id.startsWith('starter-')
    );

    // Merge: keep user-saved repertoires (syncing group from code-defined) + any new code-defined ones
    const codeById = new Map(codeDefined.map((r) => [r.id, r]));
    const savedIds = new Set(saved.map((r) => r.id));
    const merged = saved.map((r) => {
      const codeMatch = codeById.get(r.id);
      return codeMatch && codeMatch.group && !r.group
        ? { ...r, group: codeMatch.group }
        : r;
    });
    for (const rep of codeDefined) {
      if (!savedIds.has(rep.id) && !deletedIds.has(rep.id)) {
        merged.push(rep);
      }
    }
    return merged;
  } catch {
    return codeDefined;
  }
}

function loadInitialSrs(): SrsStore {
  try {
    const raw = localStorage.getItem(STORAGE_SRS_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export default function App() {
  const [repertoires, setRepertoires] = useState<Repertoire[]>(loadInitialRepertoires);
  const [srsStore, setSrsStore] = useState<SrsStore>(loadInitialSrs);
  const [activeRepId, setActiveRepId] = useState<string>(() => {
    const init = loadInitialRepertoires();
    return init[0]?.id ?? '';
  });

  const [drillMode, setDrillMode] = useState<DrillMode>('smart');
  const [soundOn, setSoundOn] = useState(true);
  const [flipped, setFlipped] = useState(false);

  // User preferences: Theme, Board Size (1-100%), Keybinds
  const [theme, setTheme] = useState<ThemeMode>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      return saved === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });

  const [boardSize, setBoardSize] = useState<number>(() => {
    try {
      const saved = Number(localStorage.getItem(STORAGE_BOARD_SIZE_KEY));
      if (!Number.isNaN(saved) && saved >= 1 && saved <= 100) return saved;
    } catch {
      // ignore
    }
    return 85;
  });

  const [keybinds, setKeybinds] = useState<Keybinds>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEYBINDS_KEY);
      if (raw) return { ...DEFAULT_KEYBINDS, ...JSON.parse(raw) };
    } catch {
      // ignore
    }
    return DEFAULT_KEYBINDS;
  });

  // Per-repertoire selected line IDs (undefined = all lines selected)
  const [selectedLinesByRep, setSelectedLinesByRep] = useState<
    Record<string, string[]>
  >(() => {
    try {
      const raw = localStorage.getItem(STORAGE_SELECTED_LINES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  const [collapsedChapters, setCollapsedChapters] = useState<Record<string, boolean>>({});
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [lineSearch, setLineSearch] = useState('');
  const [showStarredOnly, setShowStarredOnly] = useState(false);

  // Starred line IDs (persisted in localStorage)
  const [starredLines, setStarredLines] = useState<Record<string, boolean>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_STARRED_LINES_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch {
      return {};
    }
  });

  // Drill session state
  const [currentLine, setCurrentLine] = useState<OpeningLine | null>(null);
  const [plyIndex, setPlyIndex] = useState(0); // number of moves played so far in currentLine
  const [hintLevel, setHintLevel] = useState<0 | 1 | 2>(0);
  const [hadMistakeOnCurrentMove, setHadMistakeOnCurrentMove] = useState(false);
  const [lineOutcomes, setLineOutcomes] = useState<Record<number, MoveOutcome>>({});
  const [feedback, setFeedback] = useState<{
    type: 'neutral' | 'correct' | 'wrong' | 'hint' | 'complete';
    text: string;
    note?: string;
  }>({ type: 'neutral', text: 'Select a repertoire to start practicing.' });
  const [wrongSquare, setWrongSquare] = useState<string | null>(null);
  const [correctSquare, setCorrectSquare] = useState<string | null>(null);
  const [streak, setStreak] = useState(0);

  // Modals & UI feedback
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [settingsModalOpen, setSettingsModalOpen] = useState(false);
  const [editingRep, setEditingRep] = useState<Repertoire | null>(null);
  const [copiedKind, setCopiedKind] = useState<'pgn' | 'fen' | null>(null);
  const backupInputRef = useRef<HTMLInputElement>(null);

  // Persist preferences
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem(STORAGE_THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_BOARD_SIZE_KEY, String(boardSize));
    } catch {
      // ignore
    }
  }, [boardSize]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYBINDS_KEY, JSON.stringify(keybinds));
    } catch {
      // ignore
    }
  }, [keybinds]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_SELECTED_LINES_KEY,
        JSON.stringify(selectedLinesByRep)
      );
    } catch {
      // ignore
    }
  }, [selectedLinesByRep]);

  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_STARRED_LINES_KEY,
        JSON.stringify(starredLines)
      );
    } catch {
      // ignore
    }
  }, [starredLines]);

  // Persist repertoires & SRS
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REPS_KEY, JSON.stringify(repertoires));
    } catch {
      // ignore quota errors
    }
  }, [repertoires]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_SRS_KEY, JSON.stringify(srsStore));
    } catch {
      // ignore quota errors
    }
  }, [srsStore]);

  useEffect(() => {
    sound.enabled = soundOn;
  }, [soundOn]);

  // Parse all repertoires
  const parsedRepertoires: ParsedRepertoire[] = useMemo(() => {
    return repertoires.map((rep) => {
      const { lines, warnings } = parsePgnToLines(rep.pgn, rep.id);
      return { ...rep, lines, parseWarnings: warnings };
    });
  }, [repertoires]);

  // Group sidebar items: grouped repertoires appear as a parent with sub-repertoires underneath
  const sidebarItems = useMemo(() => {
    const items: (
      | { kind: 'single'; rep: ParsedRepertoire }
      | { kind: 'group'; groupName: string; id: string; side: Side; children: ParsedRepertoire[] }
    )[] = [];
    const groupMap = new Map<
      string,
      { kind: 'group'; groupName: string; id: string; side: Side; children: ParsedRepertoire[] }
    >();

    for (const rep of parsedRepertoires) {
      if (rep.group) {
        let grp = groupMap.get(rep.group);
        if (!grp) {
          grp = {
            kind: 'group',
            groupName: rep.group,
            id: `group::${rep.group}`,
            side: rep.side,
            children: [],
          };
          groupMap.set(rep.group, grp);
          items.push(grp);
        }
        grp.children.push(rep);
      } else {
        items.push({ kind: 'single', rep });
      }
    }
    return items;
  }, [parsedRepertoires]);

  const activeRep: ParsedRepertoire | null = useMemo(() => {
    if (activeRepId.startsWith('group::')) {
      const groupName = activeRepId.slice('group::'.length);
      const children = parsedRepertoires.filter((r) => r.group === groupName);
      if (children.length > 0) {
        return {
          id: activeRepId,
          name: groupName,
          side: children[0].side,
          group: groupName,
          description: `Combined repertoire (${children.length} sub-repertoires).`,
          pgn: children.map((c) => c.pgn).join('\n\n'),
          createdAt: children[0].createdAt,
          lines: children.flatMap((c) =>
            c.lines.map((l) => ({
              ...l,
              sourceRepId: c.id,
              chapterName: `${c.name} — ${l.chapterName || 'Lines'}`,
            }))
          ),
          parseWarnings: children.flatMap((c) => c.parseWarnings),
        };
      }
    }
    return parsedRepertoires.find((r) => r.id === activeRepId) ?? parsedRepertoires[0] ?? null;
  }, [parsedRepertoires, activeRepId]);

  const isActiveGroup = activeRepId.startsWith('group::');

  // Active drill pool (filtered by user's selected lines in the Variations panel)
  const selectedLineIdSet = useMemo(() => {
    if (!activeRep) return new Set<string>();
    const saved = selectedLinesByRep[activeRep.id];
    if (!saved) {
      return new Set(activeRep.lines.map((l) => l.id));
    }
    const validIds = new Set(activeRep.lines.map((l) => l.id));
    return new Set(saved.filter((id) => validIds.has(id)));
  }, [activeRep, selectedLinesByRep]);

  const activePool = useMemo(() => {
    if (!activeRep) return [];
    return activeRep.lines.filter((l) => selectedLineIdSet.has(l.id));
  }, [activeRep, selectedLineIdSet]);

  const starredCountInRep = useMemo(() => {
    if (!activeRep) return 0;
    return activeRep.lines.filter((l) => Boolean(starredLines[l.id])).length;
  }, [activeRep, starredLines]);

  const groupedChapters = useMemo(() => {
    if (!activeRep) return [];
    const q = lineSearch.trim().toLowerCase();
    const groups: { chapter: string; lines: OpeningLine[] }[] = [];
    const map = new Map<string, OpeningLine[]>();

    for (const line of activeRep.lines) {
      if (showStarredOnly && !starredLines[line.id]) continue;
      if (q && !line.name.toLowerCase().includes(q)) continue;
      const chapter = line.chapterName || 'Lines';
      let arr = map.get(chapter);
      if (!arr) {
        arr = [];
        map.set(chapter, arr);
        groups.push({ chapter, lines: arr });
      }
      arr.push(line);
    }
    return groups;
  }, [activeRep, lineSearch, showStarredOnly, starredLines]);

  // Start a specific line
  const startLine = useCallback(
    (line: OpeningLine | null, repSide?: Side) => {
      setCurrentLine(line);
      setPlyIndex(0);
      setHintLevel(0);
      setHadMistakeOnCurrentMove(false);
      setLineOutcomes({});
      setWrongSquare(null);
      setCorrectSquare(null);
      if (!line) {
        setFeedback({ type: 'neutral', text: 'No lines in this repertoire yet.' });
        return;
      }
      const firstMove = line.moves[0];
      if (firstMove && repSide && isUserColor(firstMove.color, repSide)) {
        setFeedback({
          type: 'neutral',
          text: `Your move as ${repSide === 'white' ? 'White' : 'Black'}.`,
        });
      } else {
        setFeedback({ type: 'neutral', text: 'Opponent is moving...' });
      }
    },
    []
  );

  // Load a line whenever active repertoire changes
  useEffect(() => {
    setFlipped(false);
    setLineSearch('');
    if (!activeRep || activeRep.lines.length === 0) {
      startLine(null);
      return;
    }
    const pool = activePool.length > 0 ? activePool : activeRep.lines;
    const next = selectNextLine(
      pool,
      activeRep.id,
      activeRep.side,
      srsStore,
      drillMode
    );
    startLine(next, activeRep.side);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeRep?.id]);

  const isLineComplete = Boolean(currentLine && plyIndex >= currentLine.moves.length);
  const expectedMove =
    currentLine && plyIndex < currentLine.moves.length
      ? currentLine.moves[plyIndex]
      : null;

  const isUsersTurn = Boolean(
    activeRep && expectedMove && isUserColor(expectedMove.color, activeRep.side)
  );

  // Current FEN on board
  const currentFen = useMemo(() => {
    if (!currentLine) return new Chess().fen();
    if (plyIndex === 0) return currentLine.startFen;
    return currentLine.moves[plyIndex - 1]?.fenAfter ?? currentLine.startFen;
  }, [currentLine, plyIndex]);

  const lastMove = useMemo(() => {
    if (!currentLine || plyIndex === 0) return null;
    const m = currentLine.moves[plyIndex - 1];
    return m ? { from: m.from, to: m.to } : null;
  }, [currentLine, plyIndex]);

  // Auto-play opponent's moves with a natural delay
  useEffect(() => {
    if (!activeRep || !currentLine || isLineComplete || !expectedMove) return;
    if (isUserColor(expectedMove.color, activeRep.side)) return;

    const timer = window.setTimeout(() => {
      if (expectedMove.san.includes('x')) {
        sound.capture();
      } else {
        sound.move();
      }

      const nextPly = plyIndex + 1;
      setPlyIndex(nextPly);
      setHintLevel(0);
      setHadMistakeOnCurrentMove(false);

      if (nextPly >= currentLine.moves.length) {
        sound.complete();
        setFeedback({
          type: 'complete',
          text: 'Line complete! Ready for the next variation.',
          note: expectedMove.comment,
        });
      } else {
        setFeedback({
          type: 'neutral',
          text: `Opponent played ${expectedMove.san}. Your turn!`,
          note: expectedMove.comment,
        });
      }
    }, 360);

    return () => window.clearTimeout(timer);
  }, [activeRep, currentLine, plyIndex, expectedMove, isLineComplete]);

  // Handle user's move on the board
  const handleUserMove = useCallback(
    (from: string, to: string, promotion?: string) => {
      if (!activeRep || !currentLine || !expectedMove || !isUsersTurn) return;

      const uciAttempt = `${from}${to}${promotion ?? ''}`;
      const expectedUci = expectedMove.uci;

      if (uciAttempt === expectedUci) {
        // Correct move!
        if (expectedMove.san.includes('x')) {
          sound.capture();
        } else {
          sound.move();
        }

        const quality: 1 | 3 | 5 = hadMistakeOnCurrentMove
          ? 1
          : hintLevel > 0
          ? 3
          : 5;
        const outcome: MoveOutcome = hadMistakeOnCurrentMove
          ? 'missed'
          : hintLevel > 0
          ? 'hinted'
          : 'perfect';

        setSrsStore((prev) =>
          recordSrsReview(
            prev,
            currentLine.sourceRepId ?? activeRep.id,
            currentLine.id,
            expectedMove.fenBefore,
            expectedMove.san,
            quality
          )
        );
        setLineOutcomes((prev) => ({ ...prev, [plyIndex]: outcome }));
        if (quality === 5) {
          setStreak((s) => s + 1);
        }

        setCorrectSquare(to);
        window.setTimeout(() => setCorrectSquare(null), 450);

        const nextPly = plyIndex + 1;
        setPlyIndex(nextPly);
        setHintLevel(0);
        setHadMistakeOnCurrentMove(false);

        if (nextPly >= currentLine.moves.length) {
          sound.complete();
          setFeedback({
            type: 'complete',
            text: `Line complete! Played ${expectedMove.san}.`,
            note: expectedMove.comment,
          });
        } else {
          setFeedback({
            type: 'correct',
            text: `Correct! ${expectedMove.san}`,
            note: expectedMove.comment,
          });
        }
        return;
      }

      // Check if user played a valid move belonging to ANOTHER variation in the same repertoire
      const normFen = normalizeFen(expectedMove.fenBefore);
      const altLine = activeRep.lines.find((l) =>
        l.moves.some(
          (m) => normalizeFen(m.fenBefore) === normFen && m.uci === uciAttempt
        )
      );

      // Wrong move for this line
      sound.wrong();
      setWrongSquare(to);
      window.setTimeout(() => setWrongSquare(null), 500);
      setStreak(0);

      if (!hadMistakeOnCurrentMove) {
        setHadMistakeOnCurrentMove(true);
        setSrsStore((prev) =>
          recordSrsReview(
            prev,
            currentLine.sourceRepId ?? activeRep.id,
            currentLine.id,
            expectedMove.fenBefore,
            expectedMove.san,
            1
          )
        );
      }

      // Compute SAN of attempted move for clear message
      let attemptedSan = uciAttempt;
      try {
        const tmp = new Chess(currentFen);
        const res = tmp.move({ from, to, promotion });
        if (res) attemptedSan = res.san;
      } catch {
        // ignore
      }

      if (altLine) {
        setFeedback({
          type: 'wrong',
          text: `${attemptedSan} is in another variation — try the move for this line (or press H for a hint).`,
        });
      } else {
        setFeedback({
          type: 'wrong',
          text: `${attemptedSan} is not in your repertoire. Try again or press H for a hint.`,
        });
      }
    },
    [
      activeRep,
      currentLine,
      expectedMove,
      isUsersTurn,
      hadMistakeOnCurrentMove,
      hintLevel,
      plyIndex,
      currentFen,
    ]
  );

  const handleHint = useCallback(() => {
    if (!isUsersTurn || !expectedMove) return;
    const nextLevel = hintLevel === 0 ? 1 : 2;
    setHintLevel(nextLevel);
    setFeedback({
      type: 'hint',
      text:
        nextLevel === 1
          ? `Hint: move the piece on ${expectedMove.from.toUpperCase()}.`
          : `Hint: play ${expectedMove.san} (${expectedMove.from.toUpperCase()} → ${expectedMove.to.toUpperCase()}).`,
    });
  }, [isUsersTurn, expectedMove, hintLevel]);

  const handleRevealMove = useCallback(() => {
    if (!activeRep || !currentLine || !expectedMove || !isUsersTurn) return;
    // Mark as missed and advance
    setStreak(0);
    setSrsStore((prev) =>
      recordSrsReview(
        prev,
        currentLine.sourceRepId ?? activeRep.id,
        currentLine.id,
        expectedMove.fenBefore,
        expectedMove.san,
        1
      )
    );
    setLineOutcomes((prev) => ({ ...prev, [plyIndex]: 'missed' }));
    sound.move();

    const nextPly = plyIndex + 1;
    setPlyIndex(nextPly);
    setHintLevel(0);
    setHadMistakeOnCurrentMove(false);

    if (nextPly >= currentLine.moves.length) {
      setFeedback({
        type: 'complete',
        text: `Shown move: ${expectedMove.san}. Line complete — we'll review this soon!`,
        note: expectedMove.comment,
      });
    } else {
      setFeedback({
        type: 'hint',
        text: `The repertoire move was ${expectedMove.san}.`,
        note: expectedMove.comment,
      });
    }
  }, [activeRep, currentLine, expectedMove, isUsersTurn, plyIndex]);

  const handleNextLine = useCallback(() => {
    if (!activeRep || activeRep.lines.length === 0) return;
    const pool = activePool.length > 0 ? activePool : activeRep.lines;
    const next = selectNextLine(
      pool,
      activeRep.id,
      activeRep.side,
      srsStore,
      drillMode === 'single' ? 'smart' : drillMode,
      pool.length > 1 ? currentLine?.id : undefined
    );
    startLine(next, activeRep.side);
  }, [activeRep, activePool, srsStore, drillMode, currentLine?.id, startLine]);

  // Selection helpers for choosing specific lines or chapters
  const setRepSelection = useCallback(
    (repId: string, ids: string[]) => {
      setSelectedLinesByRep((prev) => ({ ...prev, [repId]: ids }));
    },
    []
  );

  const toggleLineSelection = useCallback(
    (lineId: string) => {
      if (!activeRep) return;
      const next = new Set(selectedLineIdSet);
      if (next.has(lineId)) {
        next.delete(lineId);
      } else {
        next.add(lineId);
      }
      setRepSelection(activeRep.id, Array.from(next));
    },
    [activeRep, selectedLineIdSet, setRepSelection]
  );

  const selectOnlyLine = useCallback(
    (line: OpeningLine) => {
      if (!activeRep) return;
      setRepSelection(activeRep.id, [line.id]);
      startLine(line, activeRep.side);
    },
    [activeRep, setRepSelection, startLine]
  );

  const toggleChapterSelection = useCallback(
    (chapterLines: OpeningLine[]) => {
      if (!activeRep) return;
      const allSelected = chapterLines.every((l) => selectedLineIdSet.has(l.id));
      const next = new Set(selectedLineIdSet);
      for (const l of chapterLines) {
        if (allSelected) next.delete(l.id);
        else next.add(l.id);
      }
      setRepSelection(activeRep.id, Array.from(next));
    },
    [activeRep, selectedLineIdSet, setRepSelection]
  );

  const toggleStarLine = useCallback((lineId: string) => {
    setStarredLines((prev) => {
      const next = { ...prev };
      if (next[lineId]) {
        delete next[lineId];
      } else {
        next[lineId] = true;
      }
      return next;
    });
  }, []);

  const selectStarredLines = useCallback(() => {
    if (!activeRep) return;
    const starred = activeRep.lines.filter((l) => Boolean(starredLines[l.id]));
    if (starred.length === 0) return;
    setRepSelection(
      activeRep.id,
      starred.map((l) => l.id)
    );
    const next = selectNextLine(
      starred,
      activeRep.id,
      activeRep.side,
      srsStore,
      drillMode === 'single' ? 'smart' : drillMode
    );
    startLine(next, activeRep.side);
  }, [activeRep, starredLines, setRepSelection, srsStore, drillMode, startLine]);

  const selectOnlyChapter = useCallback(
    (chapterLines: OpeningLine[]) => {
      if (!activeRep || chapterLines.length === 0) return;
      const ids = chapterLines.map((l) => l.id);
      setRepSelection(activeRep.id, ids);
      const next = selectNextLine(
        chapterLines,
        activeRep.id,
        activeRep.side,
        srsStore,
        drillMode === 'single' ? 'smart' : drillMode
      );
      startLine(next, activeRep.side);
    },
    [activeRep, setRepSelection, srsStore, drillMode, startLine]
  );

  // Keyboard shortcuts (customizable)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        importModalOpen ||
        settingsModalOpen ||
        e.target instanceof HTMLInputElement ||
        e.target instanceof HTMLTextAreaElement
      ) {
        return;
      }

      const pressed = e.key.length === 1 ? e.key.toLowerCase() : e.key;

      if (pressed === keybinds.hint) {
        e.preventDefault();
        handleHint();
      } else if (pressed === keybinds.showMove) {
        e.preventDefault();
        handleRevealMove();
      } else if (pressed === keybinds.restart) {
        e.preventDefault();
        if (currentLine && activeRep) startLine(currentLine, activeRep.side);
      } else if (pressed === keybinds.flipBoard) {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (pressed === keybinds.toggleSound) {
        e.preventDefault();
        setSoundOn((s) => !s);
      } else if (
        (pressed === keybinds.nextLine || (keybinds.nextLine === 'Enter' && pressed === ' ')) &&
        isLineComplete
      ) {
        e.preventDefault();
        handleNextLine();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    importModalOpen,
    settingsModalOpen,
    keybinds,
    handleHint,
    handleRevealMove,
    currentLine,
    activeRep,
    startLine,
    isLineComplete,
    handleNextLine,
  ]);

  // CRUD for repertoires
  const handleSaveRepertoire = (data: {
    id?: string;
    name: string;
    side: Side;
    description: string;
    pgn: string;
  }) => {
    if (data.id) {
      setRepertoires((prev) =>
        prev.map((r) =>
          r.id === data.id
            ? {
                ...r,
                name: data.name,
                side: data.side,
                description: data.description,
                pgn: data.pgn,
              }
            : r
        )
      );
      setActiveRepId(data.id);
    } else {
      const newRep: Repertoire = {
        id: `rep-${Date.now()}`,
        name: data.name,
        side: data.side,
        description: data.description,
        pgn: data.pgn,
        createdAt: Date.now(),
      };
      setRepertoires((prev) => [newRep, ...prev]);
      setActiveRepId(newRep.id);
    }
    setImportModalOpen(false);
    setEditingRep(null);
  };

  const handleDeleteRepertoire = (rep: Repertoire) => {
    if (!window.confirm(`Delete "${rep.name}"? This cannot be undone.`)) return;
    if (rep.builtIn) {
      try {
        const raw = localStorage.getItem(STORAGE_DELETED_BUILTIN_KEY);
        const list: string[] = raw ? JSON.parse(raw) : [];
        if (!list.includes(rep.id)) {
          localStorage.setItem(
            STORAGE_DELETED_BUILTIN_KEY,
            JSON.stringify([...list, rep.id])
          );
        }
      } catch {
        // ignore
      }
    }
    const nextList = repertoires.filter((r) => r.id !== rep.id);
    setRepertoires(nextList);
    if (activeRepId === rep.id) {
      setActiveRepId(nextList[0]?.id ?? '');
    }
  };

  const handleResetProgress = () => {
    if (!activeRep) return;
    if (
      !window.confirm(
        `Reset all spaced-repetition progress for "${activeRep.name}"?`
      )
    ) {
      return;
    }
    setSrsStore((prev) => {
      const next: SrsStore = {};
      for (const [k, v] of Object.entries(prev)) {
        if (v.repertoireId !== activeRep.id) {
          next[k] = v;
        }
      }
      return next;
    });
    setStreak(0);
  };

  // Export & Import JSON backup
  const handleExportBackup = () => {
    const payload = {
      version: 1,
      exportedAt: new Date().toISOString(),
      repertoires,
      srsStore,
      starredLines,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `opening-lab-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportBackup = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result));
        if (Array.isArray(data.repertoires)) {
          setRepertoires(data.repertoires);
          if (data.repertoires[0]?.id) setActiveRepId(data.repertoires[0].id);
        }
        if (data.srsStore && typeof data.srsStore === 'object') {
          setSrsStore(data.srsStore);
        }
        if (data.starredLines && typeof data.starredLines === 'object') {
          setStarredLines(data.starredLines);
        }
      } catch {
        alert('Could not read backup file. Make sure it is a valid JSON export.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const activeSummary = useMemo(() => {
    if (!activeRep) return null;
    return getRepertoireSummary(
      activeRep.lines,
      activeRep.id,
      activeRep.side,
      srsStore
    );
  }, [activeRep, srsStore]);

  const boardOrientation: Side = useMemo(() => {
    const base = activeRep?.side ?? 'white';
    if (!flipped) return base;
    return base === 'white' ? 'black' : 'white';
  }, [activeRep?.side, flipped]);

  const hintSquare = hintLevel >= 1 && expectedMove ? expectedMove.from : null;
  const hintArrow: HintArrow | null =
    hintLevel === 2 && expectedMove
      ? { from: expectedMove.from, to: expectedMove.to }
      : null;

  // Clean PGN of the current line (up to current ply if in-progress, or full line if at start/complete)
  const currentLinePgn = useMemo(() => {
    if (!currentLine) return '';
    const slice =
      plyIndex > 0 && plyIndex < currentLine.moves.length
        ? currentLine.moves.slice(0, plyIndex)
        : currentLine.moves;
    const parts: string[] = [];
    for (let i = 0; i < slice.length; i++) {
      const m = slice[i];
      const num = Math.ceil(m.ply / 2);
      if (m.color === 'w') {
        parts.push(`${num}. ${m.san}`);
      } else if (i === 0) {
        parts.push(`${num}... ${m.san}`);
      } else {
        parts.push(m.san);
      }
    }
    return parts.join(' ');
  }, [currentLine, plyIndex]);

  const handleCopyText = async (text: string, kind: 'pgn' | 'fen') => {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback for non-HTTPS contexts
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
    }
    setCopiedKind(kind);
    window.setTimeout(() => setCopiedKind(null), 1600);
  };

  // Group played moves into full-move pairs for clean notation display
  const moveRows = useMemo(() => {
    if (!currentLine) return [];
    const rows: {
      moveNumber: number;
      white?: { san: string; idx: number; played: boolean; outcome?: MoveOutcome };
      black?: { san: string; idx: number; played: boolean; outcome?: MoveOutcome };
    }[] = [];

    currentLine.moves.forEach((m, idx) => {
      const moveNumber = Math.ceil(m.ply / 2);
      const played = idx < plyIndex;
      const entry = { san: m.san, idx, played, outcome: lineOutcomes[idx] };
      let row = rows[rows.length - 1];
      if (!row || row.moveNumber !== moveNumber) {
        row = { moveNumber };
        rows.push(row);
      }
      if (m.color === 'w') {
        row.white = entry;
      } else {
        row.black = entry;
      }
    });
    return rows;
  }, [currentLine, plyIndex, lineOutcomes]);

  return (
    <div className="app-shell">
      {/* LEFT SIDEBAR: Repertoires */}
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">♞</div>
          <div>
            <h1>Opening Lab</h1>
            <span className="brand-sub">Spaced Repetition Trainer</span>
          </div>
        </div>

        <button
          className="btn btn-primary btn-full"
          onClick={() => {
            setEditingRep(null);
            setImportModalOpen(true);
          }}
        >
          <Plus size={16} /> Import PGN Repertoire
        </button>

        <div className="sidebar-section-label">Your Repertoires</div>

        <div className="repertoire-list">
          {sidebarItems.length === 0 ? (
            <div className="empty-sidebar">
              No repertoires yet. Click <strong>Import PGN</strong> above to add one!
            </div>
          ) : (
            sidebarItems.map((item) => {
              if (item.kind === 'group') {
                const isGroupActive = activeRep?.id === item.id;
                const isCollapsed = Boolean(collapsedGroups[item.groupName]);
                const allLines = item.children.flatMap((c) => c.lines);
                const groupSummary = getRepertoireSummary(
                  allLines,
                  item.id,
                  item.side,
                  srsStore
                );
                // Aggregate mastery & due from child sub-repertoires so stats match individual progress
                const childSummaries = item.children.map((c) =>
                  getRepertoireSummary(c.lines, c.id, c.side, srsStore)
                );
                const totalPos = childSummaries.reduce((a, s) => a + s.totalPositions, 0);
                const totalDue = childSummaries.reduce((a, s) => a + s.duePositions, 0);
                const weightedMastery =
                  totalPos > 0
                    ? Math.round(
                        childSummaries.reduce(
                          (a, s) => a + s.masteryPct * s.totalPositions,
                          0
                        ) / totalPos
                      )
                    : groupSummary.masteryPct;

                return (
                  <div key={item.id} className="rep-group">
                    <div
                      className={`rep-card rep-group-card ${isGroupActive ? 'active' : ''}`}
                      onClick={() => setActiveRepId(item.id)}
                    >
                      <div className="rep-card-top">
                        <button
                          type="button"
                          className="group-chevron-btn"
                          onClick={(e) => {
                            e.stopPropagation();
                            setCollapsedGroups((prev) => ({
                              ...prev,
                              [item.groupName]: !prev[item.groupName],
                            }));
                          }}
                          aria-label="Toggle sub-repertoires"
                        >
                          {isCollapsed ? (
                            <ChevronRight size={14} />
                          ) : (
                            <ChevronDown size={14} />
                          )}
                        </button>
                        <span
                          className={`side-dot side-${item.side}`}
                          title={`Play as ${item.side}`}
                        />
                        <span className="rep-name">{item.groupName}</span>
                        {totalDue > 0 && (
                          <span className="due-pill" title="Positions due for review">
                            {totalDue} due
                          </span>
                        )}
                      </div>
                      <div className="rep-meta">
                        <span>
                          {item.children.length} sub-repertoires · {allLines.length} lines
                        </span>
                        <span>{weightedMastery}%</span>
                      </div>
                      <div className="progress-track">
                        <div
                          className="progress-fill"
                          style={{ width: `${weightedMastery}%` }}
                        />
                      </div>
                    </div>

                    {!isCollapsed && (
                      <div className="sub-rep-list">
                        {item.children.map((rep) => {
                          const summary = getRepertoireSummary(
                            rep.lines,
                            rep.id,
                            rep.side,
                            srsStore
                          );
                          const isActive = activeRep?.id === rep.id;
                          return (
                            <div
                              key={rep.id}
                              className={`rep-card sub-rep-card ${isActive ? 'active' : ''}`}
                              onClick={() => setActiveRepId(rep.id)}
                            >
                              <div className="rep-card-top">
                                <span className="rep-name">{rep.name}</span>
                                {summary.duePositions > 0 && (
                                  <span className="due-pill" title="Positions due for review">
                                    {summary.duePositions}
                                  </span>
                                )}
                              </div>
                              <div className="rep-meta">
                                <span>
                                  {rep.lines.length}{' '}
                                  {rep.lines.length === 1 ? 'line' : 'lines'}
                                </span>
                                <span>{summary.masteryPct}% mastered</span>
                              </div>
                              <div className="progress-track">
                                <div
                                  className="progress-fill"
                                  style={{ width: `${summary.masteryPct}%` }}
                                />
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              }

              const rep = item.rep;
              const summary = getRepertoireSummary(
                rep.lines,
                rep.id,
                rep.side,
                srsStore
              );
              const isActive = activeRep?.id === rep.id;
              return (
                <div
                  key={rep.id}
                  className={`rep-card ${isActive ? 'active' : ''}`}
                  onClick={() => setActiveRepId(rep.id)}
                >
                  <div className="rep-card-top">
                    <span className={`side-dot side-${rep.side}`} title={`Play as ${rep.side}`} />
                    <span className="rep-name">{rep.name}</span>
                    {summary.duePositions > 0 && (
                      <span className="due-pill" title="Positions due for review">
                        {summary.duePositions} due
                      </span>
                    )}
                  </div>
                  <div className="rep-meta">
                    <span>
                      {rep.lines.length} {rep.lines.length === 1 ? 'line' : 'lines'}
                    </span>
                    <span>{summary.masteryPct}% mastered</span>
                  </div>
                  <div className="progress-track">
                    <div
                      className="progress-fill"
                      style={{ width: `${summary.masteryPct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="sidebar-footer">
          <button
            className="btn btn-ghost btn-sm"
            onClick={handleExportBackup}
            title="Export repertoires and SRS progress"
          >
            <Download size={14} /> Backup
          </button>
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => backupInputRef.current?.click()}
            title="Restore from JSON backup"
          >
            <Upload size={14} /> Restore
          </button>
          <input
            ref={backupInputRef}
            type="file"
            accept=".json"
            style={{ display: 'none' }}
            onChange={handleImportBackup}
          />
        </div>
      </aside>

      {/* MAIN CENTER: Board & Controls */}
      <main className="main-stage">
        {activeRep ? (
          <>
            <header className="stage-header">
              <div className="stage-title-group">
                <div className="stage-title-row">
                  <h2>{activeRep.name}</h2>
                  <span className={`side-badge side-badge-${activeRep.side}`}>
                    {activeRep.side === 'white' ? 'White' : 'Black'}
                  </span>
                </div>
                {currentLine && (
                  <p className="current-line-label">
                    <button
                      type="button"
                      className={`star-btn ${starredLines[currentLine.id] ? 'starred' : ''}`}
                      onClick={() => toggleStarLine(currentLine.id)}
                      title={
                        starredLines[currentLine.id]
                          ? 'Unstar current line'
                          : 'Star current line as important'
                      }
                      aria-label="Star current line"
                    >
                      <Star
                        size={14}
                        fill={starredLines[currentLine.id] ? 'currentColor' : 'none'}
                      />
                    </button>
                    <BookOpen size={13} /> {currentLine.name}
                    {activePool.length > 0 &&
                      activePool.length < activeRep.lines.length && (
                        <span className="filter-pill">
                          {activePool.length === 1
                            ? 'Focused: 1 line'
                            : `Focused: ${activePool.length} of ${activeRep.lines.length} lines`}
                        </span>
                      )}
                  </p>
                )}
              </div>

              <div className="stage-toolbar">
                <div className="segmented segmented-sm" title="Drill selection mode">
                  <button
                    className={drillMode === 'smart' ? 'active' : ''}
                    onClick={() => setDrillMode('smart')}
                  >
                    Smart SRS
                  </button>
                  <button
                    className={drillMode === 'unseen' ? 'active' : ''}
                    onClick={() => setDrillMode('unseen')}
                  >
                    New First
                  </button>
                  <button
                    className={drillMode === 'all' ? 'active' : ''}
                    onClick={() => setDrillMode('all')}
                  >
                    Random
                  </button>
                </div>

                <button
                  className="icon-btn"
                  onClick={() => setFlipped((f) => !f)}
                  title={`Flip board (${formatKeyLabel(keybinds.flipBoard)})`}
                >
                  <FlipVertical2 size={17} />
                </button>
                <button
                  className="icon-btn"
                  onClick={() => setSoundOn((s) => !s)}
                  title={`${soundOn ? 'Mute' : 'Enable'} sounds (${formatKeyLabel(keybinds.toggleSound)})`}
                >
                  {soundOn ? <Volume2 size={17} /> : <VolumeX size={17} />}
                </button>
                <button
                  className="icon-btn"
                  onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  title={theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                >
                  {theme === 'dark' ? <Sun size={17} /> : <Moon size={17} />}
                </button>
                <button
                  className="icon-btn"
                  onClick={() => setSettingsModalOpen(true)}
                  title="Settings (Board size, Theme, Keybinds)"
                >
                  <Settings size={17} />
                </button>
                {!isActiveGroup && (
                  <>
                    <button
                      className="icon-btn"
                      onClick={() => {
                        setEditingRep(activeRep);
                        setImportModalOpen(true);
                      }}
                      title="Edit repertoire PGN"
                    >
                      <Edit3 size={17} />
                    </button>
                    <button
                      className="icon-btn icon-btn-danger"
                      onClick={() => handleDeleteRepertoire(activeRep)}
                      title="Delete repertoire"
                    >
                      <Trash2 size={17} />
                    </button>
                  </>
                )}
              </div>
            </header>

            <div className="board-column">
              <div
                className="board-scaler"
                style={{ width: `${boardSize}%` }}
              >
                <ChessBoard
                  fen={currentFen}
                  orientation={boardOrientation}
                  interactive={isUsersTurn && !isLineComplete}
                  lastMove={lastMove}
                  hintSquare={hintSquare}
                  hintArrow={hintArrow}
                  wrongSquare={wrongSquare}
                  correctSquare={correctSquare}
                  onMove={handleUserMove}
                />
              </div>

              {/* Feedback Banner */}
              <div className={`feedback-bar feedback-${feedback.type}`}>
                <div className="feedback-main">
                  {feedback.type === 'complete' && <CheckCircle2 size={18} />}
                  <span>{feedback.text}</span>
                </div>
                {feedback.note && (
                  <div className="feedback-note">💡 {feedback.note}</div>
                )}
              </div>

              {/* Action Controls */}
              <div className="action-bar">
                <button
                  className="btn btn-secondary"
                  onClick={handleHint}
                  disabled={!isUsersTurn || isLineComplete}
                  title={`Shortcut: ${formatKeyLabel(keybinds.hint)}`}
                >
                  <Lightbulb size={16} />
                  {hintLevel === 0 ? 'Hint' : 'Show Arrow'}
                  <kbd>{formatKeyLabel(keybinds.hint)}</kbd>
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={handleRevealMove}
                  disabled={!isUsersTurn || isLineComplete}
                  title={`Shortcut: ${formatKeyLabel(keybinds.showMove)}`}
                >
                  <Eye size={16} /> Show Move <kbd>{formatKeyLabel(keybinds.showMove)}</kbd>
                </button>
                <button
                  className="btn btn-secondary"
                  onClick={() =>
                    currentLine && startLine(currentLine, activeRep.side)
                  }
                  disabled={!currentLine}
                  title={`Shortcut: ${formatKeyLabel(keybinds.restart)}`}
                >
                  <RotateCcw size={16} /> Restart <kbd>{formatKeyLabel(keybinds.restart)}</kbd>
                </button>
                <button
                  className={`btn ${
                    isLineComplete ? 'btn-primary pulse-btn' : 'btn-secondary'
                  }`}
                  onClick={handleNextLine}
                  disabled={activeRep.lines.length === 0}
                  title={`Shortcut: ${formatKeyLabel(keybinds.nextLine)} (when complete)`}
                >
                  Next Line <ArrowRight size={16} />
                  {isLineComplete && <kbd>{formatKeyLabel(keybinds.nextLine)}</kbd>}
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="empty-stage">
            <Sparkles size={40} />
            <h2>Ready to train your openings?</h2>
            <p className="muted">
              Import a PGN from Lichess or Chess.com, or paste your lines to get started.
            </p>
            <button
              className="btn btn-primary"
              onClick={() => setImportModalOpen(true)}
            >
              <Plus size={16} /> Import PGN Repertoire
            </button>
          </div>
        )}
      </main>

      {/* RIGHT PANEL: Stats, Move List & Variations */}
      <aside className="right-panel">
        {activeRep && activeSummary && (
          <>
            <section className="panel-card">
              <div className="panel-card-header">
                <h3>Mastery &amp; SRS</h3>
                <button
                  className="text-btn"
                  onClick={handleResetProgress}
                  title="Reset SRS progress for this repertoire"
                >
                  <RefreshCw size={12} /> Reset
                </button>
              </div>

              <div className="stats-grid">
                <div className="stat-box">
                  <div className="stat-val accent-green">
                    {activeSummary.masteryPct}%
                  </div>
                  <div className="stat-lbl">Mastery</div>
                </div>
                <div className="stat-box">
                  <div className="stat-val accent-amber">
                    {activeSummary.duePositions}
                  </div>
                  <div className="stat-lbl">Due Moves</div>
                </div>
                <div className="stat-box">
                  <div className="stat-val">
                    {activeSummary.masteredPositions}/{activeSummary.totalPositions}
                  </div>
                  <div className="stat-lbl">Mastered</div>
                </div>
                <div className="stat-box">
                  <div className="stat-val accent-orange">
                    <Flame size={16} style={{ display: 'inline', verticalAlign: '-2px' }} />{' '}
                    {streak}
                  </div>
                  <div className="stat-lbl">Streak</div>
                </div>
              </div>
            </section>

            <section className="panel-card moves-card">
              <div className="panel-card-header">
                <h3>Current Line</h3>
                {currentLine && (
                  <span className="muted small">
                    {plyIndex} / {currentLine.moves.length} plies
                  </span>
                )}
              </div>
              {currentLine && (
                <div className="copy-bar">
                  <button
                    type="button"
                    className="copy-chip"
                    onClick={() => handleCopyText(currentLinePgn, 'pgn')}
                    title={
                      plyIndex > 0 && plyIndex < currentLine.moves.length
                        ? 'Copy PGN up to current move'
                        : 'Copy full line PGN'
                    }
                  >
                    {copiedKind === 'pgn' ? <Check size={12} /> : <Copy size={12} />}
                    {copiedKind === 'pgn' ? 'Copied PGN' : 'Copy PGN'}
                  </button>
                  <button
                    type="button"
                    className="copy-chip"
                    onClick={() => handleCopyText(currentFen, 'fen')}
                    title="Copy current board position FEN"
                  >
                    {copiedKind === 'fen' ? <Check size={12} /> : <Copy size={12} />}
                    {copiedKind === 'fen' ? 'Copied FEN' : 'Copy FEN'}
                  </button>
                  <a
                    className="copy-chip copy-chip-link"
                    href={`https://lichess.org/analysis/pgn/${encodeURIComponent(currentLinePgn)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Open current line in Lichess Analysis Board"
                  >
                    <ExternalLink size={12} /> Lichess
                  </a>
                </div>
              )}
              <div className="move-list">
                {moveRows.map((row) => (
                  <div key={row.moveNumber} className="move-row">
                    <span className="move-num">{row.moveNumber}.</span>
                    <span
                      className={`move-cell ${
                        row.white?.played
                          ? row.white.outcome
                            ? `outcome-${row.white.outcome}`
                            : 'move-played'
                          : 'move-hidden'
                      }`}
                    >
                      {row.white
                        ? row.white.played
                          ? row.white.san
                          : '•••'
                        : ''}
                    </span>
                    <span
                      className={`move-cell ${
                        row.black?.played
                          ? row.black.outcome
                            ? `outcome-${row.black.outcome}`
                            : 'move-played'
                          : 'move-hidden'
                      }`}
                    >
                      {row.black
                        ? row.black.played
                          ? row.black.san
                          : '•••'
                        : ''}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel-card lines-card">
              <div className="panel-card-header">
                <h3>
                  Variations ({activePool.length}/{activeRep.lines.length})
                </h3>
                <div className="panel-header-actions">
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() =>
                      setRepSelection(
                        activeRep.id,
                        activeRep.lines.map((l) => l.id)
                      )
                    }
                  >
                    All
                  </button>
                  <span className="muted small">·</span>
                  <button
                    type="button"
                    className="text-btn"
                    onClick={() => setRepSelection(activeRep.id, [])}
                  >
                    None
                  </button>
                  {starredCountInRep > 0 && (
                    <>
                      <span className="muted small">·</span>
                      <button
                        type="button"
                        className="text-btn text-btn-star"
                        onClick={selectStarredLines}
                        title="Drill only starred lines"
                      >
                        ★ {starredCountInRep}
                      </button>
                    </>
                  )}
                </div>
              </div>

              <div className="line-search-row">
                <div className="line-search-wrap">
                  <Search size={13} className="line-search-icon" />
                  <input
                    type="text"
                    className="line-search-input"
                    placeholder="Filter chapters or moves..."
                    value={lineSearch}
                    onChange={(e) => setLineSearch(e.target.value)}
                  />
                </div>
                <button
                  type="button"
                  className={`star-filter-btn ${showStarredOnly ? 'active' : ''}`}
                  onClick={() => setShowStarredOnly((s) => !s)}
                  title={showStarredOnly ? 'Show all lines' : 'Filter to starred lines only'}
                >
                  <Star size={13} fill={showStarredOnly ? 'currentColor' : 'none'} />
                </button>
              </div>

              <div className="lines-list">
                {groupedChapters.map(({ chapter, lines }) => {
                  const collapseKey = `${activeRep.id}::${chapter}`;
                  const isCollapsed = Boolean(collapsedChapters[collapseKey]) && !lineSearch.trim();
                  const selectedInChapter = lines.filter((l) =>
                    selectedLineIdSet.has(l.id)
                  ).length;
                  const allInChapterSelected = selectedInChapter === lines.length;

                  return (
                    <div key={chapter} className="chapter-group">
                      <div className="chapter-header">
                        <input
                          type="checkbox"
                          className="line-checkbox"
                          checked={allInChapterSelected}
                          ref={(el) => {
                            if (el) {
                              el.indeterminate =
                                selectedInChapter > 0 && !allInChapterSelected;
                            }
                          }}
                          onChange={() => toggleChapterSelection(lines)}
                          title="Include/exclude entire chapter"
                        />
                        <button
                          type="button"
                          className="chapter-toggle"
                          onClick={() =>
                            setCollapsedChapters((prev) => ({
                              ...prev,
                              [collapseKey]: !prev[collapseKey],
                            }))
                          }
                        >
                          {isCollapsed ? (
                            <ChevronRight size={13} />
                          ) : (
                            <ChevronDown size={13} />
                          )}
                          <span className="chapter-title">{chapter}</span>
                          <span className="chapter-count">
                            {selectedInChapter}/{lines.length}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="only-btn"
                          onClick={() => selectOnlyChapter(lines)}
                          title="Drill only this chapter"
                        >
                          Only
                        </button>
                      </div>

                      {!isCollapsed && (
                        <div className="chapter-lines">
                          {lines.map((line) => {
                            const stats = getLineStats(
                              line,
                              activeRep.id,
                              activeRep.side,
                              srsStore
                            );
                            const isCurrent = currentLine?.id === line.id;
                            const isSelected = selectedLineIdSet.has(line.id);
                            const shortLabel =
                              line.chapterName &&
                              line.name.startsWith(line.chapterName)
                                ? line.name
                                    .slice(line.chapterName.length)
                                    .replace(/^\s*\((.*)\)\s*$/, '$1')
                                    .trim() || 'Main Line'
                                : line.name;

                            return (
                              <div
                                key={line.id}
                                className={`line-item ${isCurrent ? 'current' : ''} ${
                                  !isSelected ? 'line-unchecked' : ''
                                }`}
                              >
                                <input
                                  type="checkbox"
                                  className="line-checkbox"
                                  checked={isSelected}
                                  onChange={() => toggleLineSelection(line.id)}
                                  title="Include this line in drill pool"
                                />
                                <button
                                  type="button"
                                  className={`star-btn ${starredLines[line.id] ? 'starred' : ''}`}
                                  onClick={() => toggleStarLine(line.id)}
                                  title={
                                    starredLines[line.id]
                                      ? 'Unstar line'
                                      : 'Star line as important'
                                  }
                                  aria-label="Star line"
                                >
                                  <Star
                                    size={13}
                                    fill={starredLines[line.id] ? 'currentColor' : 'none'}
                                  />
                                </button>
                                <button
                                  type="button"
                                  className="line-item-main"
                                  onClick={() => startLine(line, activeRep.side)}
                                >
                                  <div className="line-item-top">
                                    <span className="line-item-name" title={line.name}>
                                      {shortLabel}
                                    </span>
                                    {stats.isDue ? (
                                      <span className="mini-badge badge-due">Due</span>
                                    ) : (
                                      <span className="mini-badge badge-done">✓</span>
                                    )}
                                  </div>
                                  <div className="line-item-bar">
                                    <div className="progress-track">
                                      <div
                                        className="progress-fill"
                                        style={{ width: `${stats.masteryPct}%` }}
                                      />
                                    </div>
                                    <span className="muted small">{stats.masteryPct}%</span>
                                  </div>
                                </button>
                                <button
                                  type="button"
                                  className="only-btn"
                                  onClick={() => selectOnlyLine(line)}
                                  title="Drill only this line"
                                >
                                  Only
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </>
        )}
      </aside>

      {importModalOpen && (
        <ImportModal
          initial={editingRep}
          onClose={() => {
            setImportModalOpen(false);
            setEditingRep(null);
          }}
          onSave={handleSaveRepertoire}
        />
      )}

      {settingsModalOpen && (
        <SettingsModal
          theme={theme}
          boardSize={boardSize}
          keybinds={keybinds}
          onThemeChange={setTheme}
          onBoardSizeChange={setBoardSize}
          onKeybindsChange={setKeybinds}
          onClose={() => setSettingsModalOpen(false)}
        />
      )}
    </div>
  );
}
