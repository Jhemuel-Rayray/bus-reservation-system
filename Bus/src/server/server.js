const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');
const bodyParser = require('body-parser');
const http = require('http'); 
const { Server } = require('socket.io'); 

const app = express();

// --- MIDDLEWARES ---
app.use(cors({
  origin: "http://localhost:5173", 
  credentials: true
}));
app.use(bodyParser.json());

// --- SOCKET.IO SETUP ---
const server = http.createServer(app); 
const io = new Server(server, {
  cors: {
    origin: "http://localhost:5173",
    methods: ["GET", "POST", "PATCH", "DELETE"],
    credentials: true
  }
});

// --- MYSQL CONNECTION ---
const dbConfig = {
  host: 'localhost',
  user: 'root',
  password: '', 
  database: 'bumble_bus_db'
};

const pool = mysql.createPool({
  ...dbConfig,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// --- DATABASE SCHEMA CHECK ---
pool.getConnection((err, connection) => {
  if (err) {
    console.error("❌ DATABASE ERROR: Siguraduhing 'Running' ang MySQL sa XAMPP.");
    return;
  }
  console.log("✅ Connected to MySQL (bumble_bus_db)");

  const createUsersTable = `
    CREATE TABLE IF NOT EXISTS users (
      id INT AUTO_INCREMENT PRIMARY KEY,
      username VARCHAR(50) NOT NULL UNIQUE,
      email VARCHAR(100) UNIQUE,
      password VARCHAR(255) NOT NULL,
      full_name VARCHAR(100) DEFAULT 'Juan Dela Cruz',
      role ENUM('admin', 'user') DEFAULT 'user',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`;

  const createBookingsTable = `
    CREATE TABLE IF NOT EXISTS bookings (
      id INT AUTO_INCREMENT PRIMARY KEY,
      booking_ref VARCHAR(20) NOT NULL UNIQUE,
      passenger_name VARCHAR(100) NOT NULL,
      passenger_email VARCHAR(100),
      passenger_phone VARCHAR(20),
      passenger_type VARCHAR(20),
      id_number VARCHAR(50), 
      bus_id VARCHAR(20) NOT NULL, 
      origin VARCHAR(50),
      destination VARCHAR(50),
      travel_date VARCHAR(50),
      departure_time VARCHAR(20),
      total_fare DECIMAL(10,2),
      payment_method VARCHAR(20),
      account_number VARCHAR(50),
      status ENUM('PAID', 'PENDING', 'CANCELLED', 'ARRIVED') DEFAULT 'PENDING',
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    )`;

  const createBookedSeatsTable = `
    CREATE TABLE IF NOT EXISTS booked_seats (
      id INT AUTO_INCREMENT PRIMARY KEY,
      booking_ref VARCHAR(20),
      bus_id VARCHAR(20) NOT NULL,
      seat_number VARCHAR(10) NOT NULL,
      travel_date VARCHAR(50) NOT NULL,
      UNIQUE KEY unique_seat_bus_day (bus_id, seat_number, travel_date)
    )`;

  connection.query(createUsersTable);
  connection.query(createBookingsTable);
  connection.query(createBookedSeatsTable, (err) => {
    if (err) console.error("❌ Schema Error:", err.message);
    else console.log("⭐ Database Schema Verified.");
  });

  connection.release();
});

// --- API ENDPOINTS ---

app.post('/api/register', (req, res) => {
  const { username, password, fullName, email } = req.body;
  const sql = 'INSERT INTO users (username, email, password, full_name, role) VALUES (?, ?, ?, ?, "user")';
  pool.execute(sql, [username, email, password, fullName || 'Juan Dela Cruz'], (err) => {
    if (err) return res.status(400).json({ success: false, message: err.code === 'ER_DUP_ENTRY' ? "Username/Email taken!" : err.message });
    res.json({ success: true });
  });
});

app.post('/api/login', (req, res) => {
  const { username, password } = req.body;
  const sql = 'SELECT id, username, email, full_name AS fullName, role FROM users WHERE username = ? AND password = ?';
  pool.execute(sql, [username, password], (err, results) => {
    if (err || results.length === 0) return res.status(401).json({ success: false, message: "Invalid Credentials" });
    res.json({ success: true, user: results[0] });
  });
});

app.get('/api/bookings/history', (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ error: "Identifier required" });
  const sql = `
    SELECT b.id, b.booking_ref AS ref, b.origin AS \`from\`, b.destination AS \`to\`, 
           b.travel_date AS date, b.departure_time AS time, b.total_fare AS total, 
           b.payment_method, b.status, GROUP_CONCAT(bs.seat_number) AS seats
    FROM bookings b
    LEFT JOIN booked_seats bs ON b.booking_ref = bs.booking_ref
    WHERE b.passenger_email = ? OR b.passenger_name = ?
    GROUP BY b.id
    ORDER BY b.created_at DESC`;
  pool.query(sql, [email, email], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

app.get('/api/bookings/taken', (req, res) => {
  const { busId, date } = req.query; 
  if (!busId || !date) return res.status(400).json({ error: "Missing parameters" });
  const sql = "SELECT seat_number FROM booked_seats WHERE bus_id = ? AND travel_date = ?";
  pool.query(sql, [busId, date], (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results.map(row => row.seat_number));
  });
});

app.post('/api/bookings', (req, res) => {
  const { ref, name, email, phone, type, id_number, from, to, seats, date, time, total, busId, payment_method, account_number, status } = req.body;
  pool.getConnection((err, connection) => {
    if (err) return res.status(500).json({ error: "DB Error" });
    connection.beginTransaction(async (err) => {
      if (err) { connection.release(); return res.status(500).json({ error: err.message }); }
      try {
        const sqlBooking = `INSERT INTO bookings (booking_ref, passenger_name, passenger_email, passenger_phone, passenger_type, id_number, bus_id, origin, destination, travel_date, departure_time, total_fare, payment_method, account_number, status) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`;
        await connection.promise().execute(sqlBooking, [ref, name, email, phone, type, id_number, busId, from, to, date, time, total, payment_method, account_number, status || 'PENDING']);
        const seatValues = seats.map(s => [ref, busId, s, date]);
        await connection.promise().query(`INSERT INTO booked_seats (booking_ref, bus_id, seat_number, travel_date) VALUES ?`, [seatValues]);
        connection.commit((err) => {
          if (err) throw err;
          connection.release();
          res.json({ success: true });
        });
      } catch (error) {
        connection.rollback(() => { connection.release(); res.status(400).json({ success: false, message: error.message }); });
      }
    });
  });
});

// --- ADMIN ROUTES ---

app.get('/api/admin/bookings', (req, res) => {
  const sql = `
    SELECT b.*, GROUP_CONCAT(bs.seat_number) AS seat_list 
    FROM bookings b 
    LEFT JOIN booked_seats bs ON b.booking_ref = bs.booking_ref 
    GROUP BY b.id 
    ORDER BY b.created_at DESC`;
  pool.query(sql, (err, results) => {
    if (err) return res.status(500).json({ error: err.message });
    res.json(results);
  });
});

app.patch('/api/admin/bookings/:ref/status', (req, res) => {
  const { ref } = req.params;
  const { status } = req.body;

  pool.getConnection((err, connection) => {
    if (err) return res.status(500).json({ error: "DB Error" });
    connection.beginTransaction(async (err) => {
      if (err) { connection.release(); return res.status(500).json({ error: err.message }); }
      try {
        // Update status sa bookings table
        await connection.promise().execute("UPDATE bookings SET status = ? WHERE booking_ref = ?", [status, ref]);

        // Kung CANCELLED, burahin lang ang upuan para maging vacant
        if (status === 'CANCELLED') {
          await connection.promise().execute("DELETE FROM booked_seats WHERE booking_ref = ?", [ref]);
        }

        connection.commit((err) => {
          if (err) throw err;
          connection.release();
          io.emit('statusUpdate', { ref, status });
          res.json({ success: true });
        });
      } catch (error) {
        connection.rollback(() => { connection.release(); res.status(500).json({ error: error.message }); });
      }
    });
  });
});

app.delete('/api/admin/bookings/:ref', (req, res) => {
  const { ref } = req.params;
  pool.getConnection((err, connection) => {
    if (err) return res.status(500).json({ error: "DB Error" });
    connection.beginTransaction(async (err) => {
      if (err) { connection.release(); return res.status(500).json({ error: err.message }); }
      try {
        await connection.promise().query('DELETE FROM booked_seats WHERE booking_ref = ?', [ref]);
        await connection.promise().query('DELETE FROM bookings WHERE booking_ref = ?', [ref]);
        connection.commit((err) => {
          if (err) throw err;
          connection.release();
          io.emit('bookingDeleted', { ref }); 
          res.json({ success: true, message: "Booking permanently deleted." });
        });
      } catch (error) {
        connection.rollback(() => { connection.release(); res.status(500).json({ error: error.message }); });
      }
    });
  });
});

const PORT = 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 Bumble Bus Server is blazing on http://localhost:${PORT}`);
});