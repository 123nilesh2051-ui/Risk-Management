import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// TODO: Replace with your actual Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyC2mnnY1fhVLNbnhZH6nSSrjHEG7LdPv4o",
  authDomain: "risk-assessment-1844a.firebaseapp.com",
  projectId: "risk-assessment-1844a",
  storageBucket: "risk-assessment-1844a.firebasestorage.app",
  messagingSenderId: "646882182079",
  appId: "1:646882182079:web:0ef1656da874864ce7970a",
  measurementId: "G-6LTZ66P2JL"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
