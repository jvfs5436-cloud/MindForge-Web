// Import functions from the SDKs
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js";
import { getAuth, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyCW4ei0Z4-2sJDsFcIhtepjBQK0Vschpmg",
    authDomain: "mindforge-2b4da.firebaseapp.com",
    projectId: "mindforge-2b4da",
    storageBucket: "mindforge-2b4da.firebasestorage.app",
    messagingSenderId: "828879176619",
    appId: "1:828879176619:web:b7a5d3f1681541d74dc8ee"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db, signInWithEmailAndPassword, createUserWithEmailAndPassword, onAuthStateChanged, signOut };
