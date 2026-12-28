export type Side = 'white' | 'black';

export interface MoveNode {
  id: string;
  san: string;
  uci: string;
  from: string;
  to: string;
  promotion?: string;
  fenBefore: string;
  fenAfter: string;
  color: 'w' | 'b';
  ply: number; // 1-based half-move number
  comment?: string;
  nag?: string;
  children: MoveNode[];
}

export interface OpeningLine {
  id: string;
  name: string;
  chapterName?: string;
  sourceRepId?: string;
  startFen: string;
  moves: MoveNode[];
}

export interface Repertoire {
  id: string;
  name: string;
  side: Side;
  group?: string;
  description?: string;
  pgn: string;
  createdAt: number;
  builtIn?: boolean;
}

export interface ParsedRepertoire extends Repertoire {
  lines: OpeningLine[];
  parseWarnings: string[];
}

export interface SrsCard {
  key: string; // `${repertoireId}::${normalizedFen}::${san}`
  repertoireId: string;
  fen: string;
  san: string;
  easeFactor: number; // starts at 2.5
  intervalDays: number; // 0 = learning/new
  repetitions: number;
  dueAt: number; // epoch ms
  correctCount: number;
  mistakeCount: number;
  lastReviewedAt: number;
}

export type SrsStore = Record<string, SrsCard>;

export type DrillMode = 'smart' | 'unseen' | 'all' | 'single';

export interface LineStats {
  totalUserMoves: number;
  seenMoves: number;
  masteredMoves: number;
  dueMoves: number;
  unseenMoves: number;
  masteryPct: number; // 0 - 100
  accuracyPct: number | null; // null if never attempted
  isDue: boolean;
}
