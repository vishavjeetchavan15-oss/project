const express = require('express');
const router = express.Router();

// Get all patients
router.get('/', async (req, res) => {
  try {
    if (!req.app.locals.db) throw new Error("Database not initialized yet");

    let rows;
    const mobileSearch = req.query.mobile;
    if (mobileSearch) {
      const formattedSearch = `%${mobileSearch}%`;
      [rows] = await req.app.locals.db.query('SELECT * FROM patients WHERE mobile LIKE ? ORDER BY date DESC', [formattedSearch]);
    } else {
      [rows] = await req.app.locals.db.query('SELECT * FROM patients ORDER BY date DESC');
    }
    
    // Normalize MySQL schema output to match the original frontend expectations
    const patients = rows.map(r => ({
      ...r,
      _id: r.id,
      treatments: typeof r.treatments === 'string' ? JSON.parse(r.treatments) : r.treatments
    }));
    
    res.json(patients);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// Add a new patient
router.post('/', async (req, res) => {
  const { name, age, mobile, treatments } = req.body;

  try {
    if (!req.app.locals.db) throw new Error("Database not initialized yet");

    const treatmentsJson = JSON.stringify(treatments || []);
    
    const [result] = await req.app.locals.db.query(
      'INSERT INTO patients (name, age, mobile, treatments) VALUES (?, ?, ?, ?)',
      [name, age, mobile, treatmentsJson]
    );

    const newPatient = {
      _id: result.insertId,
      name,
      age,
      mobile,
      treatments: treatments || [],
      date: new Date().toISOString()
    };
    
    res.status(201).json(newPatient);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

module.exports = router;
