import { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import io from 'socket.io-client';

// Fix for default marker icon in Leaflet
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
    iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
    iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

const socket = io('http://localhost:5000');

function ChangeView({ center }) {
    const map = useMap();
    map.setView(center, map.getZoom());
    return null;
}

const Map = () => {
    const [myLocation, setMyLocation] = useState([13.0827, 80.2707]); // Default: Chennai
    const [othersLocations, setOthersLocations] = useState({});

    useEffect(() => {
        if (navigator.geolocation) {
            navigator.geolocation.watchPosition((position) => {
                const { latitude, longitude } = position.coords;
                const newPos = [latitude, longitude];
                setMyLocation(newPos);

                // Real-time sharing
                socket.emit('share-location', {
                    userId: 'me', // Ideally a real user ID
                    lat: latitude,
                    lng: longitude,
                    timestamp: Date.now()
                });
            });
        }

        socket.on('location-update', (data) => {
            setOthersLocations(prev => ({
                ...prev,
                [data.userId]: [data.lat, data.lng]
            }));
        });

        return () => socket.off('location-update');
    }, []);

    return (
        <div className="glass-card overflow-hidden" style={{ height: '400px', width: '100%', position: 'relative', zIndex: 1 }}>
            <MapContainer center={myLocation} zoom={13} style={{ height: '100%', width: '100%' }}>
                <ChangeView center={myLocation} />
                <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                />
                <Marker position={myLocation}>
                    <Popup>You are here</Popup>
                </Marker>

                {Object.entries(othersLocations).map(([id, pos]) => (
                    <Marker key={id} position={pos}>
                        <Popup>User: {id}</Popup>
                    </Marker>
                ))}
            </MapContainer>
        </div>
    );
};

export default Map;
