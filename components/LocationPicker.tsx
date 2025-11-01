'use client';

import { useState, useEffect, useRef } from 'react';
import { initGoogleMaps } from '@/lib/maps';

interface LocationPickerProps {
  initialLocation?: {
    lat: number;
    lng: number;
    address: string;
  };
  onLocationSelect: (location: {
    lat: number;
    lng: number;
    address: string;
    city: string;
    placeId?: string;
  }) => void;
}

export default function LocationPicker({ initialLocation, onLocationSelect }: LocationPickerProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<any>(null);
  const [marker, setMarker] = useState<any>(null);
  const [searchBox, setSearchBox] = useState<any>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [selectedAddress, setSelectedAddress] = useState(initialLocation?.address || '');

  useEffect(() => {
    initMap();
  }, []);

  const initMap = async () => {
    const google = await initGoogleMaps();
    if (!google || !mapRef.current) return;

    const defaultLocation = initialLocation || { lat: 19.0760, lng: 72.8777 }; // Mumbai

    const mapInstance = new (google as any).maps.Map(mapRef.current, {
      center: defaultLocation,
      zoom: 13,
      mapTypeControl: false,
      streetViewControl: false,
      fullscreenControl: false,
    });

    // Create marker
    const markerInstance = new (google as any).maps.Marker({
      map: mapInstance,
      position: defaultLocation,
      draggable: true,
      animation: (google as any).maps.Animation.DROP,
    });

    // Handle marker drag
    markerInstance.addListener('dragend', async () => {
      const position = markerInstance.getPosition();
      if (position) {
        await getAddressFromLatLng(position.lat(), position.lng());
      }
    });

    // Handle map click
    mapInstance.addListener('click', async (e: any) => {
      if (e.latLng) {
        markerInstance.setPosition(e.latLng);
        await getAddressFromLatLng(e.latLng.lat(), e.latLng.lng());
      }
    });

    // Setup search box
    if (searchInputRef.current) {
      const searchBoxInstance = new (google as any).maps.places.SearchBox(searchInputRef.current);
      mapInstance.controls[(google as any).maps.ControlPosition.TOP_LEFT].push(searchInputRef.current);

      searchBoxInstance.addListener('places_changed', () => {
        const places = searchBoxInstance.getPlaces();
        if (!places || places.length === 0) return;

        const place = places[0];
        if (!place.geometry || !place.geometry.location) return;

        mapInstance.setCenter(place.geometry.location);
        mapInstance.setZoom(15);
        markerInstance.setPosition(place.geometry.location);

        const lat = place.geometry.location.lat();
        const lng = place.geometry.location.lng();
        const address = place.formatted_address || '';
        const city = extractCity(place);
        const placeId = place.place_id;

        setSelectedAddress(address);
        onLocationSelect({ lat, lng, address, city, placeId });
      });

      setSearchBox(searchBoxInstance);
    }

    setMap(mapInstance);
    setMarker(markerInstance);

    // Get initial address if location provided
    if (initialLocation) {
      await getAddressFromLatLng(initialLocation.lat, initialLocation.lng);
    }
  };

  const getAddressFromLatLng = async (lat: number, lng: number) => {
    try {
      const google = await initGoogleMaps();
      if (!google) return;

      const geocoder = new (google as any).maps.Geocoder();
      const response = await geocoder.geocode({ location: { lat, lng } });

      if (response.results[0]) {
        const place = response.results[0];
        const address = place.formatted_address;
        const city = extractCityFromComponents(place.address_components);
        const placeId = place.place_id;

        setSelectedAddress(address);
        onLocationSelect({ lat, lng, address, city, placeId });
      }
    } catch (error) {
      console.error('Error geocoding:', error);
    }
  };

  const extractCity = (place: any): string => {
    return extractCityFromComponents(place.address_components);
  };

  const extractCityFromComponents = (
    components?: any[]
  ): string => {
    if (!components) return '';

    const cityComponent = components.find((component) =>
      component.types.includes('locality')
    );

    return cityComponent?.long_name || '';
  };

  const getCurrentLocation = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        async (position) => {
          const lat = position.coords.latitude;
          const lng = position.coords.longitude;

          if (map && marker) {
            const google = await initGoogleMaps();
            const location = new (google as any).maps.LatLng(lat, lng);
            map.setCenter(location);
            map.setZoom(15);
            marker.setPosition(location);
            await getAddressFromLatLng(lat, lng);
          }
        },
        (error) => {
          console.error('Error getting location:', error);
          alert('Unable to get your location. Please search or click on the map.');
        }
      );
    }
  };

  return (
    <div className="space-y-4">
      <div className="relative">
        <input
          ref={searchInputRef}
          type="text"
          placeholder="Search for a location..."
          className="w-full px-4 py-3 pl-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-600 focus:border-transparent"
        />
        <svg
          className="absolute left-3 top-3.5 w-5 h-5 text-gray-400"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
          />
        </svg>
      </div>

      <div className="flex gap-2">
        <button
          type="button"
          onClick={getCurrentLocation}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 transition"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
            />
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
            />
          </svg>
          Use Current Location
        </button>
      </div>

      <div
        ref={mapRef}
        className="w-full h-96 rounded-lg border-2 border-gray-200 shadow-md"
      />

      {selectedAddress && (
        <div className="p-4 bg-primary-50 border border-primary-200 rounded-lg">
          <p className="text-sm font-medium text-primary-900 mb-1">Selected Location:</p>
          <p className="text-sm text-primary-700">{selectedAddress}</p>
        </div>
      )}

      <div className="text-xs text-gray-500">
        💡 Click on the map or drag the marker to select a location
      </div>
    </div>
  );
}
