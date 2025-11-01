// Google Maps Integration Helper Functions
import { Loader } from '@googlemaps/js-api-loader';
import { Turf, Location } from './types';

let googleMapsLoader: Loader | null = null;
let isLoaded = false;

/**
 * Initialize Google Maps API
 */
export async function initGoogleMaps(): Promise<any> {
  if (isLoaded && typeof window !== 'undefined' && (window as any).google) {
    return (window as any).google;
  }
  
  const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY;
  
  if (!apiKey) {
    console.error('❌ NEXT_PUBLIC_GOOGLE_MAPS_API_KEY is not set in environment variables');
    throw new Error('Google Maps API key is missing. Please add NEXT_PUBLIC_GOOGLE_MAPS_API_KEY to your .env.local file');
  }
  
  console.log('🗺️ Loading Google Maps API...');
  
  if (!googleMapsLoader) {
    googleMapsLoader = new Loader({
      apiKey,
      version: 'weekly',
      libraries: ['places', 'geometry'],
    });
  }
  
  try {
    await googleMapsLoader.load();
    isLoaded = true;
    console.log('✅ Google Maps API loaded successfully');
    return (window as any).google;
  } catch (error) {
    console.error('❌ Error loading Google Maps:', error);
    throw new Error(`Failed to load Google Maps: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Calculate distance between two coordinates using Haversine formula
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radius of the Earth in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  return Math.round(distance * 10) / 10; // Round to 1 decimal place
}

/**
 * Get user's current location
 */
export async function getUserLocation(): Promise<{ lat: number; lng: number } | null> {
  return new Promise((resolve) => {
    if (!navigator.geolocation) {
      console.error('Geolocation is not supported');
      resolve(null);
      return;
    }
    
    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
      },
      (error) => {
        console.error('Error getting location:', error);
        resolve(null);
      }
    );
  });
}

/**
 * Sort turfs by distance from user location
 */
export function sortTurfsByDistance(
  turfs: Turf[],
  userLat: number,
  userLng: number
): (Turf & { distance?: number })[] {
  return turfs.map((turf) => ({
    ...turf,
    distance: calculateDistance(
      userLat,
      userLng,
      turf.location.lat,
      turf.location.lng
    ),
  })).sort((a, b) => (a.distance || 0) - (b.distance || 0));
}

/**
 * Geocode an address to coordinates
 */
export async function geocodeAddress(address: string): Promise<Location | null> {
  const google = await initGoogleMaps();
  
  const geocoder = new google.maps.Geocoder();
  
  return new Promise((resolve) => {
    geocoder.geocode({ address }, (results: any, status: any) => {
      if (status === 'OK' && results && results[0]) {
        const location = results[0].geometry.location;
        resolve({
          lat: location.lat(),
          lng: location.lng(),
          address: results[0].formatted_address,
          city: results[0].address_components.find((c: any) => c.types.includes('locality'))?.long_name,
        });
      } else {
        console.error('Geocoding failed:', status);
        resolve(null);
      }
    });
  });
}

/**
 * Create a map marker info window content
 */
export function createMarkerContent(turf: Turf): string {
  return `
    <div style="padding: 10px; max-width: 250px;">
      <img src="${turf.images[0]}" alt="${turf.name}" style="width: 100%; height: 120px; object-fit: cover; border-radius: 8px; margin-bottom: 8px;" />
      <h3 style="margin: 0 0 4px 0; font-size: 16px; font-weight: 600;">${turf.name}</h3>
      <p style="margin: 0 0 8px 0; font-size: 14px; color: #16a34a; font-weight: 600;">₹${turf.price}/hour</p>
      <p style="margin: 0 0 8px 0; font-size: 12px; color: #666;">${turf.location.address}</p>
      <a href="/turf/${turf.id}" style="display: inline-block; background: #16a34a; color: white; padding: 6px 16px; border-radius: 6px; text-decoration: none; font-size: 14px; font-weight: 500;">Book Now</a>
    </div>
  `;
}

/**
 * Format distance for display
 */
export function formatDistance(distance: number): string {
  if (distance < 1) {
    return `${Math.round(distance * 1000)}m away`;
  }
  return `${distance}km away`;
}
