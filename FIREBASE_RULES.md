# Firebase Security Rules

The error "Missing or insufficient permissions" means your Firestore security rules are blocking writes.

## Go to Firebase Console and Update Rules

1. Go to: https://console.firebase.google.com/project/naughtychess-238c9/firestore/rules
2. Replace the rules with:

```javascript
rules_version = '2';

service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection - authenticated users can read all, write their own
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && request.auth.uid == userId;
      allow update: if request.auth != null;
    }
    
    // Challenges collection - authenticated users can read/write
    match /challenges/{challengeId} {
      allow read, write: if request.auth != null;
    }
    
    // Games collection - authenticated users can read/write
    match /games/{gameId} {
      allow read, write: if request.auth != null;
    }
    
    // Tournaments collection
    match /tournaments/{tournamentId} {
      allow read: if true;
      allow write: if request.auth != null;
    }
  }
}
```

3. Click "Publish"

## Quick Fix (For Development Only)

If you want to quickly test, use these permissive rules (NOT FOR PRODUCTION):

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

This allows any authenticated user to read/write any document.
