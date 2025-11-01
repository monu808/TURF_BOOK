'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { getCurrentUser } from '@/lib/auth';
import { 
  getUserProfile, 
  getAllBookings, 
  getAllTurfs, 
  createTurf, 
  updateTurf,
  deleteTurf 
} from '@/lib/firestore';
import { Booking, Turf } from '@/lib/types';
import { formatAmount } from '@/lib/payments';
import ImageUploader from '@/components/ImageUploader';
import LocationPicker from '@/components/LocationPicker';

export default function AdminPage() {
  const router = useRouter();
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [turfs, setTurfs] = useState<Turf[]>([]);
  const [activeTab, setActiveTab] = useState<'overview' | 'bookings' | 'turfs'>('overview');
  
  // Modal states
  const [showTurfModal, setShowTurfModal] = useState(false);
  const [editingTurf, setEditingTurf] = useState<Turf | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  
  // Form data
  const [turfForm, setTurfForm] = useState({
    name: '',
    description: '',
    price: 0,
    location: {
      lat: 19.0760,
      lng: 72.8777,
      address: '',
      city: '',
    },
    amenities: [] as string[],
    images: [] as string[],
    rating: 0,
    reviews: 0,
  });
  const [amenityInput, setAmenityInput] = useState('');

  useEffect(() => {
    checkAdminAndLoadData();
  }, []);

  const checkAdminAndLoadData = async () => {
    const user = getCurrentUser();
    if (!user) {
      router.push('/auth/login');
      return;
    }

    try {
      const profile = await getUserProfile(user.uid);
      if (profile?.role !== 'admin') {
        alert('Access denied. Admin privileges required.');
        router.push('/');
        return;
      }

      setIsAdmin(true);
      
      // Load data
      await loadData();
    } catch (error) {
      console.error('Error loading admin data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadData = async () => {
    const [allBookings, allTurfs] = await Promise.all([
      getAllBookings(),
      getAllTurfs(),
    ]);
    
    setBookings(allBookings);
    setTurfs(allTurfs);
  };

  const openAddTurfModal = () => {
    setEditingTurf(null);
    setTurfForm({
      name: '',
      description: '',
      price: 0,
      location: {
        lat: 19.0760,
        lng: 72.8777,
        address: '',
        city: '',
      },
      amenities: [],
      images: [],
      rating: 0,
      reviews: 0,
    });
    setShowTurfModal(true);
  };

  const openEditTurfModal = (turf: Turf) => {
    setEditingTurf(turf);
    setTurfForm({
      name: turf.name,
      description: turf.description,
      price: turf.price,
      location: {
        lat: turf.location.lat,
        lng: turf.location.lng,
        address: turf.location.address,
        city: turf.location.city || '',
      },
      amenities: turf.amenities,
      images: turf.images,
      rating: turf.rating || 0,
      reviews: turf.reviews || 0,
    });
    setShowTurfModal(true);
  };

  const handleAddAmenity = () => {
    if (amenityInput.trim()) {
      setTurfForm(prev => ({
        ...prev,
        amenities: [...prev.amenities, amenityInput.trim()]
      }));
      setAmenityInput('');
    }
  };

  const handleRemoveAmenity = (index: number) => {
    setTurfForm(prev => ({
      ...prev,
      amenities: prev.amenities.filter((_, i) => i !== index)
    }));
  };

  const handleSubmitTurf = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormLoading(true);

    try {
      const user = getCurrentUser();
      
      if (editingTurf) {
        // Update existing turf - only include defined values
        const updateData: any = {
          ...turfForm,
          availableSlots: editingTurf.availableSlots || [],
        };

        // Only include owner fields if they exist
        if (editingTurf.ownerId) {
          updateData.ownerId = editingTurf.ownerId;
        }
        if (editingTurf.ownerName) {
          updateData.ownerName = editingTurf.ownerName;
        }
        if (editingTurf.ownerEmail) {
          updateData.ownerEmail = editingTurf.ownerEmail;
        }
        if (editingTurf.ownerRazorpayId !== undefined) {
          updateData.ownerRazorpayId = editingTurf.ownerRazorpayId;
        }
        if (editingTurf.isActive !== undefined) {
          updateData.isActive = editingTurf.isActive;
        }

        await updateTurf(editingTurf.id, updateData);
        alert('Turf updated successfully!');
      } else {
        // Create new turf
        await createTurf({
          ...turfForm,
          availableSlots: [],
          ownerId: user?.uid || 'admin',
          ownerName: user?.displayName || 'Admin',
          ownerEmail: user?.email || 'admin@turfbook.com',
          ownerRazorpayId: '', // Will be set later for owner accounts
          isActive: true,
        });
        alert('Turf created successfully!');
      }

      setShowTurfModal(false);
      await loadData(); // Reload turfs
    } catch (error) {
      console.error('Error saving turf:', error);
      alert('Failed to save turf. Please try again.');
    } finally {
      setFormLoading(false);
    }
  };

  const handleDeleteTurf = async (turfId: string, turfName: string) => {
    if (!confirm(`Are you sure you want to delete "${turfName}"? This action cannot be undone.`)) {
      return;
    }

    try {
      await deleteTurf(turfId);
      alert('Turf deleted successfully!');
      await loadData();
    } catch (error) {
      console.error('Error deleting turf:', error);
      alert('Failed to delete turf. Please try again.');
    }
  };

  // Calculate statistics
  const stats = {
    totalBookings: bookings.length,
    confirmedBookings: bookings.filter(b => b.status === 'confirmed').length,
    totalRevenue: bookings
      .filter(b => b.status === 'confirmed')
      .reduce((sum, b) => sum + b.totalAmount, 0),
    totalTurfs: turfs.length,
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading admin panel...</p>
        </div>
      </div>
    );
  }

  if (!isAdmin) {
    return null;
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
            <h1 className="text-3xl font-bold text-gray-900 mb-2">Admin Dashboard</h1>
            <p className="text-gray-600">Manage turfs, bookings, and view analytics</p>
          </div>

          {/* Tabs */}
          <div className="bg-white rounded-lg shadow-md mb-6">
            <div className="border-b border-gray-200">
              <nav className="flex space-x-8 px-6" aria-label="Tabs">
                {(['overview', 'bookings', 'turfs'] as const).map((tab) => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`py-4 px-1 border-b-2 font-medium text-sm transition ${
                      activeTab === tab
                        ? 'border-primary-600 text-primary-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                    }`}
                  >
                    {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  </button>
                ))}
              </nav>
            </div>

            <div className="p-6">
              {activeTab === 'overview' && (
                <div>
                  {/* Statistics Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
                    <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white">
                      <h3 className="text-sm font-medium mb-2 opacity-90">Total Bookings</h3>
                      <p className="text-3xl font-bold">{stats.totalBookings}</p>
                    </div>
                    <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white">
                      <h3 className="text-sm font-medium mb-2 opacity-90">Confirmed</h3>
                      <p className="text-3xl font-bold">{stats.confirmedBookings}</p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white">
                      <h3 className="text-sm font-medium mb-2 opacity-90">Total Revenue</h3>
                      <p className="text-3xl font-bold">{formatAmount(stats.totalRevenue)}</p>
                    </div>
                    <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-6 text-white">
                      <h3 className="text-sm font-medium mb-2 opacity-90">Total Turfs</h3>
                      <p className="text-3xl font-bold">{stats.totalTurfs}</p>
                    </div>
                  </div>

                  {/* Recent Bookings */}
                  <div>
                    <h2 className="text-xl font-semibold mb-4">Recent Bookings</h2>
                    <div className="space-y-3">
                      {bookings.slice(0, 5).map((booking) => (
                        <div
                          key={booking.id}
                          className="bg-gray-50 rounded-lg p-4 flex justify-between items-center"
                        >
                          <div>
                            <p className="font-medium text-gray-900">{booking.turfName}</p>
                            <p className="text-sm text-gray-600">
                              {booking.userName} • {new Date(booking.date).toLocaleDateString()}
                            </p>
                          </div>
                          <div className="text-right">
                            <p className="font-semibold text-primary-600">
                              {formatAmount(booking.totalAmount)}
                            </p>
                            <span className={`text-xs px-2 py-1 rounded-full ${
                              booking.status === 'confirmed'
                                ? 'bg-green-100 text-green-800'
                                : 'bg-yellow-100 text-yellow-800'
                            }`}>
                              {booking.status}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'bookings' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-semibold">All Bookings</h2>
                    <button className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition">
                      Export Data
                    </button>
                  </div>
                  <div className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="overflow-x-auto max-h-[600px] overflow-y-auto">
                      <table className="min-w-full divide-y divide-gray-200">
                      <thead className="bg-gray-50">
                        <tr>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Booking ID
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Turf
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Customer
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Date & Time
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Amount
                          </th>
                          <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                            Status
                          </th>
                        </tr>
                      </thead>
                      <tbody className="bg-white divide-y divide-gray-200">
                        {bookings.map((booking) => (
                          <tr key={booking.id} className="hover:bg-gray-50">
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {booking.id.slice(0, 8)}...
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                              {booking.turfName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {booking.userName}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                              {new Date(booking.date).toLocaleDateString()}<br />
                              {booking.startTime} - {booking.endTime}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900 font-semibold">
                              {formatAmount(booking.totalAmount)}
                            </td>
                            <td className="px-6 py-4 whitespace-nowrap">
                              <span className={`px-2 py-1 text-xs rounded-full ${
                                booking.status === 'confirmed'
                                  ? 'bg-green-100 text-green-800'
                                  : booking.status === 'pending'
                                  ? 'bg-yellow-100 text-yellow-800'
                                  : 'bg-red-100 text-red-800'
                              }`}>
                                {booking.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'turfs' && (
                <div>
                  <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-semibold">Manage Turfs</h2>
                    <button 
                      onClick={openAddTurfModal}
                      className="bg-primary-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-primary-700 transition"
                    >
                      Add New Turf
                    </button>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {turfs.map((turf) => (
                      <div key={turf.id} className="bg-gray-50 rounded-lg p-4">
                        <h3 className="font-semibold text-gray-900 mb-2">{turf.name}</h3>
                        <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                          {turf.description}
                        </p>
                        <div className="flex justify-between items-center">
                          <span className="text-lg font-bold text-primary-600">
                            {formatAmount(turf.price)}/hr
                          </span>
                          <div className="space-x-2">
                            <button 
                              onClick={() => openEditTurfModal(turf)}
                              className="text-sm text-blue-600 hover:text-blue-800"
                            >
                              Edit
                            </button>
                            <button 
                              onClick={() => handleDeleteTurf(turf.id, turf.name)}
                              className="text-sm text-red-600 hover:text-red-800"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </motion.div>

        {/* Turf Add/Edit Modal */}
        {showTurfModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] flex flex-col"
            >
              <div className="p-6 border-b">
                <h2 className="text-2xl font-bold">
                  {editingTurf ? 'Edit Turf' : 'Add New Turf'}
                </h2>
              </div>
              <div className="p-6 overflow-y-auto flex-1">
                <form onSubmit={handleSubmitTurf} className="space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Turf Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={turfForm.name}
                      onChange={(e) => setTurfForm({ ...turfForm, name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent"
                      placeholder="e.g., Green Valley Sports Arena"
                    />
                  </div>

                  {/* Description */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Description *
                    </label>
                    <textarea
                      required
                      rows={3}
                      value={turfForm.description}
                      onChange={(e) => setTurfForm({ ...turfForm, description: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent"
                      placeholder="Describe the turf facilities..."
                    />
                  </div>

                  {/* Price */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Price per Hour (₹) *
                    </label>
                    <input
                      type="number"
                      required
                      min="0"
                      value={turfForm.price}
                      onChange={(e) => setTurfForm({ ...turfForm, price: Number(e.target.value) })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent"
                      placeholder="1000"
                    />
                  </div>

                  {/* Location */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Location *
                    </label>
                    <LocationPicker
                      initialLocation={turfForm.location}
                      onLocationSelect={(location) => setTurfForm({
                        ...turfForm,
                        location: {
                          lat: location.lat,
                          lng: location.lng,
                          address: location.address,
                          city: location.city,
                        }
                      })}
                    />
                  </div>

                  {/* Amenities */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Amenities
                    </label>
                    <div className="flex gap-2 mb-2">
                      <input
                        type="text"
                        value={amenityInput}
                        onChange={(e) => setAmenityInput(e.target.value)}
                        onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddAmenity())}
                        className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent"
                        placeholder="e.g., Flood Lights, Parking"
                      />
                      <button
                        type="button"
                        onClick={handleAddAmenity}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 whitespace-nowrap"
                      >
                        Add
                      </button>
                    </div>
                    {turfForm.amenities.length > 0 && (
                      <div className="max-h-32 overflow-y-auto border border-gray-200 rounded-lg p-2 bg-gray-50">
                        <div className="flex flex-wrap gap-2">
                          {turfForm.amenities.map((amenity, index) => (
                            <span
                              key={index}
                              className="px-3 py-1 bg-primary-100 text-primary-800 rounded-full text-sm flex items-center gap-2"
                            >
                              {amenity}
                              <button
                                type="button"
                                onClick={() => handleRemoveAmenity(index)}
                                className="text-primary-600 hover:text-primary-800 font-bold"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Images */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Images
                    </label>
                    <ImageUploader
                      existingImages={turfForm.images}
                      onImagesChange={(urls) => setTurfForm({
                        ...turfForm,
                        images: urls
                      })}
                      maxImages={5}
                    />
                  </div>

                </form>
              </div>
              
              {/* Action Buttons - Sticky Footer */}
              <div className="p-6 border-t bg-gray-50 flex gap-3">
                <button
                  type="submit"
                  disabled={formLoading}
                  onClick={(e) => {
                    e.preventDefault();
                    const form = document.querySelector('form') as HTMLFormElement;
                    if (form) {
                      form.requestSubmit();
                    }
                  }}
                  className="flex-1 bg-primary-600 text-white py-3 rounded-lg font-medium hover:bg-primary-700 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {formLoading ? (
                    <span className="flex items-center justify-center gap-2">
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                      </svg>
                      Saving...
                    </span>
                  ) : (
                    editingTurf ? 'Update Turf' : 'Create Turf'
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setShowTurfModal(false)}
                  disabled={formLoading}
                  className="flex-1 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300 transition disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Cancel
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </div>
    </div>
  );
}
