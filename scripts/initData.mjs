// Sample data initialization script for Firebase Firestore
// Run this after setting up Firebase to populate your database with sample turfs

import { initializeApp } from 'firebase/app';
import { getFirestore, collection, addDoc } from 'firebase/firestore';

// IMPORTANT: Replace with your actual Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyCHOWM71qRhxoE2zkEgPTX4xu4bF1m9gVQ",
  authDomain: "turf-booking-63618.firebaseapp.com",
  projectId: "turf-booking-63618",
  storageBucket: "turf-booking-63618.firebasestorage.app",
  messagingSenderId: "717547014679",
  appId: "1:717547014679:web:ae80905698fd97b9a0ea52",
  measurementId: "G-F1EM7861QX"
};


const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const sampleTurfs = [
  {
    name: "Green Valley Sports Arena",
    description: "Premium football turf with professional-grade artificial grass. Perfect for 5-a-side and 7-a-side games. Includes changing rooms, parking, and refreshment area.",
    price: 1200,
    images: [
      "https://images.unsplash.com/photo-1574629810360-7efbbe195018?w=800",
      "https://images.unsplash.com/photo-1529900748604-07564a03e7a6?w=800"
    ],
    location: {
      lat: 19.0760,
      lng: 72.8777,
      address: "Andheri West, Mumbai, Maharashtra 400053",
      city: "Mumbai"
    },
    amenities: [
      "Flood Lights",
      "Parking",
      "Changing Rooms",
      "First Aid",
      "Water",
      "Washrooms"
    ],
    availableSlots: [],
    rating: 4.5,
    reviews: 128
  },
  {
    name: "Urban Sports Complex",
    description: "Modern multi-sport facility with FIFA-approved turf. Ideal for football, cricket, and other sports. Well-maintained with excellent drainage system.",
    price: 1500,
    images: [
      "https://images.unsplash.com/photo-1459865264687-595d652de67e?w=800",
      "https://images.unsplash.com/photo-1551958219-acbc608c6377?w=800"
    ],
    location: {
      lat: 19.1136,
      lng: 72.8697,
      address: "Powai, Mumbai, Maharashtra 400076",
      city: "Mumbai"
    },
    amenities: [
      "Flood Lights",
      "Parking",
      "Changing Rooms",
      "Cafeteria",
      "Scoreboard",
      "Seating Area"
    ],
    availableSlots: [],
    rating: 4.7,
    reviews: 245
  },
  {
    name: "Champions Turf Park",
    description: "Budget-friendly turf with good facilities. Perfect for casual games and practice sessions. Friendly staff and convenient location.",
    price: 800,
    images: [
      "https://images.unsplash.com/photo-1556056504-5c7696c4c28d?w=800",
      "https://images.unsplash.com/photo-1543326727-cf6c39e8f84c?w=800"
    ],
    location: {
      lat: 19.0596,
      lng: 72.8295,
      address: "Bandra East, Mumbai, Maharashtra 400051",
      city: "Mumbai"
    },
    amenities: [
      "Flood Lights",
      "Parking",
      "Water",
      "Washrooms"
    ],
    availableSlots: [],
    rating: 4.2,
    reviews: 89
  },
  {
    name: "Elite Football Ground",
    description: "High-end turf facility with international standards. Host to many local tournaments. Features include premium grass, professional lighting, and spectator seating.",
    price: 2000,
    images: [
      "https://images.unsplash.com/photo-1452626038306-9aae5e071dd3?w=800",
      "https://images.unsplash.com/photo-1508098682722-e99c43a406b2?w=800"
    ],
    location: {
      lat: 19.1663,
      lng: 72.8526,
      address: "Goregaon West, Mumbai, Maharashtra 400104",
      city: "Mumbai"
    },
    amenities: [
      "Flood Lights",
      "Parking",
      "Changing Rooms",
      "Cafeteria",
      "First Aid",
      "Water",
      "Washrooms",
      "Seating Area",
      "Scoreboard"
    ],
    availableSlots: [],
    rating: 4.9,
    reviews: 312
  },
  {
    name: "Sunset Sports Arena",
    description: "Beautiful turf with scenic views. Great for evening games. Well-maintained facilities with friendly atmosphere.",
    price: 1000,
    images: [
      "https://images.unsplash.com/photo-1431324155629-1a6deb1dec8d?w=800",
      "https://images.unsplash.com/photo-1517466787929-bc90951d0974?w=800"
    ],
    location: {
      lat: 19.0330,
      lng: 72.8569,
      address: "Worli, Mumbai, Maharashtra 400018",
      city: "Mumbai"
    },
    amenities: [
      "Flood Lights",
      "Parking",
      "Changing Rooms",
      "Water",
      "Washrooms",
      "Seating Area"
    ],
    availableSlots: [],
    rating: 4.4,
    reviews: 156
  },
  {
    name: "Victory Turf Center",
    description: "Community-focused turf with affordable pricing. Regular maintenance ensures good playing conditions. Popular among local teams.",
    price: 900,
    images: [
      "https://images.unsplash.com/photo-1487466365202-1afdb86c764e?w=800",
      "https://images.unsplash.com/photo-1560272564-c83b66b1ad12?w=800"
    ],
    location: {
      lat: 19.2183,
      lng: 72.9781,
      address: "Thane West, Thane, Maharashtra 400601",
      city: "Thane"
    },
    amenities: [
      "Flood Lights",
      "Parking",
      "Changing Rooms",
      "Water",
      "Washrooms"
    ],
    availableSlots: [],
    rating: 4.3,
    reviews: 94
  }
];

async function initializeSampleData() {
  console.log('Starting data initialization...');
  
  try {
    const turfsRef = collection(db, 'turfs');
    
    for (const turf of sampleTurfs) {
      const docRef = await addDoc(turfsRef, {
        ...turf,
        createdAt: new Date()
      });
      console.log(`Added turf: ${turf.name} with ID: ${docRef.id}`);
    }
    
    console.log('\n✅ Sample data initialization completed successfully!');
    console.log(`Added ${sampleTurfs.length} sample turfs to Firestore`);
  } catch (error) {
    console.error('❌ Error initializing data:', error);
  }
}

// Uncomment the line below and run: node --experimental-modules scripts/initData.mjs
initializeSampleData();

export { sampleTurfs, initializeSampleData };
