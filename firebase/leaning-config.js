// Zenova Learning Platform Firebase connection.
// Reuses the existing Firebase app and Auth,
// while connecting to a NEW named Firestore database.
// The existing firebase-config.js and default database remain unchanged.

import {
  app,
  auth,
  db as crmDb,
  storage
} from "./firebase-config.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

export const learningDb = getFirestore(app, "zenova-learning");

export {
  app,
  auth,
  crmDb,
  storage
};
