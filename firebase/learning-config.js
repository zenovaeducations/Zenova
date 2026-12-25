
import {
  app,
  auth,
  db,
  storage
} from "./firebase-config.js";

// Shared existing Firebase services
export const learningDb = db;
export const learningAuth = auth;
export const learningStorage = storage;

// Existing CRM connection
export const crmDb = db;

export { app };
