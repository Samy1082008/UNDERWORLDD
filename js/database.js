
import { app } from "./firebase.js";

import {
    getFirestore,
    doc,
    getDoc,
    collection,
    getDocs,
    query,
    orderBy,
    limit,
    updateDoc,
    addDoc,
    deleteDoc,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.6.0/firebase-firestore.js";

const db = getFirestore(app);

const MARKET_ITEMS = {
    "ملف هوية مزيف": 2500,
    "حقيبة غامضة": 4000,
    "وثائق سرية": 1500
};


// ==============================
// بيانات المستخدم
// ==============================

export async function getUserData(uid) {
    if (!uid) {
        throw new Error("INVALID_USER_ID");
    }

    const userRef = doc(db, "users", uid);
    const userSnap = await getDoc(userRef);

    if (!userSnap.exists()) {
        return null;
    }

    return userSnap.data();
}


// ==============================
// التحقق من الأدمن
// ==============================

export async function isAdmin(uid) {
    if (!uid) return false;

    const userData = await getUserData(uid);

    return userData?.role === "admin"
        && userData?.status === "active";
}


// ==============================
// جميع الأعضاء
// ==============================

export async function getAllMembers() {
    const snapshot = await getDocs(collection(db, "users"));

    return snapshot.docs.map((memberDoc) => ({
        id: memberDoc.id,
        ...memberDoc.data()
    }));
}


// ==============================
// سجلات الإدارة
// ==============================

export async function getAdminLogs() {
    const logsQuery = query(
        collection(db, "admin_logs"),
        orderBy("createdAt", "desc"),
        limit(50)
    );

    const snapshot = await getDocs(logsQuery);

    return snapshot.docs.map((logDoc) => ({
        id: logDoc.id,
        ...logDoc.data()
    }));
}


// ==============================
// إيقاف حساب أو إعادة تفعيله
// ==============================

export async function setMemberStatus(uid, status) {
    if (!uid) {
        throw new Error("INVALID_USER_ID");
    }

    if (!["active", "suspended"].includes(status)) {
        throw new Error("INVALID_ACCOUNT_STATUS");
    }

    if (!(await isAdmin(uid))) {
        throw new Error("ADMIN_ACCESS_REQUIRED");
    }

    const userRef = doc(db, "users", uid);

    await updateDoc(userRef, {
        status: status
    });

    return true;
}


// ==============================
// إنشاء طلب لعنصر قصصي متاح
// ==============================

export async function createPrivateOrder(uid, itemName, quantity = 1) {
    if (!uid || !MARKET_ITEMS[itemName]) {
        throw new Error("INVALID_MARKET_ITEM");
    }

    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 10) {
        throw new Error("INVALID_QUANTITY");
    }

    const userData = await getUserData(uid);

    if (!userData || userData.status !== "active") {
        throw new Error("ACCOUNT_NOT_ACTIVE");
    }

    const price = MARKET_ITEMS[itemName];

    const order = {
        userId: uid,
        username: userData.username,
        itemName,
        quantity,
        totalPrice: price * quantity,
        status: "new",
        createdAt: serverTimestamp()
    };

    const orderRef = await addDoc(
        collection(db, "private_orders"),
        order
    );

    return orderRef.id;
}


// ==============================
// جلب الطلبات للأدمن
// ==============================

export async function getPrivateOrders(uid) {
    if (!(await isAdmin(uid))) {
        throw new Error("ADMIN_ACCESS_REQUIRED");
    }

    const ordersQuery = query(
        collection(db, "private_orders"),
        orderBy("createdAt", "desc"),
        limit(100)
    );

    const snapshot = await getDocs(ordersQuery);

    return snapshot.docs.map((orderDoc) => ({
        id: orderDoc.id,
        ...orderDoc.data()
    }));
}


// ==============================
// حذف طلب خاص - للأدمن فقط
// ==============================

export async function deletePrivateOrder(uid, orderId) {
    if (!uid || !orderId) {
        throw new Error("INVALID_DATA");
    }

    if (!(await isAdmin(uid))) {
        throw new Error("ADMIN_ACCESS_REQUIRED");
    }

    await deleteDoc(
        doc(db, "private_orders", orderId)
    );

    return true;
}


// ==============================
// إنشاء بلاغ إداري عام
// ==============================

export async function createAdminReport(uid, subject, details) {
    if (!uid) {
        throw new Error("INVALID_USER");
    }

    const userData = await getUserData(uid);

    if (!userData || userData.status !== "active") {
        throw new Error("ACCOUNT_NOT_ACTIVE");
    }

    if (
        typeof subject !== "string" ||
        subject.trim().length < 3 ||
        subject.trim().length > 100
    ) {
        throw new Error("INVALID_SUBJECT");
    }

    if (
        typeof details !== "string" ||
        details.trim().length < 5 ||
        details.trim().length > 1000
    ) {
        throw new Error("INVALID_DETAILS");
    }

    const report = {
        userId: uid,
        username: userData.username,
        subject: subject.trim(),
        details: details.trim(),
        status: "new",
        createdAt: serverTimestamp()
    };

    const reportRef = await addDoc(
        collection(db, "admin_reports"),
        report
    );

    return reportRef.id;
}


// ==============================
// جلب البلاغات للأدمن فقط
// ==============================

export async function getAdminReports(uid) {
    if (!(await isAdmin(uid))) {
        throw new Error("ADMIN_ACCESS_REQUIRED");
    }

    const reportsQuery = query(
        collection(db, "admin_reports"),
        orderBy("createdAt", "desc"),
        limit(100)
    );

    const snapshot = await getDocs(reportsQuery);

    return snapshot.docs.map((reportDoc) => ({
        id: reportDoc.id,
        ...reportDoc.data()
    }));
}


// ==============================
// حذف بلاغ - للأدمن فقط
// ==============================

export async function deleteAdminReport(uid, reportId) {
    if (!uid || !reportId) {
        throw new Error("INVALID_DATA");
    }

    if (!(await isAdmin(uid))) {
        throw new Error("ADMIN_ACCESS_REQUIRED");
    }

    await deleteDoc(
        doc(db, "admin_reports", reportId)
    );

    return true;
}


// ==============================
// تصدير قاعدة البيانات
// ==============================

export { db };
