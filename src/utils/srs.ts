import {
  DrillMode,
  LineStats,
  OpeningLine,
  Side,
  SrsCard,
  SrsStore,
} from '../types';
import { normalizeFen } from './pgnParser';

const DAY_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;

export function makeSrsKey(
  repertoireId: string,
  lineId: string,
  fenBefore: string,
  san: string
): string {
  return `${repertoireId}::${lineId}::${normalizeFen(fenBefore)}::${san}`;
}

export function isUserColor(moveColor: 'w' | 'b', side: Side): boolean {
  return (side === 'white' && moveColor === 'w') || (side === 'black' && moveColor === 'b');
}

/**
 * Update an SRS card using an SM-2 style algorithm.
 * quality:
 *  - 5: Perfect (first try, no hints)
 *  - 3: Correct with hint
 *  - 1: Missed / wrong move
 */
export function recordSrsReview(
  store: SrsStore,
  repertoireId: string,
  lineId: string,
  fenBefore: string,
  san: string,
  quality: 1 | 3 | 5,
  now = Date.now()
): SrsStore {
  const key = makeSrsKey(repertoireId, lineId, fenBefore, san);
  const prev: SrsCard = store[key] ?? {
    key,
    repertoireId,
    fen: normalizeFen(fenBefore),
    san,
    easeFactor: 2.5,
    intervalDays: 0,
    repetitions: 0,
    dueAt: now,
    correctCount: 0,
    mistakeCount: 0,
    lastReviewedAt: 0,
  };

  let { easeFactor, intervalDays, repetitions, correctCount, mistakeCount } = prev;
  let dueAt: number;

  if (quality === 1) {
    // Missed: reset repetitions, schedule back in 10 minutes
    repetitions = 0;
    intervalDays = 0;
    easeFactor = Math.max(1.3, easeFactor - 0.2);
    mistakeCount += 1;
    dueAt = now + 10 * MINUTE_MS;
  } else if (quality === 3) {
    // Needed a hint: keep learning, short interval
    repetitions = Math.max(1, repetitions);
    intervalDays = Math.max(0.5, intervalDays * 0.6);
    easeFactor = Math.max(1.3, easeFactor - 0.1);
    correctCount += 1;
    dueAt = now + intervalDays * DAY_MS;
  } else {
    // Perfect!
    correctCount += 1;
    if (repetitions === 0) {
      intervalDays = 1;
    } else if (repetitions === 1) {
      intervalDays = 3;
    } else {
      intervalDays = Math.round(intervalDays * easeFactor * 10) / 10;
    }
    repetitions += 1;
    easeFactor = Math.min(3.0, easeFactor + 0.1);
    dueAt = now + intervalDays * DAY_MS;
  }

  const nextCard: SrsCard = {
    ...prev,
    easeFactor,
    intervalDays,
    repetitions,
    dueAt,
    correctCount,
    mistakeCount,
    lastReviewedAt: now,
  };

  return {
    ...store,
    [key]: nextCard,
  };
}

export function getLineStats(
  line: OpeningLine,
  repertoireId: string,
  side: Side,
  store: SrsStore,
  now = Date.now()
): LineStats {
  const userMoves = line.moves.filter((m) => isUserColor(m.color, side));
  if (userMoves.length === 0) {
    return {
      totalUserMoves: 0,
      seenMoves: 0,
      masteredMoves: 0,
      dueMoves: 0,
      unseenMoves: 0,
      masteryPct: 100,
      accuracyPct: null,
      isDue: false,
    };
  }

  let seenMoves = 0;
  let masteredMoves = 0;
  let dueMoves = 0;
  let unseenMoves = 0;
  let totalCorrect = 0;
  let totalAttempts = 0;
  let masteryScoreSum = 0;

  const repId = line.sourceRepId ?? repertoireId;
  for (const m of userMoves) {
    const card = store[makeSrsKey(repId, line.id, m.fenBefore, m.san)];
    if (!card) {
      unseenMoves += 1;
      dueMoves += 1;
    } else {
      seenMoves += 1;
      totalCorrect += card.correctCount;
      totalAttempts += card.correctCount + card.mistakeCount;
      if (card.dueAt <= now) {
        dueMoves += 1;
      }
      // Mastery per position: 0 -> 0, rep 1 -> 0.4, rep 2 -> 0.75, rep 3+ -> 1.0
      const posMastery =
        card.repetitions >= 3
          ? 1
          : card.repetitions === 2
          ? 0.75
          : card.repetitions === 1
          ? 0.4
          : 0.1;
      masteryScoreSum += posMastery;
      if (card.repetitions >= 2 && card.dueAt > now) {
        masteredMoves += 1;
      }
    }
  }

  return {
    totalUserMoves: userMoves.length,
    seenMoves,
    masteredMoves,
    dueMoves,
    unseenMoves,
    masteryPct: Math.round((masteryScoreSum / userMoves.length) * 100),
    accuracyPct:
      totalAttempts > 0 ? Math.round((totalCorrect / totalAttempts) * 100) : null,
    isDue: dueMoves > 0,
  };
}

export function getRepertoireSummary(
  lines: OpeningLine[],
  repertoireId: string,
  side: Side,
  store: SrsStore,
  now = Date.now()
) {
  // Track each line's positions independently so mistakes in one variation never affect another
  const allPositions = new Map<string, SrsCard | undefined>();
  for (const line of lines) {
    const repId = line.sourceRepId ?? repertoireId;
    for (const m of line.moves) {
      if (isUserColor(m.color, side)) {
        const key = makeSrsKey(repId, line.id, m.fenBefore, m.san);
        if (!allPositions.has(key)) {
          allPositions.set(key, store[key]);
        }
      }
    }
  }

  let duePositions = 0;
  let unseenPositions = 0;
  let masteredPositions = 0;
  let masterySum = 0;

  allPositions.forEach((card) => {
    if (!card) {
      unseenPositions += 1;
      duePositions += 1;
    } else {
      if (card.dueAt <= now) duePositions += 1;
      if (card.repetitions >= 2 && card.dueAt > now) masteredPositions += 1;
      masterySum +=
        card.repetitions >= 3
          ? 1
          : card.repetitions === 2
          ? 0.75
          : card.repetitions === 1
          ? 0.4
          : 0.1;
    }
  });

  const totalPositions = allPositions.size;
  const dueLines = lines.filter(
    (l) => getLineStats(l, repertoireId, side, store, now).isDue
  ).length;

  return {
    totalLines: lines.length,
    dueLines,
    totalPositions,
    duePositions,
    unseenPositions,
    masteredPositions,
    masteryPct:
      totalPositions > 0 ? Math.round((masterySum / totalPositions) * 100) : 0,
  };
}

/**
 * Pick the next line to drill based on mode and SRS priority.
 */
export function selectNextLine(
  lines: OpeningLine[],
  repertoireId: string,
  side: Side,
  store: SrsStore,
  mode: DrillMode,
  excludeLineId?: string
): OpeningLine | null {
  if (lines.length === 0) return null;
  const now = Date.now();

  const pool =
    lines.length > 1 && excludeLineId
      ? lines.filter((l) => l.id !== excludeLineId)
      : lines;

  if (mode === 'all') {
    return pool[Math.floor(Math.random() * pool.length)];
  }

  const scored = pool.map((line) => {
    const stats = getLineStats(line, repertoireId, side, store, now);
    // Priority score: higher = drill sooner
    let score = 0;
    if (mode === 'unseen') {
      score = stats.unseenMoves * 100 + stats.dueMoves * 10 + (100 - stats.masteryPct);
    } else {
      // Smart SRS: prioritize lines with seen-but-due (overdue/missed) moves first,
      // then unseen moves, then lowest mastery
      const overdueSeen = stats.dueMoves - stats.unseenMoves;
      score =
        overdueSeen * 200 +
        stats.unseenMoves * 80 +
        (100 - stats.masteryPct) * 2;
    }
    return { line, stats, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // Pick from top 2 tied/closest candidates to keep order feeling fresh
  const topScore = scored[0].score;
  const topBand = scored.filter((s) => s.score >= topScore - 15);
  return topBand[Math.floor(Math.random() * topBand.length)].line;
}
