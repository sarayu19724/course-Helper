'use client';
import { useEffect, useState } from 'react';
import { Alert, Box, Button, Grid, Typography } from '@mui/material';
import Link from 'next/link';
import MyCard from './card';
import DialogForm from './form';
import Viewcard from './viewcard';
import Nav from './navbar';
import { api, errorMessage } from './api';
export default function Home() {
  const [courses, setCourses] = useState([]);
  const [selected, setSelected] = useState(null);
  const [open, setOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    function sync() {
      const token = localStorage.getItem('jwtToken');
      setLoggedIn(Boolean(token)); setCourses([]); setSelected(null); setOpen(false); setError('');
      if (!token) { setLoading(false); return; }
      setLoading(true);
      api.get('/courses').then(({ data }) => { if (active && localStorage.getItem('jwtToken') === token) setCourses(data); }).catch(error => { if (active) setError(errorMessage(error)); }).finally(() => { if (active) setLoading(false); });
    }
    sync(); window.addEventListener('auth-change', sync); window.addEventListener('storage', sync);
    return () => { active = false; window.removeEventListener('auth-change', sync); window.removeEventListener('storage', sync); };
  }, []);
  return <><Nav loggedIn={loggedIn} /><Box component="main" sx={{ maxWidth: 1100, mx: 'auto', p: { xs: 2, md: 4 } }}>
    <Typography variant="h4" sx={{ mb: 1 }}>Your course library</Typography><Typography color="text.secondary" sx={{ mb: 3 }}>Keep your courses and study files together, ready whenever you log in.</Typography>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}<Button onClick={() => window.location.reload()}>Retry</Button></Alert>}
    {loading ? <Typography>Loading your courses…</Typography> : !loggedIn ? <Box><Typography sx={{ mb: 2 }}>Log in or create an account to save your own courses and files.</Typography><Button component={Link} href="/login" variant="contained">Log in</Button> <Button component={Link} href="/signup">Create account</Button></Box> : <>
      <Button variant="contained" onClick={() => setOpen(true)} sx={{ mb: 3 }}>Add course</Button>
      {!courses.length && !error && <Typography>No courses yet. Add a course, then open it to upload your files.</Typography>}
      <Grid container spacing={3}>{courses.map(course => <Grid size={{ xs: 12, sm: 6, md: 4 }} key={course.id}><MyCard course={course} onClick={() => setSelected(course)} /></Grid>)}</Grid>
      <DialogForm open={open} onClose={() => setOpen(false)} onSuccess={course => setCourses(previous => [course, ...previous])} />
      {selected && <Viewcard key={selected.id} open course={selected} onClose={() => setSelected(null)} onUpdate={(id, updated) => { setCourses(previous => previous.map(item => item.id === id ? updated : item)); setSelected(updated); }} onDelete={id => { setCourses(previous => previous.filter(item => item.id !== id)); setSelected(null); }} />}
    </>}
  </Box></>;
}
