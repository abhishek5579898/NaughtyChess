// board.js - UI glue for the chess engine
import {
  createInitialState,
  generateLegalMoves,
  applyMove,
  undoMove,
  redoMove,
  getStatus,
  exportPGN,
  saveState,
  loadState
} from './chess-engine.js';
import { chooseMove } from './ai.js';

let state = loadState() || createInitialState();
let selected = null;
let legalMoves = [];
let flipped = false;
let timers = { w: 5 * 60, b: 5 * 60 };
let clockInterval = null;
let aiSide = null;
let aiLevel = 'medium';
let mode = 'local';

const boardEl = () => document.querySelector('#board');
const moveListEl = () => document.querySelector('#move-list');

function coordKey(r, c) {
  return `${r}-${c}`;
}

function renderBoard() {
  const el = boardEl();
  if (!el) return;
  el.innerHTML = '';
  el.classList.remove('theme-classic', 'theme-wood', 'theme-space', 'theme-neon');
  const boardTheme = document.body.getAttribute('data-board-theme') || 'classic';
  el.classList.add(`theme-${boardTheme}`);
  const ranks = [...Array(8).keys()];
  const files = [...Array(8).keys()];
  const rs = flipped ? ranks : ranks.slice().reverse();
  const cs = flipped ? files.slice().reverse() : files;
  rs.forEach(r => {
    cs.forEach(c => {
      const square = document.createElement('div');
      square.className = `square ${(r + c) % 2 === 0 ? 'light' : 'dark'}`;
      square.dataset.coord = coordKey(r, c);
      const piece = state.board[r][c];
      if (piece) {
        const wrapper = document.createElement('div');
        wrapper.className = 'piece';
        wrapper.draggable = true;
        const img = document.createElement('img');
        img.src = `assets/pieces/${piece[0] === 'w' ? 'white' : 'black'}-${pieceName(piece[1])}.svg`;
        img.alt = piece;
        wrapper.appendChild(img);
        square.appendChild(wrapper);
      }
      el.appendChild(square);
    });
  });
  paintHighlights();
}

function pieceName(letter) {
  return {
    P: 'pawn',
    N: 'knight',
    B: 'bishop',
    R: 'rook',
    Q: 'queen',
    K: 'king'
  }[letter];
}

function paintHighlights() {
  const squares = boardEl().querySelectorAll('.square');
  squares.forEach(sq => sq.classList.remove('highlight', 'legal', 'capture', 'last-move'));
  if (selected) {
    const sel = boardEl().querySelector(`[data-coord="${coordKey(selected.r, selected.c)}"]`);
    if (sel) sel.classList.add('highlight');
    legalMoves.forEach(m => {
      const target = boardEl().querySelector(`[data-coord="${coordKey(m.to.r, m.to.c)}"]`);
      if (target) target.classList.add(m.capture ? 'capture' : 'legal');
    });
  }
  const last = state.history[state.history.length - 1];
  if (last) {
    const fromSq = boardEl().querySelector(`[data-coord="${coordKey(last.move.from.r, last.move.from.c)}"]`);
    const toSq = boardEl().querySelector(`[data-coord="${coordKey(last.move.to.r, last.move.to.c)}"]`);
    if (fromSq) fromSq.classList.add('last-move');
    if (toSq) toSq.classList.add('last-move');
  }
}

function selectSquare(r, c) {
  const piece = state.board[r][c];
  if (!piece || piece[0] !== state.turn) {
    attemptMove(r, c);
    return;
  }
  selected = { r, c };
  legalMoves = generateLegalMoves(state).filter(m => m.from.r === r && m.from.c === c);
  paintHighlights();
}

function attemptMove(r, c) {
  if (!selected) return;
  const move = legalMoves.find(m => m.to.r === r && m.to.c === c);
  if (move) {
    performMove(move);
  }
  selected = null;
  legalMoves = [];
  paintHighlights();
}

function performMove(move) {
  applyMove(state, move);
  updateMoveList();
  saveState(state);
  playTone(520, 0.08);
  const status = getStatus(state);
  updateStatus(status);
  renderBoard();
  if (mode === 'ai' && state.turn === aiSide) triggerAIMove();
}

function updateMoveList() {
  const el = moveListEl();
  if (!el) return;
  el.innerHTML = '';
  state.history.forEach((entry, idx) => {
    const li = document.createElement('div');
    li.className = 'flex justify-between text-sm px-2 py-1 rounded-lg hover:bg-white/5';
    const ply = idx + 1;
    li.innerHTML = `<span class="text-slate-400">${ply}</span><span>${entry.move.piece[1]} ${entry.move.capture ? 'x' : '→'} ${coordKey(entry.move.to.r, entry.move.to.c)}</span>`;
    el.appendChild(li);
  });
}

function updateStatus(status) {
  const el = document.querySelector('#status-text');
  if (!el) return;
  if (status === 'checkmate') el.textContent = 'Checkmate!';
  else if (status === 'stalemate') el.textContent = 'Stalemate.';
  else el.textContent = `${state.turn === 'w' ? 'White' : 'Black'} to move`;
}

function wireBoardClicks() {
  boardEl().addEventListener('click', e => {
    const sq = e.target.closest('.square');
    if (!sq) return;
    const [r, c] = sq.dataset.coord.split('-').map(Number);
    selectSquare(r, c);
  });
  boardEl().addEventListener('dragstart', e => {
    const sq = e.target.closest('.square');
    if (!sq) return;
    const [r, c] = sq.dataset.coord.split('-').map(Number);
    const piece = state.board[r][c];
    if (!piece || piece[0] !== state.turn) return e.preventDefault();
    selected = { r, c };
    legalMoves = generateLegalMoves(state).filter(m => m.from.r === r && m.from.c === c);
  });
  boardEl().addEventListener('dragover', e => {
    e.preventDefault();
  });
  boardEl().addEventListener('drop', e => {
    e.preventDefault();
    const sq = e.target.closest('.square');
    if (!sq) return;
    const [r, c] = sq.dataset.coord.split('-').map(Number);
    attemptMove(r, c);
  });
}

function wireControls() {
  document.querySelector('#btn-undo')?.addEventListener('click', () => {
    const entry = undoMove(state);
    if (entry) state.redo = state.redo || [];
    renderBoard();
    updateMoveList();
    saveState(state);
  });
  document.querySelector('#btn-redo')?.addEventListener('click', () => {
    redoMove(state);
    renderBoard();
    updateMoveList();
    saveState(state);
  });
  document.querySelector('#btn-flip')?.addEventListener('click', () => {
    flipped = !flipped;
    renderBoard();
  });
  document.querySelector('#btn-new')?.addEventListener('click', () => {
    state = createInitialState();
    timers = { w: timers.w, b: timers.b };
    renderBoard();
    updateMoveList();
    saveState(state);
  });
  document.querySelector('#btn-pgn')?.addEventListener('click', () => {
    const text = exportPGN(state);
    navigator.clipboard?.writeText(text);
    alert('PGN copied to clipboard');
  });
  document.querySelector('#btn-resign')?.addEventListener('click', () => alert('Resigned (mock).'));
  document.querySelector('#btn-draw')?.addEventListener('click', () => alert('Draw offer sent (mock).'));
  document.querySelector('#btn-takeback')?.addEventListener('click', () => {
    undoMove(state);
    renderBoard();
    updateMoveList();
    saveState(state);
  });

  document.querySelector('#ai-toggle')?.addEventListener('change', e => {
    mode = e.target.checked ? 'ai' : 'local';
  });
  document.querySelector('#ai-side')?.addEventListener('change', e => {
    aiSide = e.target.value;
  });
  document.querySelector('#ai-level')?.addEventListener('change', e => {
    aiLevel = e.target.value;
  });
  document.querySelector('#btn-start-ai')?.addEventListener('click', () => {
    mode = 'ai';
    aiSide = document.querySelector('#ai-side')?.value || 'b';
    if (!aiSide) aiSide = Math.random() > 0.5 ? 'w' : 'b';
    aiLevel = document.querySelector('#ai-level')?.value || 'medium';
    if (state.turn === aiSide) triggerAIMove();
  });

  document.querySelector('#board-theme')?.addEventListener('change', renderBoard);
  document.querySelector('#btn-space')?.addEventListener('click', () => document.body.classList.toggle('space'));
  document.querySelector('#time-control')?.addEventListener('change', e => {
    const minutes = Number(e.target.value);
    timers = { w: minutes * 60, b: minutes * 60 };
    resetClock();
  });
}

function triggerAIMove() {
  setTimeout(() => {
    const move = chooseMove(state, aiLevel, aiSide);
    if (move) performMove(move);
  }, 200);
}

function resetClock() {
  clearInterval(clockInterval);
  clockInterval = setInterval(() => tickClock(), 1000);
}

function tickClock() {
  const player = state.turn;
  timers[player] -= 1;
  updateTimers();
  if (timers[player] <= 0) {
    clearInterval(clockInterval);
    alert(`${player === 'w' ? 'White' : 'Black'} ran out of time.`);
  }
}

function updateTimers() {
  const whiteEl = document.querySelector('#timer-white');
  const blackEl = document.querySelector('#timer-black');
  const format = v => {
    const m = Math.max(0, Math.floor(v / 60));
    const s = Math.max(0, v % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };
  if (whiteEl) whiteEl.textContent = format(timers.w);
  if (blackEl) blackEl.textContent = format(timers.b);
}

function wireChat() {
  const form = document.querySelector('#chat-form');
  const list = document.querySelector('#chat-log');
  if (!form || !list) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    const text = fd.get('message');
    if (!text) return;
    const row = document.createElement('div');
    row.className = 'chat-bubble';
    row.textContent = text;
    list.appendChild(row);
    list.scrollTop = list.scrollHeight;
    form.reset();
  });
}

function playTone(freq = 520, duration = 0.08) {
  const ctx = new (window.AudioContext || window.webkitAudioContext)();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = freq;
  osc.type = 'triangle';
  gain.gain.value = 0.08;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

window.addEventListener('DOMContentLoaded', () => {
  renderBoard();
  wireBoardClicks();
  wireControls();
  wireChat();
  updateMoveList();
  updateStatus('ok');
  updateTimers();
  resetClock();
});
