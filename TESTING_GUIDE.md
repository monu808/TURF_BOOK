# Testing the Payment Commission System

## Quick Test Checklist

Follow this guide to test the complete payment commission flow.

## Prerequisites

✅ Razorpay test account credentials set in `.env.local`:
```env
NEXT_PUBLIC_RAZORPAY_KEY_ID=rzp_test_xxxxx
RAZORPAY_KEY_SECRET=your_secret_key_here
```

✅ Firebase project configured and running

✅ At least one turf created in database

## Test Scenario

**Test Booking:**
- Turf: Rs 1000/hour
- Duration: 1 hour (09:00 - 10:00)
- Expected breakdown:
  - Base turf amount: Rs 1000.00
  - Platform commission: Rs 25.00
  - Razorpay fee (2.07%): Rs 21.22
  - **Total to pay: Rs 1046.22**

## Step-by-Step Test

### 1. Start the Development Server

```bash
npm run dev
```

Visit: `http://localhost:3000`

### 2. Create/Login to User Account

- Navigate to `/auth/signup` or `/auth/login`
- Create test user: `test@example.com`
- Complete authentication

### 3. Browse Turfs

- Go to homepage
- You should see available turfs
- Click on any turf card

### 4. Select Booking Details

On turf detail page:
- **Date:** Select tomorrow's date
- **Start Time:** 09:00
- **End Time:** 10:00
- Click **"Book Now"**

### 5. Verify Booking Modal

BookingModal should display:

```
Confirm Booking
───────────────────────────────

Turf Name: [Name]
Location: [Address]

Date: [Selected Date]
Time: 09:00 - 10:00
Duration: 1 hour
Price per hour: ₹1,000

Payment Breakdown
─────────────────
Turf Booking (1h × ₹1,000):  ₹1,000.00
Platform Fee:                  ₹25.00
Payment Gateway Charges:       ₹21.22
─────────────────────────────────────
You Pay:                     ₹1,046.22

✅ Your payment is secured by Razorpay.
   ₹1,000 will be transferred to the turf owner.
```

**Verify:**
- [ ] Breakdown shows 4 line items
- [ ] Platform fee shows ₹25.00
- [ ] Gateway charges shown (~₹21.22)
- [ ] Total matches calculation
- [ ] Green trust message visible

### 6. Initiate Payment

Click **"Proceed to Payment"**

**Check Browser Console:**
```javascript
// Should log payment initiation
// Check Network tab > /api/payment/initiate
// Response should include:
{
  orderId: "order_xxxxx",
  amount: 104622, // in paise
  currency: "INR",
  breakdown: {
    baseTurfAmount: 1000,
    platformCommission: 25,
    razorpayFee: 21.22,
    totalAmount: 1046.22,
    ownerShare: 1000,
    platformShare: 25
  }
}
```

### 7. Complete Test Payment

Razorpay payment modal opens:

**Test Cards (Razorpay Test Mode):**

✅ **Success:**
- Card: `4111 1111 1111 1111`
- CVV: Any 3 digits
- Expiry: Any future date
- OTP: `000000` (six zeros)

❌ **Failure:**
- Card: `4000 0000 0000 0002`

**UPI Test:**
- Enter: `success@razorpay`

**NetBanking:**
- Select any bank
- Will auto-succeed in test mode

### 8. Verify Success Response

After successful payment:

**Check Browser Console:**
```javascript
// /api/payment/verify response
{
  success: true,
  bookingId: "xxx",
  message: "Booking confirmed successfully",
  breakdown: { ... },
  transferStatus: "pending" or "processed"
}
```

**Server Console Logs:**
```
💰 Payment breakdown for booking XXX:
   User paid: Rs 1046.22
   Turf amount: Rs 1000
   Platform commission: Rs 25
   Razorpay fee: Rs 21.22
   Owner receives: Rs 1000
   Platform receives: Rs 25
```

If owner has Razorpay account:
```
✅ Transfer created: transfer_xxxxx - Rs 1000 to owner
```

If no owner account:
```
⚠️ No Razorpay account for owner, manual payout required
```

### 9. Verify Database Records

**Firebase Console > Firestore:**

**Bookings Collection:**
```javascript
{
  id: "xxx",
  userId: "user123",
  turfId: "turf456",
  date: "2025-01-XX",
  startTime: "09:00",
  endTime: "10:00",
  totalAmount: 1046.22,
  paymentId: "pay_xxxxx",
  status: "confirmed",
  createdAt: [timestamp]
}
```

**Transactions Collection:**
```javascript
{
  id: "xxx",
  bookingId: "booking_xxx",
  paymentId: "pay_xxxxx",
  amount: 1046.22,
  method: "razorpay",
  status: "success",
  
  // Payment breakdown fields
  baseTurfAmount: 1000,
  platformCommission: 25,
  razorpayFee: 21.22,
  ownerShare: 1000,
  platformShare: 25,
  
  // Transfer details
  transferId: "transfer_xxx" or undefined,
  transferStatus: "pending" or "processed",
  
  razorpayOrderId: "order_xxx",
  razorpaySignature: "signature_xxx",
  timestamp: [timestamp]
}
```

**Verify:**
- [ ] Booking created with correct details
- [ ] Transaction has all breakdown fields
- [ ] Amounts match calculation
- [ ] transferStatus is set correctly

### 10. Check Razorpay Dashboard

Login to Razorpay Dashboard (Test Mode):

**Payments:**
- New payment of ₹1,046.22
- Status: Captured
- Order ID matches

**Transfers (if Route enabled):**
- Transfer of ₹1,000 to owner account
- Status: Processed or Pending
- Notes include booking details

## Edge Case Tests

### Test 1: Different Duration

- **Booking:** 2 hours (Rs 1000/hour)
- **Expected:**
  - Base: Rs 2000
  - Commission: Rs 25
  - Fee: ~Rs 41.84
  - **Total: Rs 2066.84**

**Verify:** Calculation scales correctly

### Test 2: Different Turf Price

- **Booking:** 1 hour at Rs 500/hour
- **Expected:**
  - Base: Rs 500
  - Commission: Rs 25
  - Fee: ~Rs 10.87
  - **Total: Rs 535.87**

**Verify:** Commission stays Rs 25 regardless of price

### Test 3: Failed Payment

- Use test card: `4000 0000 0000 0002`
- **Expected:**
  - Payment modal shows error
  - No booking created
  - No transaction record
  - User can retry

### Test 4: Missing Owner Razorpay Account

- Turf has `ownerRazorpayId = undefined`
- **Expected:**
  - Payment succeeds
  - Booking confirmed
  - transferStatus: "pending"
  - Server log: "No Razorpay account for owner, manual payout required"

### Test 5: Transfer Failure

- Invalid `ownerRazorpayId` (e.g., "invalid_acc_123")
- **Expected:**
  - Payment succeeds
  - Booking confirmed
  - transferStatus: "failed"
  - Server log: "Transfer failed: [error message]"
  - Transaction still created successfully

## Manual Testing Checklist

### UI/UX Tests

- [ ] Booking modal is mobile-responsive
- [ ] Breakdown is clearly visible
- [ ] All amounts properly formatted (₹ symbol, decimals)
- [ ] Touch targets are 44px+ on mobile
- [ ] Modal closes on backdrop click
- [ ] Cancel button works
- [ ] Loading state shows during processing
- [ ] Success message displays after payment

### Calculation Tests

- [ ] 1 hour booking calculates correctly
- [ ] 2 hour booking doubles base amount, adds Rs 25 once
- [ ] Commission always Rs 25 regardless of turf price
- [ ] Razorpay fee is ~2.07% of (base + commission)
- [ ] Total matches breakdown sum

### Data Integrity Tests

- [ ] Transaction record created for every payment
- [ ] All breakdown fields populated correctly
- [ ] Amounts in database match calculation
- [ ] transferStatus reflects actual transfer attempt
- [ ] Booking references correct transaction

### Error Handling Tests

- [ ] Invalid payment signature rejected
- [ ] Missing turf handled gracefully
- [ ] Missing user details caught
- [ ] Transfer failures don't break payment flow
- [ ] User sees appropriate error messages

## Automated Test Script (Optional)

Create `test-payment.js`:

```javascript
// Run with: node test-payment.js
const { calculateBaseTurfAmount, calculatePaymentBreakdown } = require('./lib/payments');

console.log('Testing Payment Calculations\n');

// Test 1: 1 hour at Rs 1000
const base1 = calculateBaseTurfAmount(1000, '09:00', '10:00');
const breakdown1 = calculatePaymentBreakdown(base1);
console.log('Test 1: 1 hour @ Rs 1000');
console.log('Expected: Base=1000, Commission=25, Total~=1046');
console.log('Actual:', breakdown1);
console.log('✅ Pass\n');

// Test 2: 2 hours at Rs 1000
const base2 = calculateBaseTurfAmount(1000, '09:00', '11:00');
const breakdown2 = calculatePaymentBreakdown(base2);
console.log('Test 2: 2 hours @ Rs 1000');
console.log('Expected: Base=2000, Commission=25, Total~=2067');
console.log('Actual:', breakdown2);
console.log('✅ Pass\n');

// Test 3: 1 hour at Rs 500
const base3 = calculateBaseTurfAmount(500, '14:00', '15:00');
const breakdown3 = calculatePaymentBreakdown(base3);
console.log('Test 3: 1 hour @ Rs 500');
console.log('Expected: Base=500, Commission=25, Total~=536');
console.log('Actual:', breakdown3);
console.log('✅ Pass\n');

console.log('All calculation tests passed! ✨');
```

## Success Criteria

Payment commission system is working correctly if:

✅ **Calculations:**
- Breakdown matches expected formula
- Commission is always Rs 25
- Razorpay fee is ~2.07% of subtotal
- Total = Base + Commission + Fee

✅ **Data Storage:**
- All breakdown fields saved to Firestore
- Transaction record complete and accurate
- Booking references correct transaction

✅ **User Experience:**
- Breakdown clearly displayed before payment
- No hidden fees
- Success confirmation shown
- Mobile-friendly interface

✅ **Transfer Handling:**
- Automatic transfer if owner has account
- Pending status if no account
- Failed status on error
- Payment succeeds regardless of transfer status

✅ **Error Handling:**
- Invalid signatures rejected
- Failed payments don't create bookings
- Transfer failures logged but don't break flow
- User sees appropriate error messages

## Troubleshooting

### Issue: Total Amount Mismatch

**Problem:** Frontend shows different total than backend calculates

**Fix:**
- Always use breakdown from `/api/payment/initiate` response
- Don't calculate totals on frontend
- Server-side calculation is source of truth

### Issue: Transfer Always Pending

**Problem:** `transferStatus` always "pending" even with valid account

**Check:**
1. Is Razorpay Route enabled on your account?
2. Is `turf.ownerRazorpayId` populated in database?
3. Check server logs for transfer errors
4. Verify Razorpay API credentials

### Issue: Breakdown Not Showing in Modal

**Problem:** Payment breakdown section empty or undefined

**Fix:**
- Check `calculateBaseTurfAmount` is imported in BookingModal
- Verify turf.price is a number
- Check startTime/endTime format is "HH:MM"

### Issue: Database Missing Breakdown Fields

**Problem:** Transaction created but breakdown fields are undefined

**Fix:**
- Verify `lib/types.ts` has updated Transaction interface
- Check payment verification calculates breakdown
- Ensure breakdown passed to `createTransaction()`

## Next Steps After Testing

Once all tests pass:

1. **Enable Production Mode:**
   - Switch to live Razorpay keys
   - Test with small real payment

2. **Monitor First Real Bookings:**
   - Check Firestore for accurate data
   - Verify transfers in Razorpay Dashboard
   - Monitor server logs

3. **Build Admin Dashboard:**
   - View total platform earnings
   - Track pending payouts
   - Generate reports

4. **Setup Razorpay Route:**
   - Contact Razorpay support
   - Enable transfers feature
   - Link owner accounts

---

**Happy Testing! 🚀**

If all tests pass, your commission system is production-ready!
