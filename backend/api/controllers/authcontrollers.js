const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../db/db');
function credentials(body) {
  return typeof body.username === 'string' && body.username.trim().length >= 3 && body.username.trim().length <= 100 && typeof body.password === 'string' && body.password.length > 0 && Buffer.byteLength(body.password) <= 72;
}
exports.registerUser = async (req, res) => {
  if (!credentials(req.body) || req.body.password.length < 8) return res.status(400).json({ error: 'Use a username of 3–100 characters and a password of at least 8 characters (maximum 72 bytes).' });
  try {
    await pool.query('INSERT INTO auth(username,password) VALUES($1,$2)', [req.body.username.trim(), await bcrypt.hash(req.body.password, 10)]);
    res.status(201).json({ message: 'Account created' });
  } catch (error) {
    res.status(error.code === '23505' ? 409 : 503).json({ error: error.code === '23505' ? 'Username already exists' : 'Cannot create account. Check the database connection and migration.' });
  }
};
exports.loginUser = async (req, res) => {
  if (!credentials(req.body)) return res.status(400).json({ error: 'Enter your username and password.' });
  try {
    const { rows } = await pool.query('SELECT * FROM auth WHERE username=$1', [req.body.username.trim()]);
    if (!rows.length || !await bcrypt.compare(req.body.password, rows[0].password)) return res.status(401).json({ error: 'Incorrect username or password' });
    const token = jwt.sign({ id: rows[0].id, username: rows[0].username }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRATION || '7d' });
    res.json({ token });
  } catch { res.status(503).json({ error: 'Login is unavailable. Check the server configuration.' }); }
};
