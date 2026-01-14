const express = require('express');
const cors = require('cors');
const { Client } = require('pg');
const jwt = require('jsonwebtoken'); // For validating tokens
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

client.connect().then(() => console.log('✈️ Flight Service: Connected to DB'));

// Secret Key (Must match IAM Service)
const SECRET_KEY = 'group1-airlines-secret-key';

// --- MIDDLEWARE: AUTHENTICATION CHECK ---
// Intercepts every request to check for a valid Token in headers
const authenticateToken = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Format: "Bearer <TOKEN>"

    if (!token) {
        // No token found: Proceed as "Guest" (req.user will be undefined)
        return next();
    }

    jwt.verify(token, SECRET_KEY, (err, user) => {
        if (!err) {
            req.user = user; // Attach user info to request if token is valid
        }
        next();
    });
};

// Apply middleware globally
app.use(authenticateToken);

// 1. SEARCH FLIGHTS (Public Access)
app.get('/flights/search', async (req, res) => {
  const { from, to, date } = req.query;
  try {
    const result = await client.query(
      `SELECT * FROM flights WHERE origin ILIKE $1 AND destination ILIKE $2 AND flight_date = $3`, 
      [from, to, date]
    );
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: 'Search operation failed' }); }
});

// 2. ADD FLIGHT (Admin Only)
app.post('/flights', async (req, res) => {
  // Check if user is logged in AND is an admin
  if (!req.user || !req.user.isAdmin) {
      return res.status(403).json({ error: 'Access Denied: Admins Only' });
  }

  const { flight_code, origin, destination, flight_date, duration_minutes, price, capacity } = req.body;
  try {
    const result = await client.query(
      `INSERT INTO flights (flight_code, origin, destination, flight_date, duration_minutes, price, capacity) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`,
      [flight_code, origin, destination, flight_date, duration_minutes, price, capacity]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: 'Failed to add flight' }); }
});

// 3. BOOK TICKET (Complex Logic: Member vs Guest)
app.post('/bookings', async (req, res) => {
  const { flight_id, passenger_name, passenger_email, use_points, create_member } = req.body;
  
  try {
    await client.query('BEGIN'); // Start Transaction

    // Step A: Check Flight Availability
    const fRes = await client.query('SELECT * FROM flights WHERE id = $1', [flight_id]);
    if (fRes.rows.length === 0) throw new Error('Flight not found');
    if (fRes.rows[0].capacity <= 0) throw new Error('Flight is full');

    let user_id = null;

    // Step B: Handle LOGGED-IN MEMBER (Token exists)
    if (req.user) {
        user_id = req.user.id;
        console.log(`👤 Booking initiated by member: ${req.user.email}`);

        // Handle "Pay with Miles"
        if (use_points) {
            const uRes = await client.query('SELECT miles_balance FROM users WHERE id = $1', [user_id]);
            const cost = fRes.rows[0].price * 100; // 1 USD = 100 Miles
            
            if (uRes.rows[0].miles_balance >= cost) {
                await client.query('UPDATE users SET miles_balance = miles_balance - $1 WHERE id = $2', [cost, user_id]);
            } else { 
                throw new Error('Insufficient Miles Balance'); 
            }
        }
    } 
    // Step C: Handle GUEST / NEW MEMBER REQUEST
    else if (create_member) {
        // Requirement: "Pull new customers from the queue"
        // We do NOT create the user immediately. We push to Queue.
        await client.query(
            `INSERT INTO notification_queue (email, name, type) VALUES ($1, $2, 'WELCOME')`,
            [passenger_email, passenger_name]
        );
        console.log(`📥 Guest added to Welcome Queue: ${passenger_email}`);
    }

    // Step D: Reduce Capacity & Create Booking Record
    await client.query('UPDATE flights SET capacity = capacity - 1 WHERE id = $1', [flight_id]);
    await client.query(
      `INSERT INTO bookings (flight_id, user_id, passenger_name, passenger_email) VALUES ($1, $2, $3, $4)`, 
      [flight_id, user_id, passenger_name, passenger_email]
    );

    await client.query('COMMIT'); // Save changes
    res.status(201).json({ message: 'Booking Successful' });

  } catch (err) {
    await client.query('ROLLBACK'); // Revert changes on error
    res.status(400).json({ error: err.message });
  }
});

// 4. EXTERNAL AIRLINES SERVICE (Authenticated via API Key)
app.post('/api/external/add-miles', async (req, res) => {
    const { api_key } = req.headers;
    const { email, miles } = req.body;

    // Check API Key
    if (api_key !== 'SECRET_AIRLINE_KEY_123') {
        return res.status(401).json({ error: 'Unauthorized: Invalid API Key' });
    }

    try {
        const result = await client.query(
            'UPDATE users SET miles_balance = miles_balance + $1 WHERE email = $2 RETURNING *', 
            [miles, email]
        );
        if (result.rows.length === 0) return res.status(404).json({ error: 'User not found' });

        // Notify user via Queue
        await client.query(
            `INSERT INTO notification_queue (email, name, type) VALUES ($1, $2, 'POINTS_UPDATED')`, 
            [email, result.rows[0].first_name]
        );
        
        res.json({ message: 'Miles updated successfully' });
    } catch (err) { res.status(500).json({ error: 'System Error' }); }
});

const PORT = 3001;
app.listen(PORT, () => console.log(`✈️ Flight Service running on port ${PORT}`));