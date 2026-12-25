import { app } from "./firebase.js";

import {
    getAuth,
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    setDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const auth = getAuth(app);
const db = getFirestore(app);

function usernameToEmail(username) {
    return username.trim().toLowerCase() + "@underworld.local";
}

export async function register(username, password) {
    const email = usernameToEmail(username);

    const result = await createUserWithEmailAndPassword(
        auth,
        email,
        password
    );

    await setDoc(doc(db, "users", result.user.uid), {
        uid: result.user.uid,
        username: username.trim(),
        role: "member",
        status: "active",
        createdAt: serverTimestamp()
    });

    return result;
}

export async function login(username, password) {
    const email = usernameToEmail(username);

    return await signInWithEmailAndPassword(auth, email, password);
}

export async function logout() {
    return await signOut(auth);
}

export function watchAuth(callback) {
    return onAuthStateChanged(auth, callback);
}

export { auth };