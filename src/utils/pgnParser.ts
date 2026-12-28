import { Chess } from 'chess.js';
import { MoveNode, OpeningLine } from '../types';

export const STANDARD_START_FEN =
  'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';

/**
 * Strip halfmove clock and fullmove number from a FEN so transpositions match.
 */
export function normalizeFen(fen: string): string {
  const parts = fen.trim().split(/\s+/);
  return parts.slice(0, 4).join(' ');
}

interface RawGame {
  headers: Record<string, string>;
  moveText: string;
}

/**
 * Split a multi-game PGN (such as a Lichess study export) into individual games.
 */
function splitPgnGames(pgn: string): RawGame[] {
  const normalized = pgn.replace(/\r\n/g, '\n').trim();
  if (!normalized) return [];

  const games: RawGame[] = [];
  const lines = normalized.split('\n');

  let currentHeaders: Record<string, string> = {};
  let currentMoves: string[] = [];
  let inMoves = false;

  const pushCurrent = () => {
    const moveText = currentMoves.join('\n').trim();
    if (moveText || Object.keys(currentHeaders).length > 0) {
      if (moveText) {
        games.push({ headers: currentHeaders, moveText });
      }
    }
    currentHeaders = {};
    currentMoves = [];
    inMoves = false;
  };

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) {
      if (inMoves && currentMoves.length > 0) {
        // Blank line after moves might precede next game headers
        currentMoves.push('');
      }
      continue;
    }

    const headerMatch = line.match(/^\[([A-Za-z0-9_]+)\s+"(.*)"\]$/);
    if (headerMatch) {
      if (inMoves) {
        pushCurrent();
      }
      currentHeaders[headerMatch[1]] = headerMatch[2];
    } else {
      inMoves = true;
      currentMoves.push(line);
    }
  }
  pushCurrent();

  return games;
}

type Token =
  | { type: 'move'; value: string }
  | { type: 'comment'; value: string }
  | { type: 'nag'; value: string }
  | { type: 'lparen' }
  | { type: 'rparen' };

function cleanComment(raw: string): string {
  // Remove Lichess/Chess.com machine annotations like [%eval 0.25], [%clk 0:05:00], [%cal ...], [%csl ...]
  // and convert Chessable bracket placeholders
  return raw
    .replace(/\[%[a-zA-Z]+[^\]]*\]/g, '')
    .replace(/@@StartBracket@@/g, '(')
    .replace(/@@EndBracket@@/g, ')')
    .replace(/\s+/g, ' ')
    .trim();
}

function nagToSymbol(nag: string): string {
  const map: Record<string, string> = {
    $1: '!',
    $2: '?',
    $3: '!!',
    $4: '??',
    $5: '!?',
    $6: '?!',
  };
  return map[nag] ?? '';
}

function tokenizeMoveText(text: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const len = text.length;

  while (i < len) {
    const ch = text[i];

    // Whitespace
    if (/\s/.test(ch)) {
      i++;
      continue;
    }

    // Semicolon line comment
    if (ch === ';') {
      const end = text.indexOf('\n', i);
      const comment = cleanComment(
        end === -1 ? text.slice(i + 1) : text.slice(i + 1, end)
      );
      if (comment) tokens.push({ type: 'comment', value: comment });
      i = end === -1 ? len : end + 1;
      continue;
    }

    // Brace comment
    if (ch === '{') {
      const end = text.indexOf('}', i + 1);
      const raw = end === -1 ? text.slice(i + 1) : text.slice(i + 1, end);
      const comment = cleanComment(raw);
      if (comment) tokens.push({ type: 'comment', value: comment });
      i = end === -1 ? len : end + 1;
      continue;
    }

    // Variation delimiters
    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }
    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    // Read word token
    let start = i;
    while (i < len && !/[\s{}();]/.test(text[i])) {
      i++;
    }
    const word = text.slice(start, i);

    // Ignore results
    if (word === '1-0' || word === '0-1' || word === '1/2-1/2' || word === '*') {
      continue;
    }

    // Ignore move numbers like "1.", "12...", "1..."
    if (/^\d+\.+$/.test(word)) {
      continue;
    }

    // Handle attached move numbers like "1.e4" or "1...c5"
    const attached = word.match(/^\d+\.+(.+)$/);
    const candidate = attached ? attached[1] : word;

    // NAG
    if (/^\$\d+$/.test(candidate)) {
      const sym = nagToSymbol(candidate);
      if (sym) tokens.push({ type: 'nag', value: sym });
      continue;
    }

    if (candidate) {
      tokens.push({ type: 'move', value: candidate });
    }
  }

  return tokens;
}

/**
 * Parse tokens recursively into a tree of MoveNodes.
 * Variations `(...)` branch from the position BEFORE the previous move.
 */
function parseGameTree(
  tokens: Token[],
  startFen: string,
  warnings: string[]
): MoveNode[] {
  let idx = 0;
  let nodeCounter = 0;

  function parseSequence(initialFen: string, initialPly: number): MoveNode[] {
    const roots: MoveNode[] = [];
    const chess = new Chess(initialFen);
    let currentPly = initialPly;
    let lastNode: MoveNode | null = null;
    let parentOfLast: MoveNode | null = null;
    let fenBeforeLast = initialFen;
    let plyOfLast = initialPly;

    while (idx < tokens.length) {
      const tok = tokens[idx];

      if (tok.type === 'rparen') {
        idx++;
        break;
      }

      if (tok.type === 'comment') {
        idx++;
        if (lastNode) {
          lastNode.comment = lastNode.comment
            ? `${lastNode.comment} ${tok.value}`
            : tok.value;
        }
        continue;
      }

      if (tok.type === 'nag') {
        idx++;
        if (lastNode) {
          lastNode.nag = tok.value;
        }
        continue;
      }

      if (tok.type === 'lparen') {
        idx++;
        // Branch from fenBeforeLast (sibling of lastNode)
        const branchNodes = parseSequence(fenBeforeLast, plyOfLast);
        if (branchNodes.length > 0) {
          if (parentOfLast) {
            for (const b of branchNodes) {
              // Merge if same SAN already exists at this branch point
              const existing = parentOfLast.children.find((c) => c.san === b.san);
              if (existing) {
                mergeChildren(existing, b);
              } else {
                parentOfLast.children.push(b);
              }
            }
          } else {
            for (const b of branchNodes) {
              const existing = roots.find((r) => r.san === b.san);
              if (existing) {
                mergeChildren(existing, b);
              } else {
                roots.push(b);
              }
            }
          }
        }
        continue;
      }

      if (tok.type === 'move') {
        idx++;
        // Strip trailing annotation glyphs like !, ?, !?, ?!
        const glyphMatch = tok.value.match(/([!?]+)$/);
        const sanClean = glyphMatch
          ? tok.value.slice(0, -glyphMatch[1].length)
          : tok.value;
        const inlineNag = glyphMatch ? glyphMatch[1] : undefined;

        const fenBefore = chess.fen();
        let moveResult;
        try {
          moveResult = chess.move(sanClean, { strict: false });
        } catch {
          moveResult = null;
        }

        if (!moveResult) {
          warnings.push(`Skipped illegal or unrecognized move "${tok.value}"`);
          continue;
        }

        const fenAfter = chess.fen();
        const ply = currentPly + 1;
        const node: MoveNode = {
          id: `n-${++nodeCounter}`,
          san: moveResult.san,
          uci: `${moveResult.from}${moveResult.to}${moveResult.promotion ?? ''}`,
          from: moveResult.from,
          to: moveResult.to,
          promotion: moveResult.promotion,
          fenBefore,
          fenAfter,
          color: moveResult.color,
          ply,
          nag: inlineNag,
          children: [],
        };

        if (lastNode) {
          lastNode.children.push(node);
          parentOfLast = lastNode;
        } else {
          roots.push(node);
          parentOfLast = null;
        }

        fenBeforeLast = fenBefore;
        plyOfLast = currentPly;
        lastNode = node;
        currentPly = ply;
      }
    }

    return roots;
  }

  return parseSequence(startFen, 0);
}

function mergeChildren(target: MoveNode, source: MoveNode) {
  if (!target.comment && source.comment) {
    target.comment = source.comment;
  }
  for (const child of source.children) {
    const existing = target.children.find((c) => c.san === child.san);
    if (existing) {
      mergeChildren(existing, child);
    } else {
      target.children.push(child);
    }
  }
}

function formatMoveLabel(node: MoveNode): string {
  const moveNum = Math.ceil(node.ply / 2);
  return node.color === 'w' ? `${moveNum}.${node.san}` : `${moveNum}...${node.san}`;
}

/**
 * Flatten a move tree into root-to-leaf OpeningLines.
 */
function flattenTreeToLines(
  roots: MoveNode[],
  startFen: string,
  chapterName: string | undefined,
  lineTitle: string | undefined,
  repertoireId: string,
  gameIndex: number
): OpeningLine[] {
  const lines: OpeningLine[] = [];

  function dfs(node: MoveNode, path: MoveNode[], branchLabels: string[]) {
    const nextPath = [...path, node];
    if (node.children.length === 0) {
      const lineIdx = lines.length + 1;
      const baseName = lineTitle
        ? chapterName && lineTitle !== chapterName
          ? `${chapterName} (${lineTitle})`
          : lineTitle
        : chapterName || `Line ${gameIndex + 1}`;
      const suffix =
        branchLabels.length > 0
          ? ` (${branchLabels.join(', ')})`
          : lines.length > 0
          ? ` — Var ${lineIdx}`
          : '';
      const id = `${repertoireId}-g${gameIndex}-l${lineIdx}-${nextPath
        .map((m) => m.uci)
        .join('')
        .slice(0, 24)}`;

      lines.push({
        id,
        name: `${baseName}${suffix}`,
        chapterName,
        startFen,
        moves: nextPath,
      });
      return;
    }

    node.children.forEach((child, i) => {
      const nextLabels =
        node.children.length > 1
          ? [...branchLabels, formatMoveLabel(child)]
          : branchLabels;
      dfs(child, nextPath, i === 0 && node.children.length === 1 ? branchLabels : nextLabels);
    });
  }

  roots.forEach((root) => {
    const initialLabels = roots.length > 1 ? [formatMoveLabel(root)] : [];
    dfs(root, [], initialLabels);
  });

  return lines;
}

export function parsePgnToLines(
  pgn: string,
  repertoireId: string
): { lines: OpeningLine[]; warnings: string[] } {
  const warnings: string[] = [];
  const rawGames = splitPgnGames(pgn);
  const allLines: OpeningLine[] = [];

  rawGames.forEach((game, gameIndex) => {
    const startFen = game.headers.FEN || STANDARD_START_FEN;
    // Validate start FEN
    try {
      new Chess(startFen);
    } catch {
      warnings.push(`Invalid FEN in game ${gameIndex + 1}; skipped.`);
      return;
    }

    const isChessableFormat =
      (!game.headers.Event || game.headers.Event === '?') &&
      game.headers.White &&
      game.headers.Black &&
      game.headers.White !== '?' &&
      game.headers.Black !== '?';

    const chapterName = isChessableFormat
      ? game.headers.White
      : game.headers.ChapterName ||
        game.headers.Opening ||
        (game.headers.Event && game.headers.Event !== '?'
          ? game.headers.Event
          : undefined) ||
        (game.headers.White && game.headers.Black && game.headers.White !== '?'
          ? `${game.headers.White} vs ${game.headers.Black}`
          : undefined);

    const lineTitle = isChessableFormat ? game.headers.Black : undefined;

    const tokens = tokenizeMoveText(game.moveText);
    const roots = parseGameTree(tokens, startFen, warnings);
    const gameLines = flattenTreeToLines(
      roots,
      startFen,
      chapterName,
      lineTitle,
      repertoireId,
      gameIndex
    );
    allLines.push(...gameLines);
  });

  return { lines: allLines, warnings };
}

/**
 * Format a sequence of moves into compact PGN notation for display.
 */
export function formatLinePreview(moves: MoveNode[], maxMoves = 10): string {
  const slice = moves.slice(0, maxMoves);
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
  if (moves.length > maxMoves) {
    parts.push('...');
  }
  return parts.join(' ');
}
