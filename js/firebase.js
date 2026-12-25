import { initializeApp, getApp, getApps } from "https://www.gstatic.com/firebasejs/12.6.0/firebase-app.js";

import firebaseConfig from "../firebase-config.js";

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);

export { app };
