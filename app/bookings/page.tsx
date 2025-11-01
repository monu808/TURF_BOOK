'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { getCurrentUser } from '@/lib/auth';
import { getUserBookings } from '@/lib/firestore';
import { Booking } from '@/lib/types';
import { formatAmount } from '@/lib/payments';

export default function BookingsPage() {
  const router = useRouter();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'upcoming' | 'completed' | 'cancelled'>('all');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);

  useEffect(() => {
    checkAuthAndLoadBookings();
  }, []);

  const checkAuthAndLoadBookings = async () => {
    const user = getCurrentUser();
    if (!user) {
      router.push('/auth/login');
      return;
    }

    try {
      const userBookings = await getUserBookings(user.uid);
      setBookings(userBookings);
    } catch (error) {
      console.error('Error loading bookings:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredBookings = bookings.filter((booking) => {
    if (filter === 'all') return true;
    return booking.status === filter;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'confirmed':
        return 'bg-green-100 text-green-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-blue-100 text-blue-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleViewDetails = (booking: Booking) => {
    setSelectedBooking(booking);
    setShowDetailsModal(true);
  };

  const handleDownloadReceipt = async (booking: Booking) => {
    try {
      // Dynamically import jsPDF only when needed (client-side only)
      const jsPDF = (await import('jspdf')).default;
      
      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      
      // Modern Header with Gradient Effect
      doc.setFillColor(22, 163, 74); // primary-600
      doc.rect(0, 0, pageWidth, 50, 'F');
      
      // Company Logo/Name
      doc.setTextColor(255, 255, 255);
      doc.setFontSize(32);
      doc.setFont('helvetica', 'bold');
      doc.text('🏟️ TurfBook', 20, 25);
      
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text('Your Premium Sports Venue Partner', 20, 35);
      
      // Receipt Title & Date on right
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('BOOKING RECEIPT', pageWidth - 20, 25, { align: 'right' });
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(new Date().toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      }), pageWidth - 20, 35, { align: 'right' });
      
      let y = 65;
      
      // Status Badge
      doc.setFontSize(10);
      if (booking.status === 'confirmed') {
        doc.setFillColor(22, 163, 74); // green
      } else if (booking.status === 'pending') {
        doc.setFillColor(251, 191, 36); // yellow
      } else if (booking.status === 'completed') {
        doc.setFillColor(59, 130, 246); // blue
      } else {
        doc.setFillColor(239, 68, 68); // red
      }
      doc.roundedRect(20, y, 35, 8, 2, 2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.text(booking.status.toUpperCase(), 37.5, y + 5.5, { align: 'center' });
      
      y += 20;
      
      // Booking ID Box
      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.5);
      doc.roundedRect(15, y, pageWidth - 30, 18, 3, 3, 'S');
      doc.setTextColor(100, 100, 100);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('BOOKING ID', 20, y + 7);
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'bold');
      doc.text(booking.id.toUpperCase(), 20, y + 13);
      
      y += 28;
      
      // Turf Details Section
      doc.setFillColor(249, 250, 251); // gray-50
      doc.roundedRect(15, y, pageWidth - 30, 42, 3, 3, 'F');
      
      doc.setTextColor(22, 163, 74); // primary
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Turf Information', 20, y + 10);
      
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(16);
      doc.text(booking.turfName, 20, y + 20);
      
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(75, 85, 99); // gray-600
      doc.text('📅 ' + new Date(booking.date).toLocaleDateString('en-IN', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
      }), 20, y + 29);
      
      doc.text('🕐 ' + booking.startTime + ' - ' + booking.endTime, 20, y + 36);
      
      y += 52;
      
      // Customer Details Section
      doc.setFillColor(249, 250, 251);
      doc.roundedRect(15, y, pageWidth - 30, 28, 3, 3, 'F');
      
      doc.setTextColor(22, 163, 74);
      doc.setFontSize(14);
      doc.setFont('helvetica', 'bold');
      doc.text('Customer Details', 20, y + 10);
      
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.setFont('helvetica', 'normal');
      doc.text('👤 ' + booking.userName, 20, y + 18);
      doc.text('📧 ' + booking.userEmail, 20, y + 24);
      
      y += 38;
      
      // Payment Details Section with Border
      doc.setDrawColor(22, 163, 74);
      doc.setLineWidth(1);
      doc.roundedRect(15, y, pageWidth - 30, 45, 3, 3, 'S');
      
      // Payment ID
      doc.setTextColor(75, 85, 99);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('PAYMENT ID', 20, y + 8);
      doc.setTextColor(0, 0, 0);
      doc.setFontSize(10);
      doc.text(booking.paymentId, 20, y + 14);
      
      // Divider
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.5);
      doc.line(20, y + 20, pageWidth - 20, y + 20);
      
      // Amount
      doc.setTextColor(75, 85, 99);
      doc.setFontSize(11);
      doc.setFont('helvetica', 'normal');
      doc.text('Total Amount Paid', 20, y + 28);
      
      doc.setTextColor(22, 163, 74);
      doc.setFontSize(20);
      doc.setFont('helvetica', 'bold');
      doc.text(formatAmount(booking.totalAmount), 20, y + 39);
      
      y += 55;
      
      // Thank You Message
      doc.setFillColor(236, 253, 245); // green-50
      doc.roundedRect(15, y, pageWidth - 30, 20, 3, 3, 'F');
      
      doc.setTextColor(22, 163, 74);
      doc.setFontSize(12);
      doc.setFont('helvetica', 'bold');
      doc.text('✓ Thank you for booking with TurfBook!', pageWidth / 2, y + 10, { align: 'center' });
      
      doc.setTextColor(75, 85, 99);
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text('We look forward to hosting your game!', pageWidth / 2, y + 16, { align: 'center' });
      
      // Footer
      y = 275;
      doc.setDrawColor(229, 231, 235);
      doc.setLineWidth(0.5);
      doc.line(20, y, pageWidth - 20, y);
      
      doc.setTextColor(156, 163, 175); // gray-400
      doc.setFontSize(8);
      doc.text('📞 Support: +91 1234567890', 20, y + 6);
      doc.text('📧 Email: support@turfbook.com', 20, y + 11);
      doc.text('🌐 Website: www.turfbook.com', 20, y + 16);
      
      doc.text('Generated on: ' + new Date().toLocaleString('en-IN'), pageWidth - 20, y + 11, { align: 'right' });
      
      // Save the PDF
      doc.save(`TurfBook-Receipt-${booking.id.slice(0, 8)}.pdf`);
    } catch (error) {
      console.error('Error generating receipt:', error);
      alert('Failed to generate receipt. Please try again.');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading your bookings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="mb-8">
            <h1 className="text-3xl font-bold text-gray-900 mb-2">My Bookings</h1>
            <p className="text-gray-600">View and manage your turf bookings</p>
          </div>

          {/* Filters */}
          <div className="bg-white rounded-lg shadow-md p-4 mb-6">
            <div className="flex flex-wrap gap-2">
              {(['all', 'upcoming', 'completed', 'cancelled'] as const).map((status) => (
                <button
                  key={status}
                  onClick={() => setFilter(status)}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                    filter === status
                      ? 'bg-primary-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {status.charAt(0).toUpperCase() + status.slice(1)}
                </button>
              ))}
            </div>
          </div>

          {/* Bookings List */}
          {filteredBookings.length === 0 ? (
            <div className="bg-white rounded-lg shadow-md p-12 text-center">
              <svg
                className="w-16 h-16 text-gray-400 mx-auto mb-4"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No bookings found</h3>
              <p className="text-gray-600 mb-6">
                {filter === 'all'
                  ? "You haven't made any bookings yet"
                  : `No ${filter} bookings found`}
              </p>
              <button
                onClick={() => router.push('/')}
                className="bg-primary-600 text-white px-6 py-3 rounded-lg font-medium hover:bg-primary-700 transition"
              >
                Browse Turfs
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredBookings.map((booking, index) => (
                <motion.div
                  key={booking.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: index * 0.05 }}
                  className="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition"
                >
                  <div className="flex flex-col md:flex-row md:items-center md:justify-between">
                    <div className="flex-grow">
                      <div className="flex items-start justify-between mb-2">
                        <h3 className="text-xl font-semibold text-gray-900">
                          {booking.turfName}
                        </h3>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-medium ${getStatusColor(
                            booking.status
                          )}`}
                        >
                          {booking.status.toUpperCase()}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-sm text-gray-600">
                        <div className="flex items-center">
                          <svg
                            className="w-5 h-5 mr-2 text-primary-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                            />
                          </svg>
                          <span>{new Date(booking.date).toLocaleDateString()}</span>
                        </div>

                        <div className="flex items-center">
                          <svg
                            className="w-5 h-5 mr-2 text-primary-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          <span>
                            {booking.startTime} - {booking.endTime}
                          </span>
                        </div>

                        <div className="flex items-center">
                          <svg
                            className="w-5 h-5 mr-2 text-primary-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z"
                            />
                          </svg>
                          <span className="font-semibold">{formatAmount(booking.totalAmount)}</span>
                        </div>

                        <div className="flex items-center">
                          <svg
                            className="w-5 h-5 mr-2 text-primary-600"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z"
                            />
                          </svg>
                          <span className="text-xs truncate">ID: {booking.paymentId}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 md:mt-0 md:ml-6 flex space-x-2">
                      <button 
                        onClick={() => handleViewDetails(booking)}
                        className="px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition"
                      >
                        View Details
                      </button>
                      {booking.status === 'confirmed' && (
                        <button 
                          onClick={() => handleDownloadReceipt(booking)}
                          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg text-sm font-medium hover:bg-gray-200 transition"
                        >
                          Download Receipt
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Booking Details Modal */}
        {showDetailsModal && selectedBooking && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
                <h2 className="text-2xl font-bold text-gray-900">Booking Details</h2>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="text-gray-400 hover:text-gray-600 transition"
                >
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Status Badge */}
                <div className="flex justify-between items-center">
                  <span className="text-sm text-gray-500">Booking Status</span>
                  <span
                    className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusColor(
                      selectedBooking.status
                    )}`}
                  >
                    {selectedBooking.status.toUpperCase()}
                  </span>
                </div>

                {/* Turf Information */}
                <div className="bg-gradient-to-br from-primary-50 to-primary-100 rounded-lg p-4">
                  <h3 className="text-lg font-semibold text-gray-900 mb-3">
                    {selectedBooking.turfName}
                  </h3>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-600 mb-1">Date</p>
                      <p className="font-semibold text-gray-900">
                        {new Date(selectedBooking.date).toLocaleDateString('en-IN', {
                          weekday: 'long',
                          year: 'numeric',
                          month: 'long',
                          day: 'numeric',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-gray-600 mb-1">Time Slot</p>
                      <p className="font-semibold text-gray-900">
                        {selectedBooking.startTime} - {selectedBooking.endTime}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Booking Information */}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900">Booking Information</h3>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Booking ID</span>
                      <span className="font-medium text-gray-900">{selectedBooking.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Payment ID</span>
                      <span className="font-medium text-gray-900 text-sm truncate max-w-xs">
                        {selectedBooking.paymentId}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Booked On</span>
                      <span className="font-medium text-gray-900">
                        {new Date(selectedBooking.createdAt).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Customer Information */}
                <div className="space-y-3">
                  <h3 className="text-lg font-semibold text-gray-900">Customer Information</h3>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Name</span>
                      <span className="font-medium text-gray-900">{selectedBooking.userName}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Email</span>
                      <span className="font-medium text-gray-900 text-sm">
                        {selectedBooking.userEmail}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Payment Summary */}
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-lg font-semibold text-gray-900">Total Amount</span>
                    <span className="text-2xl font-bold text-primary-600">
                      {formatAmount(selectedBooking.totalAmount)}
                    </span>
                  </div>
                  <p className="text-sm text-gray-500">Payment completed successfully via Razorpay</p>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-3 pt-4 border-t">
                  {selectedBooking.status === 'confirmed' && (
                    <button
                      onClick={() => handleDownloadReceipt(selectedBooking)}
                      className="flex-1 bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 transition flex items-center justify-center gap-2"
                    >
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                        />
                      </svg>
                      Download Receipt
                    </button>
                  )}
                  <button
                    onClick={() => setShowDetailsModal(false)}
                    className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300 transition"
                  >
                    Close
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
