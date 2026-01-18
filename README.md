# NaughtyChess 🎮♟️

A modern, feature-rich chess website with **real Firebase integration** for authentication and data persistence. Built with vanilla JavaScript and Tailwind CSS.

## ✨ Features

### 🔐 Authentication (Real Firebase)
- Email/password login and registration
- Password reset via email
- Persistent sessions across browser refreshes
- **Login required to play** - no guest mode

### 📊 Real Data (Firebase Firestore)
- User profiles stored in Firestore
- **Rating system**: Everyone starts at 500, +10 for wins, -10 for losses (minimum 100)
- Real friends system - search, add, accept/reject requests
- Game history tracked per user
- Leaderboard showing top players by rating
- Win streaks tracked

### 🎯 Game Modes
- **Play vs AI**: 4 difficulty levels (Easy, Medium, Hard, Master)
- **Local Match**: Play with a friend on same device
- **Online Multiplayer**: Create/join rooms with codes
- **Tournaments**: Create and join tournaments

### 🎨 Design
- Beautiful dark gradient UI with glass morphism
- Fully responsive (mobile, tablet, desktop)
- Back button on every page
- Smooth animations and transitions
- Mobile bottom navigation

## 📁 Project Structure

```
Chess/
├── index.html          # Landing page
├── login.html          # Login with Firebase Auth
├── register.html       # Registration with Firebase Auth  
├── forgot-password.html # Password reset
├── dashboard.html      # Main dashboard with stats, friends, games
├── play.html          # Game mode selection
├── game.html          # Chess board and gameplay
├── profile.html       # User profile and statistics
├── settings.html      # User settings
├── tournament.html    # Tournaments and leaderboard
├── multiplayer.html   # Online multiplayer lobby
├── js/
│   └── firebase-config.js  # Firebase SDK and all backend functions
├── css/
│   └── custom.css     # Custom styles
└── README.md
```

## 🔥 Firebase Setup

This project uses Firebase with the following services:

### Firebase Config (Already configured)
```javascript
const firebaseConfig = {
  apiKey: "AIzaSyAFrF2ndPtEHeh1mDVAPASi2otz2jkk8lA",
  authDomain: "naughtychess-238c9.firebaseapp.com",
  projectId: "naughtychess-238c9",
  storageBucket: "naughtychess-238c9.firebasestorage.app",
  messagingSenderId: "1098453501741",
  appId: "1:1098453501741:web:17c12d1b24ce62d2fe3a73"
};
```

### Required Firebase Console Setup

1. **Authentication**: Enable Email/Password sign-in method
2. **Firestore Database**: Create database in production or test mode

### Firestore Rules (For Development)
```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
```

### Firestore Collections

| Collection | Fields |
|------------|--------|
| `users` | uid, email, username, rating, wins, losses, draws, streak, bestStreak, friends[], friendRequests[], sentRequests[], status, createdAt |
| `games` | players[], winner, result, moves, createdAt |
| `tournaments` | name, maxPlayers, timeControl, participants[], status, createdBy, createdAt |

## 🚀 Running the Project

1. Simply open `index.html` in a web browser
2. No build step required - uses CDN for Tailwind and Firebase
3. Register an account to start playing

## 🎮 How to Play

1. **Register/Login** - Create an account or sign in
2. **Dashboard** - View your stats, friends, and recent games
3. **Play** - Choose a game mode (AI, Local, Online)
4. **Win Games** - Increase your rating (+10 per win)
5. **Add Friends** - Search and add other players
6. **Compete** - Join tournaments and climb the leaderboard

## 🏆 Rating System

- **Starting Rating**: 500
- **Win**: +10 rating
- **Loss**: -10 rating
- **Draw**: No change
- **Minimum Rating**: 100

## 📱 Responsive Design

- **Desktop**: Full sidebar navigation
- **Tablet**: Adapted layouts
- **Mobile**: Bottom navigation bar, touch-optimized

## 🛠️ Technologies Used

- **Frontend**: HTML5, Vanilla JavaScript (ES Modules)
- **Styling**: Tailwind CSS (CDN), Custom CSS
- **Backend**: Firebase Auth, Firebase Firestore
- **Fonts**: Space Grotesk (Google Fonts)

## 📝 Notes

- All data is stored in Firebase Firestore (real persistence)
- Authentication is required to access dashboard and play
- Game settings (sound, highlights) stored in localStorage
- Online multiplayer uses room codes for private games
