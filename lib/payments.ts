// Payment Integration Helper Functions
import { BookingFormData, PaymentResponse } from './types';

/**
 * Load Razorpay script
 */
export function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

/**
 * Initiate Razorpay payment
 */
export async function initiateRazorpayPayment(
  bookingData: BookingFormData,
  userDetails: { userId: string; name: string; email: string; phone?: string }
): Promise<PaymentResponse> {
  try {
    // Load Razorpay script
    const isLoaded = await loadRazorpayScript();
    if (!isLoaded) {
      throw new Error('Failed to load Razorpay SDK');
    }

    // Create order on server
    const response = await fetch('/api/payment/initiate', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: bookingData.totalAmount,
        bookingData,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || 'Failed to create order');
    }

    // Open Razorpay checkout
    return new Promise((resolve, reject) => {
      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID!,
        amount: data.amount,
        currency: data.currency,
        name: 'Turf Booking',
        description: 'Book your turf slot',
        order_id: data.orderId,
        handler: async function (response: any) {
          // Verify payment on server
          try {
            const verifyResponse = await fetch('/api/payment/verify', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                razorpay_order_id: response.razorpay_order_id,
                razorpay_payment_id: response.razorpay_payment_id,
                razorpay_signature: response.razorpay_signature,
                bookingData,
                userDetails,
              }),
            });

            const verifyData = await verifyResponse.json();

            if (verifyResponse.ok) {
              resolve({
                success: true,
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
              });
            } else {
              reject(new Error(verifyData.error || 'Payment verification failed'));
            }
          } catch (error) {
            reject(error);
          }
        },
        prefill: {
          name: userDetails.name,
          email: userDetails.email,
          contact: userDetails.phone || '',
        },
        theme: {
          color: '#16a34a',
        },
        modal: {
          ondismiss: function () {
            reject(new Error('Payment cancelled by user'));
          },
        },
      };

      const razorpay = new (window as any).Razorpay(options);
      razorpay.open();
    });
  } catch (error: any) {
    console.error('Payment error:', error);
    return {
      success: false,
      error: error.message || 'Payment failed',
    };
  }
}

/**
 * Platform commission per booking (in INR)
 */
export const PLATFORM_COMMISSION = 25;

/**
 * Razorpay fee percentage (1.75% + 18% GST = 2.07%)
 */
export const RAZORPAY_FEE_PERCENTAGE = 2.07;

/**
 * Calculate base turf amount (without commission)
 */
export function calculateBaseTurfAmount(
  pricePerHour: number,
  startTime: string,
  endTime: string
): number {
  const [startHour, startMin] = startTime.split(':').map(Number);
  const [endHour, endMin] = endTime.split(':').map(Number);
  
  const startMinutes = startHour * 60 + startMin;
  const endMinutes = endHour * 60 + endMin;
  
  const durationHours = (endMinutes - startMinutes) / 60;
  
  return Math.round(pricePerHour * durationHours);
}

/**
 * Calculate payment breakdown
 * User pays: Base Amount + Platform Commission + Razorpay Fee
 * Owner gets: Base Amount (after Razorpay deducts their fee)
 * Platform gets: Commission (after Razorpay deducts their fee)
 */
export function calculatePaymentBreakdown(baseTurfAmount: number) {
  // Platform commission
  const platformCommission = PLATFORM_COMMISSION;
  
  // Subtotal (turf amount + platform commission)
  const subtotal = baseTurfAmount + platformCommission;
  
  // Razorpay fee on subtotal
  const razorpayFee = Math.round(subtotal * (RAZORPAY_FEE_PERCENTAGE / 100));
  
  // Total amount user pays
  const totalAmount = subtotal + razorpayFee;
  
  // What owner receives (base amount minus their share of Razorpay fee)
  const ownerShare = baseTurfAmount;
  
  // What platform receives (commission minus platform's share of Razorpay fee)
  const platformShare = platformCommission;
  
  return {
    baseTurfAmount,        // Original turf price
    platformCommission,    // Rs 25
    razorpayFee,          // ~2.07% of subtotal
    subtotal,             // Base + Commission
    totalAmount,          // What user pays
    ownerShare,           // What turf owner gets
    platformShare,        // What platform gets (~Rs 10-15 after Razorpay fee)
  };
}

/**
 * Calculate total amount based on time slots (WITH commission)
 */
export function calculateTotalAmount(
  pricePerHour: number,
  startTime: string,
  endTime: string
): number {
  const baseTurfAmount = calculateBaseTurfAmount(pricePerHour, startTime, endTime);
  const breakdown = calculatePaymentBreakdown(baseTurfAmount);
  return breakdown.totalAmount;
}

/**
 * Format amount for display
 */
export function formatAmount(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(amount);
}
