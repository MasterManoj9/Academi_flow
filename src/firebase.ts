// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyA_TKnhoz9XtII6oiwpGEtRYLbUX6i64DI",
  authDomain: "academiflow-8c27e.firebaseapp.com",
  projectId: "academiflow-8c27e",
  storageBucket: "academiflow-8c27e.firebasestorage.app",
  messagingSenderId: "170236877695",
  appId: "1:170236877695:web:c2338ecc4d1d3cf3bf984a",
  measurementId: "G-CLL4LSKGWR"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase Auth
export const auth = getAuth(app);

// Initialize Cloud Firestore
export const db = getFirestore(app);

export default app;
