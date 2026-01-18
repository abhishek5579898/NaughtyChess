# Firebase Setup Guide - NaughtyChess

## 📋 Firebase Console Setup

### Step 1: Create Firebase Project
1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project"
3. Name it `naughtychess` or any name you prefer
4. Enable Google Analytics (optional)
5. Click "Create Project"

### Step 2: Enable Authentication
1. In Firebase Console, go to **Authentication**
2. Click "Get Started"
3. Go to **Sign-in method** tab
4. Enable **Email/Password** provider
5. Click Save

### Step 3: Create Firestore Database
1. Go to **Firestore Database**
2. Click "Create database"
3. Select **Start in production mode** (we'll add rules next)
4. Choose your preferred location (closest to your users)
5. Click Enable

---

## 🔒 Firestore Security Rules

Go to **Firestore Database → Rules** and paste these rules:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users collection - SIMPLE RULES
    match /users/{userId} {
      // Anyone can read user profiles
      allow read: if true;
      
      // Authenticated users can create their own profile
      allow create: if request.auth != null && request.auth.uid == userId;
      
      // Authenticated users can update any user (for friend requests)
      // In production, add more restrictions
      allow update: if request.auth != null;
    }
    
    // Games collection
    match /games/{gameId} {
      allow read: if request.auth != null;
      allow create: if request.auth != null;
      allow update: if request.auth != null;
    }
    
    // Tournaments collection
    match /tournaments/{tournamentId} {
      allow read: if true;
      allow create, update: if request.auth != null;
    }
    
    // Game rooms for multiplayer
    match /rooms/{roomId} {
      allow read: if true;
      allow create, update: if request.auth != null;
      allow delete: if request.auth != null;
    }
    
    // Global stats
    match /stats/global {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

Click **Publish** to save the rules.

---

## 📁 Collections Structure

The app automatically creates these collections when users interact:

### 1. `users` Collection
Each document ID = Firebase Auth UID

```javascript
{
  uid: "firebase-auth-uid",
  email: "user@example.com",
  username: "ChessMaster",
  rating: 500,           // Starting rating
  gamesPlayed: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  streak: 0,             // Current win streak
  bestStreak: 0,         // All-time best streak
  friends: [],           // Array of friend UIDs
  friendRequests: [],    // Array of pending request UIDs
  sentRequests: [],      // Array of sent request UIDs
  blockedUsers: [],      // Array of blocked UIDs
  tournamentsJoined: 0,
  status: "online",      // "online" or "offline"
  createdAt: Timestamp
}
```

### 2. `games` Collection
Auto-generated document IDs

```javascript
{
  player1: "user-uid",
  player2: "user-uid-or-AI",
  winner: "user-uid-or-null-for-draw",
  result: "win" | "loss" | "draw",
  mode: "ai" | "local" | "online",
  difficulty: "easy" | "medium" | "hard" | "expert",  // For AI games
  timeControl: 5,        // Minutes
  moves: 42,             // Total moves
  playedAt: Timestamp
}
```

### 3. `tournaments` Collection
Auto-generated document IDs

```javascript
{
  name: "Weekly Blitz",
  createdBy: "user-uid",
  maxPlayers: 16,
  timeControl: 5,        // Minutes
  status: "upcoming" | "active" | "completed",
  participants: ["uid1", "uid2", ...],
  participantDetails: [
    { uid: "uid1", username: "Player1", rating: 500 },
    { uid: "uid2", username: "Player2", rating: 600 }
  ],
  createdAt: Timestamp,
  startedAt: Timestamp | null,
  endedAt: Timestamp | null
}
```

### 4. `rooms` Collection
Document ID = 6-character room code

```javascript
{
  code: "ABC123",
  createdBy: "user-uid",
  player1: "user-uid",
  player2: null | "user-uid",
  timeControl: 5,
  status: "waiting" | "playing" | "finished",
  createdAt: Timestamp
}
```

### 5. `stats/global` Document
Single document for global statistics

```javascript
{
  totalUsers: 0,
  totalGames: 0,
  totalTournaments: 0,
  updatedAt: Timestamp
}
```

---

## 🔧 Update Firebase Config

After creating your Firebase project, update the config in `js/firebase-config.js`:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### How to get these values:
1. Go to Firebase Console
2. Click the gear icon → **Project Settings**
3. Scroll down to "Your apps"
4. Click the web icon `</>` to add a web app
5. Register the app (any name)
6. Copy the config values

---

## ✅ Testing Checklist

After setup, test these features:

- [ ] **Registration**: Create new account
- [ ] **Login**: Login with email/password
- [ ] **Profile**: View stats on dashboard
- [ ] **Play Game**: Play vs AI, check rating updates
- [ ] **Friends**: Search and add friends
- [ ] **Friend Requests**: Send/Accept/Reject
- [ ] **Tournaments**: Create and join tournaments
- [ ] **Leaderboard**: View top players

---

## 🚨 Common Issues

### "Permission denied" error
- Check Firestore rules are published
- Ensure user is logged in
- Check if the specific rule allows the operation

### Data not showing
- Check browser console for errors
- Verify Firebase config values are correct
- Check Firestore database has data

### Login not working
- Ensure Email/Password auth is enabled
- Check Firebase Auth settings

---

## 📊 Monitoring

In Firebase Console:
- **Authentication** → Users: See registered users
- **Firestore** → Data: See all collections and documents
- **Firestore** → Usage: Monitor reads/writes
- **Authentication** → Usage: Monitor auth operations

---

## 🎮 Rating System

- **Starting Rating**: 500
- **Win**: +10 rating
- **Loss**: -10 rating
- **Draw**: +0 rating
- **Minimum Rating**: 100 (cannot go below)

---

Happy coding! 🎉
