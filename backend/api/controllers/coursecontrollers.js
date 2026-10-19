const pool = require('../db/db');
const fail = res => res.status(503).json({ error: 'The library is unavailable. Check the database connection and run the latest migration.' });
const viewer = req => req.user?.id || null;
function fields(body) {
  const { coursename, coursecode, credits = 0, description = '', image = '', department = '', semester = '', is_public = true } = body;
  if (typeof coursename !== 'string' || !coursename.trim() || coursename.length > 200 || typeof coursecode !== 'string' || !coursecode.trim() || coursecode.length > 100 ||
      !['string','number'].includes(typeof credits) || !Number.isFinite(Number(credits)) || Number(credits) < 0 || Number(credits) > 1000 ||
      typeof description !== 'string' || description.length > 10000 || typeof image !== 'string' || image.length > 2000 ||
      typeof department !== 'string' || department.length > 100 || typeof semester !== 'string' || semester.length > 100 || typeof is_public !== 'boolean') return null;
  if (image && !/^https?:\/\//i.test(image)) return null;
  return [coursename.trim(), coursecode.trim().toUpperCase(), Number(credits), description, image, department.trim(), semester.trim(), is_public];
}
exports.getCourses = async (req, res) => {
  try {
    res.set('Cache-Control', 'no-store');
    res.json((await pool.query(`SELECT c.*, a.username AS contributor,
      (SELECT COUNT(*)::int FROM course_file WHERE course_id=c.id) AS file_count,
      (SELECT COUNT(*)::int FROM course_link WHERE course_id=c.id) AS link_count
      FROM course c LEFT JOIN auth a ON a.id=c.user_id WHERE c.is_public=TRUE OR c.user_id=$1 ORDER BY c.id DESC`, [viewer(req)])).rows);
  } catch { fail(res); }
};
exports.addCourse = async (req, res) => {
  const values = fields(req.body);
  if (!values) return res.status(400).json({ error: 'Enter a course name, code, and valid course details.' });
  try {
    const result = await pool.query('INSERT INTO course(coursename,coursecode,credits,description,image,department,semester,is_public,user_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *', [...values, req.user.id]);
    res.status(201).json({ course: { ...result.rows[0], contributor: req.user.username, file_count: 0, link_count: 0 } });
  } catch { fail(res); }
};
exports.updateCourse = async (req, res) => {
  const values = fields(req.body);
  if (!values) return res.status(400).json({ error: 'Enter a course name, code, and valid course details.' });
  try {
    const result = await pool.query('UPDATE course SET coursename=$1,coursecode=$2,credits=$3,description=$4,image=$5,department=$6,semester=$7,is_public=$8 WHERE id=$9 AND user_id=$10 RETURNING *', [...values, req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Course not found or you are not its creator.' });
    res.json({ course: result.rows[0] });
  } catch { fail(res); }
};
exports.deleteCourse = async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM course WHERE id=$1 AND user_id=$2 RETURNING id', [req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Course not found or you are not its creator.' });
    res.json({ message: 'Course deleted' });
  } catch { fail(res); }
};
exports.listFiles = async (req, res) => {
  try {
    const owner = await pool.query('SELECT id FROM course WHERE id=$1 AND (is_public=TRUE OR user_id=$2)', [req.params.id, viewer(req)]);
    if (!owner.rowCount) return res.status(404).json({ error: 'Course not found' });
    const files = await pool.query('SELECT id,name,size,created_at,user_id FROM course_file WHERE course_id=$1 ORDER BY id DESC', [req.params.id]);
    const links = await pool.query('SELECT id,title,url,created_at,user_id FROM course_link WHERE course_id=$1 ORDER BY id DESC', [req.params.id]);
    res.set('Cache-Control', 'no-store'); res.json({ files: files.rows, links: links.rows });
  } catch { fail(res); }
};
exports.uploadFile = async (req, res) => {
  let name;
  try { name = decodeURIComponent(req.headers['x-file-name'] || '').split(/[\\/]/).pop(); } catch { /* Invalid encoding */ }
  if (!name || name.length > 255 || /[\x00-\x1f\x7f]/.test(name) || !Buffer.isBuffer(req.body) || !req.body.length)
    return res.status(400).json({ error: 'Choose a nonempty file with a valid filename.' });
  try {
    const result = await pool.query('INSERT INTO course_file(course_id,name,data,size,user_id) SELECT id,$3,$4,$5,$2 FROM course WHERE id=$1 AND (is_public=TRUE OR user_id=$2) RETURNING id,name,size,created_at,user_id', [req.params.id, req.user.id, name, req.body, req.body.length]);
    if (!result.rowCount) return res.status(404).json({ error: 'Course not found' });
    res.status(201).json(result.rows[0]);
  } catch { fail(res); }
};
exports.downloadFile = async (req, res) => {
  try {
    const result = await pool.query('SELECT f.* FROM course_file f JOIN course c ON c.id=f.course_id WHERE f.id=$1 AND c.id=$2 AND (c.is_public=TRUE OR c.user_id=$3)', [req.params.fileId, req.params.id, viewer(req)]);
    if (!result.rowCount) return res.status(404).json({ error: 'File not found' });
    const file = result.rows[0];
    res.set({ 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(file.name)}`, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.send(file.data);
  } catch { fail(res); }
};
exports.deleteFile = async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM course_file f USING course c WHERE f.course_id=c.id AND f.id=$1 AND c.id=$2 AND (c.user_id=$3 OR (c.is_public=TRUE AND f.user_id=$3)) RETURNING f.id', [req.params.fileId, req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'File not found or you cannot delete it.' });
    res.json({ message: 'File deleted' });
  } catch { fail(res); }
};
exports.addLink = async (req, res) => {
  const { title, url } = req.body;
  let parsed;
  try { parsed = new URL(url); } catch { /* Invalid URL */ }
  if (typeof title !== 'string' || !title.trim() || title.length > 200 || typeof url !== 'string' || url.length > 2000 || !parsed || !['https:','http:'].includes(parsed.protocol) || parsed.username || parsed.password)
    return res.status(400).json({ error: 'Enter a title and a valid http(s) link.' });
  try {
    const result = await pool.query('INSERT INTO course_link(course_id,user_id,title,url) SELECT id,$2,$3,$4 FROM course WHERE id=$1 AND (is_public=TRUE OR user_id=$2) RETURNING *', [req.params.id, req.user.id, title.trim(), parsed.href]);
    if (!result.rowCount) return res.status(404).json({ error: 'Course not found' });
    res.status(201).json(result.rows[0]);
  } catch { fail(res); }
};
exports.deleteLink = async (req, res) => {
  try {
    const result = await pool.query('DELETE FROM course_link l USING course c WHERE l.course_id=c.id AND l.id=$1 AND c.id=$2 AND (c.user_id=$3 OR (c.is_public=TRUE AND l.user_id=$3)) RETURNING l.id', [req.params.linkId, req.params.id, req.user.id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Link not found or you cannot delete it.' });
    res.json({ message: 'Link deleted' });
  } catch { fail(res); }
};
