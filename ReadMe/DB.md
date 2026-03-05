import multer from 'multer'; 
import path from 'path';
import fs from 'fs';


const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = './uploads/policies';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
filename: (req, file, cb) => {
    const ext = path.extname(file.originalname); 
    cb(null, Date.now() + ext);
}
});


const upload = multer({ storage });
app.use('/uploads/policies', express.static('uploads/policies'));



apis 


// Policies & Document Uploads 

// --- DOCUMENTS API ROUTES ---

// 1. Fetch documents + Unread count for a specific employee
app.get('/api/documents/employee/:emp_id', async (req, res) => {
    const { emp_id } = req.params;
    try {
        const result = await pool.query(`
            SELECT d.*, 
            CASE WHEN i.interacted_at IS NOT NULL THEN true ELSE false END as is_read
            FROM company_documents d
            LEFT JOIN document_interactions i ON d.id = i.doc_id AND i.emp_id = $1
            ORDER BY d.uploaded_at DESC`, [emp_id]);
        
        const unreadCount = result.rows.filter(doc => !doc.is_read).length;
        res.json({ documents: result.rows, unreadCount });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: "Database error" });
    }
});

// 2. Mark document as read/interacted
app.post('/api/documents/interact', async (req, res) => {
    const { emp_id, doc_id } = req.body;
    try {
        await pool.query(
            "INSERT INTO document_interactions (emp_id, doc_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
            [emp_id, doc_id]
        );
        res.sendStatus(200);
    } catch (err) {
        res.status(500).json({ error: "Tracking error" ,err});
    }
});
// 3. ADMIN: Upload New Document
app.post('/api/documents/upload', upload.single('file'), async (req, res) => {
  const { title, category, uploaded_by } = req.body;
  
  if (!req.file) return res.status(400).json({ error: "No file provided" });

  const fileName = req.file.filename;
  const filePath = req.file.path; // Saves path like 'uploads/policies/1740...pdf'

  try {
    await pool.query(
      "INSERT INTO company_documents (title, category, file_name, file_path, uploaded_by) VALUES ($1, $2, $3, $4, $5)",
      [title, category, fileName, filePath, uploaded_by]
    );
    res.json({ success: true, message: "Document uploaded successfully" });
  } catch (err) {
    console.error("Upload DB Error:", err);
    res.status(500).json({ error: "Failed to save document info" });
  }
});

// 4. ADMIN: Delete Document (Optional but recommended)
app.delete('/api/documents/:id', async (req, res) => {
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
    res.status(500).json({ error: err.message });
  }
});
