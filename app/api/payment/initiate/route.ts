import { NextRequest, NextResponse } from 'next/server';
import Razorpay from 'razorpay';
import { getTurfById } from '@/lib/firestore';
import { calculateBaseTurfAmount, calculatePaymentBreakdown } from '@/lib/payments';

// Initialize Razorpay
const razorpay = new Razorpay({
  key_id: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
  key_secret: process.env.RAZORPAY_KEY_SECRET!,
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { amount, bookingData } = body;

    // Get turf details to access owner information
    const turf = await getTurfById(bookingData.turfId);
    if (!turf) {
      return NextResponse.json(
        { error: 'Turf not found' },
        { status: 404 }
      );
    }

    // Calculate payment breakdown
    const baseTurfAmount = calculateBaseTurfAmount(
      turf.price,
      bookingData.startTime,
      bookingData.endTime
    );
    const breakdown = calculatePaymentBreakdown(baseTurfAmount);

    // Create Razorpay order
    const order = await razorpay.orders.create({
      amount: breakdown.totalAmount * 100, // Convert to paise
      currency: 'INR',
      receipt: `receipt_${Date.now()}`,
      notes: {
        turfId: bookingData.turfId,
        turfOwnerId: turf.ownerId || '',
        date: bookingData.date,
        startTime: bookingData.startTime,
        endTime: bookingData.endTime,
        baseTurfAmount: breakdown.baseTurfAmount.toString(),
        platformCommission: breakdown.platformCommission.toString(),
        ownerShare: breakdown.ownerShare.toString(),
      },
    });

    return NextResponse.json({
      orderId: order.id,
      amount: order.amount,
      currency: order.currency,
      breakdown: breakdown, // Send breakdown to frontend for display
    });
  } catch (error: any) {
    console.error('Payment initiation error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to create order' },
      { status: 500 }
    );
  }
}
