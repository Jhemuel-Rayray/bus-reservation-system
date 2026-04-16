const db = require('../config/db');
const bcrypt = require('bcryptjs');

// GET /api/student/dashboard - summary for logged-in student
const getDashboard = async (req, res) => {
  try {
    const studentId = req.user.studentId;
    if (!studentId && req.user.role !== 'admin') {
      return res.status(404).json({ success: false, message: 'Student profile not found.' });
    }

    if (req.user.role === 'admin') {
       const [students] = await db.query('SELECT COUNT(*) as count FROM students');
       const [allGrades] = await db.query('SELECT AVG(grade) as avgGrade FROM grades');
       const [allSchedules] = await db.query('SELECT COUNT(*) as count FROM schedules');
       const [announcementsList] = await db.query('SELECT * FROM announcements ORDER BY date DESC LIMIT 3');
       
       return res.json({
         success: true,
         data: {
           student: { name: req.user.name || 'System Administrator', course: 'System Global', year: 'N/A', section: 'Admin' },
           gradesSummary: { count: students[0].count, gpa: parseFloat(allGrades[0].avgGrade || 0).toFixed(2) },
           scheduleCount: allSchedules[0].count,
           recentAnnouncements: announcementsList
         }
       });
    }

    const [student] = await db.query('SELECT * FROM students WHERE id = ?', [studentId]);
    const [grades] = await db.query('SELECT * FROM grades WHERE student_id = ?', [studentId]);
    const [schedules] = await db.query('SELECT * FROM schedules WHERE student_id = ?', [studentId]);
    const [announcements] = await db.query('SELECT * FROM announcements ORDER BY date DESC LIMIT 3');

    const gpa = grades.length > 0
      ? (grades.reduce((sum, g) => sum + parseFloat(g.grade), 0) / grades.length).toFixed(2)
      : null;

    res.json({
      success: true,
      data: {
        student: student[0],
        gradesSummary: { count: grades.length, gpa },
        scheduleCount: schedules.length,
        recentAnnouncements: announcements
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/profile/:id
const getProfile = async (req, res) => {
  try {
    const [rows] = await db.query(
      'SELECT s.*, u.username, u.role FROM students s JOIN users u ON s.user_id = u.id WHERE s.id = ?',
      [req.params.id]
    );
    if (rows.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// GET /api/students - all students (admin)
const getAllStudents = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT s.*, u.username FROM students s LEFT JOIN users u ON s.user_id = u.id ORDER BY s.id DESC');
    res.json({ success: true, data: rows });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// POST /api/students (admin)
const createStudent = async (req, res) => {
  const { username, password, name, course, year, section, email, phone, address } = req.body;
  if (!username || !password || !name) {
    return res.status(400).json({ success: false, message: 'Username, password, and name are required.' });
  }
  try {
    const hashedPassword = await bcrypt.hash(password, 12);
    const [userResult] = await db.query(
      'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
      [username, hashedPassword, 'student']
    );
    const userId = userResult.insertId;
    const [studentResult] = await db.query(
      'INSERT INTO students (user_id, name, course, year, section, email, phone, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [userId, name, course, year, section, email, phone, address]
    );
    res.status(201).json({ success: true, message: 'Student created.', data: { id: studentResult.insertId } });
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') return res.status(409).json({ success: false, message: 'Username already exists.' });
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// PUT /api/students/:id (admin)
const updateStudent = async (req, res) => {
  const { name, course, year, section, email, phone, address } = req.body;
  try {
    await db.query(
      'UPDATE students SET name = ?, course = ?, year = ?, section = ?, email = ?, phone = ?, address = ? WHERE id = ?',
      [name, course, year, section, email, phone, address, req.params.id]
    );
    res.json({ success: true, message: 'Student updated.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// DELETE /api/students/:id (admin)
const deleteStudent = async (req, res) => {
  try {
    const [student] = await db.query('SELECT user_id FROM students WHERE id = ?', [req.params.id]);
    if (student.length === 0) return res.status(404).json({ success: false, message: 'Student not found.' });
    await db.query('DELETE FROM students WHERE id = ?', [req.params.id]);
    if (student[0].user_id) await db.query('DELETE FROM users WHERE id = ?', [student[0].user_id]);
    res.json({ success: true, message: 'Student deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: 'Server error.' });
  }
};

// POST /api/students/bulk (admin)
const bulkCreateStudents = async (req, res) => {
  const { students } = req.body;
  if (!students || !Array.isArray(students)) {
    return res.status(400).json({ success: false, message: 'Valid students array required.' });
  }

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();
    const results = [];

    for (const s of students) {
      // Mapping from Excel headers: Student Number -> studentNumber, Full Name -> name
      const studentNumber = s.studentNumber || s['Student Number'];
      const name = s.name || s['Full Name'];
      const course = s.course || s['Course'];
      const year = s.year || s['Year'];
      const section = s.section || s['Section'];
      const email = s.email || s['Email'];
      const phone = s.phone || s['Phone'];
      const address = s.address || s['Address'];

      if (!studentNumber || !name) continue;

      const hashedPassword = await bcrypt.hash(studentNumber.toString(), 10);
      const [userResult] = await conn.query(
        'INSERT INTO users (username, password, role) VALUES (?, ?, ?)',
        [studentNumber.toString(), hashedPassword, 'student']
      );
      const userId = userResult.insertId;
      
      await conn.query(
        'INSERT INTO students (user_id, name, course, year, section, email, phone, address) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [userId, name, course, year, section, email, phone, address]
      );
      results.push(studentNumber);
    }

    await conn.commit();
    res.json({ success: true, message: `Successfully imported ${results.length} students.`, count: results.length });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(409).json({ success: false, message: 'Duplicate entry detected: One or more student numbers are already registered.' });
    }
    console.error(err);
    res.status(500).json({ success: false, message: 'Server error during bulk import.' });
  } finally {
    conn.release();
  }
};

module.exports = { getDashboard, getProfile, getAllStudents, createStudent, updateStudent, deleteStudent, bulkCreateStudents };
