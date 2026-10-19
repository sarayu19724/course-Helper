const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
process.env.JWT_SECRET = 'test-only-secret';
const pool = require('../api/db/db');
let courses = [], files = [], links = [], users = [], sequence = 0;
const visible = (c, id) => c.is_public || c.user_id === id;
pool.query = async (sql, args) => {
  let rows = [];
  if (sql.startsWith('INSERT INTO course(')) {
    const [coursename, coursecode, credits, description, image, department, semester, is_public, user_id] = args;
    rows = [{ id: ++sequence, coursename, coursecode, credits, description, image, department, semester, is_public, user_id }]; courses.push(...rows);
  } else if (sql.startsWith('SELECT c.*')) rows = courses.filter(c => visible(c, args[0]));
  else if (sql.startsWith('UPDATE course SET')) {
    const c = courses.find(c => c.id == args[8] && c.user_id === args[9]);
    if (c) { [c.coursename,c.coursecode,c.credits,c.description,c.image,c.department,c.semester,c.is_public] = args; rows = [c]; }
  } else if (sql.startsWith('DELETE FROM course WHERE')) {
    rows = courses.filter(c => c.id == args[0] && c.user_id === args[1]); courses = courses.filter(c => !rows.includes(c));
  } else if (sql.startsWith('SELECT id FROM course')) rows = courses.filter(c => c.id == args[0] && visible(c, args[1]));
  else if (sql.startsWith('INSERT INTO course_file')) {
    if (courses.some(c => c.id == args[0] && visible(c, args[1]))) { const file = { id: ++sequence, course_id: Number(args[0]), user_id: args[1], name: args[2], data: args[3], size: args[4] }; files.push(file); rows = [{ id: file.id, user_id: file.user_id, name: file.name, size: file.size }]; }
  } else if (sql.startsWith('SELECT id,name,size')) rows = files.filter(f => f.course_id == args[0]).map(({ data, ...file }) => file);
  else if (sql.startsWith('SELECT f.*')) rows = files.filter(f => f.id == args[0] && f.course_id == args[1] && courses.some(c => c.id === f.course_id && visible(c, args[2])));
  else if (sql.startsWith('DELETE FROM course_file')) {
    rows = files.filter(f => f.id == args[0] && f.course_id == args[1] && courses.some(c => c.id === f.course_id && (c.user_id === args[2] || (c.is_public && f.user_id === args[2])))); files = files.filter(f => !rows.includes(f));
  } else if (sql.startsWith('INSERT INTO course_link')) {
    if (courses.some(c => c.id == args[0] && visible(c, args[1]))) { rows = [{ id: ++sequence, course_id: Number(args[0]), user_id: args[1], title: args[2], url: args[3] }]; links.push(...rows); }
  } else if (sql.startsWith('SELECT id,title,url')) rows = links.filter(l => l.course_id == args[0]);
  else if (sql.startsWith('DELETE FROM course_link')) {
    rows = links.filter(l => l.id == args[0] && l.course_id == args[1] && courses.some(c => c.id === l.course_id && (c.user_id === args[2] || (c.is_public && l.user_id === args[2])))); links = links.filter(l => !rows.includes(l));
  } else if (sql.startsWith('INSERT INTO auth')) {
    const [username, password, email] = args;
    if (users.some(u => u.username === username || u.email === email)) throw Object.assign(new Error('Duplicate'), { code: '23505' });
    rows = [{ id: ++sequence, username, password, email }]; users.push(...rows);
  } else if (sql.includes('FROM auth WHERE')) {
    if (sql.includes('lower(email)')) rows = users.filter(u => u.email === args[0]);
    else if (sql.includes('username=')) rows = users.filter(u => u.username === args[0]);
    else rows = users.filter(u => u.id === args[0]).map(({ id, username, email }) => ({ id, username, email }));
  } else throw new Error('Unexpected test query: ' + sql);
  return { rows, rowCount: rows.length };
};
let server, base;
before(async () => { server = require('../api/index').listen(0); await new Promise(resolve => server.once('listening', resolve)); base = `http://localhost:${server.address().port}`; });
after(async () => { await new Promise(resolve => server.close(resolve)); await pool.end(); });
function request(path, user, method = 'GET', body, headers = {}) {
  if (user) headers.Authorization = `Bearer ${jwt.sign({ id: user, username: 'tester' }, process.env.JWT_SECRET)}`;
  if (body && !Buffer.isBuffer(body)) { headers['Content-Type'] = 'application/json'; body = JSON.stringify(body); }
  return fetch(base + path, { method, body, headers });
}
test('public browsing, shared contributions, downloads, and ownership', async () => {
  assert.equal((await request('/courses')).status, 200);
  assert.equal((await request('/courses', null, 'POST', {})).status, 401);
  assert.equal((await request('/courses', 1, 'POST', { coursename: 'Missing code' })).status, 400);
  const response = await request('/courses', 1, 'POST', { coursename: 'Math', coursecode: 'M101', credits: 0 });
  assert.equal(response.status, 201); const { course } = await response.json(); const path = `/courses/${course.id}`;
  assert.equal((await (await request('/courses')).json()).length, 1);
  const edited = { ...course, coursename: 'Calculus', credits: 4 };
  assert.equal((await request(path, 2, 'PUT', edited)).status, 404);
  assert.equal((await request(path, 1, 'PUT', edited)).status, 200);
  const bytes = Buffer.from('Saved lecture notes'); const headers = { 'Content-Type': 'application/octet-stream', 'X-File-Name': 'notes.txt' };
  assert.equal((await request(path + '/files', null, 'POST', bytes, { ...headers })).status, 401);
  const upload = await request(path + '/files', 2, 'POST', bytes, { ...headers }); assert.equal(upload.status, 201); const file = await upload.json();
  const download = await request(path + '/files/' + file.id); assert.equal(download.status, 200); assert.deepEqual(Buffer.from(await download.arrayBuffer()), bytes);
  assert.equal((await request(path + '/files', 1, 'POST', Buffer.alloc(3 * 1024 * 1024 + 1), { ...headers })).status, 413);
  assert.equal((await request(path + '/files/' + file.id, 3, 'DELETE')).status, 404);
  assert.equal((await request(path + '/links', 2, 'POST', { title: 'Unsafe', url: 'javascript:alert(1)' })).status, 400);
  const linkResponse = await request(path + '/links', 2, 'POST', { title: 'Drive notes', url: 'https://drive.google.com/file/d/example/view' }); assert.equal(linkResponse.status, 201); const link = await linkResponse.json();
  const resources = await (await request(path + '/files')).json(); assert.equal(resources.files.length, 1); assert.equal(resources.links.length, 1); assert.equal(resources.files[0].data, undefined);
  assert.equal((await request(path + '/links/' + link.id, 3, 'DELETE')).status, 404);
  assert.equal((await request(path + '/links/' + link.id, 2, 'DELETE')).status, 200);
  assert.equal((await request(path + '/files/' + file.id, 1, 'DELETE')).status, 200);
  assert.equal((await request(path, 2, 'DELETE')).status, 404);
  assert.equal((await request(path, 1, 'DELETE')).status, 200);
});
test('private courses remain private until explicitly shared', async () => {
  const { course } = await (await request('/courses', 1, 'POST', { coursename: 'Private', coursecode: 'P1', is_public: false })).json(); const path = `/courses/${course.id}`;
  assert.equal((await (await request('/courses')).json()).length, 0);
  assert.equal((await (await request('/courses', 2)).json()).length, 0);
  assert.equal((await (await request('/courses', 1)).json()).length, 1);
  assert.equal((await request(path + '/files')).status, 404);
  assert.equal((await request(path + '/links', 2, 'POST', { title: 'No', url: 'https://example.com' })).status, 404);
  const upload = await request(path + '/files', 1, 'POST', Buffer.from('private'), { 'Content-Type': 'application/octet-stream', 'X-File-Name': 'private.txt' });
  assert.equal(upload.status, 201); const file = await upload.json();
  assert.equal((await request(path + '/files/' + file.id)).status, 404);
  assert.equal((await request(path + '/files/' + file.id, 2)).status, 404);
  assert.equal((await request(path + '/files/' + file.id, 1)).status, 200);
  assert.equal((await request(path, 1, 'PUT', { ...course, is_public: true })).status, 200);
  assert.equal((await request(path + '/files/' + file.id)).status, 200);
});
test('Gmail/IITK signup, duplicate accounts, email and username login', async () => {
  const account = { username: 'student', email: 'student@iitk.ac.in', password: 'test-password-only' };
  assert.equal((await request('/auth/register', null, 'POST', { ...account, email: 'bad@example.com' })).status, 400);
  assert.equal((await request('/auth/register', null, 'POST', account)).status, 201);
  assert.equal((await request('/auth/register', null, 'POST', account)).status, 409);
  assert.notEqual(users[0].password, account.password);
  for (const username of ['student','STUDENT@IITK.AC.IN']) {
    const response = await request('/auth/login', null, 'POST', { username, password: account.password }); assert.equal(response.status, 200); assert.ok((await response.json()).token);
  }
  assert.equal((await request('/auth/login', null, 'POST', { username: 'student', password: 'wrong' })).status, 401);
  assert.equal((await request('/courses', null, 'POST', {}, { Authorization: 'Bearer invalid' })).status, 401);
});
