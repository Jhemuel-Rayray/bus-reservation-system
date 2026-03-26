const express = require('express');
const mysql = require('mysql2');
const cors = require('cors');

const app = express();
app.use(cors());
app.use(express.json());

// MySQL Connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '', // Default XAMPP password is empty
    database: 'bumble_bus'
});

db.connect(err => {
    if (err) console.error('Database connection failed:', err);
    else console.log('Connected to MySQL via XAMPP');
});

// Save Booking API
app.post('/api/bookings', (req, res) => {
    const { ref, name, type, from, to, seats, date, time, total } = req.body;
    
    const sql = `INSERT INTO bookings 
    (booking_ref, passenger_name, passenger_type, origin, destination, seats, travel_date, travel_time, total_price) 
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;

    db.query(sql, [ref, name, type, from, to, seats.join(','), date, time, total], (err, result) => {
        if (err) {
            console.error(err);
            return res.status(500).json({ error: "Failed to save booking" });
        }
        res.send({ message: "Booking saved successfully!", id: result.insertId });
    });
});

app.listen(5000, () => console.log('Server running on port 5000'));