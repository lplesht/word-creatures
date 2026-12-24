import config from '../firebase-config.json';
import { firebaseStore } from './firebase';
import { localStore } from './local';

export const store = 'apiKey' in config ? firebaseStore(config as object) : localStore();
