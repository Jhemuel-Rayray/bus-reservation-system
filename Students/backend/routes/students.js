const express = require('express');
const router = express.Router();
const { auth, adminOnly, facultyOnly } = require('../middleware/auth');
const {
  getDashboard, getProfile, getAllStudents, createStudent, updateStudent, deleteStudent, bulkCreateStudents
} = require('../controllers/studentController');

router.get('/dashboard', auth, getDashboard);
router.get('/profile/:id', auth, getProfile);
router.get('/', auth, facultyOnly, getAllStudents);
router.post('/', auth, adminOnly, createStudent);
router.post('/bulk', auth, adminOnly, bulkCreateStudents);
router.put('/:id', auth, facultyOnly, updateStudent);
router.delete('/:id', auth, adminOnly, deleteStudent);

module.exports = router;
