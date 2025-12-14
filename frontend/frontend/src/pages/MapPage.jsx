import React, { useState, useEffect, useCallback, useRef } from 'react';
import { MapContainer, TileLayer, Marker, Polygon, Polyline, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import axios from 'axios';
import { point, polygon as turfPolygon } from '@turf/helpers';
import booleanPointInPolygon from '@turf/boolean-point-in-polygon';
import 'leaflet/dist/leaflet.css';
import GeometryUtil from 'leaflet-geometryutil';

// --- Setup ---
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';
let DefaultIcon = L.icon({ iconUrl: icon, shadowUrl: iconShadow });
L.Marker.prototype.options.icon = DefaultIcon;
const dangerPolygonOptions = { color: 'red', weight: 2, fillColor: '#f03', fillOpacity: 0.4 };
const defaultCenter = [26.844, 75.605]; // Fallback center near Manipal Uni

// --- Helper Components ---
function ChangeView({ center, zoom, bounds }) {
  const map = useMap();
  if (bounds && bounds.isValid()) {
    map.fitBounds(bounds.pad(0.1));
  } else if (center) {
    const currentCenter = map.getCenter();
    // Only set view if the center has actually changed
    if (center[0] !== currentCenter.lat || center[1] !== currentCenter.lng) {
      map.setView(center, zoom || map.getZoom());
    }
  }
  return null;
}
function LocationSimulator({ onMapClick }) {
  useMapEvents({ click(e) { onMapClick([e.latlng.lat, e.latlng.lng]); } });
  return null;
}

// --- Main Map Component ---
const MapPage = ({ routeData, updatePosition }) => {
    const [zones, setZones] = useState([]);
    const [livePosition, setLivePosition] = useState(null);
    const [simulatedPosition, setSimulatedPosition] = useState(null);
    const [alertStatus, setAlertStatus] = useState({ type: 'safe', message: 'You are in a safe area.' });
    
    const sosTimerRef = useRef(null);
    const positionRef = useRef(null);
    const triggerSOSRef = useRef(null);
    const mapRef = useRef();

    // SOS function
    const triggerSOS = useCallback(async (reason, location) => {
        if (!location) {
            setAlertStatus({ type: 'breach', message: 'Cannot send SOS: Location unknown.'});
            return;
        }
        const userWallet = "0xBB3F1B8FD539eACD9B6F4d70E0D38a15500b57e5";
        const alertPacket = {
            user_wallet: userWallet,
            location: { lat: location[0], lng: location[1] },
            reason: reason,
        };
        try {
            setAlertStatus({ type: 'breach', message: 'Sending SOS...' });
            await axios.post('http://localhost:5000/api/alert', alertPacket);
            setAlertStatus({ type: 'safe', message: 'SOS Alert Sent Successfully!' });
        } catch (error) {
            console.error("SOS Error:", error);
            setAlertStatus({ type: 'breach', message: 'Failed to send SOS.' });
        }
    }, []);
    
    // Keep SOS ref updated
    useEffect(() => { triggerSOSRef.current = triggerSOS; }, [triggerSOS]);

    // Fetch zones
    useEffect(() => {
        axios.get('http://localhost:5000/api/zones').then(res => setZones(res.data));
    }, []);

    // Watch live position
    useEffect(() => {
        const watchId = navigator.geolocation.watchPosition(
            (position) => {
                const newPos = [position.coords.latitude, position.coords.longitude];
                setLivePosition(newPos);
                positionRef.current = newPos;
            },
            (error) => console.error("GPS Error:", error), { enableHighAccuracy: true }
        );
        return () => navigator.geolocation.clearWatch(watchId);
    }, []);

    // Update parent with current position
    useEffect(() => {
        const currentPos = simulatedPosition || livePosition;
        if (currentPos && updatePosition) {
            updatePosition(currentPos);
        }
    }, [livePosition, simulatedPosition, updatePosition]);

    // Geo-fencing logic
    useEffect(() => {
        const currentPosition = simulatedPosition || livePosition;
        positionRef.current = currentPosition;
        if (!currentPosition || zones.length === 0) return;

        const userPoint = point([currentPosition[1], currentPosition[0]]);
        let inDangerZone = false;
        let breachedZoneName = '';

        zones.forEach(zone => {
            if (zone.geometry && zone.geometry.type === 'Polygon') {
                const zonePolygon = turfPolygon(zone.geometry.coordinates);
                if (booleanPointInPolygon(userPoint, zonePolygon)) {
                    inDangerZone = true;
                    breachedZoneName = zone.name;
                }
            }
        });

        if (inDangerZone) {
            if (!sosTimerRef.current) {
                setAlertStatus({ type: 'breach', message: `ALERT: Entered '${breachedZoneName}'. Auto-SOS in 60s.` });
                sosTimerRef.current = setTimeout(() => {
                    triggerSOSRef.current(`Auto-SOS: 1 min in ${breachedZoneName}`, positionRef.current);
                }, 60000);
            }
        } else {
            if (sosTimerRef.current) {
                clearTimeout(sosTimerRef.current);
                sosTimerRef.current = null;
            }
            if (alertStatus.type !== 'safe') {
                 setAlertStatus({ type: 'safe', message: 'You are in a safe area.' });
            }
        }
    }, [livePosition, simulatedPosition, zones, alertStatus.type]);

    // Determine the primary position for map centering and marker
    const markerPosition = simulatedPosition || livePosition;
    const mapCenter = markerPosition || defaultCenter; // Prioritize marker position

    // Calculate bounds for the route
    const routeBounds = React.useMemo(() => {
        if (routeData && routeData.length > 0) {
            const validLatLngs = routeData.filter(pos => Array.isArray(pos) && pos.length === 2 && typeof pos[0] === 'number' && typeof pos[1] === 'number');
            if (validLatLngs.length > 0) {
                return L.latLngBounds(validLatLngs);
            }
        }
        return null;
    }, [routeData]);

    return (
        <div className="map-view-layout">
            <div className="map-wrapper">
                <MapContainer
                    center={mapCenter} // Use the calculated center
                    zoom={16}
                    scrollWheelZoom={true}
                    whenCreated={map => mapRef.current = map}
                >
                    <ChangeView center={mapCenter} zoom={17} bounds={routeBounds} />
                    <TileLayer url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png" attribution='&copy; OpenStreetMap contributors' />
                    
                    {/* Render Marker at the current position */}
                    {markerPosition && <Marker position={markerPosition} />}
                    
                    {/* Render Danger Zone Polygons */}
                    {zones.map(zone => {
                        if (zone.geometry && zone.geometry.coordinates) {
                            const polygonCoords = zone.geometry.coordinates[0].map(coord => [coord[1], coord[0]]);
                            return <Polygon key={zone.zone_id} pathOptions={dangerPolygonOptions} positions={polygonCoords} />;
                        }
                        return null;
                    })}
                    
                    {/* Render Route Polyline */}
                    {routeData && <Polyline positions={routeData} color="blue" weight={5} />}

                    {/* Component to handle map clicks for simulation */}
                    <LocationSimulator onMapClick={setSimulatedPosition} />
                </MapContainer>
            </div>
            <div className="sidebar">
                <div className="sidebar-card">
                    <h3>Live Status</h3>
                    <div className={`status-banner ${alertStatus.type}`}> {alertStatus.message} </div>
                    {simulatedPosition && (<button onClick={() => setSimulatedPosition(null)} style={{width: '100%', marginTop: '1rem'}}>Return to Live Location</button>)}
                </div>
                <div className="sidebar-card">
                    <h3>Emergency</h3>
                    <p>Press the button below for immediate assistance.</p>
                </div>
                <button className="sos-button" onClick={() => triggerSOSRef.current('Manual SOS Button', markerPosition)}>SOS</button>
            </div>
        </div>
    );
};

export default MapPage;