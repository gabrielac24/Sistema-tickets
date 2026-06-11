import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
    apiKey: "AIzaSyA3watfY3StPqzGsVlX3ktrQAma14IrDYg",
    authDomain: "laur-892ee.firebaseapp.com",
    projectId: "laur-892ee",
    storageBucket: "laur-892ee.firebasestorage.app",
    messagingSenderId: "773768855124",
    appId: "1:773768855124:web:ec7f67e170341c2edd37c1"
};

const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app); 