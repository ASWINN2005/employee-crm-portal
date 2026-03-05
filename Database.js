import express from 'express';
import pkg from 'pg';
import cors from 'cors';
import nodemailer from 'nodemailer'; 

import multer from 'multer';
import path from 'path'
import fs from 'fs';
import { fileURLToPath } from 'url';

const { Pool } = pkg;
const app = express();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.use(cors({ origin: '*' })); 
app.use(express.json()); 

app.use('/DocumentUploads', express.static(path.join(__dirname, 'DocumentUploads')));

const storage = multer.diskStorage({
  destination: 'DocumentUploads/',
  filename: (req , file , cb ) => {
    cb(null , Date.now() + path.extname(file.originalname));
  }
});

const upload = multer({storage : storage});

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'crm', 
  password: 'Bhahubhali2', 
  port: 5432,
});

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: 'crm.otp.legit@gmail.com',
    pass: 'zpsp vamh ddew tced'  
  }
});

pool.connect((err) => {
  if (err) console.error('❌ DB Error:', err.stack);
  else console.log('✅ Connected to CRM Database');
});


// 1. LOGIN
app.post('/api/login', async (req, res) => {
  const email = req.body.email?.trim().toLowerCase();
  const password = req.body.password?.trim();
  try {
    const result = await pool.query(
      "select emp_id, name, role, leave_balance, total_leaves from users WHERE LOWER(email) = $1 AND password = $2",
      [email, password]
    );
    if (result.rows.length > 0) res.json({ success: true, user: result.rows[0] });
    else res.status(401).json({ success: false, message: "Invalid credentials" });
  } catch (err) {
    console.log(err);
     res.status(500).json({ error: "Server error" }); }
});

// 2. OTP Generation and Email 
app.post('/api/send-otp', async (req, res) => {
  const { email } = req.body;
  const cleanEmail = email.toLowerCase().trim();
  try {
    const userResult = await pool.query(
      "SELECT emp_id, name, otp_code, otp_expires FROM users WHERE LOWER(email) = $1", 
      [cleanEmail]
    );
    if (userResult.rows.length === 0) return res.json({ success: false, message: "Email not found" });
    const user = userResult.rows[0];
    
    const otp = Math.floor(100000 + Math.random() * 900000);
    await pool.query(
      "UPDATE users SET otp_code = $1, otp_expires = NOW() + interval '120 seconds' WHERE emp_id = $2", 
      [otp, user.emp_id]
    );
    // OTP Mail-Format to Send 
    const mailOptions = {
      from: '"CRM Admin" <crm.otp.legit@gmail.com>',
      to: cleanEmail,
      subject: '🔐 Your CRM Login OTP',
      text: `
      Dear User,
      Your one-time password (OTP) for CRM  is : ${otp} . 
      
      This OTP is valid for 2 minutes.

      Please do not share your login details with anyone as sharing it will give them complete access to your account.
      This is an auto-generated email. Do not reply to this email.`
    };

    await transporter.sendMail(mailOptions);
    console.log(`\n OTP for ${cleanEmail}: [ ${otp} ]`);
    res.json({ success: true, user: user });
  } catch (err) { 
    res.status(500).json({ success: false, message: "Error sending OTP" , err}); 
  }
});

// 2. Login with OTP
app.post('/api/login-otp', async (req, res) => {
  const { email, otp } = req.body;
  try {
    // 1. Added leave_balance and total_leaves to the SELECT
    const result = await pool.query(
      "SELECT emp_id, name, role, leave_balance, total_leaves FROM users WHERE LOWER(email) = $1 AND otp_code = $2 AND otp_expires > NOW()", 
      [email.toLowerCase().trim(), otp]
    );
    if (result.rows.length > 0) {
      await pool.query("UPDATE users SET otp_code = NULL WHERE emp_id = $1", [result.rows[0].emp_id]);
      res.json({ success: true, user: result.rows[0] });
    } else {
      res.status(401).json({ success: false, message: "Invalid or expired OTP" });
    }
  } catch (err) { 
    console.error("OTP Verify Error:", err.message);
    res.status(500).json({ error: "Error verifying OTP" }); 
  }
});

// 2. ATTENDANCE 
app.post('/api/attendance/tap', async (req, res) => {
  const { emp_id, type } = req.body;
  const today = new Date().toISOString().split('T')[0];
  try {
    // tap in condition 
    if (type === 'in') {
      const result = await pool.query(`
        INSERT INTO attendance (emp_id, record_date, tap_in, total_time_worked)
        VALUES ($1, $2, NOW(), 0)
        ON CONFLICT (emp_id, record_date)
        DO UPDATE SET tap_in = NOW(), tap_out = NULL RETURNING *`, [emp_id, today]);
      res.json({ success: true, data: result.rows[0] });
    } else {
      // tap out condition 
      const result = await pool.query(`
        UPDATE attendance SET total_time_worked = COALESCE(total_time_worked, 0) + (EXTRACT(EPOCH FROM (NOW() - tap_in)) / 3600),
        tap_out = NOW() WHERE emp_id = $1 AND record_date = $2 AND tap_out IS NULL RETURNING *`, [emp_id, today]);
      res.json({ success: true, data: result.rows[0] });
    }
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 3. ADMIN: GET ALL EMPLOYEES
app.get('/api/admin/employees', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.emp_id, u.name, u.email, u.role, u.leave_balance, u.total_leaves, COALESCE(SUM(a.total_time_worked), 0) as total_hours
      FROM users u LEFT JOIN attendance a ON u.emp_id = a.emp_id
      GROUP BY u.emp_id ORDER BY u.emp_id ASC`);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 4. ADMIN: PROCESS LEAVE 
app.post('/api/admin/leaves/process', async (req, res) => {
  const { requestId, action, empId, days, adminName } = req.body;
  try {
    await pool.query('BEGIN');
    const check = await pool.query("SELECT status FROM leaves WHERE id = $1 FOR UPDATE", [requestId]);
    if (!check.rows[0] || check.rows[0].status !== 'pending') {
      await pool.query('ROLLBACK');
      return res.status(400).json({ error: "Already processed" });
    }
    await pool.query("UPDATE leaves SET status = $1, processed_by = $2 WHERE id = $3", [action, adminName, requestId]);
    if (action === 'approved') {
      await pool.query("UPDATE users SET leave_balance = leave_balance - $1, total_leaves = total_leaves + $1 WHERE emp_id = $2", [days, empId]);
    }
    await pool.query('COMMIT');
    res.json({ success: true });
  } catch (err) {
    console.log(err);
     await pool.query('ROLLBACK'); res.status(500).json({ error: "Failed" }); }
});

// 5 . leave Apply 
app.post('/api/leaves/apply', async (req, res) => {
  const { emp_id, start_date, end_date, reason } = req.body;
  if (!emp_id || !start_date || !end_date) {
    return res.status(400).json({ error: "Missing required fields" });
  }
  try {
    await pool.query(
      "INSERT INTO leaves (emp_id, start_date, end_date, reason, status) VALUES ($1, $2::DATE, $3::DATE, $4, 'pending')",
      [emp_id, start_date, end_date, reason]
    );
    res.json({ success: true });
  } catch (err) {
    console.error("❌ DB INSERT ERROR:", err.message); 
    res.status(500).json({ error: err.message });
  }
});

// 6. leave History emp
app.get('/api/leaves/:empId', async (req, res) => {
  try {
    const r = await pool.query("SELECT * FROM leaves WHERE emp_id = $1 ORDER BY id DESC", [req.params.empId]);
    res.json(r.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 7. Show Pending leaves 
app.get('/api/admin/leaves/pending', async (req, res) => {
  try {
    const r = await pool.query("SELECT l.*, u.name FROM leaves l JOIN users u ON l.emp_id = u.emp_id WHERE l.status = 'pending'");
    res.json(r.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 8. get leaves history 
app.get('/api/admin/leaves/history', async (req, res) => {
  try {
    const r = await pool.query("SELECT l.*, u.name FROM leaves l JOIN users u ON l.emp_id = u.emp_id WHERE l.status != 'pending'");
    res.json(r.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// 9. get working hours 
app.get('/api/attendance/status/:empId', async (req, res) => {
  const today = new Date().toISOString().split('T')[0];
  try {
    const r = await pool.query("SELECT * FROM attendance WHERE emp_id = $1 AND record_date = $2", [req.params.empId, today]);
    res.json(r.rows[0] || null); 
  } catch (err) { res.status(500).json({ error: err.message }); }
});

//   CHAT Interaction 

// 1. Contact List 
app.get('/api/chat/list/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const userRes = await pool.query("SELECT role FROM users WHERE emp_id = $1", [userId]);
    if (userRes.rows.length === 0) return res.json([]);
    const myRole = userRes.rows[0].role;

    const userFilter = myRole === 'admin' ? "1=1" : "role = 'admin'";

    const query = `
      WITH my_entities AS (
        SELECT 
            g.id, 
            g.name, 
            'group' as type, 
            'group'::text as role, -- Changed to text to match UNION
            gm.joined_at
        FROM groups g
        JOIN group_members gm ON g.id = gm.group_id
        WHERE gm.user_id = $1
        UNION ALL
        SELECT 
            u.emp_id as id, 
            u.name, 
            'user' as type, 
            u.role::text as role, -- Forced to text to match UNION
            NULL as joined_at
        FROM users u
        WHERE u.emp_id != $1 AND ${userFilter}
      )
      SELECT 
        e.*,
        (SELECT message FROM messages m WHERE (e.type = 'group' AND m.group_id = e.id) OR (e.type = 'user' AND ((m.sender_id = e.id AND m.receiver_id = $1) OR (m.sender_id = $1 AND m.receiver_id = e.id)) AND m.group_id IS NULL) ORDER BY created_at DESC LIMIT 1) as last_msg,
        (SELECT created_at FROM messages m WHERE (e.type = 'group' AND m.group_id = e.id) OR (e.type = 'user' AND ((m.sender_id = e.id AND m.receiver_id = $1) OR (m.sender_id = $1 AND m.receiver_id = e.id)) AND m.group_id IS NULL) ORDER BY created_at DESC LIMIT 1) as last_time,
        (SELECT COUNT(*) FROM messages m WHERE (e.type = 'group' AND m.group_id = e.id AND m.sender_id != $1 AND m.created_at > COALESCE(e.joined_at, '1970-01-01')) OR (e.type = 'user' AND m.sender_id = e.id AND m.receiver_id = $1 AND m.is_read = FALSE)) as unread_count
      FROM my_entities e
      ORDER BY last_time DESC NULLS LAST, name ASC;
    `;

    const result = await pool.query(query, [userId]);
    res.json(result.rows || []);
  } catch (err) {
    console.error("Backend Error:", err);
    res.status(500).json([]); 
  }
});

// 2. Fetch History (Handles both DMs and Groups)
app.get('/api/chat/history', async (req, res) => {
  const { userId, targetId, type } = req.query; 

  try {
    let query;
    let params;

    if (type === 'group') {
      // For Groups: Get all messages with this group_id, plus the sender's name
      query = `
        SELECT m.*, u.name as sender_name 
        FROM messages m 
        JOIN users u ON m.sender_id = u.emp_id
        WHERE m.group_id = $1 
        ORDER BY m.created_at ASC`;
      params = [targetId];
    } else {
      // For Users: Get DMs between these two people (ignoring group messages)
      query = `
        SELECT * FROM messages 
        WHERE ((sender_id = $1 AND receiver_id = $2) 
           OR (sender_id = $2 AND receiver_id = $1))
           AND group_id IS NULL 
        ORDER BY created_at ASC`;
      params = [userId, targetId];
    }

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Send Message 
app.post('/api/chat/send', async (req, res) => {
  const { sender_id, target_id, message, type } = req.body; 
  try {
    let query;
    let params;
    if (type === 'group') {
      query = "INSERT INTO messages (sender_id, group_id, message, receiver_id) VALUES ($1, $2, $3, NULL)";
      params = [sender_id, target_id, message];
    } else {
      query = "INSERT INTO messages (sender_id, receiver_id, message, group_id) VALUES ($1, $2, $3, NULL)";
      params = [sender_id, target_id, message];
    }
    await pool.query(query, params);
    res.json({ success: true });
  } catch (err) {
    console.error("Send Error:", err.message);
    res.status(500).json({ error: err.message });
  }
});

// 4. Edit Message
app.put('/api/chat/edit/:msgId', async (req, res) => {
  const { msgId } = req.params;
  const { message, sender_id } = req.body;
  try {
    await pool.query(
      "UPDATE messages SET message = $1, is_edited = TRUE, updated_at = NOW() WHERE id = $2 AND sender_id = $3",
      [message, msgId, sender_id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Delete Message (Admin Power & Delete Everyone)
app.put('/api/chat/delete/:msgId', async (req, res) => {
  const { msgId } = req.params;
  const { userId, deleteType, userRole } = req.body; 

  try {
    if (deleteType === 'everyone') {
      let condition = "id = $1";
      let params = [msgId];

      if (userRole !== 'admin') {
         condition += " AND sender_id = $2";
         params.push(userId);
      }

      const result = await pool.query(
        `UPDATE messages SET is_deleted_everyone = TRUE WHERE ${condition}`, 
        params
      );
      
      if (result.rowCount === 0 && userRole !== 'admin') {
          return res.status(403).json({ error: "Unauthorized" });
      }
      
    } else {
      await pool.query(
        "UPDATE messages SET deleted_by = array_append(deleted_by, $1) WHERE id = $2",
        [userId, msgId]
      );
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Reaction Handler
app.put('/api/chat/react/:msgId', async (req, res) => {
  const { msgId } = req.params;
  const { reaction, userId } = req.body; 
  try {
    const currentRes = await pool.query("SELECT reactions FROM messages WHERE id = $1", [msgId]);
    if (currentRes.rows.length === 0) return res.status(404).json({ error: "Not found" });    
    let reactions = currentRes.rows[0].reactions || {};
    if (typeof reactions !== 'object' || Array.isArray(reactions)) {
        reactions = {};
    }
    Object.keys(reactions).forEach(emoji => {
        if (Array.isArray(reactions[emoji])) {
            reactions[emoji] = reactions[emoji].filter(id => id !== userId);
            if (reactions[emoji].length === 0) delete reactions[emoji];
        } else {
            delete reactions[emoji];
        }
    });
    if (reaction) {
         if (!Array.isArray(reactions[reaction])) reactions[reaction] = [];
         reactions[reaction].push(userId);
    }

    await pool.query("UPDATE messages SET reactions = $1 WHERE id = $2", [JSON.stringify(reactions), msgId]);
    res.json({ success: true, reactions });
  } catch (err) {
    console.error("Reaction Error:", err);
    res.status(500).json({ error: "Failed to react" });
  }
});

// 7. Mark Messages as Read
app.put('/api/chat/read', async (req, res) => {
  const { sender_id, receiver_id } = req.body;
  try {
    await pool.query(
      "UPDATE messages SET is_read = TRUE WHERE sender_id = $1 AND receiver_id = $2 AND is_read = FALSE",
      [sender_id, receiver_id]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// GROUP MANAGEMENT
// 1. Create a New Group
app.post('/api/groups/create', async (req, res) => {
  const { name, created_by, members } = req.body;
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const groupRes = await client.query(
      "INSERT INTO groups (name, created_by) VALUES ($1, $2) RETURNING id",
      [name, created_by]
    );
    const groupId = groupRes.rows[0].id;
    await client.query(
      "INSERT INTO group_members (group_id, user_id, is_admin) VALUES ($1, $2, TRUE)",
      [groupId, created_by]
    );
    for (const empId of members) {
      if (empId !== created_by) {
        await client.query(
          "INSERT INTO group_members (group_id, user_id, is_admin) VALUES ($1, $2, FALSE)",
          [groupId, empId]
        );
      }
    }
    await client.query('COMMIT');
    res.json({ success: true, groupId });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// 2. Fetch  Groups (Admin usage)
app.get('/api/groups/list/:userId', async (req, res) => {
  const { userId } = req.params;
  try {
    const result = await pool.query(
      `SELECT g.id, g.name, 'group' as type 
       FROM groups g
       JOIN group_members gm ON g.id = gm.group_id
       WHERE gm.user_id = $1
       ORDER BY g.updated_at DESC`, 
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 3. Add Member to Existing Group
app.post('/api/groups/add-member', async (req, res) => {
  const { groupId, userId } = req.body;
  try {
    await pool.query(
      "INSERT INTO group_members (group_id, user_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
      [groupId, userId]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 4. Rename Group
app.put('/api/groups/rename', async (req, res) => {
  const { groupId, newName } = req.body;
  try {
    await pool.query("UPDATE groups SET name = $1 WHERE id = $2", [newName, groupId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 5. Delete Group
app.delete('/api/groups/delete/:groupId', async (req, res) => {
  try {
    await pool.query("DELETE FROM groups WHERE id = $1", [req.params.groupId]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// 6. Show Members in group 
app.get('/api/groups/members/:groupId', async (req, res) => {
  const { groupId } = req.params;
  try {
    const result = await pool.query(
      `SELECT u.emp_id, u.name, u.role FROM group_members gm JOIN users u ON gm.user_id = u.emp_id 
       WHERE gm.group_id = $1`,
      [groupId]
    );
    if (result.rows.length === 0) {
      return res.status(200).json([]); // Return empty array if no members found
    }
    res.json(result.rows);
  } catch (err) {
    console.error(err.message);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

// Get Admins into group 
app.get('/api/chat/users/admin/:currentId',async(req , res) => {
  const { currentId } = req.params;
  try{
    const result = await pool.query("SELECT emp_id, name, role FROM users WHERE emp_id != $1 ORDER BY name ASC", [currentId]);
    res.json(result.rows);
  }
  catch(err){
    res.status(500).json({error : err.message});
   }
});

// Mark as Read
app.put('/api/chat/read-group', async (req, res) => {
  const { userId, groupId } = req.body;
  try {
    await pool.query(
      "UPDATE group_members SET joined_at = NOW() WHERE user_id = $1 AND group_id = $2",
      [userId, groupId]
    );
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Progress
app.get('/api/admin/attendance/:emp_id', async (req, res) => {
  const { emp_id } = req.params;
  const { date } = req.query; 
  if (!emp_id || !date) {
    return res.status(400).json({ error: "Missing emp_id or date parameter" });
  }
  try {
    const result = await pool.query(
      "SELECT total_time_worked FROM attendance WHERE emp_id = $1 AND CAST(tap_in AS DATE) = $2",
      [emp_id, date]
    );
    const hours = result.rows.length > 0 ? result.rows[0].total_time_worked : 0;    
    res.json({ 
      success: true,
      total_hours: hours 
    });
  } catch (err) {
    console.error("❌ Attendance Fetch Error:", err.message);
    res.status(500).json({ success: false, error: "Database error occurred" });
  }
});
// Documents 

// --- 1. ADMIN: UPLOAD WITH VERSION CONTROL ---
app.post('/api/admin/documents/upload', upload.single('file'), async (req, res) => {
  const { title, category, uploaded_by } = req.body;
  if (!req.file) return res.status(400).json({ error: "No file uploaded" });
  try {
    const currentDoc = await pool.query(
      "SELECT version_control FROM company_documents WHERE title = $1 AND is_active = true", 
      [title]
    );
    const newVersion = currentDoc.rows.length > 0 ? currentDoc.rows[0].version_control + 1 : 1;
    await pool.query("UPDATE company_documents SET is_active = false WHERE title = $1", [title]);
    const result = await pool.query(
      `INSERT INTO company_documents 
      (title, category, file_name, file_path, uploaded_by, version_control, is_active) 
      VALUES ($1, $2, $3, $4, $5, $6, true) RETURNING *`,
      [title, category, req.file.filename, req.file.path, uploaded_by, newVersion]
    );
    res.json({ success: true, document: result.rows[0] });
  } catch (err) {
    console.error("Upload error:", err); 
    res.status(500).json({ error: "Database error during upload" });
  }
});

// --- 2. EMPLOYEE: GET DOCUMENT LIST ---
app.get('/api/documents/employee/:emp_id', async (req, res) => {
  const { emp_id } = req.params;
  try {
    const query = `
      SELECT d.*, 
      COALESCE(di.is_acknowledged, false) as is_read
      FROM company_documents d
      LEFT JOIN document_interactions di ON d.id = di.doc_id AND di.emp_id = $1
      WHERE d.is_active = true
      ORDER BY d.uploaded_at DESC;
    `;
    const result = await pool.query(query, [emp_id]);
    res.json({ documents: result.rows });
  } catch (err) {
    console.error("Fetch error:", err);
    res.status(500).json({ error: "Failed to fetch documents" });
  }
});

// --- 3. ADMIN: COMPLIANCE DASHBOARD STATS ---
app.get('/api/admin/compliance-stats', async (req, res) => {
  try {
    const query = `
      SELECT 
        d.id,
        d.title,
        d.version_control,
        (SELECT COUNT(*) FROM users) as total_staff,
        COUNT(di.emp_id) FILTER (WHERE di.is_acknowledged = true) as acknowledged_count
      FROM company_documents d
      LEFT JOIN document_interactions di ON d.id = di.doc_id
      WHERE d.is_active = true
      GROUP BY d.id, d.title, d.version_control;
    `;
    const result = await pool.query(query);
    res.json(result.rows);
  } catch (err) {
    console.error("Stats calculation error:", err);
    res.status(500).json({ error: "Stats calculation failed" });
  }
});

// --- 4. INTERACTION: TRACK VIEW/ACKNOWLEDGMENT ---

app.post('/api/documents/interact', async (req, res) => {
  const { emp_id, doc_id } = req.body;
  try {
    await pool.query(`
      INSERT INTO document_interactions (emp_id, doc_id, is_acknowledged, interacted_at)
      VALUES ($1, $2, true, NOW())
      ON CONFLICT (emp_id, doc_id) 
      DO UPDATE SET is_acknowledged = true, interacted_at = NOW()`,
      [emp_id, doc_id]
    );
    res.json({ success: true });
  } catch (err) {
    console.error("Interaction error:", err);
    res.status(500).json({ error: "Update failed" });
  }
});

// --- 5. ADMIN: RENAME DOCUMENT ---
app.put('/api/admin/documents/rename/:id', async (req, res) => {
  const { id } = req.params;
  const { newTitle } = req.body;
  try {
    await pool.query("UPDATE company_documents SET title = $1 WHERE id = $2", [newTitle, id]);
    res.json({ success: true });
  } catch (err) {
    console.error("Rename error:", err);
    res.status(500).json({ error: "Rename failed" });
  }
});

// --- 6. ADMIN: DELETE DOCUMENT & PHYSICAL FILE ---
app.delete('/api/admin/documents/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const fileRes = await pool.query("SELECT file_path FROM company_documents WHERE id = $1", [id]);
    if (fileRes.rows.length > 0) {
      const pathToDelete = fileRes.rows[0].file_path;
      if (fs.existsSync(pathToDelete)) fs.unlinkSync(pathToDelete);
    }
    await pool.query("DELETE FROM company_documents WHERE id = $1", [id]);
    res.json({ success: true });
  } catch (err) {
    console.error("Deletion error:", err);
    res.status(500).json({ error: "Deletion failed" });
  }
});


// notification 

app.get('/api/notifications/:emp_id', async (req, res) => {
  const { emp_id } = req.params;

  // Safety check for valid ID
  if (!emp_id || isNaN(emp_id)) {
    return res.status(400).json({ error: "Invalid Employee ID" });
  }

  try {
    const pendingDocs = await pool.query(`
      SELECT cd.id, cd.title, cd.category, cd.uploaded_at
      FROM company_documents cd
      LEFT JOIN document_interactions di 
        ON cd.id = di.doc_id AND di.emp_id = $1
      WHERE cd.is_active = true 
        AND (di.is_acknowledged IS NULL OR di.is_acknowledged = false)
      ORDER BY cd.uploaded_at DESC -- Show newest first
    `, [emp_id]);

    const notifications = pendingDocs.rows.map(doc => ({
      id: `doc-${doc.id}`, // Unique ID for React keys
      type: 'compliance',
      title: 'New Policy Uploaded',
      message: `${doc.title} (${doc.category}) requires your review.`,
      time: doc.uploaded_at,
      link: `/documents` // Useful for frontend navigation
    }));

    res.json(notifications);
  } catch (err) {
    console.error("Notification API Error:", err);
    res.status(500).json({ error: "Internal Server Error" });
  }
});

app.post('/api/notifications/clear/:emp_id', async (req, res) => {
  const { emp_id } = req.params;
  try {

    await pool.query(`
      INSERT INTO document_interactions (emp_id, doc_id, is_acknowledged, interacted_at)
      SELECT $1, id, true, NOW()
      FROM company_documents
      WHERE is_active = true
      ON CONFLICT (emp_id, doc_id) 
      DO UPDATE SET is_acknowledged = true, interacted_at = NOW();
    `, [emp_id]);

    res.json({ message: "Notifications cleared" });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(5001, () => console.log('🚀 Server Running on http://localhost:5001'));