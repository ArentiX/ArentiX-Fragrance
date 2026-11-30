import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";
import {
    getAuth,
    signInAnonymously
} from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";

const firebaseConfig = {
    apiKey: "AIzaSyAD3msk8aaOAPHJaAFDKMNV51ifOyUIBbk",
    authDomain: "arenti.firebaseapp.com",
    projectId: "arenti",
    storageBucket: "arenti.firebasestorage.app",
    messagingSenderId: "869974148519",
    appId: "1:869974148519:web:c9cec160a3ae044657e282",
    measurementId: "G-ZWKEJ5S5T7"
};

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);

export async function ensureAnonymousAuth() {
    if (auth.currentUser) {
        return auth.currentUser;
    }

    const credencial = await signInAnonymously(auth);
    return credencial.user;
}