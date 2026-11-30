// Transitional migration only: never create a Firebase account to claim a room.
import {firebaseConfig} from './multiplayer-firebase-config.mjs';
export async function existingFirebaseOwnerToken(){
 const [app,auth]=await Promise.all([import('./firebase-sdk-app.mjs'),import('./firebase-sdk-auth.mjs')]);
 const instance=app.getApps().find(a=>a.name==='[DEFAULT]')||app.initializeApp(firebaseConfig);
 const credentials=auth.getAuth(instance);
 await credentials.authStateReady();
 return credentials.currentUser?.getIdToken();
}
