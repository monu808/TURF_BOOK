# Payment Commission System Guide

## Overview

This platform now implements an automated payment commission system where:
- **Users** pay the full amount (turf price + platform fee + gateway charges)
- **Turf Owners** automatically receive their share via Razorpay Route
- **Platform** earns a fixed Rs 25 commission per booking

## Commission Structure

### Breakdown Per Booking

```
Example: 1 hour booking at Rs 1000/hour

Turf Booking Amount:        Rs 1,000.00
Platform Commission:         Rs    25.00
Subtotal:                    Rs 1,025.00
Payment Gateway Fee (2.07%): Rs    21.22
─────────────────────────────────────────
TOTAL USER PAYS:            Rs 1,046.22

Distribution:
• Owner Receives:           Rs 1,000.00 (via Razorpay Route)
• Platform Receives:        Rs    25.00 (gross commission)
• Platform Net Earnings:    Rs   ~24.48 (after gateway fee on commission)
```

### Fee Calculation Formula

```typescript
baseTurfAmount = pricePerHour × duration
platformCommission = 25 (fixed)
subtotal = baseTurfAmount + platformCommission
razorpayFee = subtotal × 0.0207 (2.07% = 1.75% + 18% GST)
totalAmount = subtotal + razorpayFee

// Distribution
ownerShare = baseTurfAmount
platformShare = platformCommission
```

## Technical Implementation

### 1. Payment Calculation (`lib/payments.ts`)

**Constants:**
```typescript
PLATFORM_COMMISSION = 25        // Rs 25 per booking
RAZORPAY_FEE_PERCENTAGE = 2.07  // 1.75% + 18% GST
```

**Key Functions:**
- `calculateBaseTurfAmount(pricePerHour, startTime, endTime)` - Pure turf cost
- `calculatePaymentBreakdown(baseTurfAmount)` - Complete breakdown object
- `calculateTotalAmount(...)` - Total amount to charge user

### 2. Order Creation (`app/api/payment/initiate/route.ts`)

**Process:**
1. Fetch turf details (including owner info)
2. Calculate base turf amount based on duration
3. Generate payment breakdown
4. Create Razorpay order with breakdown in notes
5. Return breakdown to frontend for display

**Order Notes Include:**
- `turfId` - Turf identifier
- `turfOwnerId` - Owner's user ID
- `baseTurfAmount` - Original turf price
- `platformCommission` - Rs 25
- `ownerShare` - Amount to transfer to owner

### 3. Payment Verification (`app/api/payment/verify/route.ts`)

**Process:**
1. Verify Razorpay payment signature
2. Recalculate payment breakdown
3. **Attempt automatic transfer to owner** (if Razorpay account linked)
4. Create booking record
5. Create transaction record with full breakdown
6. Return success with transfer status

**Automatic Transfers:**
```typescript
// If owner has Razorpay account linked
if (turf.ownerRazorpayId) {
  const transfer = await razorpay.transfers.create({
    account: turf.ownerRazorpayId,
    amount: breakdown.ownerShare * 100, // Convert to paise
    currency: 'INR',
    notes: { bookingId, turfId, turfName, date }
  });
  // Transfer status: 'processed'
} else {
  // Transfer status: 'pending' (requires manual payout)
}
```

### 4. Data Storage (`lib/types.ts`)

**Transaction Record Includes:**
```typescript
{
  id: string;
  bookingId: string;
  paymentId: string;
  amount: number;                           // Total paid by user
  baseTurfAmount: number;                   // Original turf price
  platformCommission: number;               // Rs 25
  razorpayFee: number;                      // Gateway charges
  ownerShare: number;                       // Amount for owner
  platformShare: number;                    // Net platform earnings
  transferId?: string;                      // Razorpay transfer ID
  transferStatus: 'pending' | 'processed' | 'failed';
  // ... other fields
}
```

### 5. User Interface (`components/BookingModal.tsx`)

**Payment Breakdown Display:**
- Shows itemized breakdown before payment
- Turf booking amount (hours × price)
- Platform fee (Rs 25)
- Payment gateway charges
- **Total amount to pay**
- Transparency message about owner payment

## Razorpay Route Setup

### Prerequisites

1. **Platform Razorpay Account:**
   - Business account with Route feature enabled
   - Contact Razorpay to activate Route/Transfers API
   - Get API credentials (Key ID + Secret)

2. **Owner Razorpay Accounts:**
   - Each turf owner needs a Razorpay account
   - Link account to platform via OAuth or Account ID
   - Complete KYC verification
   - Store `ownerRazorpayId` in Turf/User document

### Linking Owner Accounts

**Option 1: OAuth Flow (Recommended)**
```typescript
// Redirect owner to Razorpay OAuth
const authUrl = `https://auth.razorpay.com/authorize?
  client_id=${RAZORPAY_CLIENT_ID}&
  redirect_uri=${REDIRECT_URI}&
  scope=read_write&
  state=${ownerId}`;

// Handle callback and store account ID
```

**Option 2: Manual Account ID**
- Owner provides their Razorpay Account ID
- Platform validates and stores in database
- Less secure, requires owner to share credentials

### Testing Transfers

```bash
# Test Mode
# Use Razorpay test credentials
# Transfers will be simulated
# Check Razorpay Dashboard > Transfers

# Production Mode
# Real money movement
# Ensure owner accounts are verified
# Monitor transfer status via webhooks
```

## Revenue Analytics

### Platform Earnings Calculation

```typescript
// Per booking
platformGrossCommission = 25
razorpayFeeOnCommission = 25 × 0.0207 ≈ 0.52
platformNetEarnings = 25 - 0.52 ≈ 24.48

// Monthly (example: 100 bookings)
totalGrossCommission = 100 × 25 = Rs 2,500
totalNetEarnings = 100 × 24.48 ≈ Rs 2,448
```

### Owner Earnings

```typescript
// Owner receives 100% of their turf price
// No deductions from their set price
// Instant settlement via Razorpay Route

// Example: 10 bookings @ Rs 1000/hour
ownerEarnings = 10 × 1000 = Rs 10,000
```

## Manual Payout Process

### When Automatic Transfer Fails

**Transfer Status: `pending`**
- Owner hasn't linked Razorpay account
- Account verification pending
- Technical error during transfer

**Transfer Status: `failed`**
- Invalid account ID
- Insufficient balance (platform side)
- Razorpay API error

**Admin Actions Required:**
1. Check transaction record for breakdown
2. Note `ownerShare` amount
3. Contact owner for bank details or Razorpay account
4. Process manual payout via:
   - Direct bank transfer
   - Razorpay Dashboard > Payouts
   - UPI transfer
5. Update `transferStatus` to `'processed'`
6. Add manual `transferId` for tracking

## Frontend Integration

### Displaying Breakdown

**BookingModal (Before Payment):**
```tsx
<div className="bg-blue-50 rounded-lg p-4">
  <h4>Payment Breakdown</h4>
  <div>Turf Booking: Rs {baseTurfAmount}</div>
  <div>Platform Fee: Rs {platformCommission}</div>
  <div>Gateway Charges: Rs {razorpayFee}</div>
  <div className="font-bold">Total: Rs {totalAmount}</div>
</div>
```

**ConfirmationModal (After Success):**
```tsx
<div>
  <h3>Booking Confirmed!</h3>
  <p>Amount Paid: Rs {totalAmount}</p>
  <p className="text-sm">
    Rs {ownerShare} transferred to turf owner
  </p>
</div>
```

### Booking Flow

1. User selects turf, date, time
2. Frontend calculates preview amount (optional)
3. User clicks "Book Now"
4. **BookingModal shows detailed breakdown**
5. User confirms, payment initiated
6. Razorpay payment gateway opens
7. User completes payment
8. Backend verifies payment
9. **Automatic transfer to owner**
10. Booking confirmed, receipt shown

## Database Queries

### Get Platform Earnings

```typescript
// Total commission earned (all time)
const transactions = await getDocs(
  query(
    collection(db, 'transactions'),
    where('status', '==', 'success')
  )
);

const totalCommission = transactions.docs.reduce(
  (sum, doc) => sum + (doc.data().platformShare || 0),
  0
);
```

### Get Owner Earnings

```typescript
// Earnings for specific owner
const transactions = await getDocs(
  query(
    collection(db, 'transactions'),
    where('status', '==', 'success')
  )
);

const bookings = await getDocs(
  query(
    collection(db, 'bookings'),
    where('userId', '==', ownerId)
  )
);

const ownerEarnings = /* calculate from related transactions */
```

### Pending Payouts

```typescript
// Transactions needing manual payout
const pending = await getDocs(
  query(
    collection(db, 'transactions'),
    where('transferStatus', 'in', ['pending', 'failed'])
  )
);
```

## Important Notes

### Commission Changes

If you need to change the commission amount:

1. Update `PLATFORM_COMMISSION` in `lib/payments.ts`
2. All new bookings will use new rate
3. Old bookings retain original breakdown
4. Consider versioning for accounting

### Razorpay Fee Updates

Razorpay fee structure may change:

1. Update `RAZORPAY_FEE_PERCENTAGE` constant
2. Current: 2.07% (1.75% + 18% GST)
3. Verify with Razorpay's latest pricing
4. Update documentation

### Transfer Timing

- **Instant**: Razorpay Route transfers are instant
- **Settlement**: Owners receive money in their account within 24 hours
- **Holidays**: May be delayed on bank holidays
- **Failed**: Automatic retry after 24 hours (configure in Razorpay)

### Tax Implications

- Platform commission is taxable income
- Issue invoices to turf owners for platform fee
- Maintain records for GST filing
- Consult accountant for compliance

## Troubleshooting

### Transfer Failed

**Error: Invalid Account**
- Verify `ownerRazorpayId` is correct
- Check owner completed KYC
- Re-link account via OAuth

**Error: Insufficient Balance**
- Platform's Razorpay account needs balance
- Add funds via Razorpay Dashboard
- Set up auto-reload

**Error: API Limit Exceeded**
- Razorpay has rate limits
- Implement retry with exponential backoff
- Contact Razorpay for higher limits

### Breakdown Mismatch

- Always recalculate breakdown server-side
- Don't trust frontend calculations
- Log all calculations for debugging
- Compare order notes with transaction record

### Double Transfers

- Check `transferId` before creating transfer
- Implement idempotency keys
- Query existing transfers before creating new
- Monitor Razorpay Dashboard for duplicates

## Next Steps

### Immediate (Already Implemented)
✅ Payment calculation with commission
✅ Type definitions for split payments
✅ Order creation with breakdown
✅ Payment verification with transfers
✅ UI showing breakdown to users

### Short-term (Recommended)
- [ ] Admin dashboard for commission analytics
- [ ] Owner dashboard showing earnings
- [ ] Email receipts with breakdown
- [ ] CSV export for accounting
- [ ] Transfer retry mechanism

### Long-term (Future Enhancements)
- [ ] Dynamic commission rates (by turf, category, etc.)
- [ ] Promotional discounts (adjust breakdown)
- [ ] Subscription pricing for frequent users
- [ ] Multi-currency support
- [ ] Automated tax calculation
- [ ] Revenue forecasting dashboard

## Support

For questions or issues:
1. Check transaction logs in Firestore
2. Review Razorpay Dashboard > Transfers
3. Contact Razorpay support for API issues
4. Update this guide with solutions

---

**Last Updated:** January 2025  
**Version:** 1.0  
**Platform Commission:** Rs 25 per booking  
**Razorpay Fee:** 2.07% (1.75% + 18% GST)
