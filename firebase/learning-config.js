
import {
  app,
  auth,
  db,
  storage
} from "./firebase-config.js";

// ======================================
// ZENOVA LEARNING PLATFORM CONFIGURATION
// ======================================

// Use the existing default Firestore database.
// New platform data will use separate collections.

export const learningDb = db;

// Existing Firebase Authentication
export const learningAuth = auth;

// Existing CRM database connection
// Used to read crmDistricts.
export const crmDb = db;

// Existing Firebase Storage
export const learningStorage = storage;

// Export app
export { app };
