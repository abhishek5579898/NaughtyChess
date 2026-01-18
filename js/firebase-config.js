// firebase-config.js - Complete Firebase integration
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js';
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signOut,
  updateProfile
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js';
import {
  getFirestore,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  collection,
  query,
  where,
  orderBy,
  limit,
  addDoc,
  arrayUnion,
  arrayRemove,
  increment,
  serverTimestamp,
  Timestamp,
  enableNetwork,
  disableNetwork,
  onSnapshot,
  writeBatch,
  documentId
} from 'https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js';

// Firebase Config
const firebaseConfig = {
  apiKey: "AIzaSyAFrF2ndPtEHeh1mDVAPASi2otz2jkk8lA",
  authDomain: "naughtychess-238c9.firebaseapp.com",
  projectId: "naughtychess-238c9",
  storageBucket: "naughtychess-238c9.firebasestorage.app",
  messagingSenderId: "327958104274",
  appId: "1:327958104274:web:6ec059199bec9c0c2bc50b",
  measurementId: "G-X9P371CB9Z"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Enable network for fastest sync
enableNetwork(db).catch(() => { });

// ===================== FAST AUTH CACHE =====================
const AUTH_CACHE_KEY = 'nc_auth_cache';
const PROFILE_CACHE_KEY = 'nc_profile_cache';
const CACHE_TTL = 300000; // 5 min for profile

// Save auth state to localStorage for instant check on page load
function cacheAuthState(user) {
  if (user) {
    localStorage.setItem(AUTH_CACHE_KEY, JSON.stringify({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName,
      ts: Date.now()
    }));
  } else {
    localStorage.removeItem(AUTH_CACHE_KEY);
    sessionStorage.removeItem(PROFILE_CACHE_KEY);
  }
}

// Get cached auth (for instant redirect check)
export function getCachedAuth() {
  try {
    const cached = localStorage.getItem(AUTH_CACHE_KEY);
    if (cached) {
      const data = JSON.parse(cached);
      // Auth cache valid for 24 hours
      if (Date.now() - data.ts < 86400000) return data;
    }
  } catch (e) { }
  return null;
}

// Cache profile for instant display
export function cacheProfile(profile) {
  try {
    sessionStorage.setItem(PROFILE_CACHE_KEY, JSON.stringify({
      data: profile,
      ts: Date.now()
    }));
  } catch (e) { }
}

// Get cached profile
export function getCachedProfile() {
  try {
    const cached = sessionStorage.getItem(PROFILE_CACHE_KEY);
    if (cached) {
      const { data, ts } = JSON.parse(cached);
      if (Date.now() - ts < CACHE_TTL) return data;
    }
  } catch (e) { }
  return null;
}

// Fast auth check - returns cached user immediately, then real auth
export function onAuthChange(callback) {
  // Immediate: check cache
  const cached = getCachedAuth();
  if (cached) {
    // Call with cached data immediately
    callback({ uid: cached.uid, email: cached.email, displayName: cached.displayName, _cached: true });
  }

  // Then listen for real auth
  return onAuthStateChanged(auth, (user) => {
    cacheAuthState(user);
    callback(user);
  });
}

// ===================== AUTH FUNCTIONS =====================

export async function registerUser(email, password, username) {
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    await updateProfile(user, { displayName: username });

    // Create user document in Firestore
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      email: email,
      username: username,
      usernameLower: username.toLowerCase(),
      rating: 500,
      gamesPlayed: 0,
      wins: 0,
      losses: 0,
      draws: 0,
      streak: 0,
      bestStreak: 0,
      friends: [],
      friendRequests: [],
      sentRequests: [],
      blocked: [],
      tournamentsJoined: 0,
      tournamentsWon: 0,
      status: 'online',
      memberSince: new Date().toISOString(),
      createdAt: serverTimestamp(),
      lastSeen: serverTimestamp()
    });

    // Update global stats
    await updateGlobalStats('totalUsers', 1);

    return { success: true, user };
  } catch (error) {
    console.error('Register error:', error);
    return { success: false, error: error.message };
  }
}

export async function loginUser(email, password) {
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;

    // Cache auth state immediately
    cacheAuthState(user);

    // Check if user document exists, create if not (for old users)
    const userDoc = await getDoc(doc(db, 'users', user.uid));

    let profileData;
    if (!userDoc.exists()) {
      // Create user document for existing Auth users
      profileData = {
        uid: user.uid,
        email: user.email,
        username: user.displayName || user.email.split('@')[0],
        usernameLower: (user.displayName || user.email.split('@')[0]).toLowerCase(),
        rating: 500,
        gamesPlayed: 0,
        wins: 0,
        losses: 0,
        draws: 0,
        streak: 0,
        bestStreak: 0,
        friends: [],
        friendRequests: [],
        sentRequests: [],
        blocked: [],
        tournamentsJoined: 0,
        tournamentsWon: 0,
        status: 'online',
        memberSince: new Date().toISOString(),
        createdAt: serverTimestamp(),
        lastSeen: serverTimestamp()
      };
      await setDoc(doc(db, 'users', user.uid), profileData);
    } else {
      profileData = userDoc.data();
      // Update status for existing users
      await updateDoc(doc(db, 'users', user.uid), {
        status: 'online',
        lastSeen: serverTimestamp()
      });
    }

    // Cache profile for instant display on next pages
    cacheProfile(profileData);

    return { success: true, user: userCredential.user };
  } catch (error) {
    console.error('Login error:', error);
    return { success: false, error: error.message };
  }
}

export async function logoutUser() {
  try {
    const user = auth.currentUser;
    if (user) {
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          status: 'offline',
          lastSeen: serverTimestamp()
        });
      } catch (e) {
        console.log('Could not update status');
      }
    }
    // Clear cached auth and profile
    localStorage.removeItem(AUTH_CACHE_KEY);
    sessionStorage.removeItem(PROFILE_CACHE_KEY);
    await signOut(auth);
    return { success: true };
  } catch (error) {
    console.error('Logout error:', error);
    return { success: false, error: error.message };
  }
}

export async function resetPassword(email) {
  try {
    await sendPasswordResetEmail(auth, email);
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export function getCurrentUser() {
  return auth.currentUser;
}

// NOTE: onAuthChange is already exported above with caching support

// ===================== USER PROFILE =====================

export async function getUserProfile(uid, useCache = true) {
  // Try cache first for speed
  if (useCache) {
    const cached = getCachedProfile();
    if (cached && cached.uid === uid) {
      return { success: true, data: cached, fromCache: true };
    }
  }

  try {
    const docSnap = await getDoc(doc(db, 'users', uid));
    if (docSnap.exists()) {
      const data = docSnap.data();
      cacheProfile(data);
      return { success: true, data };
    }
    return { success: false, error: 'User not found' };
  } catch (error) {
    console.error('Get profile error:', error);
    return { success: false, error: error.message };
  }
}

export async function updateUserProfile(uid, data) {
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...data,
      lastSeen: serverTimestamp()
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function searchUsers(searchTerm) {
  try {
    // Get all users and filter client-side for case-insensitive search
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);
    const users = [];
    const searchLower = searchTerm.toLowerCase();

    querySnapshot.forEach((doc) => {
      const userData = doc.data();
      // Case-insensitive partial match
      if (userData.username && userData.username.toLowerCase().includes(searchLower)) {
        users.push(userData);
      }
    });

    return { success: true, users };
  } catch (error) {
    console.error('Search error:', error);
    return { success: false, error: error.message, users: [] };
  }
}

export async function getAllUsers() {
  try {
    const usersRef = collection(db, 'users');
    const querySnapshot = await getDocs(usersRef);
    const users = [];
    querySnapshot.forEach((doc) => {
      users.push(doc.data());
    });
    return { success: true, users };
  } catch (error) {
    return { success: false, error: error.message, users: [] };
  }
}

// ===================== FRIENDS SYSTEM =====================

export async function sendFriendRequest(fromUid, toUid) {
  try {
    // Check if already friends or request exists
    const fromDoc = await getDoc(doc(db, 'users', fromUid));
    const fromData = fromDoc.data();

    if (fromData.friends?.includes(toUid)) {
      return { success: false, error: 'Already friends' };
    }
    if (fromData.sentRequests?.includes(toUid)) {
      return { success: false, error: 'Request already sent' };
    }
    if (fromData.blocked?.includes(toUid)) {
      return { success: false, error: 'User is blocked' };
    }

    await updateDoc(doc(db, 'users', toUid), {
      friendRequests: arrayUnion(fromUid)
    });
    await updateDoc(doc(db, 'users', fromUid), {
      sentRequests: arrayUnion(toUid)
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function acceptFriendRequest(currentUid, fromUid) {
  try {
    await updateDoc(doc(db, 'users', currentUid), {
      friends: arrayUnion(fromUid),
      friendRequests: arrayRemove(fromUid)
    });
    await updateDoc(doc(db, 'users', fromUid), {
      friends: arrayUnion(currentUid),
      sentRequests: arrayRemove(currentUid)
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function rejectFriendRequest(currentUid, fromUid) {
  try {
    await updateDoc(doc(db, 'users', currentUid), {
      friendRequests: arrayRemove(fromUid)
    });
    await updateDoc(doc(db, 'users', fromUid), {
      sentRequests: arrayRemove(currentUid)
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function removeFriend(currentUid, friendUid) {
  try {
    await updateDoc(doc(db, 'users', currentUid), {
      friends: arrayRemove(friendUid)
    });
    await updateDoc(doc(db, 'users', friendUid), {
      friends: arrayRemove(currentUid)
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function blockUser(currentUid, blockUid) {
  try {
    await updateDoc(doc(db, 'users', currentUid), {
      blocked: arrayUnion(blockUid),
      friends: arrayRemove(blockUid),
      friendRequests: arrayRemove(blockUid),
      sentRequests: arrayRemove(blockUid)
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function getFriendsList(uid) {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (!userDoc.exists()) return { success: false, friends: [] };

    const friendIds = userDoc.data().friends || [];
    if (friendIds.length === 0) return { success: true, friends: [] };

    // Batch fetch all friends in parallel for speed
    const friendPromises = friendIds.map(fid => getDoc(doc(db, 'users', fid)));
    const friendDocs = await Promise.all(friendPromises);

    const friends = friendDocs
      .filter(d => d.exists())
      .map(d => d.data());

    return { success: true, friends };
  } catch (error) {
    return { success: false, error: error.message, friends: [] };
  }
}

export async function getFriendRequests(uid) {
  try {
    const userDoc = await getDoc(doc(db, 'users', uid));
    if (!userDoc.exists()) return { success: false, requests: [] };

    const requestIds = userDoc.data().friendRequests || [];
    if (requestIds.length === 0) return { success: true, requests: [] };

    // Batch fetch all requests in parallel for speed
    const requestPromises = requestIds.map(rid => getDoc(doc(db, 'users', rid)));
    const requestDocs = await Promise.all(requestPromises);

    const requests = requestDocs
      .filter(d => d.exists())
      .map(d => d.data());

    return { success: true, requests };
  } catch (error) {
    return { success: false, error: error.message, requests: [] };
  }
}

// ===================== GAME FUNCTIONS =====================

export async function saveGameResult(player1Uid, player2Uid, winnerId, gameType = 'ai') {
  try {
    const isDraw = winnerId === 'draw';
    const loserId = isDraw ? null : (winnerId === player1Uid ? player2Uid : player1Uid);

    // Save game record
    const gameData = {
      player1: player1Uid,
      player2: player2Uid || 'AI',
      winner: winnerId,
      result: isDraw ? 'draw' : 'win',
      gameType: gameType,
      playedAt: serverTimestamp()
    };

    await addDoc(collection(db, 'games'), gameData);

    // Update global stats
    await updateGlobalStats('totalGames', 1);

    if (isDraw) {
      await updateDoc(doc(db, 'users', player1Uid), {
        gamesPlayed: increment(1),
        draws: increment(1),
        streak: 0
      });
      if (player2Uid && player2Uid !== 'AI') {
        await updateDoc(doc(db, 'users', player2Uid), {
          gamesPlayed: increment(1),
          draws: increment(1),
          streak: 0
        });
      }
    } else {
      // Winner updates
      const winnerDoc = await getDoc(doc(db, 'users', winnerId));
      const winnerData = winnerDoc.data();
      const newStreak = (winnerData.streak || 0) + 1;
      const bestStreak = Math.max(newStreak, winnerData.bestStreak || 0);

      await updateDoc(doc(db, 'users', winnerId), {
        rating: increment(10),
        gamesPlayed: increment(1),
        wins: increment(1),
        streak: newStreak,
        bestStreak: bestStreak
      });

      // Loser updates (if not AI)
      if (loserId && loserId !== 'AI') {
        const loserDoc = await getDoc(doc(db, 'users', loserId));
        const loserData = loserDoc.data();
        const newRating = Math.max(100, (loserData.rating || 500) - 10);

        await updateDoc(doc(db, 'users', loserId), {
          rating: newRating,
          gamesPlayed: increment(1),
          losses: increment(1),
          streak: 0
        });
      }
    }

    return { success: true };
  } catch (error) {
    console.error('Save game error:', error);
    return { success: false, error: error.message };
  }
}

export async function getRecentGames(uid, limitCount = 10) {
  try {
    const gamesRef = collection(db, 'games');

    // Get games where user is player1
    const q1 = query(
      gamesRef,
      where('player1', '==', uid),
      orderBy('playedAt', 'desc'),
      limit(limitCount)
    );

    // Get games where user is player2
    const q2 = query(
      gamesRef,
      where('player2', '==', uid),
      orderBy('playedAt', 'desc'),
      limit(limitCount)
    );

    // Also get games with 'players' array (for online games compatibility)
    const q3 = query(
      gamesRef,
      where('players', 'array-contains', uid),
      orderBy('playedAt', 'desc'),
      limit(limitCount)
    );

    const [snap1, snap2, snap3] = await Promise.all([getDocs(q1), getDocs(q2), getDocs(q3)]);

    // Use Map to deduplicate by game ID
    const gamesMap = new Map();
    snap1.forEach(doc => gamesMap.set(doc.id, { id: doc.id, ...doc.data() }));
    snap2.forEach(doc => gamesMap.set(doc.id, { id: doc.id, ...doc.data() }));
    snap3.forEach(doc => gamesMap.set(doc.id, { id: doc.id, ...doc.data() }));

    const games = Array.from(gamesMap.values());

    // Sort and limit
    games.sort((a, b) => {
      const timeA = a.playedAt?.seconds || a.createdAt?.seconds || 0;
      const timeB = b.playedAt?.seconds || b.createdAt?.seconds || 0;
      return timeB - timeA;
    });

    return { success: true, games: games.slice(0, limitCount) };
  } catch (error) {
    console.error('Get games error:', error);
    return { success: false, error: error.message, games: [] };
  }
}

// ===================== TOURNAMENT FUNCTIONS =====================

export async function createTournament(data) {
  try {
    const tournamentRef = await addDoc(collection(db, 'tournaments'), {
      name: data.name,
      type: data.type || 'knockout',
      maxPlayers: data.maxPlayers || 8,
      timeControl: data.timeControl || 10,
      participants: [data.creatorUid],
      participantDetails: [{
        uid: data.creatorUid,
        username: data.creatorUsername,
        rating: data.creatorRating || 500,
        joinedAt: Timestamp.now()
      }],
      createdBy: data.creatorUid,
      status: 'open',
      prizePool: data.prizePool || 0,
      rounds: [],
      winner: null,
      createdAt: serverTimestamp()
    });

    // Update user's tournament count
    await updateDoc(doc(db, 'users', data.creatorUid), {
      tournamentsJoined: increment(1)
    });

    await updateGlobalStats('totalTournaments', 1);

    return { success: true, id: tournamentRef.id };
  } catch (error) {
    console.error('Create tournament error:', error);
    return { success: false, error: error.message };
  }
}

export async function joinTournament(tournamentId, uid, username, rating) {
  try {
    const tournamentDoc = await getDoc(doc(db, 'tournaments', tournamentId));
    if (!tournamentDoc.exists()) {
      return { success: false, error: 'Tournament not found' };
    }

    const data = tournamentDoc.data();

    if (data.status !== 'open') {
      return { success: false, error: 'Tournament is not open' };
    }
    if (data.participants.length >= data.maxPlayers) {
      return { success: false, error: 'Tournament is full' };
    }
    if (data.participants.includes(uid)) {
      return { success: false, error: 'Already joined' };
    }

    await updateDoc(doc(db, 'tournaments', tournamentId), {
      participants: arrayUnion(uid),
      participantDetails: arrayUnion({
        uid: uid,
        username: username,
        rating: rating || 500,
        joinedAt: Timestamp.now()
      })
    });

    // Update user's tournament count
    await updateDoc(doc(db, 'users', uid), {
      tournamentsJoined: increment(1)
    });

    // Auto-start if full
    const updatedDoc = await getDoc(doc(db, 'tournaments', tournamentId));
    if (updatedDoc.data().participants.length >= data.maxPlayers) {
      await updateDoc(doc(db, 'tournaments', tournamentId), {
        status: 'active'
      });
    }

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function leaveTournament(tournamentId, uid) {
  try {
    const tournamentDoc = await getDoc(doc(db, 'tournaments', tournamentId));
    if (!tournamentDoc.exists()) {
      return { success: false, error: 'Tournament not found' };
    }

    const data = tournamentDoc.data();
    if (data.status !== 'open') {
      return { success: false, error: 'Cannot leave active tournament' };
    }

    const newParticipantDetails = data.participantDetails.filter(p => p.uid !== uid);

    await updateDoc(doc(db, 'tournaments', tournamentId), {
      participants: arrayRemove(uid),
      participantDetails: newParticipantDetails
    });

    await updateDoc(doc(db, 'users', uid), {
      tournamentsJoined: increment(-1)
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function getTournaments(statusFilter = null) {
  try {
    const tournamentsRef = collection(db, 'tournaments');
    let q;

    if (statusFilter) {
      q = query(tournamentsRef, where('status', '==', statusFilter), orderBy('createdAt', 'desc'));
    } else {
      q = query(tournamentsRef, orderBy('createdAt', 'desc'), limit(50));
    }

    const querySnapshot = await getDocs(q);
    const tournaments = [];
    querySnapshot.forEach((doc) => {
      tournaments.push({ id: doc.id, ...doc.data() });
    });
    return { success: true, tournaments };
  } catch (error) {
    console.error('Get tournaments error:', error);
    return { success: false, error: error.message, tournaments: [] };
  }
}

export async function getTournamentById(id) {
  try {
    const docSnap = await getDoc(doc(db, 'tournaments', id));
    if (docSnap.exists()) {
      return { success: true, tournament: { id: docSnap.id, ...docSnap.data() } };
    }
    return { success: false, error: 'Tournament not found' };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ===================== LEADERBOARD =====================

export async function getLeaderboard(limitCount = 20) {
  try {
    const usersRef = collection(db, 'users');
    const q = query(usersRef, orderBy('rating', 'desc'), limit(limitCount));
    const querySnapshot = await getDocs(q);
    const leaderboard = [];
    querySnapshot.forEach((doc) => {
      const data = doc.data();
      leaderboard.push({
        uid: data.uid,
        username: data.username,
        rating: data.rating || 500,
        wins: data.wins || 0,
        losses: data.losses || 0,
        draws: data.draws || 0,
        streak: data.streak || 0,
        bestStreak: data.bestStreak || 0,
        gamesPlayed: data.gamesPlayed || 0,
        status: data.status || 'offline'
      });
    });
    return { success: true, leaderboard };
  } catch (error) {
    console.error('Leaderboard error:', error);
    return { success: false, error: error.message, leaderboard: [] };
  }
}

// ===================== GLOBAL STATS =====================

async function updateGlobalStats(field, value) {
  try {
    const statsRef = doc(db, 'stats', 'global');
    const statsDoc = await getDoc(statsRef);

    if (statsDoc.exists()) {
      await updateDoc(statsRef, {
        [field]: increment(value),
        lastUpdated: serverTimestamp()
      });
    } else {
      await setDoc(statsRef, {
        totalUsers: field === 'totalUsers' ? value : 0,
        totalGames: field === 'totalGames' ? value : 0,
        totalTournaments: field === 'totalTournaments' ? value : 0,
        lastUpdated: serverTimestamp()
      });
    }
  } catch (error) {
    console.error('Update stats error:', error);
  }
}

export async function getGlobalStats() {
  try {
    const statsRef = doc(db, 'stats', 'global');
    const statsDoc = await getDoc(statsRef);

    if (statsDoc.exists()) {
      return { success: true, stats: statsDoc.data() };
    }

    // Return defaults
    return {
      success: true,
      stats: {
        totalUsers: 0,
        totalGames: 0,
        totalTournaments: 0
      }
    };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// ===================== MULTIPLAYER ROOMS =====================

export async function createGameRoom(hostUid, hostUsername, hostRating, timeControl) {
  try {
    const roomCode = Math.random().toString(36).substring(2, 8).toUpperCase();

    const roomRef = await addDoc(collection(db, 'rooms'), {
      code: roomCode,
      host: {
        uid: hostUid,
        username: hostUsername,
        rating: hostRating
      },
      guest: null,
      timeControl: timeControl || 10,
      status: 'waiting',
      createdAt: serverTimestamp()
    });

    return { success: true, roomId: roomRef.id, code: roomCode };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function joinGameRoom(roomCode, guestUid, guestUsername, guestRating) {
  try {
    const roomsRef = collection(db, 'rooms');
    const q = query(roomsRef, where('code', '==', roomCode.toUpperCase()), where('status', '==', 'waiting'));
    const querySnapshot = await getDocs(q);

    if (querySnapshot.empty) {
      return { success: false, error: 'Room not found or already started' };
    }

    const roomDoc = querySnapshot.docs[0];
    const roomData = roomDoc.data();

    if (roomData.host.uid === guestUid) {
      return { success: false, error: 'Cannot join your own room' };
    }

    await updateDoc(doc(db, 'rooms', roomDoc.id), {
      guest: {
        uid: guestUid,
        username: guestUsername,
        rating: guestRating
      },
      status: 'playing'
    });

    return { success: true, roomId: roomDoc.id, roomData: { ...roomData, id: roomDoc.id } };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

export async function getRoom(roomId) {
  try {
    const roomDoc = await getDoc(doc(db, 'rooms', roomId));
    if (roomDoc.exists()) {
      return { success: true, room: { id: roomDoc.id, ...roomDoc.data() } };
    }
    return { success: false, error: 'Room not found' };
  } catch (error) {
    return { success: false, error: error.message };
  }
}

// Export auth and db for direct access if needed
export { auth, db };
