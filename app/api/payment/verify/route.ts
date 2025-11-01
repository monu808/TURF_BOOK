import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';
import Razorpay from 'razorpay';
import { createBooking, createTransaction, getTurfById } from '@/lib/firestore';
import { calculateBaseTurfAmount, calculatePaymentBreakdown } from '@/lib/payments';

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      bookingData,
      userDetails,
    } = body;

    console.log('🔍 Payment verification started:', {
      orderId: razorpay_order_id,
      paymentId: razorpay_payment_id,
      turfId: bookingData?.turfId,
    });

    // Verify signature
    const sign = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSign = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET!)
      .update(sign.toString())
      .digest('hex');

    if (razorpay_signature !== expectedSign) {
      console.error('❌ Invalid payment signature');
      return NextResponse.json(
        { error: 'Invalid payment signature' },
        { status: 400 }
      );
    }

    console.log('✅ Payment signature verified');

    // Get turf details
    const turf = await getTurfById(bookingData.turfId);
    if (!turf) {
      console.error('❌ Turf not found:', bookingData.turfId);
      return NextResponse.json(
        { error: 'Turf not found' },
        { status: 404 }
      );
    }

    // Verify userDetails has userId
    if (!userDetails.userId) {
      console.error('❌ User authentication required');
      return NextResponse.json(
        { error: 'User authentication required' },
        { status: 401 }
      );
    }

    // Calculate payment breakdown
    const baseTurfAmount = calculateBaseTurfAmount(
      turf.price,
      bookingData.startTime,
      bookingData.endTime
    );
    const breakdown = calculatePaymentBreakdown(baseTurfAmount);

    // Create booking
    const bookingId = await createBooking({
      userId: userDetails.userId,
      userName: userDetails.name,
      userEmail: userDetails.email,
      turfId: bookingData.turfId,
      turfName: turf.name,
      date: bookingData.date,
      startTime: bookingData.startTime,
      endTime: bookingData.endTime,
      totalAmount: breakdown.totalAmount,
      paymentId: razorpay_payment_id,
      status: 'confirmed',
    });

    // Transfer funds to turf owner (if they have Razorpay account setup)
    let transferId: string | undefined = undefined;
    let transferStatus: 'pending' | 'processed' | 'failed' = 'pending';
    
    if (turf.ownerRazorpayId && turf.ownerRazorpayId.trim() !== '') {
      try {
        // Create transfer to turf owner's Razorpay account
        // Owner gets their share automatically via Razorpay Route
        const transfer = await razorpay.transfers.create({
          account: turf.ownerRazorpayId,
          amount: breakdown.ownerShare * 100, // Convert to paise
          currency: 'INR',
          notes: {
            bookingId: bookingId,
            turfId: turf.id,
            turfName: turf.name,
            date: bookingData.date,
            description: `Payment for ${turf.name} booking`,
          },
        } as any);
        
        transferId = (transfer as any).id;
        transferStatus = 'processed';
        
        console.log(`✅ Transfer created: ${(transfer as any).id} - Rs ${breakdown.ownerShare} to owner`);
      } catch (transferError: any) {
        console.error('❌ Transfer failed:', transferError.message);
        transferStatus = 'failed';
        // Don't fail the entire transaction if transfer fails
        // Admin can manually process it later
      }
    } else {
      console.log('⚠️ No Razorpay account for owner, manual payout required');
      transferStatus = 'pending';
    }

    // Create transaction record with breakdown
    // Only include transferId if it exists (Firestore doesn't accept undefined)
    const transactionData: any = {
      bookingId,
      paymentId: razorpay_payment_id,
      amount: breakdown.totalAmount,
      method: 'razorpay',
      status: 'success',
      razorpayOrderId: razorpay_order_id,
      razorpaySignature: razorpay_signature,
      // Payment split details
      baseTurfAmount: breakdown.baseTurfAmount,
      platformCommission: breakdown.platformCommission,
      razorpayFee: breakdown.razorpayFee,
      ownerShare: breakdown.ownerShare,
      platformShare: breakdown.platformShare,
      transferStatus: transferStatus,
    };

    // Only add transferId if it exists
    if (transferId) {
      transactionData.transferId = transferId;
    }

    await createTransaction(transactionData);

    console.log(`💰 Payment breakdown for booking ${bookingId}:`);
    console.log(`   User paid: Rs ${breakdown.totalAmount}`);
    console.log(`   Turf amount: Rs ${breakdown.baseTurfAmount}`);
    console.log(`   Platform commission: Rs ${breakdown.platformCommission}`);
    console.log(`   Razorpay fee: Rs ${breakdown.razorpayFee}`);
    console.log(`   Owner receives: Rs ${breakdown.ownerShare}`);
    console.log(`   Platform receives: Rs ${breakdown.platformShare}`);

    return NextResponse.json({
      success: true,
      bookingId,
      message: 'Booking confirmed successfully',
      breakdown: breakdown,
      transferStatus: transferStatus,
    });
  } catch (error: any) {
    console.error('Payment verification error:', error);
    return NextResponse.json(
      { error: error.message || 'Payment verification failed' },
      { status: 500 }
    );
  }
}
