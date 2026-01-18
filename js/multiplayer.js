// multiplayer.js - mock frontend lobby
const ROOM_KEY = 'nc_rooms';

function loadRooms() {
  const raw = localStorage.getItem(ROOM_KEY);
  return raw ? JSON.parse(raw) : [];
}

function saveRooms(list) {
  localStorage.setItem(ROOM_KEY, JSON.stringify(list));
}

function seedRooms() {
  if (loadRooms().length) return;
  saveRooms([
    { code: 'GALAXY', host: 'NovaKnight', players: 1 },
    { code: 'NEBULA', host: 'OrbitalBishop', players: 2 }
  ]);
}

function renderRooms() {
  const container = document.querySelector('#rooms');
  if (!container) return;
  container.innerHTML = '';
  loadRooms().forEach(room => {
    const card = document.createElement('div');
    card.className = 'glass-card p-4 rounded-xl flex items-center justify-between';
    card.innerHTML = `
      <div>
        <div class="font-semibold">${room.code}</div>
        <div class="text-xs text-slate-400">Host: ${room.host}</div>
      </div>
      <div class="flex items-center gap-2">
        <span class="text-sm text-cyan-200">${room.players}/2</span>
        <button data-join="${room.code}" class="px-3 py-2 rounded-lg bg-cyan-500/20 text-cyan-100">Join</button>
      </div>`;
    container.appendChild(card);
  });
}

function wireLobbyForms() {
  document.querySelector('#create-room')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const code = (fd.get('code') || '').toString().toUpperCase() || `ROOM${Math.floor(Math.random() * 9999)}`;
    const rooms = loadRooms();
    rooms.push({ code, host: 'You', players: 1 });
    saveRooms(rooms);
    renderRooms();
    alert('Room created (mock). Share code: ' + code);
    e.target.reset();
  });
  document.querySelector('#join-room')?.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const code = (fd.get('code') || '').toString().toUpperCase();
    const rooms = loadRooms();
    const room = rooms.find(r => r.code === code);
    if (!room) return alert('Room not found (mock).');
    room.players = Math.min(2, room.players + 1);
    saveRooms(rooms);
    renderRooms();
    alert('Joined room ' + code + ' (mock).');
  });
  document.querySelector('#rooms')?.addEventListener('click', e => {
    const btn = e.target;
    if (!btn.dataset.join) return;
    alert('Joined room ' + btn.dataset.join + ' (mock).');
  });
}

window.addEventListener('DOMContentLoaded', () => {
  seedRooms();
  renderRooms();
  wireLobbyForms();
});
