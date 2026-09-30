const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
process.env.JWT_SECRET = 'test-only-secret';
const pool = require('../api/db/db');
let courses = [], files = [], sequence = 0;
pool.query = async (sql, args) => {
  let rows = [];
  if (sql.startsWith('INSERT INTO course(')) {
    const [coursename, coursecode, credits, description, image, user_id] = args;
    rows = [{ id: ++sequence, coursename, coursecode, credits, description, image, user_id }]; courses.push(...rows);
  } else if (sql.startsWith('SELECT * FROM course WHERE')) rows = courses.filter(c => c.user_id === args[0]);
  else if (sql.startsWith('UPDATE course SET')) {
    const c = courses.find(c => c.id == args[5] && c.user_id === args[6]);
    if (c) { [c.coursename,c.coursecode,c.credits,c.description,c.image] = args; rows = [c]; }
  } else if (sql.startsWith('DELETE FROM course WHERE')) {
    rows = courses.filter(c => c.id == args[0] && c.user_id === args[1]); courses = courses.filter(c => !rows.includes(c));
  } else if (sql.startsWith('SELECT id FROM course')) rows = courses.filter(c => c.id == args[0] && c.user_id === args[1]);
  else if (sql.startsWith('INSERT INTO course_file')) {
    if (courses.some(c => c.id == args[0] && c.user_id === args[1])) { const file = { id: ++sequence, course_id: Number(args[0]), name: args[2], data: args[3], size: args[4] }; files.push(file); rows = [{ id: file.id, name: file.name, size: file.size }]; }
  } else if (sql.startsWith('SELECT id, name, size')) rows = files.filter(f => f.course_id == args[0]).map(({ data, ...file }) => file);
  else if (sql.startsWith('SELECT f.*') || sql.startsWith('DELETE FROM course_file')) {
    rows = files.filter(f => f.id == args[0] && f.course_id == args[1] && courses.some(c => c.id === f.course_id && c.user_id === args[2]));
    if (sql.startsWith('DELETE')) files = files.filter(f => !rows.includes(f));
  } else if (sql.startsWith('SELECT * FROM auth')) rows = [];
  else throw new Error('Unexpected test query: ' + sql);
  return { rows, rowCount: rows.length };
};
let server, base;
before(async () => { server = require('../api/index').listen(0); await new Promise(resolve => server.once('listening', resolve)); base = `http://localhost:${server.address().port}`; });
after(async () => { await new Promise(resolve => server.close(resolve)); await pool.end(); });
function request(path, user, method = 'GET', body, headers = {}) {
  if (user) headers.Authorization = `Bearer ${jwt.sign({ id: user }, process.env.JWT_SECRET)}`;
  if (body && !Buffer.isBuffer(body)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
  return fetch(base + path, { method, body, headers });
}
test('course persistence contract, file bytes, and owner isolation', async () => {
  assert.equal((await request('/courses')).status, 401);
  assert.equal((await request('/courses', 1, 'POST', { coursename: 'Missing code' })).status, 400);
  const response = await request('/courses', 1, 'POST', { coursename: 'Math', coursecode: 'M101', credits: 0 });
  assert.equal(response.status, 201);
  const { course } = await response.json(); const path = `/courses/${course.id}`;
  assert.equal((await (await request('/courses', 1)).json()).length, 1);
  assert.equal((await (await request('/courses', 2)).json()).length, 0);
  const edited = { ...course, coursename: 'Calculus', credits: 4 };
  assert.equal((await request(path, 2, 'PUT', edited)).status, 404);
  assert.equal((await request(path, 1, 'PUT', edited)).status, 200);
  assert.equal((await (await request('/courses', 1)).json())[0].coursename, 'Calculus');
  const bytes = Buffer.from('Saved lecture notes');
  const headers = { 'Content-Type': 'application/octet-stream', 'X-File-Name': 'notes.txt' };
  assert.equal((await request(path + '/files', 2, 'POST', bytes, { ...headers })).status, 404);
  const upload = await request(path + '/files', 1, 'POST', bytes, { ...headers });
  assert.equal(upload.status, 201); const file = await upload.json();
  assert.equal((await request(path + '/files', 2)).status, 404);
  assert.equal((await request(path + '/files/' + file.id, 2)).status, 404);
  const download = await request(path + '/files/' + file.id, 1);
  assert.equal(download.headers.get('content-type'), 'application/octet-stream');
  assert.deepEqual(Buffer.from(await download.arrayBuffer()), bytes);
  assert.equal((await request(path + '/files', 1, 'POST', Buffer.alloc(3 * 1024 * 1024 + 1), { ...headers })).status, 413);
  assert.equal((await request(path + '/files/' + file.id, 2, 'DELETE')).status, 404);
  assert.equal((await request(path + '/files/' + file.id, 1, 'DELETE')).status, 200);
  assert.equal((await request(path, 2, 'DELETE')).status, 404);
  assert.equal((await request(path, 1, 'DELETE')).status, 200);
});
test('invalid sessions and login failures are not reported as successes', async () => {
  assert.equal((await request('/courses', null, 'GET', undefined, { Authorization: 'Bearer invalid' })).status, 401);
  assert.equal((await request('/auth/login', null, 'POST', { username: 'missing', password: 'password' })).status, 401);
  assert.equal((await request('/auth/register', null, 'POST', { username: 'ab', password: 'x' })).status, 400);
});
