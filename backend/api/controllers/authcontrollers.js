const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const pool = require('../db/db');
const validEmail = value => typeof value === 'string' && value.length <= 254 && /^[^\s@]+@(gmail\.com|iitk\.ac\.in)$/i.test(value);
const session = user => ({ token: jwt.sign({ id: user.id, username: user.username }, process.env.JWT_SECRET, { expiresIn: process.env.JWT_EXPIRATION || '7d' }), user: { id: user.id, username: user.username, email: user.email } });
exports.registerUser = async (req, res) => {
  const { username, password } = req.body;
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (typeof username !== 'string' || !/^[a-zA-Z0-9_.-]{3,50}$/.test(username.trim()) || typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72 || !validEmail(email))
    return res.status(400).json({ error: 'Use a Gmail or IITK email, a username of 3–50 letters/numbers (._- allowed), and a password of at least 8 characters (maximum 72 bytes).' });
  try {
    await pool.query('INSERT INTO auth(username,password,email) VALUES($1,$2,$3)', [username.trim(), await bcrypt.hash(password, 10), email]);
    res.status(201).json({ message: 'Account created. You can now log in.' });
  } catch (error) {
    res.status(error.code === '23505' ? 409 : 503).json({ error: error.code === '23505' ? 'That username or email already has an account. Please log in.' : 'Cannot create account. Check the database connection and migration.' });
  }
};
exports.loginUser = async (req, res) => {
  const { username, password } = req.body;
  if (typeof username !== 'string' || !username.trim() || username.length > 254 || typeof password !== 'string' || !password || Buffer.byteLength(password) > 72) return res.status(400).json({ error: 'Enter your email or username and password.' });
  try {
    const emailLogin = username.includes('@');
    const { rows } = await pool.query(emailLogin ? 'SELECT * FROM auth WHERE lower(email)=$1' : 'SELECT * FROM auth WHERE username=$1', [emailLogin ? username.trim().toLowerCase() : username.trim()]);
    if (!rows.length || !rows[0].password || !await bcrypt.compare(password, rows[0].password)) return res.status(401).json({ error: 'Incorrect email/username or password.' });
    res.json(session(rows[0]));
  } catch { res.status(503).json({ error: 'Login is unavailable. Check the server configuration and migration.' }); }
};
exports.me = async (req, res) => {
  try {
    const { rows } = await pool.query('SELECT id,username,email FROM auth WHERE id=$1', [req.user.id]);
    if (!rows.length) return res.status(401).json({ error: 'Please log in again.' });
    res.json(rows[0]);
  } catch { res.status(503).json({ error: 'Unable to load your account.' }); }
};
