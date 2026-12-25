import { auth } from "./auth.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-auth.js";

onAuthStateChanged(auth, (user) => {
    if (!user) {
        const loginUrl = new URL("../../login.html", window.location.href);
        window.location.replace(loginUrl.href);
    }
});