// Firestore Helper Functions
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  Timestamp,
  addDoc,
} from 'firebase/firestore';
import { db } from './firebaseConfig';
import { Turf, Booking, User, Transaction } from './types';

// ============= TURF OPERATIONS =============

/**
 * Get all turfs from Firestore
 */
export async function getAllTurfs(): Promise<Turf[]> {
  try {
    const turfsRef = collection(db, 'turfs');
    const snapshot = await getDocs(turfsRef);
    
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
    })) as Turf[];
  } catch (error) {
    console.error('Error fetching turfs:', error);
    throw error;
  }
}

/**
 * Get a single turf by ID
 */
export async function getTurfById(turfId: string): Promise<Turf | null> {
  try {
    const turfRef = doc(db, 'turfs', turfId);
    const snapshot = await getDoc(turfRef);
    
    if (!snapshot.exists()) {
      return null;
    }
    
    return {
      id: snapshot.id,
      ...snapshot.data(),
      createdAt: snapshot.data().createdAt?.toDate() || new Date(),
    } as Turf;
  } catch (error) {
    console.error('Error fetching turf:', error);
    throw error;
  }
}

/**
 * Create a new turf
 */
export async function createTurf(turfData: Omit<Turf, 'id' | 'createdAt'>): Promise<string> {
  try {
    const turfsRef = collection(db, 'turfs');
    const docRef = await addDoc(turfsRef, {
      ...turfData,
      createdAt: Timestamp.now(),
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error creating turf:', error);
    throw error;
  }
}

/**
 * Update turf information
 */
export async function updateTurf(turfId: string, updates: Partial<Turf>): Promise<void> {
  try {
    const turfRef = doc(db, 'turfs', turfId);
    
    // Filter out undefined values to prevent Firestore errors
    const cleanedUpdates = Object.entries(updates).reduce((acc, [key, value]) => {
      if (value !== undefined) {
        acc[key] = value;
      }
      return acc;
    }, {} as any);
    
    await updateDoc(turfRef, cleanedUpdates);
  } catch (error) {
    console.error('Error updating turf:', error);
    throw error;
  }
}

/**
 * Delete a turf
 */
export async function deleteTurf(turfId: string): Promise<void> {
  try {
    const turfRef = doc(db, 'turfs', turfId);
    await deleteDoc(turfRef);
  } catch (error) {
    console.error('Error deleting turf:', error);
    throw error;
  }
}

// ============= BOOKING OPERATIONS =============

/**
 * Create a new booking
 */
export async function createBooking(bookingData: Omit<Booking, 'id' | 'createdAt'>): Promise<string> {
  try {
    const bookingsRef = collection(db, 'bookings');
    const docRef = await addDoc(bookingsRef, {
      ...bookingData,
      createdAt: Timestamp.now(),
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error creating booking:', error);
    throw error;
  }
}

/**
 * Get all bookings for a user
 */
export async function getUserBookings(userId: string): Promise<Booking[]> {
  try {
    const bookingsRef = collection(db, 'bookings');
    const q = query(
      bookingsRef,
      where('userId', '==', userId),
      orderBy('createdAt', 'desc')
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
    })) as Booking[];
  } catch (error) {
    console.error('Error fetching user bookings:', error);
    throw error;
  }
}

/**
 * Get bookings for a specific turf on a specific date
 */
export async function getTurfBookingsByDate(turfId: string, date: string): Promise<Booking[]> {
  try {
    const bookingsRef = collection(db, 'bookings');
    const q = query(
      bookingsRef,
      where('turfId', '==', turfId),
      where('date', '==', date),
      where('status', 'in', ['confirmed', 'pending'])
    );
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
    })) as Booking[];
  } catch (error) {
    console.error('Error fetching turf bookings:', error);
    throw error;
  }
}

/**
 * Update booking status
 */
export async function updateBookingStatus(bookingId: string, status: Booking['status']): Promise<void> {
  try {
    const bookingRef = doc(db, 'bookings', bookingId);
    await updateDoc(bookingRef, { status });
  } catch (error) {
    console.error('Error updating booking status:', error);
    throw error;
  }
}

/**
 * Get all bookings (Admin)
 */
export async function getAllBookings(): Promise<Booking[]> {
  try {
    const bookingsRef = collection(db, 'bookings');
    const q = query(bookingsRef, orderBy('createdAt', 'desc'));
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
      createdAt: doc.data().createdAt?.toDate() || new Date(),
    })) as Booking[];
  } catch (error) {
    console.error('Error fetching all bookings:', error);
    throw error;
  }
}

// ============= USER OPERATIONS =============

/**
 * Create or update user profile
 */
export async function setUserProfile(userId: string, userData: Omit<User, 'uid'>): Promise<void> {
  try {
    const userRef = doc(db, 'users', userId);
    await setDoc(userRef, {
      ...userData,
      createdAt: Timestamp.now(),
    }, { merge: true });
  } catch (error) {
    console.error('Error setting user profile:', error);
    throw error;
  }
}

/**
 * Get user profile
 */
export async function getUserProfile(userId: string): Promise<User | null> {
  try {
    const userRef = doc(db, 'users', userId);
    const snapshot = await getDoc(userRef);
    
    if (!snapshot.exists()) {
      return null;
    }
    
    return {
      uid: snapshot.id,
      ...snapshot.data(),
      createdAt: snapshot.data().createdAt?.toDate() || new Date(),
    } as User;
  } catch (error) {
    console.error('Error fetching user profile:', error);
    throw error;
  }
}

// ============= TRANSACTION OPERATIONS =============

/**
 * Create a transaction record
 */
export async function createTransaction(transactionData: Omit<Transaction, 'id' | 'timestamp'>): Promise<string> {
  try {
    const transactionsRef = collection(db, 'transactions');
    const docRef = await addDoc(transactionsRef, {
      ...transactionData,
      timestamp: Timestamp.now(),
    });
    
    return docRef.id;
  } catch (error) {
    console.error('Error creating transaction:', error);
    throw error;
  }
}

/**
 * Update transaction status
 */
export async function updateTransaction(transactionId: string, updates: Partial<Transaction>): Promise<void> {
  try {
    const transactionRef = doc(db, 'transactions', transactionId);
    await updateDoc(transactionRef, updates);
  } catch (error) {
    console.error('Error updating transaction:', error);
    throw error;
  }
}
