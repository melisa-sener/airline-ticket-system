const express = require('express');
const cors = require('cors');
const proxy = require('express-http-proxy'); // For routing requests
require('dotenv').config();

const app = express();
app.use(cors()); // Allow Frontend (localhost:5173) to access Gateway

console.log("🚦 API Gateway Starting...");

// --- ROUTE 1: AUTHENTICATION REQUESTS ---
// Forwards '/auth/...' to IAM Service (Port 3002)
app.use('/auth', proxy('http://localhost:3002', {
    proxyReqPathResolver: (req) => {
        return '/auth' + req.url; // Keeps the path structure
    }
}));

// --- ROUTE 2: FLIGHT/BOOKING REQUESTS ---
// Forwards everything else to Flight Service (Port 3001)
app.use('/', proxy('http://localhost:3001'));

const PORT = 3000;
app.listen(PORT, () => {
    console.log(`🌐 API Gateway running on port ${PORT}`);
    console.log(`   --> Auth requests -> IAM Service (3002)`);
    console.log(`   --> Other requests -> Flight Service (3001)`);
});