'use client';
import { useEffect, useState } from 'react';
import { Alert, Box, Button, Dialog, DialogContent, DialogTitle, Stack, Typography } from '@mui/material';
import { CourseFields } from './form';
import { api, errorMessage } from './api';
export default function Viewcard({ open, course, onUpdate, onDelete, onClose }) {
  const [values, setValues] = useState({ coursename: course.coursename, coursecode: course.coursecode, credits: course.credits, description: course.description || '', image: course.image || '' });
  const [files, setFiles] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let active = true;
    api.get(`/courses/${course.id}/files`).then(({ data }) => { if (active) setFiles(data); }).catch(error => { if (active) setError(errorMessage(error)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [course.id]);
  async function run(action) {
    setBusy(true); setError(''); setNotice('');
    try { await action(); } catch (error) { setError(errorMessage(error)); } finally { setBusy(false); }
  }
  function save(event) {
    event.preventDefault();
    run(async () => { const { data } = await api.put(`/courses/${course.id}`, values); onUpdate(course.id, data.course); setNotice('Course saved.'); });
  }
  function upload(event) {
    const selected = Array.from(event.target.files || []); event.target.value = '';
    if (selected.some(file => file.size === 0 || file.size > 3 * 1024 * 1024)) { setError('Choose nonempty files up to 3 MB each.'); return; }
    run(async () => {
      for (const file of selected) {
        const { data } = await api.post(`/courses/${course.id}/files`, file, { headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) } });
        setFiles(previous => [data, ...previous]);
      }
      setNotice('Files saved. They will be available when you log in again.');
    });
  }
  function download(file) {
    run(async () => {
      const { data } = await api.get(`/courses/${course.id}/files/${file.id}`, { responseType: 'blob' });
      const url = URL.createObjectURL(data); const link = document.createElement('a'); link.href = url; link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    });
  }
  return <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="sm"><DialogTitle>{course.coursename}</DialogTitle><DialogContent>
    {error && <Alert severity="error">{error}</Alert>}{notice && <Alert severity="success">{notice}</Alert>}
    <form onSubmit={save}><CourseFields values={values} setValues={setValues} disabled={busy} /><Button type="submit" variant="contained" disabled={busy}>Save changes</Button></form>
    <Box sx={{ my: 3 }}><Typography variant="h6">Course files</Typography><Typography variant="body2" sx={{ mb: 2 }}>Notes, assignments, slides, and other materials. Up to 3 MB per file.</Typography>
    <Button component="label" variant="outlined" disabled={busy || loading}>Upload files<input hidden type="file" multiple onChange={upload} disabled={busy || loading} /></Button>
    {loading ? <Typography>Loading files…</Typography> : files.length === 0 && <Typography sx={{ mt: 2 }}>No files yet. Upload your first course material.</Typography>}
    {files.map(file => <Stack key={file.id} direction="row" alignItems="center" spacing={1} sx={{ mt: 2 }}><Typography sx={{ flex: 1, overflowWrap: 'anywhere' }}>{file.name} ({Math.ceil(file.size / 1024)} KB)</Typography><Button disabled={busy} onClick={() => download(file)}>Download</Button><Button color="error" disabled={busy} onClick={() => { if (window.confirm(`Delete ${file.name}?`)) run(async () => { await api.delete(`/courses/${course.id}/files/${file.id}`); setFiles(previous => previous.filter(item => item.id !== file.id)); }); }}>Delete</Button></Stack>)}
    </Box><Stack direction="row" justifyContent="space-between"><Button onClick={onClose} disabled={busy}>Close</Button><Button color="error" disabled={busy} onClick={() => { if (window.confirm('Delete this course and all its files?')) run(async () => { await api.delete(`/courses/${course.id}`); onDelete(course.id); }); }}>Delete course</Button></Stack>
  </DialogContent></Dialog>;
}
