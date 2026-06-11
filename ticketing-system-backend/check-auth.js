const { initializeApp, cert } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');
const serviceAccount = require('./serviceAccountKey.json');

const app = initializeApp({
    credential: cert(serviceAccount)
});
const db = getFirestore(app);
const auth = getAuth(app);

async function compareUids() {
    console.log("--- Firebase Auth Users ---");
    const authUsers = await auth.listUsers();
    const authMap = new Map();
    authUsers.users.forEach(user => {
        console.log(`Auth UID: ${user.uid} | Email: ${user.email} | Name: ${user.displayName}`);
        authMap.set(user.email, user.uid);
    });

    console.log("\n--- Firestore User Documents ---");
    const snapshot = await db.collection('users').get();
    snapshot.forEach(doc => {
        const data = doc.data();
        console.log(`Doc ID: ${doc.id} | Email: ${data.email} | Role: ${data.role}`);
        
        const expectedUid = authMap.get(data.email);
        if (expectedUid && expectedUid !== doc.id) {
            console.log(`⚠️ MISMATCH FOUND for ${data.email}! Auth UID is "${expectedUid}" but Firestore document is "${doc.id}"`);
        }
    });
    process.exit(0);
}

compareUids().catch(err => {
    console.error(err);
    process.exit(1);
});
