'use client';

import { useState, useMemo } from 'react';
import { TimeSlot } from '@/lib/types';
import { motion } from 'framer-motion';

interface SlotSelectorProps {
  availableSlots: TimeSlot[];
  bookedSlots: { startTime: string; endTime: string }[];
  onSlotSelect: (startTime: string, endTime: string) => void;
  selectedDate: string;
}

export default function SlotSelector({
  availableSlots,
  bookedSlots,
  onSlotSelect,
  selectedDate,
}: SlotSelectorProps) {
  const [selectedStart, setSelectedStart] = useState<string>('');
  const [selectedEnd, setSelectedEnd] = useState<string>('');

  // Check if a slot is booked
  const isSlotBooked = (time: string): boolean => {
    return bookedSlots.some((booking) => {
      return time >= booking.startTime && time < booking.endTime;
    });
  };

  // Check if a slot is in the past
  const isSlotInPast = (time: string): boolean => {
    const today = new Date().toISOString().split('T')[0];
    if (selectedDate > today) return false;
    if (selectedDate < today) return true;
    
    const now = new Date();
    const currentHour = now.getHours();
    const slotHour = parseInt(time.split(':')[0]);
    
    return slotHour < currentHour;
  };

  // Check if slot is in the selected range
  const isInSelectedRange = (time: string): boolean => {
    if (!selectedStart || !selectedEnd) return false;
    return time >= selectedStart && time < selectedEnd;
  };

  // Get slot color class
  const getSlotClass = (time: string, isStart: boolean = true): string => {
    const isBooked = isSlotBooked(time);
    const isPast = isSlotInPast(time);
    const isSelected = isStart ? selectedStart === time : selectedEnd === time;
    const inRange = isInSelectedRange(time);

    if (isPast) {
      return 'bg-gray-100 text-gray-400 cursor-not-allowed border-gray-200';
    }
    
    if (isBooked) {
      return 'bg-red-100 text-red-600 cursor-not-allowed border-red-300 relative overflow-hidden';
    }
    
    if (isSelected) {
      return 'bg-gradient-to-br from-amber-400 to-amber-500 text-white shadow-lg scale-105 border-amber-500 ring-2 ring-amber-300';
    }
    
    if (inRange) {
      return 'bg-green-100 text-green-700 border-green-300';
    }
    
    return 'bg-white border-gray-300 hover:border-primary-500 hover:bg-primary-50 text-gray-700 hover:shadow-md';
  };

  // Generate time slots (hourly from 6 AM to 11 PM)
  const generateTimeSlots = (): string[] => {
    const slots: string[] = [];
    for (let hour = 6; hour <= 23; hour++) {
      const timeString = `${hour.toString().padStart(2, '0')}:00`;
      slots.push(timeString);
    }
    return slots;
  };

  const timeSlots = generateTimeSlots();

  const handleStartTimeSelect = (time: string) => {
    setSelectedStart(time);
    setSelectedEnd('');
  };

  const handleEndTimeSelect = (time: string) => {
    if (!selectedStart) {
      alert('Please select a start time first');
      return;
    }

    if (time <= selectedStart) {
      alert('End time must be after start time');
      return;
    }

    // Check if any slot in range is booked
    const startHour = parseInt(selectedStart.split(':')[0]);
    const endHour = parseInt(time.split(':')[0]);
    
    for (let hour = startHour; hour < endHour; hour++) {
      const checkTime = `${hour.toString().padStart(2, '0')}:00`;
      if (isSlotBooked(checkTime)) {
        alert('Selected time range contains booked slots');
        return;
      }
    }

    setSelectedEnd(time);
    onSlotSelect(selectedStart, time);
  };

  return (
    <div className="space-y-8">
      {/* Color Legend */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-5 border border-gray-200">
        <div className="flex flex-wrap gap-6 justify-center">
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-lg bg-green-500 shadow-sm"></div>
            <span className="text-sm font-medium text-gray-700">Available</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-lg bg-red-500 shadow-sm"></div>
            <span className="text-sm font-medium text-gray-700">Booked</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-lg bg-amber-500 shadow-sm"></div>
            <span className="text-sm font-medium text-gray-700">Selected</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-lg bg-gray-300 shadow-sm"></div>
            <span className="text-sm font-medium text-gray-700">Past</span>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <div className="w-8 h-8 bg-primary-100 rounded-lg flex items-center justify-center">
            <svg className="w-5 h-5 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          Select Start Time
        </h3>
        <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
          {timeSlots.slice(0, -1).map((time, index) => {
            const isBooked = isSlotBooked(time);
            const isPast = isSlotInPast(time);
            const isSelected = selectedStart === time;
            
            return (
              <motion.button
                key={time}
                onClick={() => handleStartTimeSelect(time)}
                disabled={isBooked || isPast}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.02 }}
                whileHover={!isBooked && !isPast ? { scale: 1.05 } : {}}
                whileTap={!isBooked && !isPast ? { scale: 0.95 } : {}}
                className={`
                  relative px-5 py-4 rounded-xl text-base font-semibold transition-all duration-200 border-2 min-h-[60px] flex items-center justify-center
                  ${getSlotClass(time, true)}
                `}
              >
                {isBooked && (
                  <span className="absolute inset-0 flex items-center justify-center">
                    <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
                    </svg>
                  </span>
                )}
                <span className={isBooked ? 'invisible' : ''}>{time}</span>
              </motion.button>
            );
          })}
        </div>
      </div>

      {selectedStart && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm"
        >
          <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
            <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
              <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            Select End Time
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-4">
            {timeSlots
              .filter((time) => time > selectedStart)
              .map((time, index) => {
                const isSelected = selectedEnd === time;
                const inRange = isInSelectedRange(time);
                
                return (
                  <motion.button
                    key={time}
                    onClick={() => handleEndTimeSelect(time)}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.02 }}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className={`
                      px-5 py-4 rounded-xl text-base font-semibold transition-all duration-200 border-2 min-h-[60px] flex items-center justify-center
                      ${getSlotClass(time, false)}
                    `}
                  >
                    {time}
                  </motion.button>
                );
              })}
          </div>
        </motion.div>
      )}

      {selectedStart && selectedEnd && (
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          className="bg-gradient-to-r from-primary-50 to-green-50 border-2 border-primary-300 rounded-xl p-6 shadow-lg"
        >
          <div className="flex items-center gap-3">
            <div className="bg-primary-600 text-white p-3 rounded-full">
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-gray-600">Selected Time Slot</p>
              <p className="text-2xl font-bold text-primary-600">
                {selectedStart} - {selectedEnd}
              </p>
              <p className="text-sm text-gray-500 mt-1">
                Duration: {parseInt(selectedEnd.split(':')[0]) - parseInt(selectedStart.split(':')[0])} hour(s)
              </p>
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
