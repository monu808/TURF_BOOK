'use client';

import { useEffect, useRef, useState } from 'react';
import { Turf, MapMarker } from '@/lib/types';
import { initGoogleMaps, createMarkerContent, getUserLocation } from '@/lib/maps';

interface MapViewProps {
  turfs: Turf[];
  onTurfSelect?: (turf: Turf) => void;
  selectedTurfId?: string;
  height?: string;
}

export default function MapView({ 
  turfs, 
  onTurfSelect, 
  selectedTurfId,
  height = '600px' 
}: MapViewProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [userMarker, setUserMarker] = useState<google.maps.Marker | null>(null);

  // Initialize map
  useEffect(() => {
    if (!mapRef.current || map) return;

    const initMap = async () => {
      try {
        await initGoogleMaps();

        // Default center (India)
        const defaultCenter = { lat: 20.5937, lng: 78.9629 };

        const mapInstance = new google.maps.Map(mapRef.current!, {
          center: defaultCenter,
          zoom: 6,
          styles: [
            {
              featureType: 'poi',
              elementType: 'labels',
              stylers: [{ visibility: 'off' }],
            },
          ],
        });

        setMap(mapInstance);

        // Try to get user location
        const userLocation = await getUserLocation();
        if (userLocation) {
          mapInstance.setCenter(userLocation);
          mapInstance.setZoom(12);

          // Add user marker
          const marker = new google.maps.Marker({
            position: userLocation,
            map: mapInstance,
            icon: {
              path: google.maps.SymbolPath.CIRCLE,
              scale: 8,
              fillColor: '#4285F4',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2,
            },
            title: 'Your Location',
          });

          setUserMarker(marker);
        }
      } catch (error) {
        console.error('Error initializing map:', error);
      }
    };

    initMap();
  }, [map]);

  // Add turf markers
  useEffect(() => {
    if (!map || turfs.length === 0) return;

    // Clear existing markers
    markers.forEach(marker => marker.setMap(null));

    // Create new markers
    const newMarkers: google.maps.Marker[] = [];
    const bounds = new google.maps.LatLngBounds();

    turfs.forEach((turf) => {
      const position = {
        lat: turf.location.lat,
        lng: turf.location.lng,
      };

      const marker = new google.maps.Marker({
        position,
        map,
        title: turf.name,
        icon: {
          url: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png',
        },
      });

      // Create info window
      const infoWindow = new google.maps.InfoWindow({
        content: createMarkerContent(turf),
      });

      // Add click listener
      marker.addListener('click', () => {
        // Close all other info windows
        newMarkers.forEach((m) => {
          if (m !== marker) {
            const iw = (m as any).infoWindow;
            if (iw) iw.close();
          }
        });

        infoWindow.open(map, marker);
        
        if (onTurfSelect) {
          onTurfSelect(turf);
        }
      });

      // Store info window reference
      (marker as any).infoWindow = infoWindow;

      // Open info window for selected turf
      if (selectedTurfId === turf.id) {
        infoWindow.open(map, marker);
        map.setCenter(position);
        map.setZoom(15);
      }

      newMarkers.push(marker);
      bounds.extend(position);
    });

    // Extend bounds to include user location
    if (userMarker) {
      bounds.extend(userMarker.getPosition()!);
    }

    // Fit map to show all markers
    if (turfs.length > 0) {
      map.fitBounds(bounds);
    }

    setMarkers(newMarkers);
  }, [map, turfs, selectedTurfId, onTurfSelect, userMarker]);

  return (
    <div className="relative">
      <div
        ref={mapRef}
        style={{ height }}
        className="w-full rounded-lg overflow-hidden shadow-md"
      />
      
      {!map && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading map...</p>
          </div>
        </div>
      )}
    </div>
  );
}
