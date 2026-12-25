
const { setGlobalOptions } = require("firebase-functions");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { initializeApp } = require("firebase-admin/app");
const { getFirestore, FieldValue } = require("firebase-admin/firestore");
const { getAuth } = require("firebase-admin/auth");

initializeApp();

const db = getFirestore();

setGlobalOptions({ maxInstances: 5 });

exports.registerWithInvitation = onCall(async (request) => {
    const { inviteCode, username, password } = request.data || {};

    if (
        typeof inviteCode !== "string" ||
        typeof username !== "string" ||
        typeof password !== "string"
    ) {
        throw new HttpsError("invalid-argument", "Invalid registration data.");
    }

    const cleanCode = inviteCode.trim();
    const cleanUsername = username.trim();

    if (!/^[a-zA-Z0-9_.-]{3,20}$/.test(cleanUsername)) {
        throw new HttpsError("invalid-argument", "Invalid username.");
    }

    if (password.length < 6 || password.length > 128) {
        throw new HttpsError("invalid-argument", "Invalid password.");
    }

    const inviteRef = db.collection("invitations").doc(cleanCode);
    const userRef = db.collection("users").doc(cleanUsername.toLowerCase());

    try {
        const result = await db.runTransaction(async (transaction) => {
            const inviteSnap = await transaction.get(inviteRef);
            const userSnap = await transaction.get(userRef);

            if (!inviteSnap.exists) {
                throw new HttpsError("permission-denied", "Invalid invitation.");
            }

            const invite = inviteSnap.data();

            if (invite.status !== "active" || invite.used === true) {
                throw new HttpsError("permission-denied", "Invitation unavailable.");
            }

            if (userSnap.exists) {
                throw new HttpsError("already-exists", "Username already exists.");
            }

            transaction.update(inviteRef, {
                used: true,
                usedAt: FieldValue.serverTimestamp(),
                usedBy: cleanUsername.toLowerCase()
            });

            transaction.create(userRef, {
                username: cleanUsername,
                status: "pending",
                createdAt: FieldValue.serverTimestamp()
            });

            return true;
        });

        if (!result) {
            throw new HttpsError("internal", "Registration failed.");
        }

        let userRecord;

        try {
            userRecord = await getAuth().createUser({
                email: `${cleanUsername.toLowerCase()}@underworld.local`,
                password
            });
        } catch (error) {
            await db.runTransaction(async (transaction) => {
                const inviteSnap = await transaction.get(inviteRef);
                const userSnap = await transaction.get(userRef);

                if (inviteSnap.exists && userSnap.exists) {
                    transaction.update(inviteRef, {
                        used: false,
                        usedAt: FieldValue.delete(),
                        usedBy: FieldValue.delete()
                    });

                    transaction.delete(userRef);
                }
            });

            if (error.code === "auth/email-already-exists") {
                throw new HttpsError("already-exists", "Username already exists.");
            }

            throw new HttpsError("internal", "Could not create account.");
        }

        await userRef.update({
            uid: userRecord.uid,
            status: "active"
        });

        return {
            success: true,
            uid: userRecord.uid,
            username: cleanUsername
        };

    } catch (error) {
        if (error instanceof HttpsError) {
            throw error;
        }

        console.error("Registration error:", error);
        throw new HttpsError("internal", "Registration failed.");
    }
});
