const express = require('express');
const axios = require('axios');
const Zone = require('../models/zoneModel'); // Import the Zone model
const turf = require('@turf/turf'); // Import Turf.js for spatial analysis
const L = require('@mapbox/polyline'); // Polyline decoder

const router = express.Router();

const ORS_API_KEY = process.env.ORS_API_KEY;
const ORS_BASE_URL = 'https://api.openrouteservice.org';

// Helper function to check if a route intersects any danger zones
const isRouteUnsafe = (routeLineString, dangerZones) => {
  for (const zone of dangerZones) {
    if (zone.geometry && zone.geometry.type === 'Polygon') {
      try {
        const zonePolygon = turf.polygon(zone.geometry.coordinates);
        // Use booleanCrosses for line/polygon intersection
        if (turf.booleanCrosses(routeLineString, zonePolygon)) {
          console.log(`Route intersects with danger zone: ${zone.name}`);
          return true; // Found an intersection
        }
        // Also check if the line is entirely within the polygon (less likely but possible)
         if (turf.booleanContains(zonePolygon, routeLineString)) {
           console.log(`Route is contained within danger zone: ${zone.name}`);
           return true;
         }
      } catch (err) {
        console.error("Error processing zone geometry:", zone.zone_id, err.message);
        // Skip this zone if its geometry is invalid
      }
    }
  }
  return false; // No intersections found
};

// Helper function to format zones for ORS avoid_polygons
const formatZonesForORS = (dangerZones) => {
  const validPolygons = dangerZones
    .filter(zone => zone.geometry && zone.geometry.type === 'Polygon')
    .map(zone => zone.geometry); // Extract only the GeoJSON geometry part

  if (validPolygons.length === 0) {
      return null;
  }

  // ORS expects a FeatureCollection for avoid_polygons
  return {
    type: 'FeatureCollection',
    features: validPolygons.map(geometry => ({
        type: 'Feature',
        properties: {},
        geometry: geometry
    }))
  };
};

// --- Main Routing Endpoint ---
router.post('/', async (req, res) => {
    const { startCoords, destinationQuery } = req.body;

    if (!startCoords || !destinationQuery) {
        return res.status(400).json({ message: 'Missing start coordinates or destination query.' });
    }

    try {
        // --- 1. Geocode Destination ---
        const geocodeResponse = await axios.get(`${ORS_BASE_URL}/geocode/search`, {
            params: { api_key: ORS_API_KEY, text: destinationQuery, size: 1 }
        });
        if (!geocodeResponse.data.features || geocodeResponse.data.features.length === 0) {
            return res.status(404).json({ message: 'Destination not found.' });
        }
        const endCoordsLngLat = geocodeResponse.data.features[0].geometry.coordinates;

        // --- 2. Fetch Danger Zones from DB ---
        const dangerZones = await Zone.find({ type: 'danger' });

        // --- 3. Get Initial Route ---
        console.log("Fetching initial route...");
        let routePayload = {
            coordinates: [ [startCoords[1], startCoords[0]], endCoordsLngLat ]
        };
        let routeResponse = await axios.post(`${ORS_BASE_URL}/v2/directions/foot-walking`, routePayload, {
             headers: { 'Authorization': ORS_API_KEY, 'Content-Type': 'application/json' }
        });

        if (!routeResponse.data.routes || routeResponse.data.routes.length === 0) {
            return res.status(500).json({ message: 'Could not calculate initial route.' });
        }
        let routeGeometryEncoded = routeResponse.data.routes[0].geometry;
        let routePointsLatLng = L.decode(routeGeometryEncoded); // Array of [lat, lng]

        // --- 4. Check if Initial Route is Unsafe ---
        console.log("Checking if route is unsafe...");
        // Convert route points to GeoJSON LineString format [lng, lat] for Turf.js
        const routeLineString = turf.lineString(routePointsLatLng.map(p => [p[1], p[0]]));
        
        if (isRouteUnsafe(routeLineString, dangerZones)) {
            console.log("Initial route is unsafe. Attempting to find alternative...");
            // --- 5. Request Alternative Route Avoiding Zones ---
            const avoidPolygonsGeoJSON = formatZonesForORS(dangerZones);

            if (avoidPolygonsGeoJSON) {
                routePayload.options = {
                    avoid_polygons: avoidPolygonsGeoJSON
                };

                try {
                    routeResponse = await axios.post(`${ORS_BASE_URL}/v2/directions/foot-walking`, routePayload, {
                        headers: { 'Authorization': ORS_API_KEY, 'Content-Type': 'application/json' }
                    });

                    if (routeResponse.data.routes && routeResponse.data.routes.length > 0) {
                        console.log("Found alternative safe route.");
                        routeGeometryEncoded = routeResponse.data.routes[0].geometry;
                        routePointsLatLng = L.decode(routeGeometryEncoded); // Update route points
                    } else {
                        console.log("Could not find an alternative route avoiding zones. Using original route.");
                        // Keep the original unsafe route if no alternative is found
                    }
                } catch(alternativeError) {
                     console.error("Error fetching alternative route:", alternativeError.response ? alternativeError.response.data : alternativeError.message);
                     console.log("Using original (potentially unsafe) route due to error.");
                     // Keep the original route if the alternative request fails
                }
            } else {
                 console.log("No valid danger zones to avoid. Using original route.");
            }
        } else {
            console.log("Initial route is safe.");
        }

        // --- 6. Send Final Route to Frontend ---
        // Ensure the final format is [[lat, lng], [lat, lng], ...] for Leaflet
        const finalRouteLatLng = routePointsLatLng.map(point => [point[0], point[1]]);
        res.json({ route: finalRouteLatLng });

    } catch (error) {
        console.error("--- ROUTING FAILED ---", error.response ? error.response.data : error.message);
        res.status(500).json({ message: 'Route calculation failed on server.', error: error.message });
    }
});

module.exports = router;