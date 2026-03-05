import express from 'express';
import pkg from 'pg';
import cors from 'cors';

const { Pool } = pkg;
const app = express();

app.use(cors({ origin: '*' })); 
app.use(express.json()); 

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'crm', 
  password: 'Bhahubhali2', 
  port: 5432,
});

pool.connect((err) => {
  if (err) console.error('❌ DB Error:', err.stack);
  else console.log('✅ Connected to crm database');
});


app.post('/api/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const result = await pool.query(
      "select  emp_id, name, role, leave_balance FROM users WHERE email = $1 AND password = $2",
      [email, password]
    );

    if (result.rows.length > 0) {
      console.log(`✅ ${result.rows[0].role.toUpperCase()} Login: ${result.rows[0].name}`);
      res.json({ success: true, user: result.rows[0] });
    } else {
      res.status(401).json({ success: false, message: "Invalid credentials" });
    }
  } catch (err) {
    console.error("Login Error:", err);
    res.status(500).json({ error: "Server error" });
  }
});


app.get('/api/admin/employees', async (req, res) => {
  try {
    const result = await pool.query(
      "SELECT emp_id, name, email, role, leave_balance FROM users ORDER BY emp_id ASC"
    );
    res.json(result.rows);
  } catch (err) {
    console.error("Admin Fetch Error:", err);
    res.status(500).json({ error: "Failed to fetch employees" });
  }
});



app.listen(5001, () => console.log(' CRM Backend Running on Port 5001'));