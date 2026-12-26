# Firebase: recovery and setup

## A. Recover the old project first

On 25 Dec 2026 the project `hiddentrails-ai` still had its `(default)` Firestore
database. It refused outside reads. Whether the documents are still inside can
only be seen from the console.

1. Open https://console.firebase.google.com with the Google account that created
   the project (check every teammate's account).
2. Open `hiddentrails-ai` > Firestore Database > Data.
3. If the data is there, open the Rules tab. If the rules contain an old date
   (`request.time < timestamp.date(...)`), test mode expired and the pages are
   blocked. Publishing `firestore.rules` from this repo replaces those rules.
4. Open Authentication and check that users are listed and Email/Password is on.
5. No console access? Look for `backend/config/serviceAccountKey.json` in an old
   project zip or VM. If the key is still valid, it can read all the data.
6. Documents deleted? They can only be restored if scheduled backups or
   point-in-time recovery were on before the deletion.

Copy the data out before running the backend against the old database:
creating an itinerary deletes some old `photoChallenges`.

## B. New project (only if A fails)

1. In the Firebase console create a project with a personal account.
2. Authentication > Sign-in method > enable Email/Password.
3. Firestore Database > Create database > production mode.
4. Project settings > Your apps > Web. Copy the `firebaseConfig` values into:
   auth, signup, dashboard, plantrips, itinerary, saved, rewards,
   photo-challenge and upload-gem (`.html`). `upload-gem.html` still has
   placeholder values, so it needs this even if the old project is recovered.
5. Project settings > Service accounts > Generate new private key. Save it as
   `backend/config/serviceAccountKey.json`. Never commit it.
6. Create `backend/.env` with `GROQ_API_KEY=...` and `ADMIN_KEY=...`.
7. Deploy rules and indexes from the repo root:

       npx firebase-tools login
       npx firebase-tools deploy --only firestore --project YOUR_PROJECT_ID

8. `cd backend && npm install && npm start`

Firestore creates a collection when its first document is written, so there are
no tables to create. Add `touristPlaces` through `admin.html`. Old accounts do not carry over to a new project.

## C. Schema

Taken from the code. Where the project report differs, the code wins.

### users/{uid} (document ID = Firebase Auth UID)
| Field | Type | Notes |
|---|---|---|
| name, email | string | |
| rewardPoints | number | report calls it `points` |
| level | string | Rookie, Explorer, Adventurer, Pro Traveler, Legend |
| levelNumber | number | set by backend |
| completedChallenges | string[] | challenge IDs |
| coupons | map[] | code, discount, brand, icon, at, sometimes cost, color, desc |
| createdAt | string (ISO) | |
| updatedAt | timestamp | set by backend |

Passwords are held by Firebase Auth. Do not store them here.

### users/{uid}/rewardHistory/{autoId}
| Field | Type | Notes |
|---|---|---|
| type | string | `photo_challenge` or `trip_reward` |
| points | number | |
| claimedAt | timestamp | used for daily and monthly caps |
| challengeId | string | photo_challenge only |
| tripStats | map | trip_reward only: totalDistanceKm, durationHours, uniquePOIs |

### trips/{autoId}
| Field | Type | Notes |
|---|---|---|
| userId | string | owner UID |
| destination, preference | string | |
| daysCount, budget, total_estimated_cost | number | |
| arrivalDate, returnDate | string or null | YYYY-MM-DD |
| days | map[] | day, title, morning, afternoon, evening, estimated_cost, image |
| hero_image | string | added by saved.html |
| createdAt, regeneratedAt | timestamp | |

### photoChallenges/{autoId} (two kinds of document)
Generated challenge: userId, destination, name, description, difficulty (string);
points, latitude, longitude (number); completed (boolean); image (string or null);
createdAt (timestamp).

Completion record: userId, challengeId (string); pointsAwarded,
landmarkMatchScore, livenessScore (number); completedAt (timestamp).

### coupons (not used any more)
The coupon store is `COUPON_STORE` in `backend/config/constants.js`. Redeemed
coupons are saved in `users/{uid}.coupons`.

### gpsLogs/{autoId}
userId (string); latitude, longitude (number); timestamp, loggedAt (timestamp).

### touristPlaces/{autoId}
name, location, imageUrl, description, difficulty (string); latitude, longitude,
points (number); tags (string[]); createdAt, updatedAt (timestamp).

### pois/{autoId}
name, location, category, description, uploadedBy (string); latitude, longitude
(number or null); verified (boolean); createdAt (string, ISO).
