require('dotenv').config({ path: require('node:path').join(__dirname, '../.env') });
const express = require('express');
const cors = require('cors');
const app = express();
const origins = (process.env.FRONTEND_URL || 'http://localhost:3000').split(',').map(value => value.trim());
app.use(cors({ origin(origin, callback) { callback(null, !origin || origins.includes(origin)); } }));
app.use(express.json({ limit: '64kb' }));
app.use('/courses', require('./routes/courseroute'));
app.use('/auth', require('./routes/authroutes'));
app.get('/', (req, res) => res.json({ message: 'Course Helper API is running' }));
app.use((error, req, res, next) => {
  res.status(error.status || 500).json({ error: error.type === 'entity.too.large' ? 'File is too large. Maximum size is 3 MB.' : 'The request could not be processed.' });
});
if (require.main === module) app.listen(process.env.PORT || 5000, () => console.log('Course Helper API started'));
module.exports = app;
