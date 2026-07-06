const express = require('express');
const cors = require('cors');
const mysql = require('mysql2/promise');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Initialize Database connection setup
async function initializeDB() {
  try {
    // Connect without setting database first to ensure it is created
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD
    });

    await connection.query(`CREATE DATABASE IF NOT EXISTS \`${process.env.DB_NAME}\`;`);
    console.log(`Database ${process.env.DB_NAME} ensured.`);

    await connection.query(`USE \`${process.env.DB_NAME}\`;`);

    // Create the patients table if it doesn't exist
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS patients (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        age INT NOT NULL,
        treatments JSON,
        date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `;
    await connection.query(createTableQuery);
    console.log('Patients table ensured.');

    // Add mobile column dynamically if it doesn't exist
    try {
      await connection.query(`ALTER TABLE patients ADD COLUMN mobile VARCHAR(20) `);
      console.log('Added mobile column to patients table.');
    } catch (err) {
      if (err.code === 'ER_DUP_FIELDNAME') {
         console.log('Mobile column already exists.');
      } else {
         console.error('Error adding mobile column:', err.message);
      }
    }

    // Expose the pool globally for routes
    const pool = mysql.createPool({
      host: process.env.DB_HOST,
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    
    app.locals.db = pool;
    console.log('MySQL Pool connected and exposed to the app.');

  } catch (error) {
    console.error('Failed to initialize MySQL DB:', error.message);
  }
}

initializeDB();

const patientRoutes = require('./routes/patients');
app.use('/api/patients', patientRoutes);

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
