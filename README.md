# Turf Booking Website

A complete, responsive **Turf Booking Website** built with **Next.js 14**, **Firebase**, and **Google Maps API**. This application allows users to discover, book, and manage turf venues with integrated payment processing and real-time availability.

![Turf Booking](https://img.shields.io/badge/Next.js-14-black)
![Firebase](https://img.shields.io/badge/Firebase-10-orange)
![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-3-cyan)

## 🚀 Features

### User Features
- **Dual View Interface**: Browse turfs on an interactive map or list view
- **Smart Search**: Search by location, turf name, or city
- **Location Detection**: "Locate Me" feature to find nearest turfs
- **Real-time Booking**: Select date and time slots with live availability
- **Secure Payments**: Integrated Razorpay payment gateway
- **Booking Management**: View all your bookings with detailed information
- **Responsive Design**: Fully optimized for mobile, tablet, and desktop

### Admin Features
- **Dashboard Analytics**: View total bookings, revenue, and statistics
- **Booking Management**: Track and manage all bookings
- **Turf Management**: Add, edit, or remove turf listings
- **User Management**: Monitor user activities

### Technical Features
- **Next.js 14 App Router**: Modern routing with server and client components
- **Firebase Integration**: Authentication, Firestore database, and storage
- **Google Maps**: Interactive maps with custom markers and info windows
- **Payment Processing**: Razorpay integration with webhook verification
- **Real-time Updates**: Live booking status and availability
- **TypeScript**: Full type safety throughout the application

## 📋 Prerequisites

Before you begin, ensure you have the following:

- Node.js 18+ installed
- npm or yarn package manager
- Firebase account and project
- Google Maps API key
- Razorpay account (for payments)

## 🛠️ Installation

### 1. Clone the repository

```bash
git clone <your-repo-url>
cd TURF_BOOKING
```

### 2. Install dependencies

```bash
npm install
```

### 3. Set up environment variables

Copy `.env.example` to `.env.local` and fill in your credentials:

```bash
cp .env.example .env.local
```

Required environment variables:

```env
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# Google Maps API
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=

# Razorpay
NEXT_PUBLIC_RAZORPAY_KEY_ID=
RAZORPAY_KEY_SECRET=
```

### 4. Firebase Setup

1. Create a Firebase project at [console.firebase.google.com](https://console.firebase.google.com)
2. Enable Authentication (Email/Password and Google Sign-In)
3. Create a Firestore database
4. Set up the following Firestore collections:
   - `users`
   - `turfs`
   - `bookings`
   - `transactions`

5. Firestore Security Rules (basic example):

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // Users collection
    match /users/{userId} {
      allow read: if request.auth != null;
      allow write: if request.auth.uid == userId;
    }
    
    // Turfs collection
    match /turfs/{turfId} {
      allow read: if true;
      allow write: if request.auth != null && 
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Bookings collection
    match /bookings/{bookingId} {
      allow read: if request.auth != null && 
                     (resource.data.userId == request.auth.uid || 
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin');
      allow create: if request.auth != null;
      allow update, delete: if request.auth != null && 
                               get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
    
    // Transactions collection
    match /transactions/{transactionId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null && 
                      get(/databases/$(database)/documents/users/$(request.auth.uid)).data.role == 'admin';
    }
  }
}
```

### 5. Google Maps Setup

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Enable the following APIs:
   - Maps JavaScript API
   - Places API
   - Geocoding API
3. Create an API key and add it to your `.env.local`
4. Set up API key restrictions for security

### 6. Razorpay Setup

1. Create a Razorpay account at [razorpay.com](https://razorpay.com)
2. Get your API keys from the dashboard
3. Add them to your `.env.local`

## 🚀 Running the Application

### Development Mode

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

### Production Build

```bash
npm run build
npm start
```

## 📁 Project Structure

```
TURF_BOOKING/
├── app/
│   ├── api/
│   │   └── payment/
│   │       ├── initiate/
│   │       │   └── route.ts
│   │       └── verify/
│   │           └── route.ts
│   ├── admin/
│   │   └── page.tsx
│   ├── bookings/
│   │   └── page.tsx
│   ├── turf/
│   │   └── [id]/
│   │       └── page.tsx
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   ├── BookingModal.tsx
│   ├── Footer.tsx
│   ├── MapView.tsx
│   ├── Navbar.tsx
│   ├── SlotSelector.tsx
│   └── TurfCard.tsx
├── lib/
│   ├── auth.ts
│   ├── firebaseConfig.ts
│   ├── firestore.ts
│   ├── maps.ts
│   ├── payments.ts
│   └── types.ts
├── .env.example
├── next.config.js
├── package.json
├── tailwind.config.ts
└── tsconfig.json
```

## 🎨 Key Components

### Home Page (`app/page.tsx`)
- Dual view (Map + List) of available turfs
- Search functionality
- Location detection
- Responsive grid layout

### Turf Detail Page (`app/turf/[id]/page.tsx`)
- Image carousel
- Detailed turf information
- Date and time slot selection
- Booking modal
- Google Maps location

### Bookings Page (`app/bookings/page.tsx`)
- User's booking history
- Booking status filters
- Payment details
- Download receipt option

### Admin Dashboard (`app/admin/page.tsx`)
- Overview statistics
- Booking management
- Turf management
- Revenue analytics

## 🔐 Authentication

The app uses Firebase Authentication with support for:
- Email/Password
- Google Sign-In

First user needs to be manually set as admin in Firestore:

```javascript
// In Firebase Console, edit the user document
{
  uid: "user_id",
  name: "Admin Name",
  email: "admin@example.com",
  role: "admin",
  createdAt: timestamp
}
```

## 💳 Payment Flow

1. User selects turf, date, and time slot
2. Clicks "Book Now" to open booking modal
3. Confirms booking details
4. Razorpay checkout opens
5. User completes payment
6. Server verifies payment signature
7. Booking is created in Firestore
8. User receives confirmation

## 🚢 Deployment

### Vercel (Recommended for Frontend)

1. Push code to GitHub
2. Import project in Vercel
3. Add environment variables
4. Deploy

### Firebase Functions (for Backend)

If using Firebase Cloud Functions for emails/receipts:

```bash
firebase init functions
firebase deploy --only functions
```

## 🔒 Security Considerations

1. **API Keys**: Never commit `.env.local` to version control
2. **Firestore Rules**: Implement proper security rules
3. **Payment Verification**: Always verify payment signatures server-side
4. **CORS**: Configure API routes to accept requests only from your domain

## 🐛 Troubleshooting

### Firebase Connection Issues
- Verify all Firebase config variables are correct
- Check Firebase project settings
- Ensure Firestore is initialized

### Google Maps Not Loading
- Verify API key is valid
- Check that required APIs are enabled
- Ensure API key restrictions are set correctly

### Payment Failures
- Verify Razorpay credentials
- Check webhook URL configuration
- Review payment logs in Razorpay dashboard

## 📝 License

This project is licensed under the MIT License.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📧 Support

For support, email support@turfbook.com or create an issue in the repository.

## 🙏 Acknowledgments

- Next.js Team for the amazing framework
- Firebase for backend services
- Google Maps for location services
- Razorpay for payment processing
- Tailwind CSS for styling

---

Built with ❤️ using Next.js 14, Firebase, and TypeScript
