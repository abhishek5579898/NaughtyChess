// tournaments.js - mock tournament flows
const TOURNAMENT_KEY = 'nc_tournaments';

function loadTournaments() {
  const raw = localStorage.getItem(TOURNAMENT_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveTournaments(list) {
  localStorage.setItem(TOURNAMENT_KEY, JSON.stringify(list));
}

function seedTournaments() {
  if (loadTournaments().length) return;
  saveTournaments([
    { name: 'Galaxy Open', type: 'Rapid', slots: 64, filled: 32 },
    { name: 'Lunar Bullet Cup', type: 'Bullet', slots: 128, filled: 87 },
    { name: 'Aurora Masters', type: 'Blitz', slots: 96, filled: 48 }
  ]);
}

function renderTournaments() {
  const list = document.querySelector('#tournament-list');
  if (!list) return;
  list.innerHTML = '';
  loadTournaments().forEach((t, idx) => {
    const card = document.createElement('div');
    card.className = 'glass-card p-4 rounded-2xl flex flex-col gap-3';
    const pct = Math.round((t.filled / t.slots) * 100);
    card.innerHTML = `
      <div class="flex items-center justify-between">
        <div>
          <div class="text-lg font-semibold">${t.name}</div>
          <div class="text-xs text-slate-400">${t.type}</div>
        </div>
        <span class="text-sm text-cyan-200">${t.filled}/${t.slots}</span>
      </div>
      <div class="w-full bg-slate-800/60 h-2 rounded-full overflow-hidden">
        <div class="bg-cyan-400 h-full" style="width:${pct}%;"></div>
      </div>
      <button data-join="${idx}" class="px-4 py-2 rounded-xl bg-cyan-500/20 text-cyan-100">Join</button>
    `;
    list.appendChild(card);
  });
}

function wireTournamentActions() {
  const list = document.querySelector('#tournament-list');
  if (!list) return;
  list.addEventListener('click', e => {
    const btn = e.target;
    if (!btn.dataset.join) return;
    const tournaments = loadTournaments();
    const idx = Number(btn.dataset.join);
    if (tournaments[idx].filled < tournaments[idx].slots) {
      tournaments[idx].filled += 1;
      saveTournaments(tournaments);
      renderTournaments();
      alert('Joined ' + tournaments[idx].name + ' (mock).');
    }
  });
}

function wireCreateTournament() {
  const form = document.querySelector('#create-tournament');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    const name = fd.get('name');
    const type = fd.get('type');
    const slots = Number(fd.get('slots')) || 32;
    const tournaments = loadTournaments();
    tournaments.push({ name, type, slots, filled: 1 });
    saveTournaments(tournaments);
    renderTournaments();
    form.reset();
  });
}

window.addEventListener('DOMContentLoaded', () => {
  seedTournaments();
  renderTournaments();
  wireTournamentActions();
  wireCreateTournament();
});

export { renderTournaments };
