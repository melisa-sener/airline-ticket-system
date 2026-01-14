const express = require('express');
const cors = require('cors');
const { Client } = require('pg');
const jwt = require('jsonwebtoken');
require('dotenv').config();

const app = express();
app.use(cors());
app.use(express.json());

// Database Connection (To verify user credentials)
const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

client.connect().then(() => console.log('🔐 IAM Service: Connected to DB'));

// Secret Key for Signing JWTs (Must match Flight Service)
const SECRET_KEY = 'group1-airlines-secret-key';

// --- ROUTE: LOGIN ---
// Authenticates user and issues a JWT Token
app.post('/auth/login', async (req, res) => {
  const { email } = req.body;
  
  try {
    // Check if user exists in the database
    const result = await client.query('SELECT * FROM users WHERE email = $1', [email]);
    
    if (result.rows.length > 0) {
      const user = result.rows[0];
      
      // Generate JWT Token (Identity Card)
      // Contains ID, Email, and Admin status
      const token = jwt.sign(
        { id: user.id, email: user.email, isAdmin: user.is_admin },
        SECRET_KEY,
        { expiresIn: '2h' } // Token valid for 2 hours
      );

      console.log(`🔑 Token issued for user: ${email}`);
      
      // Return Token and User Info
      res.json({ 
        token: token,
        user: { 
            first_name: user.first_name, 
            last_name: user.last_name, 
            miles_balance: user.miles_balance 
        }
      });
    } else {
      res.status(404).json({ error: 'User not found in IAM Database' });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Authentication System Error' });
  }
});

// --- ROUTE: VERIFY TOKEN ---
// Used by other services to validate tokens if needed
app.post('/auth/verify', (req, res) => {
    const { token } = req.body;
    if (!token) return res.status(400).json({ valid: false });

    try {
        const decoded = jwt.verify(token, SECRET_KEY);
        res.json({ valid: true, user: decoded });
    } catch (err) {
        res.status(401).json({ valid: false });
    }
});

const PORT = 3002;
app.listen(PORT, () => console.log(`🛡️ IAM Service running on port ${PORT}`));