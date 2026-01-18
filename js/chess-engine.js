// chess-engine.js - lightweight but complete ruleset
const STORAGE_KEY = 'nc_game_state';

const startBoard = () => ([
  ['bR', 'bN', 'bB', 'bQ', 'bK', 'bB', 'bN', 'bR'],
  ['bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP', 'bP'],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  [null, null, null, null, null, null, null, null],
  ['wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP', 'wP'],
  ['wR', 'wN', 'wB', 'wQ', 'wK', 'wB', 'wN', 'wR']
]);

function createInitialState() {
  return {
    board: startBoard(),
    turn: 'w',
    castling: { wks: true, wqs: true, bks: true, bqs: true },
    enPassant: null, // { r, c }
    halfmove: 0,
    fullmove: 1,
    history: [],
    redo: []
  };
}

function cloneBoard(board) {
  return board.map(row => row.slice());
}

function cloneState(state) {
  return {
    board: cloneBoard(state.board),
    turn: state.turn,
    castling: { ...state.castling },
    enPassant: state.enPassant ? { ...state.enPassant } : null,
    halfmove: state.halfmove,
    fullmove: state.fullmove,
    history: state.history ? state.history.slice() : [],
    redo: state.redo ? state.redo.slice() : []
  };
}

function inBounds(r, c) {
  return r >= 0 && r < 8 && c >= 0 && c < 8;
}

function findKing(board, color) {
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      if (board[r][c] === `${color}K`) return { r, c };
    }
  }
  return null;
}

function isSquareAttacked(board, target, byColor) {
  const dirs = {
    knight: [
      [2, 1], [2, -1], [-2, 1], [-2, -1],
      [1, 2], [1, -2], [-1, 2], [-1, -2]
    ],
    king: [
      [1, 0], [-1, 0], [0, 1], [0, -1],
      [1, 1], [1, -1], [-1, 1], [-1, -1]
    ]
  };

  // Pawns
  const pawnDir = byColor === 'w' ? -1 : 1;
  const pawnRows = target.r + pawnDir;
  for (const dc of [-1, 1]) {
    const c = target.c + dc;
    if (inBounds(pawnRows, c) && board[pawnRows][c] === `${byColor}P`) return true;
  }

  // Knights
  for (const [dr, dc] of dirs.knight) {
    const r = target.r + dr;
    const c = target.c + dc;
    if (inBounds(r, c) && board[r][c] === `${byColor}N`) return true;
  }

  // Kings
  for (const [dr, dc] of dirs.king) {
    const r = target.r + dr;
    const c = target.c + dc;
    if (inBounds(r, c) && board[r][c] === `${byColor}K`) return true;
  }

  // Bishops/Queens diagonals
  const diagDirs = [[1, 1], [1, -1], [-1, 1], [-1, -1]];
  for (const [dr, dc] of diagDirs) {
    let r = target.r + dr;
    let c = target.c + dc;
    while (inBounds(r, c)) {
      const piece = board[r][c];
      if (piece) {
        if (piece[0] === byColor && (piece[1] === 'B' || piece[1] === 'Q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }

  // Rooks/Queens lines
  const lineDirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  for (const [dr, dc] of lineDirs) {
    let r = target.r + dr;
    let c = target.c + dc;
    while (inBounds(r, c)) {
      const piece = board[r][c];
      if (piece) {
        if (piece[0] === byColor && (piece[1] === 'R' || piece[1] === 'Q')) return true;
        break;
      }
      r += dr;
      c += dc;
    }
  }
  return false;
}

function generatePseudoMoves(state) {
  const moves = [];
  const board = state.board;
  const color = state.turn;
  const enemy = color === 'w' ? 'b' : 'w';
  const forward = color === 'w' ? -1 : 1;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece || piece[0] !== color) continue;
      const type = piece[1];
      if (type === 'P') {
        const one = r + forward;
        if (inBounds(one, c) && !board[one][c]) {
          moves.push({ from: { r, c }, to: { r: one, c }, piece, promotion: one === (color === 'w' ? 0 : 7) });
          const startRank = color === 'w' ? 6 : 1;
          const two = r + forward * 2;
          if (r === startRank && !board[two][c]) {
            moves.push({ from: { r, c }, to: { r: two, c }, piece, double: true });
          }
        }
        for (const dc of [-1, 1]) {
          const tr = r + forward;
          const tc = c + dc;
          if (!inBounds(tr, tc)) continue;
          if (board[tr][tc] && board[tr][tc][0] === enemy) {
            moves.push({ from: { r, c }, to: { r: tr, c: tc }, piece, capture: true, promotion: tr === (color === 'w' ? 0 : 7) });
          }
          if (state.enPassant && state.enPassant.r === tr && state.enPassant.c === tc) {
            moves.push({ from: { r, c }, to: { r: tr, c: tc }, piece, enPassant: true, capture: true });
          }
        }
      }
      if (type === 'N') {
        const jumps = [
          [2, 1], [2, -1], [-2, 1], [-2, -1],
          [1, 2], [1, -2], [-1, 2], [-1, -2]
        ];
        for (const [dr, dc] of jumps) {
          const tr = r + dr;
          const tc = c + dc;
          if (!inBounds(tr, tc)) continue;
          const target = board[tr][tc];
          if (!target || target[0] === enemy) moves.push({ from: { r, c }, to: { r: tr, c: tc }, piece, capture: !!target });
        }
      }
      if (type === 'B' || type === 'R' || type === 'Q') {
        const dirs = [];
        if (type === 'B' || type === 'Q') dirs.push([1, 1], [1, -1], [-1, 1], [-1, -1]);
        if (type === 'R' || type === 'Q') dirs.push([1, 0], [-1, 0], [0, 1], [0, -1]);
        for (const [dr, dc] of dirs) {
          let tr = r + dr;
          let tc = c + dc;
          while (inBounds(tr, tc)) {
            const target = board[tr][tc];
            if (!target) {
              moves.push({ from: { r, c }, to: { r: tr, c: tc }, piece });
            } else {
              if (target[0] === enemy) moves.push({ from: { r, c }, to: { r: tr, c: tc }, piece, capture: true });
              break;
            }
            tr += dr;
            tc += dc;
          }
        }
      }
      if (type === 'K') {
        const steps = [
          [1, 0], [-1, 0], [0, 1], [0, -1],
          [1, 1], [1, -1], [-1, 1], [-1, -1]
        ];
        for (const [dr, dc] of steps) {
          const tr = r + dr;
          const tc = c + dc;
          if (!inBounds(tr, tc)) continue;
          const target = board[tr][tc];
          if (!target || target[0] === enemy) moves.push({ from: { r, c }, to: { r: tr, c: tc }, piece, capture: !!target });
        }
        // Castling
        const backRank = color === 'w' ? 7 : 0;
        if (r === backRank && c === 4) {
          if (color === 'w' && state.castling.wks && !board[backRank][5] && !board[backRank][6]) {
            moves.push({ from: { r, c }, to: { r: backRank, c: 6 }, piece, castle: 'kingside' });
          }
          if (color === 'w' && state.castling.wqs && !board[backRank][1] && !board[backRank][2] && !board[backRank][3]) {
            moves.push({ from: { r, c }, to: { r: backRank, c: 2 }, piece, castle: 'queenside' });
          }
          if (color === 'b' && state.castling.bks && !board[backRank][5] && !board[backRank][6]) {
            moves.push({ from: { r, c }, to: { r: backRank, c: 6 }, piece, castle: 'kingside' });
          }
          if (color === 'b' && state.castling.bqs && !board[backRank][1] && !board[backRank][2] && !board[backRank][3]) {
            moves.push({ from: { r, c }, to: { r: backRank, c: 2 }, piece, castle: 'queenside' });
          }
        }
      }
    }
  }
  return moves;
}

function moveCausesCheck(state, move) {
  const next = cloneState(state);
  applyMove(next, move, true); // silent, no history push
  const kingPos = findKing(next.board, state.turn);
  return isSquareAttacked(next.board, kingPos, state.turn === 'w' ? 'b' : 'w');
}

function generateLegalMoves(state) {
  const pseudo = generatePseudoMoves(state);
  return pseudo.filter(m => !moveCausesCheck(state, m));
}

function applyMove(state, move, skipHistory = false) {
  const board = state.board;
  const { from, to, piece } = move;
  const captured = move.enPassant
    ? board[from.r][to.c] // pawn behind target square
    : board[to.r][to.c];
  const prevCastling = { ...state.castling };
  const prevEnPassant = state.enPassant ? { ...state.enPassant } : null;
  const prevHalfmove = state.halfmove;
  const prevFullmove = state.fullmove;

  // reset en passant
  state.enPassant = null;

  // Move piece
  board[from.r][from.c] = null;
  board[to.r][to.c] = piece;

  // Pawn logic
  if (piece[1] === 'P') {
    state.halfmove = 0;
    const startRank = piece[0] === 'w' ? 6 : 1;
    if (move.double && from.r === startRank) {
      state.enPassant = { r: from.r + (piece[0] === 'w' ? -1 : 1), c: from.c };
    }
    // En passant capture removal
    if (move.enPassant) {
      const capR = from.r;
      const capC = to.c;
      board[capR][capC] = null;
    }
    // Promotion
    if (move.promotion) {
      board[to.r][to.c] = `${piece[0]}Q`;
    }
  } else {
    state.halfmove += 1;
  }

  // Castling move rook shift
  if (piece[1] === 'K') {
    state.castling[piece[0] === 'w' ? 'wks' : 'bks'] = false;
    state.castling[piece[0] === 'w' ? 'wqs' : 'bqs'] = false;
    if (move.castle === 'kingside') {
      board[to.r][5] = `${piece[0]}R`;
      board[to.r][7] = null;
    }
    if (move.castle === 'queenside') {
      board[to.r][3] = `${piece[0]}R`;
      board[to.r][0] = null;
    }
  }

  // Rooks moving removes rights
  if (piece[1] === 'R') {
    if (from.r === 7 && from.c === 0) state.castling.wqs = false;
    if (from.r === 7 && from.c === 7) state.castling.wks = false;
    if (from.r === 0 && from.c === 0) state.castling.bqs = false;
    if (from.r === 0 && from.c === 7) state.castling.bks = false;
  }
  // Capturing rooks removes opponent rights
  if (captured && captured[1] === 'R') {
    if (to.r === 7 && to.c === 0) state.castling.wqs = false;
    if (to.r === 7 && to.c === 7) state.castling.wks = false;
    if (to.r === 0 && to.c === 0) state.castling.bqs = false;
    if (to.r === 0 && to.c === 7) state.castling.bks = false;
  }

  if (captured) state.halfmove = 0;

  if (!skipHistory) {
    state.history.push({ move, captured, prevCastling, prevEnPassant, prevHalfmove, prevFullmove });
    state.redo = [];
  }

  if (state.turn === 'b') state.fullmove += 1;
  state.turn = state.turn === 'w' ? 'b' : 'w';
}

function undoMove(state) {
  if (!state.history.length) return null;
  const entry = state.history.pop();
  const { move, captured, prevCastling, prevEnPassant, prevHalfmove, prevFullmove } = entry;
  const { from, to, piece } = move;
  state.turn = state.turn === 'w' ? 'b' : 'w';
  if (state.turn === 'b') state.fullmove -= 1;
  state.castling = { ...prevCastling };
  state.enPassant = prevEnPassant ? { ...prevEnPassant } : null;
  state.halfmove = prevHalfmove;
  state.fullmove = prevFullmove;
  // Reverse move
  state.board[from.r][from.c] = piece;
  if (move.enPassant) {
    state.board[to.r][to.c] = null;
    const capR = from.r;
    const capC = to.c;
    state.board[capR][capC] = captured;
  } else {
    state.board[to.r][to.c] = captured || null;
  }
  if (move.castle === 'kingside') {
    state.board[to.r][7] = `${state.turn}R`;
    state.board[to.r][5] = null;
  }
  if (move.castle === 'queenside') {
    state.board[to.r][0] = `${state.turn}R`;
    state.board[to.r][3] = null;
  }
  // Undo promotion
  if (move.promotion) {
    state.board[from.r][from.c] = `${state.turn}P`;
  }
  state.redo.push(entry);
  return entry;
}

function redoMove(state) {
  if (!state.redo.length) return null;
  const entry = state.redo.pop();
  applyMove(state, entry.move);
  return entry;
}

function inCheck(state, color = state.turn) {
  const king = findKing(state.board, color);
  return isSquareAttacked(state.board, king, color === 'w' ? 'b' : 'w');
}

function getStatus(state) {
  const legal = generateLegalMoves(state);
  if (legal.length === 0) {
    if (inCheck(state, state.turn)) return 'checkmate';
    return 'stalemate';
  }
  return 'ok';
}

function toAlgebraic({ r, c }) {
  return 'abcdefgh'[c] + (8 - r);
}

function notation(move) {
  const pieceLetter = move.piece[1] === 'P' ? '' : move.piece[1];
  const capture = move.capture ? 'x' : '';
  const promo = move.promotion ? `=${'Q'}` : '';
  const castle = move.castle === 'kingside' ? 'O-O' : move.castle === 'queenside' ? 'O-O-O' : null;
  if (castle) return castle;
  return `${pieceLetter}${capture ? toAlgebraic(move.from) + 'x' : ''}${toAlgebraic(move.to)}${promo}`;
}

function exportPGN(state) {
  const lines = [];
  const temp = cloneState(state);
  const hist = temp.history.slice();
  let moveNumber = 1;
  hist.forEach(entry => {
    const isWhite = entry.move.piece[0] === 'w';
    if (isWhite) lines.push(`${moveNumber}. ${notation(entry.move)}`);
    else lines.push(`${notation(entry.move)}`);
    if (!isWhite) moveNumber += 1;
  });
  return lines.join(' ');
}

function materialScore(board) {
  const values = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 20000 };
  let score = 0;
  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const piece = board[r][c];
      if (!piece) continue;
      const val = values[piece[1]];
      score += piece[0] === 'w' ? val : -val;
    }
  }
  return score;
}

function evaluateBoard(state) {
  return materialScore(state.board);
}

function saveState(state) {
  const copy = cloneState(state);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(copy));
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY);
  if (!raw) return null;
  const data = JSON.parse(raw);
  return {
    ...data,
    board: data.board,
    castling: data.castling,
    enPassant: data.enPassant,
    history: data.history || [],
    redo: data.redo || []
  };
}

export {
  createInitialState,
  cloneState,
  generateLegalMoves,
  applyMove,
  undoMove,
  redoMove,
  inCheck,
  getStatus,
  exportPGN,
  evaluateBoard,
  saveState,
  loadState
};
