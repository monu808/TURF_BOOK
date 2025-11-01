'use client';

import { Fragment } from 'react';
import { Turf, BookingFormData } from '@/lib/types';
import { formatAmount, calculateBaseTurfAmount, calculatePaymentBreakdown } from '@/lib/payments';

interface BookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  turf: Turf;
  bookingData: BookingFormData;
  onConfirm: () => void;
  isProcessing: boolean;
}

export default function BookingModal({
  isOpen,
  onClose,
  turf,
  bookingData,
  onConfirm,
  isProcessing,
}: BookingModalProps) {
  if (!isOpen) return null;

  // Calculate payment breakdown
  const baseTurfAmount = calculateBaseTurfAmount(turf.price, bookingData.startTime, bookingData.endTime);
  const breakdown = calculatePaymentBreakdown(baseTurfAmount);
  const duration = baseTurfAmount / turf.price;

  return (
    <Fragment>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black bg-opacity-50 z-40 transition-opacity"
        onClick={onClose}
      />

      {/* Modal */}
      <div className="fixed inset-0 z-50 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-4">
          <div className="relative bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            {/* Close Button */}
            <button
              onClick={onClose}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-label="Close modal"
            >
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {/* Content */}
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Confirm Booking</h2>
              <p className="text-gray-600">Please review your booking details</p>
            </div>

            <div className="space-y-4 mb-6">
              {/* Turf Details */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-2">{turf.name}</h3>
                <p className="text-sm text-gray-600">{turf.location.address}</p>
              </div>

              {/* Booking Details */}
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-600">Date:</span>
                  <span className="font-semibold">{new Date(bookingData.date).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Time:</span>
                  <span className="font-semibold">
                    {bookingData.startTime} - {bookingData.endTime}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Duration:</span>
                  <span className="font-semibold">{duration} hour{duration > 1 ? 's' : ''}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Price per hour:</span>
                  <span className="font-semibold">{formatAmount(turf.price)}</span>
                </div>
              </div>

              {/* Payment Breakdown */}
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-200">
                <h4 className="font-semibold text-gray-900 mb-3 text-sm">Payment Breakdown</h4>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Turf Booking ({duration}h × {formatAmount(turf.price)}):</span>
                    <span className="font-medium">{formatAmount(breakdown.baseTurfAmount)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Platform Fee:</span>
                    <span className="font-medium">{formatAmount(breakdown.platformCommission)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Payment Gateway Charges:</span>
                    <span className="font-medium">{formatAmount(breakdown.razorpayFee)}</span>
                  </div>
                  <div className="border-t border-blue-300 pt-2 mt-2">
                    <div className="flex justify-between items-center">
                      <span className="font-semibold text-gray-900">You Pay:</span>
                      <span className="text-lg font-bold text-blue-600">
                        {formatAmount(breakdown.totalAmount)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Info Message */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex items-start">
                  <svg className="w-5 h-5 text-green-600 mt-0.5 mr-2 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <p className="text-xs text-green-800">
                    Your payment is secured by Razorpay. {formatAmount(breakdown.baseTurfAmount)} will be transferred to the turf owner.
                  </p>
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={onClose}
                disabled={isProcessing}
                className="flex-1 min-h-[48px] px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-medium hover:bg-gray-50 transition disabled:opacity-50 active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                onClick={onConfirm}
                disabled={isProcessing}
                className="flex-1 min-h-[48px] px-4 py-3 bg-primary-600 text-white rounded-lg font-medium hover:bg-primary-700 transition disabled:opacity-50 flex items-center justify-center active:scale-[0.98]"
              >
                {isProcessing ? (
                  <>
                    <svg className="animate-spin -ml-1 mr-2 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Processing...
                  </>
                ) : (
                  'Proceed to Payment'
                )}
              </button>
            </div>

            <p className="text-xs text-gray-500 text-center mt-4">
              By confirming, you agree to our Terms & Conditions
            </p>
          </div>
        </div>
      </div>
    </Fragment>
  );
}
