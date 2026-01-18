// ai.js - multiple difficulty levels
import { generateLegalMoves, applyMove, cloneState, evaluateBoard } from './chess-engine.js';

function chooseMove(state, level = 'medium', side = 'b') {
  const legal = generateLegalMoves(state).filter(m => (side ? state.turn === side : true));
  if (!legal.length) return null;
  if (level === 'easy') return randomMove(legal);
  if (level === 'medium') return preferMaterial(state, legal, side);
  if (level === 'intermediate') return minimaxRoot(state, 2, side === 'w');
  if (level === 'hard') return alphaBetaRoot(state, 4, side === 'w');
  return randomMove(legal);
}

function randomMove(moves) {
  return moves[Math.floor(Math.random() * moves.length)];
}

function preferMaterial(state, moves, side) {
  let best = moves[0];
  let bestScore = -Infinity;
  moves.forEach(m => {
    const copy = cloneState(state);
    applyMove(copy, m);
    const score = evaluateBoard(copy) * (side === 'w' ? 1 : -1);
    if (score > bestScore) {
      bestScore = score;
      best = m;
    }
  });
  return best;
}

function minimaxRoot(state, depth, maximizing) {
  const moves = generateLegalMoves(state);
  let bestScore = maximizing ? -Infinity : Infinity;
  let bestMove = moves[0];
  moves.forEach(m => {
    const copy = cloneState(state);
    applyMove(copy, m);
    const score = minimax(copy, depth - 1, !maximizing);
    if (maximizing ? score > bestScore : score < bestScore) {
      bestScore = score;
      bestMove = m;
    }
  });
  return bestMove;
}

function minimax(state, depth, maximizing) {
  if (depth === 0) return evaluateBoard(state);
  const moves = generateLegalMoves(state);
  if (!moves.length) return evaluateBoard(state);
  let best = maximizing ? -Infinity : Infinity;
  for (const m of moves) {
    const copy = cloneState(state);
    applyMove(copy, m);
    const val = minimax(copy, depth - 1, !maximizing);
    best = maximizing ? Math.max(best, val) : Math.min(best, val);
  }
  return best;
}

function alphaBetaRoot(state, depth, maximizing) {
  const moves = generateLegalMoves(state);
  let bestMove = moves[0];
  let alpha = -Infinity;
  let beta = Infinity;
  moves.forEach(m => {
    const copy = cloneState(state);
    applyMove(copy, m);
    const score = alphaBeta(copy, depth - 1, alpha, beta, !maximizing);
    if (maximizing ? score > alpha : score < beta) {
      bestMove = m;
    }
    if (maximizing) alpha = Math.max(alpha, score);
    else beta = Math.min(beta, score);
  });
  return bestMove;
}

function alphaBeta(state, depth, alpha, beta, maximizing) {
  if (depth === 0) return evaluateBoard(state);
  const moves = generateLegalMoves(state);
  if (!moves.length) return evaluateBoard(state);
  if (maximizing) {
    let value = -Infinity;
    for (const m of moves) {
      const copy = cloneState(state);
      applyMove(copy, m);
      value = Math.max(value, alphaBeta(copy, depth - 1, alpha, beta, false));
      alpha = Math.max(alpha, value);
      if (alpha >= beta) break;
    }
    return value;
  }
  let value = Infinity;
  for (const m of moves) {
    const copy = cloneState(state);
    applyMove(copy, m);
    value = Math.min(value, alphaBeta(copy, depth - 1, alpha, beta, true));
    beta = Math.min(beta, value);
    if (alpha >= beta) break;
  }
  return value;
}

export { chooseMove };
