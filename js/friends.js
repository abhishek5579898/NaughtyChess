// friends.js - mock friends system: search, add, accept, block, challenge
const FRIENDS_KEY = 'nc_friends';

function loadFriends() {
  const raw = localStorage.getItem(FRIENDS_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveFriends(list) {
  localStorage.setItem(FRIENDS_KEY, JSON.stringify(list));
}

function seedFriends() {
  const existing = loadFriends();
  if (existing.length) return existing;
  const sample = [
    { username: 'NovaKnight', status: 'online', relation: 'friend' },
    { username: 'GalaxyRook', status: 'offline', relation: 'pending-in' },
    { username: 'OrbitalBishop', status: 'online', relation: 'pending-out' }
  ];
  saveFriends(sample);
  return sample;
}

function renderFriends() {
  const container = document.querySelector('#friends-list');
  if (!container) return;
  const friends = loadFriends();
  container.innerHTML = '';
  friends.forEach((f, idx) => {
    const row = document.createElement('div');
    row.className = 'flex items-center justify-between p-3 rounded-xl bg-slate-800/50 border border-white/5';
    row.innerHTML = `
      <div>
        <div class="font-semibold">${f.username}</div>
        <div class="text-xs text-slate-400">${f.status}</div>
      </div>
      <div class="flex gap-2 text-sm">
        ${f.relation === 'friend' ? `<button data-challenge="${idx}" class="px-3 py-1 rounded-lg bg-cyan-500/20 text-cyan-200">Challenge</button>` : ''}
        ${f.relation === 'pending-in' ? `<button data-accept="${idx}" class="px-3 py-1 rounded-lg bg-emerald-500/20 text-emerald-200">Accept</button>` : ''}
        ${f.relation === 'pending-out' ? `<span class="px-3 py-1 rounded-lg bg-amber-500/20 text-amber-100">Pending</span>` : ''}
        <button data-block="${idx}" class="px-3 py-1 rounded-lg bg-red-500/10 text-red-200">Block</button>
      </div>`;
    container.appendChild(row);
  });
}

function wireFriendActions() {
  const container = document.querySelector('#friends-list');
  if (!container) return;
  container.addEventListener('click', e => {
    const target = e.target;
    const friends = loadFriends();
    if (target.dataset.accept) {
      const idx = Number(target.dataset.accept);
      friends[idx].relation = 'friend';
      friends[idx].status = 'online';
      saveFriends(friends);
      renderFriends();
    }
    if (target.dataset.block) {
      const idx = Number(target.dataset.block);
      friends.splice(idx, 1);
      saveFriends(friends);
      renderFriends();
    }
    if (target.dataset.challenge) {
      alert('Challenge sent to ' + friends[Number(target.dataset.challenge)].username + '! (mock)');
    }
  });
}

function wireFriendSearch() {
  const form = document.querySelector('#friend-search');
  if (!form) return;
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    const query = (fd.get('query') || '').toString();
    if (!query.trim()) return;
    const friends = loadFriends();
    friends.push({ username: query, status: 'online', relation: 'pending-out' });
    saveFriends(friends);
    renderFriends();
    form.reset();
  });
}

window.addEventListener('DOMContentLoaded', () => {
  seedFriends();
  renderFriends();
  wireFriendActions();
  wireFriendSearch();
});

export { renderFriends, seedFriends };
