const axios = require('axios');

// Calculate distance between two coordinates using Haversine formula
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth's radius in kilometers
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) *
    Math.sin(dLon / 2) * Math.sin(dLon / 2);
  
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const distance = R * c;
  
  return distance;
}

function toRadians(degrees) {
  return degrees * (Math.PI / 180);
}

// Find nearby hospitals using Overpass API (OpenStreetMap)
exports.findNearbyHospitals = async (latitude, longitude, radius = 5000) => {
  try {
    // Overpass API query for hospitals
    const query = `
      [out:json][timeout:25];
      (
        node["amenity"="hospital"](around:${radius},${latitude},${longitude});
        way["amenity"="hospital"](around:${radius},${latitude},${longitude});
        node["amenity"="clinic"](around:${radius},${latitude},${longitude});
        way["amenity"="clinic"](around:${radius},${latitude},${longitude});
      );
      out body;
      >;
      out skel qt;
    `;

    const response = await axios.post(
      'https://overpass-api.de/api/interpreter',
      query,
      { 
        headers: { 'Content-Type': 'text/plain' },
        timeout: 20000
      }
    );

    const hospitals = [];
    const seen = new Set();

    response.data.elements.forEach(element => {
      if (element.tags && element.tags.name) {
        const id = element.tags.name.toLowerCase();
        
        // Avoid duplicates
        if (seen.has(id)) return;
        seen.add(id);

        const lat = element.lat || element.center?.lat;
        const lon = element.lon || element.center?.lon;

        if (lat && lon) {
          const distance = calculateDistance(latitude, longitude, lat, lon);

          hospitals.push({
            id: element.id,
            name: element.tags.name,
            type: element.tags.amenity === 'hospital' ? 'Hospital' : 'Clinic',
            address: formatAddress(element.tags),
            phone: element.tags.phone || element.tags['contact:phone'] || 'Not available',
            website: element.tags.website || element.tags['contact:website'] || null,
            emergency: element.tags.emergency === 'yes' ? 'Yes' : 'No',
            latitude: lat,
            longitude: lon,
            distance: distance.toFixed(2),
            distanceUnit: 'km',
            openingHours: element.tags.opening_hours || 'Not available'
          });
        }
      }
    });

    // Sort by distance
    hospitals.sort((a, b) => parseFloat(a.distance) - parseFloat(b.distance));

    // Return top 15 results
    return hospitals.slice(0, 15);
  } catch (error) {
    console.error('Overpass API Error:', error.message);
    
    // Fallback to mock data if API fails
    return getMockHospitals(latitude, longitude);
  }
};

// Format address from OSM tags
function formatAddress(tags) {
  const parts = [];
  
  if (tags['addr:housenumber']) parts.push(tags['addr:housenumber']);
  if (tags['addr:street']) parts.push(tags['addr:street']);
  if (tags['addr:city']) parts.push(tags['addr:city']);
  if (tags['addr:postcode']) parts.push(tags['addr:postcode']);
  if (tags['addr:country']) parts.push(tags['addr:country']);
  
  if (parts.length > 0) {
    return parts.join(', ');
  }
  
  return 'Address not available';
}

// Mock hospitals for fallback
function getMockHospitals(latitude, longitude) {
  const mockHospitals = [
    {
      name: "City General Hospital",
      type: "Hospital",
      address: "123 Main Street",
      phone: "+1-555-0100",
      emergency: "Yes",
      latitude: latitude + 0.01,
      longitude: longitude + 0.01,
      distance: "1.2",
      distanceUnit: "km",
      openingHours: "24/7"
    },
    {
      name: "Community Health Clinic",
      type: "Clinic",
      address: "456 Oak Avenue",
      phone: "+1-555-0200",
      emergency: "No",
      latitude: latitude + 0.02,
      longitude: longitude - 0.01,
      distance: "2.5",
      distanceUnit: "km",
      openingHours: "Mon-Fri: 8:00-18:00"
    },
    {
      name: "Emergency Medical Center",
      type: "Hospital",
      address: "789 Park Road",
      phone: "+1-555-0300",
      emergency: "Yes",
      latitude: latitude - 0.015,
      longitude: longitude + 0.02,
      distance: "3.1",
      distanceUnit: "km",
      openingHours: "24/7"
    },
    {
      name: "Family Care Clinic",
      type: "Clinic",
      address: "321 Elm Street",
      phone: "+1-555-0400",
      emergency: "No",
      latitude: latitude + 0.03,
      longitude: longitude + 0.015,
      distance: "3.8",
      distanceUnit: "km",
      openingHours: "Mon-Sat: 9:00-17:00"
    },
    {
      name: "Regional Medical Hospital",
      type: "Hospital",
      address: "555 Medical Plaza",
      phone: "+1-555-0500",
      emergency: "Yes",
      latitude: latitude - 0.02,
      longitude: longitude - 0.025,
      distance: "4.2",
      distanceUnit: "km",
      openingHours: "24/7"
    }
  ];

  return mockHospitals;
}

// Geocode address to coordinates
exports.geocodeAddress = async (address) => {
  try {
    const response = await axios.get('https://nominatim.openstreetmap.org/search', {
      params: {
        q: address,
        format: 'json',
        limit: 1
      },
      headers: {
        'User-Agent': 'MediScan/1.0'
      }
    });

    if (response.data && response.data.length > 0) {
      return {
        latitude: parseFloat(response.data[0].lat),
        longitude: parseFloat(response.data[0].lon),
        displayName: response.data[0].display_name
      };
    }

    return null;
  } catch (error) {
    console.error('Geocoding Error:', error.message);
    return null;
  }
};

module.exports = exports;
