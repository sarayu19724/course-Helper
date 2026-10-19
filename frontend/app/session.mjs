// Cache only the profile returned by the server; protected API routes still verify the token.
export function savedSession(storage) {
  const token = storage.getItem('jwtToken');
  if (!token) return null;
  try {
    const saved = JSON.parse(storage.getItem('courseHelperSession'));
    return saved?.token === token && validUser(saved.user) ? saved : null;
  } catch { return null; }
}
function validUser(user) { return user && Number.isInteger(user.id) && user.id > 0 && typeof user.username === 'string'; }
export function saveSession(storage, token, user) {
  if (typeof token !== 'string' || !token || !validUser(user)) throw new Error('The server did not return a valid login session. Restart the backend and try again.');
  storage.setItem('jwtToken', token);
  storage.setItem('courseHelperSession', JSON.stringify({ token, user }));
}
export function clearSession(storage) {
  storage.removeItem('jwtToken');
  storage.removeItem('courseHelperSession');
}
export async function restoreSession(api, storage) {
  const token = storage.getItem('jwtToken');
  if (!token) return { user: null, status: 'guest', error: '' };
  const cached = savedSession(storage);
  try {
    const { data } = await api.get('/auth/me');
    if (storage.getItem('jwtToken') !== token) return null;
    saveSession(storage, token, data);
    return { user: data, status: 'authenticated', error: '' };
  } catch (error) {
    if (storage.getItem('jwtToken') !== token) return null;
    if (error.response?.status === 401) {
      clearSession(storage);
      return { user: null, status: 'guest', error: 'Your session expired. Please log in again.' };
    }
    return {
      user: cached?.user || null,
      status: cached ? 'authenticated' : 'unavailable',
      error: error.response?.status === 404
        ? 'The running backend is out of date. Restart it from the backend folder with node api/index.js, then retry.'
        : 'Unable to verify your session. Your login has been kept. Check the backend connection and retry.',
    };
  }
}
