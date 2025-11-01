'use client';

import Link from 'next/link';
import Image from 'next/image';
import { Turf } from '@/lib/types';
import { formatAmount } from '@/lib/payments';
import { formatDistance } from '@/lib/maps';

interface TurfCardProps {
  turf: Turf & { distance?: number };
}

export default function TurfCard({ turf }: TurfCardProps) {
  return (
    <Link href={`/turf/${turf.id}`} className="block group">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-lg overflow-hidden hover:shadow-2xl transition-all duration-500 border border-gray-100 hover:border-primary-200 active:scale-[0.98] sm:hover:-translate-y-1">
        {/* Image with Gradient Overlay */}
        <div className="relative h-48 sm:h-56 overflow-hidden">
          <Image
            src={turf.images[0] || '/placeholder-turf.jpg'}
            alt={turf.name}
            fill
            className="object-cover group-hover:scale-110 transition-transform duration-700"
          />
          {/* Gradient Overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
          
          {/* Distance Badge */}
          {turf.distance !== undefined && (
            <div className="absolute top-2 sm:top-4 right-2 sm:right-4 bg-white/95 backdrop-blur-sm px-2 sm:px-3 py-1 sm:py-1.5 rounded-full shadow-lg">
              <div className="flex items-center gap-0.5 sm:gap-1">
                <svg className="w-3 h-3 sm:w-4 sm:h-4 text-primary-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                </svg>
                <span className="text-xs sm:text-sm font-semibold text-primary-600">
                  {formatDistance(turf.distance)}
                </span>
              </div>
            </div>
          )}

          {/* Status Badge */}
          <div className="absolute top-2 sm:top-4 left-2 sm:left-4">
            <div className="bg-emerald-500 text-white px-2 sm:px-3 py-1 rounded-full text-xs font-semibold shadow-lg flex items-center gap-1">
              <span className="w-1.5 h-1.5 sm:w-2 sm:h-2 bg-white rounded-full animate-pulse"></span>
              <span className="hidden xs:inline">Available Now</span>
              <span className="xs:hidden">Open</span>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="p-3 sm:p-4 md:p-5">
          {/* Title */}
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-1.5 sm:mb-2 group-hover:text-primary-600 transition-colors line-clamp-1">
            {turf.name}
          </h3>
          
          {/* Description */}
          <p className="text-xs sm:text-sm text-gray-600 mb-2 sm:mb-3 line-clamp-2 leading-relaxed">
            {turf.description}
          </p>

          {/* Location */}
          <div className="flex items-center text-xs sm:text-sm text-gray-500 mb-3 sm:mb-4 bg-gray-50 rounded-lg px-2 sm:px-3 py-1.5 sm:py-2">
            <svg className="w-3 h-3 sm:w-4 sm:h-4 mr-1.5 sm:mr-2 text-gray-400 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
            </svg>
            <span className="truncate font-medium">{turf.location.city || turf.location.address}</span>
          </div>

          {/* Amenities Pills */}
          {turf.amenities && turf.amenities.length > 0 && (
            <div className="mb-3 sm:mb-4 flex flex-wrap gap-1.5 sm:gap-2">
              {turf.amenities.slice(0, 3).map((amenity, index) => (
                <span
                  key={index}
                  className="text-xs bg-gradient-to-r from-primary-50 to-emerald-50 text-primary-700 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full font-medium border border-primary-100"
                >
                  {amenity}
                </span>
              ))}
              {turf.amenities.length > 3 && (
                <span className="text-xs bg-gray-100 text-gray-600 px-2 sm:px-3 py-1 sm:py-1.5 rounded-full font-medium">
                  +{turf.amenities.length - 3}
                </span>
              )}
            </div>
          )}

          {/* Price and Rating Row */}
          <div className="flex items-center justify-between pt-3 sm:pt-4 border-t border-gray-100">
            <div>
              <div className="flex items-baseline gap-0.5 sm:gap-1">
                <span className="text-2xl sm:text-3xl font-bold bg-gradient-to-r from-primary-600 to-emerald-600 bg-clip-text text-transparent">
                  {formatAmount(turf.price)}
                </span>
                <span className="text-xs sm:text-sm text-gray-500 font-medium">/hr</span>
              </div>
            </div>

            {turf.rating && (
              <div className="flex items-center gap-0.5 sm:gap-1 bg-yellow-50 px-2 sm:px-3 py-1.5 sm:py-2 rounded-lg border border-yellow-200">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-yellow-500" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                </svg>
                <span className="text-xs sm:text-sm font-bold text-gray-900">
                  {turf.rating}
                </span>
                <span className="text-xs text-gray-500">
                  ({turf.reviews || 0})
                </span>
              </div>
            )}
          </div>

          {/* View Details CTA */}
          <div className="mt-3 sm:mt-4 pt-2 sm:pt-3 border-t border-gray-100">
            <div className="text-center text-xs sm:text-sm font-semibold text-primary-600 group-hover:text-primary-700 flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] sm:min-h-0">
              <span>View Details & Book</span>
              <svg className="w-3 h-3 sm:w-4 sm:h-4 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
          </div>
        </div>
      </div>
    </Link>
  );
}
