import mongoose from 'mongoose';
import { env } from './env.js';

let lastDatabaseError = '';

export async function connectDatabase() {
  if (!env.mongodbUri) {
    lastDatabaseError = 'MONGODB_URI is not set in server/.env.';
    console.warn('[db] MONGODB_URI is not set. Running without database connection.');
    return false;
  }

  try {
    await mongoose.connect(env.mongodbUri, { serverSelectionTimeoutMS: 6000 });
    lastDatabaseError = '';
    console.log('[db] Connected to MongoDB');
    return true;
  } catch (error) {
    lastDatabaseError = error.message;
    console.error('[db] MongoDB connection failed:', error.message);
    return false;
  }
}

export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return states[mongoose.connection.readyState] || 'unknown';
}

export function getDatabaseError() {
  return lastDatabaseError;
}
