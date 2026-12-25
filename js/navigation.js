import { db } from "./database.js";
import {
    doc,
    getDoc,
    updateDoc
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

export async function validateInvitation(code) {
    const inviteRef = doc(db, "invitations", code.trim());
    const inviteSnap = await getDoc(inviteRef);

    if (!inviteSnap.exists()) {
        return false;
    }

    const invite = inviteSnap.data();

    if (invite.status !== "active" || invite.used === true) {
        return false;
    }

    return true;
}