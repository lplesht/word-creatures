import config from '../firebase-config.json';
import { firebaseStore } from './firebase';
import { localStore } from './local';

// VITE_DEMO=1 builds a demo copy for automated play-throughs, without touching the real project.
export const store = 'apiKey' in config && !import.meta.env.VITE_DEMO ? firebaseStore(config as object) : localStore();
