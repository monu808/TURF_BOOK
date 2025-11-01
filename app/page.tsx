'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import TurfCard from '@/components/TurfCard';
import MapView from '@/components/MapView';
import { getAllTurfs } from '@/lib/firestore';
import { getUserLocation, sortTurfsByDistance } from '@/lib/maps';
import { Turf } from '@/lib/types';

export default function HomePage() {
  const [turfs, setTurfs] = useState<(Turf & { distance?: number })[]>([]);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState<'list' | 'map'>('map');
  const [selectedTurf, setSelectedTurf] = useState<Turf | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    loadTurfs();
  }, []);

  const loadTurfs = async () => {
    try {
      setLoading(true);
      const allTurfs = await getAllTurfs();
      setTurfs(allTurfs);
    } catch (error) {
      console.error('Error loading turfs:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLocateMe = async () => {
    const location = await getUserLocation();
    if (location) {
      setUserLocation(location);
      const sortedTurfs = sortTurfsByDistance(turfs, location.lat, location.lng);
      setTurfs(sortedTurfs);
    } else {
      alert('Unable to get your location. Please enable location services.');
    }
  };

  const filteredTurfs = turfs.filter((turf) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      turf.name.toLowerCase().includes(query) ||
      turf.location.city?.toLowerCase().includes(query) ||
      turf.location.address.toLowerCase().includes(query)
    );
  });

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-primary-50/30">
      {/* Hero Section - Modern & Sleek with Video Background */}
      <section className="relative overflow-hidden text-white py-12 md:py-20">
        {/* Video Background */}
        <div className="absolute inset-0 w-full h-full">
          <video
            autoPlay
            loop
            muted
            playsInline
            className="absolute inset-0 w-full h-full object-cover"
          >
            <source src="/hero-video.mp4" type="video/mp4" />
            <source src="/hero-video.webm" type="video/webm" />
            {/* Fallback gradient if video doesn't load */}
          </video>
          {/* Dark overlay for better text readability */}
          <div className="absolute inset-0 bg-gradient-to-br from-black/60 via-black/50 to-black/60"></div>
        </div>
        
        {/* Animated Background Shapes (subtle, over video) */}
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-white/5 rounded-full blur-3xl"></div>
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-emerald-400/10 rounded-full blur-3xl"></div>
        </div>
        
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
            className="text-center"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ delay: 0.2, duration: 0.6 }}
              className="mb-6"
            >
              <span className="inline-block px-4 py-2 bg-white/20 backdrop-blur-sm rounded-full text-sm font-semibold mb-4">
                🏟️ Premium Sports Venues
              </span>
            </motion.div>
            
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold mb-3 md:mb-6 leading-tight">
              Find & Book Your <br className="hidden sm:block" />
              <span className="bg-gradient-to-r from-white to-emerald-200 bg-clip-text text-transparent">
                Perfect Turf
              </span>
            </h1>
            
            <p className="text-base sm:text-lg md:text-xl text-primary-100 mb-6 md:mb-12 max-w-2xl mx-auto px-4">
              Discover premium sports venues near you. Book instantly and play today! 🎯
            </p>

            {/* Modern Search Bar - Mobile Optimized */}
            <div className="max-w-3xl mx-auto px-4">
              <div className="bg-white/95 backdrop-blur-lg rounded-2xl shadow-2xl p-2">
                <div className="flex flex-col gap-2">
                  <div className="flex-grow relative">
                    <div className="absolute left-4 top-1/2 transform -translate-y-1/2 pointer-events-none">
                      <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                      </svg>
                    </div>
                    <input
                      type="text"
                      placeholder="Search by location, turf name, or city..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-12 pr-4 py-4 text-gray-900 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary-500 bg-transparent placeholder-gray-500 text-sm sm:text-base"
                    />
                  </div>
                  <button
                    onClick={handleLocateMe}
                    className="w-full px-6 py-4 bg-gradient-to-r from-primary-600 to-emerald-600 text-white rounded-xl font-semibold hover:shadow-lg hover:scale-105 transition-all duration-300 flex items-center justify-center gap-2 min-h-[56px] active:scale-95"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    </svg>
                    <span>Locate Me</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Stats - Mobile Optimized */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4, duration: 0.6 }}
              className="mt-8 md:mt-12 grid grid-cols-3 gap-4 sm:gap-8 max-w-2xl mx-auto px-4"
            >
              <div className="text-center">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold">50+</div>
                <div className="text-xs sm:text-sm text-primary-200 mt-1">Premium Turfs</div>
              </div>
              <div className="text-center">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold">1000+</div>
                <div className="text-xs sm:text-sm text-primary-200 mt-1">Happy Players</div>
              </div>
              <div className="text-center">
                <div className="text-2xl sm:text-3xl md:text-4xl font-bold">24/7</div>
                <div className="text-xs sm:text-sm text-primary-200 mt-1">Availability</div>
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* View Toggle - Modern Sticky Bar - Mobile Optimized */}
      <div className="bg-white/80 backdrop-blur-lg border-b border-gray-200 sticky top-0 md:top-16 z-30 shadow-sm">
        <div className="max-w-7xl mx-auto px-3 sm:px-4 lg:px-8 py-3 sm:py-4">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4">
            <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
              <div className="w-8 h-8 sm:w-10 sm:h-10 bg-gradient-to-br from-primary-500 to-emerald-500 rounded-lg sm:rounded-xl flex items-center justify-center shadow-md">
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                </svg>
              </div>
              <div className="flex-1">
                <div className="text-xs sm:text-sm text-gray-500">Available Venues</div>
                <div className="text-base sm:text-lg font-bold text-gray-900">
                  {filteredTurfs.length} Turf{filteredTurfs.length !== 1 ? 's' : ''}
                </div>
              </div>
            </div>
            
            <div className="flex bg-gradient-to-r from-gray-50 to-gray-100 rounded-xl p-1 sm:p-1.5 shadow-inner w-full sm:w-auto">
              <button
                onClick={() => setViewMode('map')}
                className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] ${
                  viewMode === 'map'
                    ? 'bg-white text-primary-600 shadow-md scale-105'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white/50 active:scale-95'
                }`}
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l4.553 2.276A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7" />
                </svg>
                <span>Map</span>
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`flex-1 sm:flex-initial px-3 sm:px-4 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-all duration-300 flex items-center justify-center gap-1.5 sm:gap-2 min-h-[44px] ${
                  viewMode === 'list'
                    ? 'bg-white text-primary-600 shadow-md scale-105'
                    : 'text-gray-600 hover:text-gray-900 hover:bg-white/50 active:scale-95'
                }`}
              >
                <svg className="w-4 h-4 sm:w-5 sm:h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
                </svg>
                <span>List</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {loading ? (
          <div className="flex items-center justify-center h-96">
            <div className="text-center">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
              <p className="text-gray-600">Loading turfs...</p>
            </div>
          </div>
        ) : (
          <>
            {viewMode === 'map' ? (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2">
                  <MapView
                    turfs={filteredTurfs}
                    onTurfSelect={setSelectedTurf}
                    selectedTurfId={selectedTurf?.id}
                    height="calc(100vh - 300px)"
                  />
                </div>
                <div className="space-y-4 max-h-[calc(100vh-300px)] overflow-y-auto">
                  {filteredTurfs.map((turf) => (
                    <motion.div
                      key={turf.id}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ duration: 0.3 }}
                    >
                      <TurfCard turf={turf} />
                    </motion.div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredTurfs.map((turf, index) => (
                  <motion.div
                    key={turf.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.05 }}
                  >
                    <TurfCard turf={turf} />
                  </motion.div>
                ))}
              </div>
            )}

            {filteredTurfs.length === 0 && (
              <div className="text-center py-16">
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
                    d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <p className="text-xl text-gray-600 mb-2">No turfs found</p>
                <p className="text-gray-500">Try adjusting your search criteria</p>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
