'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { getTurfById, getTurfBookingsByDate } from '@/lib/firestore';
import { initiateRazorpayPayment, calculateTotalAmount, formatAmount } from '@/lib/payments';
import { Turf, BookingFormData } from '@/lib/types';
import SlotSelector from '@/components/SlotSelector';
import BookingModal from '@/components/BookingModal';
import ConfirmationModal from '@/components/ConfirmationModal';
import { getCurrentUser } from '@/lib/auth';

export default function TurfDetailPage() {
  const params = useParams();
  const router = useRouter();
  const turfId = params.id as string;

  const [turf, setTurf] = useState<Turf | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split('T')[0]
  );
  const [bookedSlots, setBookedSlots] = useState<{ startTime: string; endTime: string }[]>([]);
  const [bookingData, setBookingData] = useState<BookingFormData | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentImageIndex, setCurrentImageIndex] = useState(0);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<any>(null);

  useEffect(() => {
    loadTurfDetails();
  }, [turfId]);

  useEffect(() => {
    if (turf) {
      loadBookings();
    }
  }, [selectedDate, turf]);

  const loadTurfDetails = async () => {
    try {
      const turfData = await getTurfById(turfId);
      if (turfData) {
        setTurf(turfData);
      } else {
        router.push('/');
      }
    } catch (error) {
      console.error('Error loading turf:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadBookings = async () => {
    try {
      const bookings = await getTurfBookingsByDate(turfId, selectedDate);
      setBookedSlots(bookings.map(b => ({ startTime: b.startTime, endTime: b.endTime })));
    } catch (error) {
      console.error('Error loading bookings:', error);
    }
  };

  const handleSlotSelect = (startTime: string, endTime: string) => {
    if (!turf) return;

    const totalAmount = calculateTotalAmount(turf.price, startTime, endTime);
    setBookingData({
      turfId: turf.id,
      date: selectedDate,
      startTime,
      endTime,
      totalAmount,
    });
    setShowModal(true);
  };

  const handleConfirmBooking = async () => {
    const user = getCurrentUser();
    if (!user) {
      alert('Please sign in to book a turf');
      router.push('/auth/login');
      return;
    }

    if (!bookingData || !turf) return;

    try {
      setIsProcessing(true);

      const result = await initiateRazorpayPayment(bookingData, {
        userId: user.uid,
        name: user.displayName || 'User',
        email: user.email!,
      });

      if (result.success) {
        setConfirmedBooking({
          turfName: turf.name,
          date: new Date(bookingData.date).toLocaleDateString('en-US', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric'
          }),
          time: `${bookingData.startTime} - ${bookingData.endTime}`,
          amount: formatAmount(bookingData.totalAmount),
          bookingId: result.bookingId
        });
        setShowConfirmation(true);
        setShowModal(false);
      } else {
        alert(result.error || 'Payment failed. Please try again.');
      }
    } catch (error: any) {
      console.error('Booking error:', error);
      alert(error.message || 'Failed to process booking');
    } finally {
      setIsProcessing(false);
      setShowModal(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading turf details...</p>
        </div>
      </div>
    );
  }

  if (!turf) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gray-50 py-4 sm:py-6 md:py-8">
      <div className="max-w-7xl mx-auto px-3 sm:px-4 md:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          {/* Image Gallery */}
          <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg overflow-hidden mb-4 sm:mb-6 md:mb-8">
            <div className="relative h-56 sm:h-72 md:h-80 lg:h-96">
              <Image
                src={turf.images[currentImageIndex] || '/placeholder-turf.jpg'}
                alt={turf.name}
                fill
                className="object-cover"
                priority
              />
              
              {/* Image Navigation */}
              {turf.images.length > 1 && (
                <>
                  <button
                    onClick={() => setCurrentImageIndex((prev) => (prev - 1 + turf.images.length) % turf.images.length)}
                    className="absolute left-2 sm:left-4 top-1/2 transform -translate-y-1/2 bg-white/90 backdrop-blur-sm rounded-full p-2 sm:p-2.5 shadow-lg hover:bg-white active:scale-90 transition min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    onClick={() => setCurrentImageIndex((prev) => (prev + 1) % turf.images.length)}
                    className="absolute right-2 sm:right-4 top-1/2 transform -translate-y-1/2 bg-white/90 backdrop-blur-sm rounded-full p-2 sm:p-2.5 shadow-lg hover:bg-white active:scale-90 transition min-w-[44px] min-h-[44px] flex items-center justify-center"
                  >
                    <svg className="w-5 h-5 sm:w-6 sm:h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </button>

                  {/* Dots */}
                  <div className="absolute bottom-3 sm:bottom-4 left-1/2 transform -translate-x-1/2 flex space-x-1.5 sm:space-x-2">
                    {turf.images.map((_, index) => (
                      <button
                        key={index}
                        onClick={() => setCurrentImageIndex(index)}
                        className={`min-w-[32px] min-h-[32px] sm:min-w-[auto] sm:min-h-[auto] rounded-full transition flex items-center justify-center ${
                          index === currentImageIndex ? 'bg-white w-2 h-2 sm:w-2.5 sm:h-2.5' : 'bg-white/50 w-2 h-2'
                        }`}
                        aria-label={`View image ${index + 1}`}
                      />
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6 md:gap-8">
            {/* Left Column - Details */}
            <div className="lg:col-span-2 space-y-4 sm:space-y-6">
              {/* Basic Info */}
              <div className="bg-white rounded-xl sm:rounded-2xl shadow-md p-4 sm:p-5 md:p-6">
                <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">{turf.name}</h1>
                <div className="flex items-center text-sm sm:text-base text-gray-600 mb-4">
                  <svg className="w-4 h-4 sm:w-5 sm:h-5 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                  <span className="line-clamp-2">{turf.location.address}</span>
                </div>
                <div className="flex flex-col xs:flex-row xs:items-center gap-3 xs:gap-4">
                  <div className="text-2xl sm:text-3xl font-bold text-primary-600">
                    {formatAmount(turf.price)}
                    <span className="text-sm sm:text-base text-gray-600 font-normal">/hour</span>
                  </div>
                  {turf.rating && (
                    <div className="flex items-center bg-yellow-50 px-3 py-2 rounded-lg border border-yellow-200 w-fit">
                      <svg className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-400 mr-1" fill="currentColor" viewBox="0 0 20 20">
                        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                      </svg>
                      <span className="text-sm sm:text-base text-gray-700 font-medium">{turf.rating} <span className="text-xs sm:text-sm text-gray-500">({turf.reviews || 0})</span></span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="bg-white rounded-xl sm:rounded-2xl shadow-md p-4 sm:p-5 md:p-6">
                <h2 className="text-lg sm:text-xl font-semibold mb-2 sm:mb-3">About</h2>
                <p className="text-sm sm:text-base text-gray-700 leading-relaxed">{turf.description}</p>
              </div>

              {/* Amenities */}
              {turf.amenities && turf.amenities.length > 0 && (
                <div className="bg-white rounded-xl sm:rounded-2xl shadow-md p-4 sm:p-5 md:p-6">
                  <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Amenities</h2>
                  <div className="grid grid-cols-1 xs:grid-cols-2 md:grid-cols-3 gap-2 sm:gap-3">
                    {turf.amenities.map((amenity, index) => (
                      <div key={index} className="flex items-center text-sm sm:text-base text-gray-700 bg-gray-50 rounded-lg px-3 py-2">
                        <svg className="w-4 h-4 sm:w-5 sm:h-5 text-primary-600 mr-2 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                        </svg>
                        <span>{amenity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Location Map */}
              <div className="bg-white rounded-xl sm:rounded-2xl shadow-md p-4 sm:p-5 md:p-6">
                <h2 className="text-lg sm:text-xl font-semibold mb-3 sm:mb-4">Location</h2>
                <div className="h-48 sm:h-56 md:h-64 bg-gray-200 rounded-lg overflow-hidden">
                  <iframe
                    src={`https://www.google.com/maps?q=${turf.location.lat},${turf.location.lng}&hl=es;z=14&output=embed`}
                    className="w-full h-full"
                    loading="lazy"
                  />
                </div>
              </div>
            </div>

            {/* Right Column - Booking */}
            <div>
              <div className="bg-white rounded-xl sm:rounded-2xl shadow-md p-4 sm:p-5 md:p-6 lg:sticky lg:top-24">
                <h2 className="text-lg sm:text-xl font-semibold mb-4">Book Your Slot</h2>
                
                {/* Date Selector */}
                <div className="mb-6">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Select Date
                  </label>
                  <input
                    type="date"
                    value={selectedDate}
                    min={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-full min-h-[48px] px-4 py-3 text-base border-2 border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 focus:border-primary-500 transition-all"
                  />
                </div>

                {/* Slot Selector */}
                <SlotSelector
                  availableSlots={turf.availableSlots}
                  bookedSlots={bookedSlots}
                  onSlotSelect={handleSlotSelect}
                  selectedDate={selectedDate}
                />
              </div>
            </div>
          </div>
        </motion.div>
      </div>

      {/* Booking Modal */}
      {bookingData && (
        <BookingModal
          isOpen={showModal}
          onClose={() => setShowModal(false)}
          turf={turf}
          bookingData={bookingData}
          onConfirm={handleConfirmBooking}
          isProcessing={isProcessing}
        />
      )}

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={showConfirmation}
        onClose={() => setShowConfirmation(false)}
        bookingDetails={confirmedBooking || {}}
      />
    </div>
  );
}
