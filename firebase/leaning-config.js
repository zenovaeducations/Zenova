
import {
  app,
  auth,
  db,
  storage
} from "./firebase-config.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

// Connect to the NEW named Firestore database.
// Do not connect to the old default database.
export const learningDb = getFirestore(
  app,
  "zenova-learning"
);

// Reuse existing Firebase services.
export const learningAuth = auth;
export const crmDb = db;
export const learningStorage = storage;

export { app };
