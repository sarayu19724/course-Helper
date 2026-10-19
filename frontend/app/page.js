'use client';
import { useEffect, useState } from 'react';
import { Alert, Button, TextField, MenuItem } from '@mui/material';
import Link from 'next/link';
import MyCard from './card';
import DialogForm from './form';
import Viewcard from './viewcard';
import Nav from './navbar';
import { api, errorMessage } from './api';
import { savedSession, restoreSession, clearSession } from './session.mjs';
export default function Home() {
  const [courses, setCourses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [authStatus, setAuthStatus] = useState('checking');
  const [authError, setAuthError] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [department, setDepartment] = useState('All departments');
  const [tab, setTab] = useState('all');
  useEffect(() => {
    let active = true, generation = 0;
    async function sync() {
      const current = ++generation;
      const cached = savedSession(localStorage);
      setUser(cached?.user || null);
      setAuthStatus(cached ? 'authenticated' : localStorage.getItem('jwtToken') ? 'checking' : 'guest');
      setCourses([]); setSelected(null); setOpen(false); setError(''); setAuthError(''); setLoading(true);
      const sessionRequest = restoreSession(api, localStorage).then(result => {
        if (result && active && current === generation) {
          setUser(result.user); setAuthStatus(result.status); setAuthError(result.error);
        }
      });
      const coursesRequest = (async () => { try {
        const { data } = await api.get('/courses');
        if (!Array.isArray(data)) throw new Error('Invalid course response');
        if (active && current === generation) setCourses(data);
      } catch (error) { if (active && current === generation) setError(errorMessage(error)); }
      finally { if (active && current === generation) setLoading(false); } })();
      await Promise.all([sessionRequest, coursesRequest]);
    }
    sync(); window.addEventListener('auth-change', sync); window.addEventListener('storage', sync);
    return () => { active = false; window.removeEventListener('auth-change', sync); window.removeEventListener('storage', sync); };
  }, []);
  const filtered = courses.filter(course => (tab !== 'mine' || course.user_id === user?.id) && (department === 'All departments' || course.department === department) && `${course.coursename} ${course.coursecode} ${course.description}`.toLowerCase().includes(query.toLowerCase()));
  const departments = [...new Set(courses.map(course => course.department).filter(Boolean))].sort();
  function update(id, changed) { setCourses(previous => previous.map(item => item.id === id ? { ...item, ...changed } : item)); setSelected(previous => previous?.id === id ? { ...previous, ...changed } : previous); }
  const addButton = user ? <Button variant="contained" onClick={() => setOpen(true)}>+ Add a course</Button> : authStatus === 'checking' ? <Button disabled>Checking login…</Button> : authStatus === 'unavailable' ? <Button variant="outlined" onClick={() => window.dispatchEvent(new Event('auth-change'))}>Retry connection</Button> : <Button variant="contained" component={Link} href="/login">Log in to add a course</Button>;
  return <><Nav user={user} authStatus={authStatus} onLogout={() => { clearSession(localStorage); setTab('all'); window.dispatchEvent(new Event('auth-change')); }} /><main className="library-shell">
    <section className="page-heading"><div><h1>Courses</h1><p>{user ? 'Browse courses or add your files and links.' : 'Browse course files and links.'}</p></div>{addButton}</section>
    {authError && <Alert severity="warning" sx={{ mb: 2 }}>{authError}<Button onClick={() => window.dispatchEvent(new Event('auth-change'))}>Retry</Button></Alert>}
    <div className="library-toolbar"><div><h2>All resources</h2><p>{courses.filter(c => c.is_public).length} shared courses</p></div><div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}><TextField label="Search name or course code" size="small" value={query} onChange={event => setQuery(event.target.value)} /><TextField select label="Department" size="small" value={department} onChange={event => setDepartment(event.target.value)} sx={{ minWidth: 180 }}><MenuItem value="All departments">All departments</MenuItem>{departments.map(item => <MenuItem key={item} value={item}>{item}</MenuItem>)}</TextField></div></div>
    <div className="library-tabs"><button className={tab === 'all' ? 'active' : ''} onClick={() => setTab('all')}>All courses</button>{user && <button className={tab === 'mine' ? 'active' : ''} onClick={() => setTab('mine')}>Created by me</button>}</div>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}<Button onClick={() => window.dispatchEvent(new Event('auth-change'))}>Retry</Button></Alert>}
    {loading ? <div className="empty-library" role="status">Opening the library…</div> : filtered.length ? <div className="course-grid">{filtered.map(course => <MyCard key={course.id} course={course} onClick={() => setSelected(course)} />)}</div> : !error && <div className="empty-library"><div className="empty-icon" aria-hidden="true">▤</div><h3>{query || department !== 'All departments' ? 'No matching courses yet' : 'No courses yet'}</h3><p>{query || department !== 'All departments' ? 'Try a different course name, code, or department.' : 'Add a course, then upload files or share a Drive link.'}</p>{addButton}</div>}

    {user && <DialogForm open={open} onClose={() => setOpen(false)} onSuccess={course => { setCourses(previous => [course, ...previous]); setSelected(course); }} />}
    {selected && <Viewcard key={selected.id} open course={selected} user={user} onClose={() => setSelected(null)} onUpdate={update} onDelete={id => { setCourses(previous => previous.filter(item => item.id !== id)); setSelected(null); }} />}
  </main></>;
}
