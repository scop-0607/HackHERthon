const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const morgan = require('morgan');
require('dotenv').config();

const { calculateDangerIndex } = require('./services/dangerIndex');

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
    cors: {
        origin: "*",
        methods: ["GET", "POST"]
    }
});

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

// Dummy data for initial demonstration (will be replaced by real DB queries)
let districtsData = [
    {
        name: 'Chennai',
        crimes: { 'Rape': 800, 'Murder': 200, 'Kidnapping & Abduction': 500, 'Assault / Molestation': 2000, 'Sexual Harassment (Public)': 1000 }
    },
    {
        name: 'Coimbatore',
        crimes: { 'Rape': 150, 'Murder': 40, 'Kidnapping & Abduction': 100, 'Assault / Molestation': 400, 'Sexual Harassment (Public)': 200 }
    },
    {
        name: 'Ariyalur',
        crimes: { 'Rape': 10, 'Murder': 5, 'Kidnapping & Abduction': 10, 'Assault / Molestation': 50, 'Sexual Harassment (Public)': 20 }
    }
];

// Routes
app.get('/api/danger-index', (req, res) => {
    const results = calculateDangerIndex(districtsData);
    res.json(results);
});

// Real-time location sharing via Socket.io
io.on('connection', (socket) => {
    console.log('User connected:', socket.id);

    socket.on('share-location', (data) => {
        // Broadcast location to all other connected clients
        // Data format: { userId, lat, lng, timestamp }
        socket.broadcast.emit('location-update', data);
        console.log('Location update from', data.userId, ':', data.lat, data.lng);
    });

    socket.on('disconnect', () => {
        console.log('User disconnected:', socket.id);
    });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
