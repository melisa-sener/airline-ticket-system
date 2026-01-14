const { Client } = require('pg');
const nodemailer = require('nodemailer');
// const cron = require('node-cron'); // Uncomment for automated scheduling
require('dotenv').config();

const client = new Client({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

// --- EMAIL CONFIGURATION (Gmail SMTP) ---
const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
});

if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
  console.warn('⚠️ EMAIL credentials missing. Emails will not be sent.');
}



async function runNightlyJob() {
  console.log('🌙 NIGHTLY JOB STARTED...');
  
  try {
    await client.connect();

    // --- TASK 1: PROCESS ENDED FLIGHTS (Add Miles) ---
    // Requirement: "Once the flights end... update points"
    const flights = await client.query(`
      SELECT b.id, b.user_id, b.passenger_email, b.passenger_name, f.price 
      FROM bookings b 
      JOIN flights f ON b.flight_id = f.id
      WHERE b.user_id IS NOT NULL 
      -- AND f.flight_date < CURRENT_DATE (Enable this logic in production)
    `);
    
    console.log(`🔎 Found ${flights.rows.length} bookings to reward points...`);

    for (const b of flights.rows) {
      const earned = Math.floor(b.price * 10);
      
      // Update Balance
      await client.query('UPDATE users SET miles_balance = miles_balance + $1 WHERE id = $2', [earned, b.user_id]);
      
      console.log(`💰 Points added to: ${b.passenger_email} (${earned} Miles)`);
      
      // Optional: Send "Points Earned" Email directly here
    }

    // --- TASK 2: PROCESS QUEUE (Welcome Emails) ---
    // Requirement: "Pull new customers from the queue and send welcome message"
    const queue = await client.query("SELECT * FROM notification_queue WHERE status = 'PENDING'");
    console.log(`📥 Processing ${queue.rows.length} items from the Queue...`);

    for (const item of queue.rows) {
      if (item.type === 'WELCOME') {
        // 1. Create the user in the database (Now they officially join)
        await client.query(
          `INSERT INTO users (email, first_name, last_name, miles_balance) 
           VALUES ($1, $2, 'User', 1000) ON CONFLICT DO NOTHING`,
          [item.email, item.name]
        );
        
        // 2. Send Welcome Email
        try {
          await transporter.sendMail({
            from: '"Group 1 Airlines" <no-reply@airlines.com>',
            to: item.email,
            subject: 'Welcome to Miles&Smiles!',
            text: `Dear ${item.name},\n\nWelcome to the club! Your account has been created with 1000 welcome miles.`
          });
          console.log(`📧 WELCOME EMAIL SENT to: ${item.email}`);
        } catch (mailError) {
          console.warn(`⚠️ Email failed for ${item.email}, but continuing queue processing.`);
        }
      }
      
      // 3. Mark item as SENT in the queue
      await client.query("UPDATE notification_queue SET status = 'SENT' WHERE id = $1", [item.id]);
    }

  } catch (err) {
    console.error('❌ Job Error:', err);
  } finally {
    await client.end();
    console.log('✅ NIGHTLY JOB FINISHED.');
  }
}

runNightlyJob();