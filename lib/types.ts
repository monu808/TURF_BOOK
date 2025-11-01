// TypeScript Type Definitions for the Application

export interface User {
  uid: string;
  name: string;
  email: string;
  role: 'user' | 'admin' | 'owner';
  createdAt: Date;
  // Owner-specific fields
  businessName?: string;
  phone?: string;
  razorpayAccountId?: string; // For split payments
}

export interface Location {
  lat: number;
  lng: number;
  address: string;
  city?: string;
  placeId?: string; // Google Places ID
}

export interface TimeSlot {
  startTime: string; // Format: "HH:MM"
  endTime: string;   // Format: "HH:MM"
  isBooked: boolean;
  bookingId?: string; // Reference to booking if booked
}

export interface Turf {
  id: string;
  name: string;
  description: string;
  price: number; // Price per hour
  images: string[];
  location: Location;
  amenities: string[];
  availableSlots: TimeSlot[];
  rating?: number;
  reviews?: number;
  createdAt: Date;
  // Owner information (optional for backward compatibility with existing turfs)
  ownerId?: string;
  ownerName?: string;
  ownerEmail?: string;
  ownerRazorpayId?: string; // For payment routing
  // Status
  isActive?: boolean;
}

export interface Booking {
  id: string;
  userId: string;
  userName: string;
  userEmail: string;
  turfId: string;
  turfName: string;
  date: string; // Format: "YYYY-MM-DD"
  startTime: string;
  endTime: string;
  totalAmount: number;
  paymentId: string;
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed';
  createdAt: Date;
}

export interface Transaction {
  id: string;
  bookingId: string;
  paymentId: string;
  amount: number;
  method: 'razorpay' | 'stripe';
  status: 'pending' | 'success' | 'failed';
  timestamp: Date;
  razorpayOrderId?: string;
  razorpaySignature?: string;
  // Payment split details
  baseTurfAmount?: number;        // Original turf price
  platformCommission?: number;    // Platform's commission
  razorpayFee?: number;          // Payment gateway fee
  ownerShare?: number;           // Amount for turf owner
  platformShare?: number;        // Net amount for platform
  transferId?: string;           // Razorpay transfer ID (for split payments)
  transferStatus?: 'pending' | 'processed' | 'failed';
}

export interface MapMarker {
  id: string;
  position: {
    lat: number;
    lng: number;
  };
  turf: Turf;
}

export interface BookingFormData {
  turfId: string;
  date: string;
  startTime: string;
  endTime: string;
  totalAmount: number;
}

export interface PaymentResponse {
  success: boolean;
  orderId?: string;
  paymentId?: string;
  bookingId?: string;
  error?: string;
}
