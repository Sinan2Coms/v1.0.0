
import { EventEmitter } from 'events';

// This is a global event emitter for Firebase permission errors.
// It allows different parts of the app to emit errors without being directly coupled
// to the UI component that displays them.
export const errorEmitter = new EventEmitter();
