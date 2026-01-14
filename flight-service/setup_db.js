const { Client } = require('pg');
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false } // Required for Azure
});

async function setup() {
  try {
    console.log('🔌 Connecting to the database...');
    await client.connect();
    
    // --- CLEANUP: Drop old tables to ensure clean schema ---
    console.log('🗑 Dropping old tables...');
    await client.query('DROP TABLE IF EXISTS notification_queue;');
    await client.query('DROP TABLE IF EXISTS bookings;');
    await client.query('DROP TABLE IF EXISTS flights CASCADE;');
    await client.query('DROP TABLE IF EXISTS users CASCADE;');

    console.log('🛠 Creating new tables...');

    // 1. TABLE: FLIGHTS
    // Stores flight details, capacity, and pricing
    await client.query(`
      CREATE TABLE flights (
          id SERIAL PRIMARY KEY,
          flight_code VARCHAR(10) NOT NULL,
          origin VARCHAR(50) NOT NULL,
          destination VARCHAR(50) NOT NULL,
          flight_date VARCHAR(20) NOT NULL,
          duration_minutes INT,
          price DECIMAL(10, 2),
          capacity INT NOT NULL
      );
    `);

    // 2. TABLE: USERS (Miles&Smiles Members)
    // Stores authentication info and miles balance
    await client.query(`
      CREATE TABLE users (
          id SERIAL PRIMARY KEY,
          email VARCHAR(100) UNIQUE NOT NULL,
          first_name VARCHAR(50),
          last_name VARCHAR(50),
          miles_balance INT DEFAULT 0,
          is_admin BOOLEAN DEFAULT FALSE
      );
    `);

    // 3. TABLE: BOOKINGS (Transactions)
    // Links flights to users (if member) or stores passenger details
    await client.query(`
      CREATE TABLE bookings (
          id SERIAL PRIMARY KEY,
          flight_id INT REFERENCES flights(id),
          user_id INT REFERENCES users(id), -- Nullable for guests
          passenger_name VARCHAR(100) NOT NULL,
          passenger_email VARCHAR(100) NOT NULL,
          paid_with_miles BOOLEAN DEFAULT FALSE,
          booking_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // 4. TABLE: NOTIFICATION QUEUE (Requirement: Pull from queue)
    // Acts as a buffer for background tasks (Welcome emails, points updates)
    await client.query(`
      CREATE TABLE notification_queue (
          id SERIAL PRIMARY KEY,
          email VARCHAR(100) NOT NULL,
          name VARCHAR(100) NOT NULL,
          type VARCHAR(20) DEFAULT 'WELCOME', -- Types: 'WELCOME' or 'POINTS_UPDATED'
          status VARCHAR(20) DEFAULT 'PENDING', -- Status: 'PENDING' -> 'SENT'
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // --- DUMMY DATA ---
    console.log('🌱 Seeding dummy data...');
    await client.query(`
      INSERT INTO users (email, first_name, last_name, is_admin, miles_balance) VALUES 
      ('admin@airlines.com', 'Admin', 'User', TRUE, 0),
      ('rich@member.com', 'Richie', 'Rich', FALSE, 50000);
    `);

    console.log('✅ Database setup completed successfully!');
  } catch (err) {
    console.error('❌ Error during setup:', err);
  } finally {
    await client.end();
  }
}

setup();