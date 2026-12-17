const express = require('express');
const router = express.Router();
const techController = require('../controllers/techController');
const { verifyToken, authorizeRoles } = require('../middleware/authMiddleware');

router.use(verifyToken, authorizeRoles('technician'));
router.get('/tasks', techController.getMyTasks);
router.post('/update', techController.updateTaskStatus);

module.exports = router;