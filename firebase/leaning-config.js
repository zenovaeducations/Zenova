import {
  app,
  auth,
  db,
  storage
} from "./firebase-config.js";

// New Learning Platform uses the existing
// default Firestore database with separate collections.

export const learningDb = db;

export const learningAuth = auth;

export const crmDb = db;

export const learningStorage = storage;

export { app };
