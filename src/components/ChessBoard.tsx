import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Chess, Square } from 'chess.js';
import { Side } from '../types';
import { ChessPiece, PieceCode } from './ChessPieces';

export interface HintArrow {
  from: string;
  to: string;
}

type ArrowColorKey = 'green' | 'red' | 'blue' | 'yellow';

const ARROW_COLORS: Record<ArrowColorKey, string> = {
  green: 'rgba(21, 120, 27, 0.82)',
  red: 'rgba(176, 36, 36, 0.84)',
  blue: 'rgba(0, 82, 204, 0.82)',
  yellow: 'rgba(230, 143, 0, 0.85)',
};

interface UserArrow {
  from: string;
  to: string;
  color: ArrowColorKey;
}

interface UserCircle {
  square: string;
  color: ArrowColorKey;
}

function getArrowColorFromEvent(e: React.PointerEvent): ArrowColorKey {
  if ((e.shiftKey && e.altKey) || e.ctrlKey) return 'yellow';
  if (e.shiftKey) return 'red';
  if (e.altKey) return 'blue';
  return 'green';
}

interface ChessBoardProps {
  fen: string;
  orientation: Side;
  interactive: boolean;
  lastMove?: { from: string; to: string } | null;
  hintSquare?: string | null;
  hintArrow?: HintArrow | null;
  wrongSquare?: string | null;
  correctSquare?: string | null;
  onMove: (from: string, to: string, promotion?: string) => void;
}

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
const RANKS = ['8', '7', '6', '5', '4', '3', '2', '1'];

function squareToCoords(square: string, orientation: Side): { x: number; y: number } {
  const fileIdx = FILES.indexOf(square[0]);
  const rankIdx = RANKS.indexOf(square[1]);
  const col = orientation === 'white' ? fileIdx : 7 - fileIdx;
  const row = orientation === 'white' ? rankIdx : 7 - rankIdx;
  return { x: col * 100 + 50, y: row * 100 + 50 };
}

export const ChessBoard: React.FC<ChessBoardProps> = ({
  fen,
  orientation,
  interactive,
  lastMove,
  hintSquare,
  hintArrow,
  wrongSquare,
  correctSquare,
  onMove,
}) => {
  const boardRef = useRef<HTMLDivElement>(null);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [pendingPromotion, setPendingPromotion] = useState<{
    from: string;
    to: string;
    color: 'w' | 'b';
  } | null>(null);
  const [dragState, setDragState] = useState<{
    from: string;
    piece: PieceCode;
    x: number;
    y: number;
  } | null>(null);

  // User right-click drawn arrows & circles (Lichess style)
  const [userArrows, setUserArrows] = useState<UserArrow[]>([]);
  const [userCircles, setUserCircles] = useState<UserCircle[]>([]);
  const [drawingArrow, setDrawingArrow] = useState<{
    from: string;
    to: string;
    color: ArrowColorKey;
  } | null>(null);

  // Clear user annotations whenever board position changes
  useEffect(() => {
    setUserArrows([]);
    setUserCircles([]);
    setDrawingArrow(null);
  }, [fen]);

  const chess = useMemo(() => {
    try {
      return new Chess(fen);
    } catch {
      return new Chess();
    }
  }, [fen]);

  const piecesMap = useMemo(() => {
    const map: Record<string, PieceCode> = {};
    const board = chess.board();
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (cell) {
          const sq = `${FILES[f]}${RANKS[r]}`;
          map[sq] = `${cell.color}${cell.type.toUpperCase()}` as PieceCode;
        }
      }
    }
    return map;
  }, [chess]);

  const legalTargets = useMemo(() => {
    const activeSq = dragState?.from || selectedSquare;
    if (!activeSq || !interactive) return new Map<string, boolean>();
    const moves = chess.moves({ square: activeSq as Square, verbose: true });
    const map = new Map<string, boolean>();
    for (const m of moves) {
      map.set(m.to, Boolean(m.captured));
    }
    return map;
  }, [chess, selectedSquare, dragState, interactive]);

  const kingInCheckSquare = useMemo(() => {
    if (!chess.inCheck()) return null;
    const turn = chess.turn();
    const targetPiece = `${turn}K` as PieceCode;
    for (const [sq, p] of Object.entries(piecesMap)) {
      if (p === targetPiece) return sq;
    }
    return null;
  }, [chess, piecesMap]);

  const displayedRanks = orientation === 'white' ? RANKS : [...RANKS].reverse();
  const displayedFiles = orientation === 'white' ? FILES : [...FILES].reverse();

  const tryExecuteMove = (from: string, to: string) => {
    if (!interactive) return;
    const legalMoves = chess.moves({ square: from as Square, verbose: true });
    const matching = legalMoves.filter((m) => m.to === to);
    if (matching.length === 0) return;

    const isPromo = matching.some((m) => m.promotion);
    if (isPromo) {
      setPendingPromotion({ from, to, color: chess.turn() });
      setSelectedSquare(null);
      return;
    }

    setSelectedSquare(null);
    onMove(from, to);
  };

  const getSquareFromPoint = (clientX: number, clientY: number): string | null => {
    const el = boardRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    if (
      clientX < rect.left ||
      clientX > rect.right ||
      clientY < rect.top ||
      clientY > rect.bottom
    ) {
      return null;
    }
    const col = Math.floor(((clientX - rect.left) / rect.width) * 8);
    const row = Math.floor(((clientY - rect.top) / rect.height) * 8);
    if (col < 0 || col > 7 || row < 0 || row > 7) return null;
    return `${displayedFiles[col]}${displayedRanks[row]}`;
  };

  const handlePointerDown = (e: React.PointerEvent, sq: string) => {
    // Right-click: start drawing a snapped arrow or circle
    if (e.button === 2) {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setDrawingArrow({
        from: sq,
        to: sq,
        color: getArrowColorFromEvent(e),
      });
      return;
    }

    // Left-click clears any user-drawn arrows & circles (Lichess behavior)
    if (e.button === 0 && (userArrows.length > 0 || userCircles.length > 0)) {
      setUserArrows([]);
      setUserCircles([]);
    }

    if (e.button !== 0 || !interactive || pendingPromotion) return;
    const piece = piecesMap[sq];
    const turn = chess.turn();

    // If clicking a legal target for the already-selected piece, move it
    if (selectedSquare && legalTargets.has(sq)) {
      tryExecuteMove(selectedSquare, sq);
      return;
    }

    if (piece && piece[0] === turn) {
      e.preventDefault();
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
      setSelectedSquare(sq);
      setDragState({
        from: sq,
        piece,
        x: e.clientX,
        y: e.clientY,
      });
    } else {
      setSelectedSquare(null);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (drawingArrow) {
      const hoverSq = getSquareFromPoint(e.clientX, e.clientY);
      if (hoverSq && hoverSq !== drawingArrow.to) {
        setDrawingArrow((prev) => (prev ? { ...prev, to: hoverSq } : null));
      }
      return;
    }
    if (!dragState) return;
    setDragState((prev) => (prev ? { ...prev, x: e.clientX, y: e.clientY } : null));
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (drawingArrow) {
      const targetSq = getSquareFromPoint(e.clientX, e.clientY) ?? drawingArrow.to;
      const { from, color } = drawingArrow;
      setDrawingArrow(null);

      if (targetSq === from) {
        // Toggle square circle
        setUserCircles((prev) => {
          const exists = prev.some((c) => c.square === from && c.color === color);
          if (exists) return prev.filter((c) => !(c.square === from && c.color === color));
          return [...prev.filter((c) => c.square !== from), { square: from, color }];
        });
      } else {
        // Toggle snapped arrow
        setUserArrows((prev) => {
          const exists = prev.some(
            (a) => a.from === from && a.to === targetSq && a.color === color
          );
          if (exists) {
            return prev.filter(
              (a) => !(a.from === from && a.to === targetSq && a.color === color)
            );
          }
          return [
            ...prev.filter((a) => !(a.from === from && a.to === targetSq)),
            { from, to: targetSq, color },
          ];
        });
      }
      return;
    }

    if (!dragState) return;
    const targetSq = getSquareFromPoint(e.clientX, e.clientY);
    const fromSq = dragState.from;
    setDragState(null);

    if (targetSq && targetSq !== fromSq && legalTargets.has(targetSq)) {
      tryExecuteMove(fromSq, targetSq);
    }
  };

  const computeArrowLine = (from: string, to: string) => {
    const start = squareToCoords(from, orientation);
    const end = squareToCoords(to, orientation);
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const len = Math.hypot(dx, dy);
    if (len === 0) return null;
    const shorten = 22;
    return {
      x1: start.x,
      y1: start.y,
      x2: end.x - (dx / len) * shorten,
      y2: end.y - (dy / len) * shorten,
    };
  };

  const arrowCoords = useMemo(() => {
    if (!hintArrow) return null;
    return computeArrowLine(hintArrow.from, hintArrow.to);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hintArrow, orientation]);

  const hasSvgShapes =
    Boolean(arrowCoords) ||
    userArrows.length > 0 ||
    userCircles.length > 0 ||
    Boolean(drawingArrow);

  return (
    <div
      className="board-frame"
      onContextMenu={(e) => e.preventDefault()}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={() => {
        setDragState(null);
        setDrawingArrow(null);
      }}
    >
      <div ref={boardRef} className="chess-board" role="grid" aria-label="Chessboard">
        {displayedRanks.map((rank, rIdx) =>
          displayedFiles.map((file, fIdx) => {
            const sq = `${file}${rank}`;
            const isLight = (FILES.indexOf(file) + RANKS.indexOf(rank)) % 2 === 0;
            const piece = piecesMap[sq];
            const isSelected = selectedSquare === sq;
            const isLastMove = lastMove && (lastMove.from === sq || lastMove.to === sq);
            const isHintSq = hintSquare === sq;
            const isWrong = wrongSquare === sq;
            const isCorrect = correctSquare === sq;
            const isCheck = kingInCheckSquare === sq;
            const isLegal = legalTargets.has(sq);
            const isCaptureTarget = legalTargets.get(sq) === true;
            const isBeingDragged = dragState?.from === sq;

            const classes = [
              'square',
              isLight ? 'square-light' : 'square-dark',
              isLastMove ? 'square-last-move' : '',
              isSelected ? 'square-selected' : '',
              isHintSq ? 'square-hint' : '',
              isWrong ? 'square-wrong' : '',
              isCorrect ? 'square-correct' : '',
              isCheck ? 'square-check' : '',
              interactive && (piece?.[0] === chess.turn() || isLegal)
                ? 'square-interactive'
                : '',
            ]
              .filter(Boolean)
              .join(' ');

            return (
              <div
                key={sq}
                className={classes}
                data-square={sq}
                onPointerDown={(e) => handlePointerDown(e, sq)}
              >
                {fIdx === 0 && (
                  <span className={`coord coord-rank ${isLight ? 'coord-on-light' : 'coord-on-dark'}`}>
                    {rank}
                  </span>
                )}
                {rIdx === 7 && (
                  <span className={`coord coord-file ${isLight ? 'coord-on-light' : 'coord-on-dark'}`}>
                    {file}
                  </span>
                )}

                {isLegal && !isCaptureTarget && <span className="legal-dot" />}
                {isLegal && isCaptureTarget && <span className="legal-ring" />}

                {piece && (
                  <div className={`piece-wrap ${isBeingDragged ? 'piece-dragging-origin' : ''}`}>
                    <ChessPiece piece={piece} />
                  </div>
                )}
              </div>
            );
          })
        )}

        {/* Arrows & Circles SVG overlay (Hint + User Right-Click Drawings) */}
        {hasSvgShapes && (
          <svg className="board-arrow-overlay" viewBox="0 0 800 800">
            <defs>
              {(Object.keys(ARROW_COLORS) as ArrowColorKey[]).map((c) => (
                <marker
                  key={c}
                  id={`arrowhead-${c}`}
                  markerWidth="4.2"
                  markerHeight="4.2"
                  refX="2.1"
                  refY="2.1"
                  orient="auto"
                >
                  <polygon points="0 0, 4.2 2.1, 0 4.2" fill={ARROW_COLORS[c]} />
                </marker>
              ))}
            </defs>

            {/* User drawn square circles */}
            {userCircles.map((c) => {
              const pt = squareToCoords(c.square, orientation);
              return (
                <circle
                  key={`circ-${c.square}`}
                  cx={pt.x}
                  cy={pt.y}
                  r="43"
                  fill="none"
                  stroke={ARROW_COLORS[c.color]}
                  strokeWidth="8"
                />
              );
            })}

            {/* Live circle preview when right-clicking a single square */}
            {drawingArrow && drawingArrow.from === drawingArrow.to && (
              (() => {
                const pt = squareToCoords(drawingArrow.from, orientation);
                return (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="43"
                    fill="none"
                    stroke={ARROW_COLORS[drawingArrow.color]}
                    strokeWidth="8"
                    opacity="0.55"
                  />
                );
              })()
            )}

            {/* User drawn snapped arrows */}
            {userArrows.map((a) => {
              const line = computeArrowLine(a.from, a.to);
              if (!line) return null;
              return (
                <line
                  key={`arr-${a.from}-${a.to}`}
                  x1={line.x1}
                  y1={line.y1}
                  x2={line.x2}
                  y2={line.y2}
                  stroke={ARROW_COLORS[a.color]}
                  strokeWidth="16"
                  strokeLinecap="round"
                  markerEnd={`url(#arrowhead-${a.color})`}
                />
              );
            })}

            {/* Live arrow preview while right-dragging */}
            {drawingArrow && drawingArrow.from !== drawingArrow.to && (
              (() => {
                const line = computeArrowLine(drawingArrow.from, drawingArrow.to);
                if (!line) return null;
                return (
                  <line
                    x1={line.x1}
                    y1={line.y1}
                    x2={line.x2}
                    y2={line.y2}
                    stroke={ARROW_COLORS[drawingArrow.color]}
                    strokeWidth="16"
                    strokeLinecap="round"
                    opacity="0.6"
                    markerEnd={`url(#arrowhead-${drawingArrow.color})`}
                  />
                );
              })()
            )}

            {/* Hint arrow */}
            {arrowCoords && (
              <line
                x1={arrowCoords.x1}
                y1={arrowCoords.y1}
                x2={arrowCoords.x2}
                y2={arrowCoords.y2}
                stroke={ARROW_COLORS.green}
                strokeWidth="18"
                strokeLinecap="round"
                markerEnd="url(#arrowhead-green)"
              />
            )}
          </svg>
        )}

        {/* Promotion modal */}
        {pendingPromotion && (
          <div className="promotion-overlay" onClick={() => setPendingPromotion(null)}>
            <div className="promotion-modal" onClick={(e) => e.stopPropagation()}>
              <div className="promotion-title">Promote to</div>
              <div className="promotion-choices">
                {(['q', 'r', 'b', 'n'] as const).map((promo) => {
                  const code = `${pendingPromotion.color}${promo.toUpperCase()}` as PieceCode;
                  return (
                    <button
                      key={promo}
                      className="promotion-btn"
                      onClick={() => {
                        const { from, to } = pendingPromotion;
                        setPendingPromotion(null);
                        onMove(from, to, promo);
                      }}
                    >
                      <ChessPiece piece={code} />
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Floating dragged piece */}
      {dragState && (
        <div
          className="dragged-piece-ghost"
          style={{
            left: dragState.x,
            top: dragState.y,
          }}
        >
          <ChessPiece piece={dragState.piece} />
        </div>
      )}
    </div>
  );
};
