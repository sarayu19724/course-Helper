const jwt = require('jsonwebtoken');
const authenticateToken = (req, res, next) => {
  const match = /^Bearer (\S+)$/.exec(req.headers.authorization || '');
  if (!match) return res.status(401).json({ error: 'Please log in to contribute.' });
  try { req.user = jwt.verify(match[1], process.env.JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'Session expired. Please log in again.' }); }
};
const optionalToken = (req, res, next) => {
  if (req.headers.authorization) {
    try { req.user = jwt.verify(req.headers.authorization.replace(/^Bearer /, ''), process.env.JWT_SECRET); } catch { /* Public browsing still works after expiry. */ }
  }
  next();
};
module.exports = { authenticateToken, optionalToken };
