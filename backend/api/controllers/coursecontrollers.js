const pool = require('../db/db');
const fail = res => res.status(503).json({ error: 'Cannot access saved courses. Check the database connection and run the database migration.' });
function fields(body) {
  const { coursename, coursecode, credits, description = '', image = '' } = body;
  if (typeof coursename !== 'string' || !coursename.trim() || coursename.length > 200 ||
      typeof coursecode !== 'string' || !coursecode.trim() || coursecode.length > 100 ||
      credits === '' || credits == null || !Number.isFinite(Number(credits)) || Number(credits) < 0 || Number(credits) > 1000 ||
      typeof description !== 'string' || description.length > 10000 || typeof image !== 'string' || image.length > 2000) return null;
  if (image && !/^https?:\/\//i.test(image)) return null;
  return [coursename.trim(), coursecode.trim(), Number(credits), description, image];
}
exports.getCourses = async (req, res) => {
  try { res.json((await pool.query('SELECT * FROM course WHERE user_id = $1 ORDER BY id DESC', [req.user.id])).rows); }
  catch { fail(res); }
};
exports.addCourse = async (req, res) => {
  const values = fields(req.body);
  if (!values) return res.status(400).json({ error: 'Enter a course name, code, valid credits (0–1000), and an optional http(s) image URL.' });
  try {
    const result = await pool.query('INSERT INTO course(coursename, coursecode, credits, description, image, user_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING *', [...values, req.user.id]);
    res.status(201).json({ course: result.rows[0] });
  } catch { fail(res); }
};
exports.updateCourse = async (req, res) => {
  const values = fields(req.body);
  if (!values) return res.status(400).json({ error: 'Enter a course name, code, valid credits (0–1000), and an optional http(s) image URL.' });
  try {
    const result = await pool.query('UPDATE course SET coursename=$1, coursecode=$2, credits=$3, description=$4, image=$5 WHERE id=$6 AND user_id=$7 RETURNING *', [...values, req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Course not found' });
    res.json({ course: result.rows[0] });
  } catch { fail(res); }
};
exports.deleteCourse = async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM course WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Course not found' });
    res.json({ message: 'Course deleted' });
  } catch { fail(res); }
};
exports.listFiles = async (req, res) => {
  try {
    const owner = await pool.query('SELECT id FROM course WHERE id=$1 AND user_id=$2', [req.params.id, req.user.id]);
    if (!owner.rowCount) return res.status(404).json({ error: 'Course not found' });
    res.json((await pool.query('SELECT id, name, size, created_at FROM course_file WHERE course_id=$1 ORDER BY id DESC', [req.params.id])).rows);
  } catch { fail(res); }
};
exports.uploadFile = async (req, res) => {
  let name;
  try { name = decodeURIComponent(req.headers['x-file-name'] || '').split(/[\\/]/).pop(); } catch { /* Invalid encoding */ }
  if (!name || name.length > 255 || /[\x00-\x1f\x7f]/.test(name) || !Buffer.isBuffer(req.body) || !req.body.length)
    return res.status(400).json({ error: 'Choose a nonempty file with a valid filename.' });
  try {
    const result = await pool.query('INSERT INTO course_file(course_id,name,data,size) SELECT id,$3,$4,$5 FROM course WHERE id=$1 AND user_id=$2 RETURNING id,name,size,created_at', [req.params.id, req.user.id, name, req.body, req.body.length]);
    if (!result.rowCount) return res.status(404).json({ error: 'Course not found' });
    res.status(201).json(result.rows[0]);
  } catch { fail(res); }
};
exports.downloadFile = async (req, res) => {
  try {
    const result = await pool.query('SELECT f.* FROM course_file f JOIN course c ON c.id=f.course_id WHERE f.id=$1 AND c.id=$2 AND c.user_id=$3', [req.params.fileId, req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'File not found' });
    const file = result.rows[0];
    res.set({ 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.send(file.data);
  } catch { fail(res); }
};
exports.deleteFile = async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM course_file f USING course c WHERE f.course_id=c.id AND f.id=$1 AND c.id=$2 AND c.user_id=$3 RETURNING f.id', [req.params.fileId, req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'File not found' });
    res.json({ message: 'File deleted' });
  } catch { fail(res); }
};
