// ui.js - site-wide UI helpers (theme, nav, cards, spacing)
const THEME_KEY = 'nc_theme';
const BOARD_THEME_KEY = 'nc_board_theme';

function applyTheme(theme) {
  document.body.classList.remove('light', 'space');
  if (theme === 'light') document.body.classList.add('light');
  if (theme === 'space') document.body.classList.add('space');
  localStorage.setItem(THEME_KEY, theme);
}

function loadTheme() {
  const saved = localStorage.getItem(THEME_KEY) || 'dark';
  applyTheme(saved);
  const toggles = document.querySelectorAll('[data-theme-toggle]');
  toggles.forEach(btn => {
    btn.textContent = saved === 'light' ? 'Dark Mode' : 'Light Mode';
  });
}

function wireThemeToggle() {
  document.querySelectorAll('[data-theme-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const current = localStorage.getItem(THEME_KEY) || 'dark';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      btn.textContent = next === 'light' ? 'Dark Mode' : 'Light Mode';
    });
  });
  document.querySelectorAll('[data-space-toggle]').forEach(btn => {
    btn.addEventListener('click', () => {
      const current = localStorage.getItem(THEME_KEY) || 'dark';
      const next = current === 'space' ? 'dark' : 'space';
      applyTheme(next);
    });
  });
}

function wireMobileNav() {
  const burger = document.querySelector('#mobile-menu');
  const panel = document.querySelector('#mobile-panel');
  if (!burger || !panel) return;
  burger.addEventListener('click', () => {
    panel.classList.toggle('hidden');
  });
}

function setBoardTheme(theme) {
  localStorage.setItem(BOARD_THEME_KEY, theme);
  document.body.setAttribute('data-board-theme', theme);
}

function loadBoardTheme() {
  const theme = localStorage.getItem(BOARD_THEME_KEY) || 'classic';
  document.body.setAttribute('data-board-theme', theme);
  return theme;
}

function wireBoardThemeSelector() {
  const select = document.querySelector('#board-theme');
  if (!select) return;
  select.value = loadBoardTheme();
  select.addEventListener('change', () => {
    setBoardTheme(select.value);
    document.dispatchEvent(new CustomEvent('board-theme-changed', { detail: select.value }));
  });
}

function mountHeroBoardAnimation() {
  const board = document.querySelector('[data-hero-board]');
  if (!board) return;
  if (!board.querySelector('.mini-square')) {
    for (let i = 0; i < 64; i++) {
      const sq = document.createElement('div');
      sq.className = `mini-square aspect-square rounded-md ${((i + Math.floor(i / 8)) % 2 === 0) ? 'bg-slate-700' : 'bg-slate-900'}`;
      board.appendChild(sq);
    }
  }
  const nodes = Array.from(board.querySelectorAll('.mini-square'));
  nodes.forEach((sq, idx) => {
    setTimeout(() => {
      sq.classList.add('bg-cyan-400');
      setTimeout(() => sq.classList.remove('bg-cyan-400'), 800);
    }, idx * 60);
  });
  setInterval(() => {
    nodes.forEach((sq, idx) => {
      setTimeout(() => sq.classList.toggle('bg-cyan-400'), idx * 40);
    });
  }, 3200);
}

window.addEventListener('DOMContentLoaded', () => {
  loadTheme();
  loadBoardTheme();
  wireThemeToggle();
  wireMobileNav();
  wireBoardThemeSelector();
  mountHeroBoardAnimation();
});

export { applyTheme, loadTheme, setBoardTheme, loadBoardTheme };
