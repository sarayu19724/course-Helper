import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saveSession, savedSession, restoreSession } from '../app/session.mjs';
function storage() { const data = new Map(); return { getItem: key => data.get(key) ?? null, setItem: (key, value) => data.set(key, value), removeItem: key => data.delete(key) }; }
const user = { id: 1, username: 'student', email: 'student@iitk.ac.in' };
test('successful login persists the server profile for navigation and refresh', async () => {
  const store = storage(); saveSession(store, 'token', user);
  assert.deepEqual(savedSession(store).user, user);
  assert.deepEqual(await restoreSession({ get: async () => ({ data: user }) }, store), { user, status: 'authenticated', error: '' });
});
test('profile/network failures preserve the saved login rather than showing a guest', async () => {
  for (const status of [404, 503]) {
    const store = storage(); saveSession(store, 'token', user);
    const result = await restoreSession({ get: async () => { throw { response: { status } }; } }, store);
    assert.deepEqual(result.user, user); assert.equal(result.status, 'authenticated'); assert.ok(result.error); assert.equal(store.getItem('jwtToken'), 'token');
  }
});
test('old backend without /auth/me reports unavailable, not logged out', async () => {
  const store = storage(); store.setItem('jwtToken', 'legacy-token');
  const result = await restoreSession({ get: async () => { throw { response: { status: 404 } }; } }, store);
  assert.equal(result.status, 'unavailable'); assert.match(result.error, /Restart/); assert.equal(store.getItem('jwtToken'), 'legacy-token');
});
test('expired sessions are cleared, but stale requests cannot clear a new login', async () => {
  const store = storage(); saveSession(store, 'old-token', user);
  const result = await restoreSession({ get: async () => { throw { response: { status: 401 } }; } }, store);
  assert.equal(result.status, 'guest'); assert.equal(savedSession(store), null); assert.equal(store.getItem('jwtToken'), null);
  saveSession(store, 'old-token', user);
  const stale = await restoreSession({ get: async () => { saveSession(store, 'new-token', user); throw { response: { status: 401 } }; } }, store);
  assert.equal(stale, null); assert.equal(store.getItem('jwtToken'), 'new-token');
});
test('invalid login responses are rejected before redirecting', () => {
  const store = storage(); assert.throws(() => saveSession(store, 'token', undefined), /Restart/); assert.equal(store.getItem('jwtToken'), null);
});
