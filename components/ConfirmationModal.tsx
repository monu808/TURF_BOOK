'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  bookingDetails: {
    turfName: string;
    date: string;
    time: string;
    amount: string;
    bookingId?: string;
  };
}

export default function ConfirmationModal({
  isOpen,
  onClose,
  bookingDetails,
}: ConfirmationModalProps) {
  const router = useRouter();

  const handleViewBookings = () => {
    onClose();
    router.push('/bookings');
  };

  const handleBrowseMore = () => {
    onClose();
    router.push('/');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black bg-opacity-50 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8, y: 50 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.8, y: 50 }}
            transition={{ type: 'spring', damping: 25, stiffness: 300 }}
            className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full overflow-hidden"
          >
            {/* Success Animation Background */}
            <div className="absolute top-0 left-0 right-0 h-32 bg-gradient-to-br from-green-400 via-green-500 to-green-600"></div>

            <div className="relative p-8">
              {/* Animated Checkmark */}
              <div className="flex justify-center mb-6">
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ 
                    delay: 0.2, 
                    type: 'spring', 
                    stiffness: 200, 
                    damping: 10 
                  }}
                  className="bg-white rounded-full p-4 shadow-lg"
                >
                  <motion.svg
                    className="w-20 h-20 text-green-500"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <motion.path
                      initial={{ pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ delay: 0.4, duration: 0.5, ease: 'easeInOut' }}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 13l4 4L19 7"
                    />
                  </motion.svg>
                </motion.div>
              </div>

              {/* Success Message */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
                className="text-center mb-6"
              >
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                  Booking Confirmed!
                </h2>
                <p className="text-gray-600">
                  Your turf has been successfully booked
                </p>
              </motion.div>

              {/* Booking Details Card */}
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
                className="bg-gradient-to-br from-gray-50 to-white rounded-xl p-6 mb-6 border border-gray-200"
              >
                <div className="space-y-4">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Turf Name</p>
                    <p className="text-lg font-semibold text-gray-900">
                      {bookingDetails.turfName}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Date</p>
                      <p className="font-semibold text-gray-900">
                        {new Date(bookingDetails.date).toLocaleDateString('en-IN', {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500 mb-1">Time</p>
                      <p className="font-semibold text-gray-900">
                        {bookingDetails.time}
                      </p>
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-200">
                    <div className="flex justify-between items-center">
                      <p className="text-gray-600">Total Amount</p>
                      <p className="text-2xl font-bold text-green-600">
                        {bookingDetails.amount}
                      </p>
                    </div>
                  </div>

                  {bookingDetails.bookingId && (
                    <div className="pt-2">
                      <p className="text-xs text-gray-500">Booking ID</p>
                      <p className="text-sm font-mono text-gray-700 truncate">
                        {bookingDetails.bookingId}
                      </p>
                    </div>
                  )}
                </div>
              </motion.div>

              {/* Confetti Effect */}
              <div className="absolute top-0 left-0 right-0 pointer-events-none">
                {[...Array(20)].map((_, i) => (
                  <motion.div
                    key={i}
                    initial={{ 
                      top: '20%', 
                      left: `${50 + (Math.random() - 0.5) * 30}%`,
                      scale: 0 
                    }}
                    animate={{
                      top: '100%',
                      left: `${50 + (Math.random() - 0.5) * 100}%`,
                      scale: [0, 1, 1, 0],
                      rotate: Math.random() * 360,
                    }}
                    transition={{
                      duration: 2 + Math.random() * 2,
                      delay: Math.random() * 0.5,
                      ease: 'easeOut',
                    }}
                    className={`absolute w-2 h-2 rounded-full ${
                      i % 4 === 0
                        ? 'bg-green-400'
                        : i % 4 === 1
                        ? 'bg-blue-400'
                        : i % 4 === 2
                        ? 'bg-yellow-400'
                        : 'bg-pink-400'
                    }`}
                  />
                ))}
              </div>

              {/* Action Buttons */}
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.7 }}
                className="flex gap-3"
              >
                <button
                  onClick={handleViewBookings}
                  className="flex-1 bg-gradient-to-r from-green-500 to-green-600 text-white py-3 px-4 rounded-xl font-semibold hover:from-green-600 hover:to-green-700 transition-all shadow-lg hover:shadow-xl transform hover:-translate-y-0.5"
                >
                  View My Bookings
                </button>
                <button
                  onClick={handleBrowseMore}
                  className="flex-1 bg-white text-gray-700 py-3 px-4 rounded-xl font-semibold border-2 border-gray-300 hover:border-gray-400 hover:bg-gray-50 transition-all"
                >
                  Browse More
                </button>
              </motion.div>

              {/* Close Button */}
              <button
                onClick={onClose}
                className="absolute top-4 right-4 text-white hover:text-gray-200 transition-colors"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
