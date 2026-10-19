const router = require('express').Router();
const { registerUser, loginUser, me } = require('../controllers/authcontrollers');
const { authenticateToken } = require('../middlewares/authmiddleware');
router.post('/register', registerUser);
router.post('/login', loginUser);
router.get('/me', authenticateToken, me);
module.exports = router;
