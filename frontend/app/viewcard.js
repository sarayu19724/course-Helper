'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Alert, Button, Dialog, DialogContent, DialogTitle, Stack, Typography, TextField, Divider } from '@mui/material';
import { CourseFields, emptyCourse } from './form';
import { api, errorMessage } from './api';
export default function Viewcard({ open, course, user, onUpdate, onDelete, onClose }) {
  const [values, setValues] = useState({ ...emptyCourse, ...course });
  const [files, setFiles] = useState([]);
  const [links, setLinks] = useState([]);
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [loading, setLoading] = useState(true);
  const [linkValues, setLinkValues] = useState({ title: '', url: '' });
  const owner = user?.id === course.user_id;
  useEffect(() => {
    let active = true;
    api.get(`/courses/${course.id}/files`).then(({ data }) => { if (active) { setFiles(data.files); setLinks(data.links); } }).catch(error => { if (active) setError(errorMessage(error)); }).finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [course.id]);
  async function run(action) {
    setBusy(true); setError(''); setNotice('');
    try { await action(); } catch (error) {
      if (error.response?.data instanceof Blob) { try { const data = JSON.parse(await error.response.data.text()); setError(data.error); } catch { setError('The file could not be downloaded. Please try again.'); } }
      else setError(errorMessage(error));
    } finally { setBusy(false); }
  }
  function upload(event) {
    const selected = Array.from(event.target.files || []); event.target.value = '';
    if (!selected.length) return;
    if (selected.some(file => file.size === 0 || file.size > 3 * 1024 * 1024)) { setError('Choose nonempty files up to 3 MB each. For larger files, add a Drive link below.'); return; }
    run(async () => {
      let count = files.length;
      for (let index = 0; index < selected.length; index++) {
        const file = selected[index]; setNotice(`Uploading ${index + 1} of ${selected.length}: ${file.name}`);
        const { data } = await api.post(`/courses/${course.id}/files`, file, { headers: { 'Content-Type': 'application/octet-stream', 'X-File-Name': encodeURIComponent(file.name) } });
        setFiles(previous => [data, ...previous]); count++; onUpdate(course.id, { file_count: count });
      }
      setNotice(`${selected.length} file(s) saved. You can add more anytime.`);
    });
  }
  function download(file) { run(async () => {
    const { data } = await api.get(`/courses/${course.id}/files/${file.id}`, { responseType: 'blob' });
    const url = URL.createObjectURL(data); const link = document.createElement('a'); link.href = url; link.download = file.name; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }); }
  function addLink(event) { event.preventDefault(); run(async () => {
    const { data } = await api.post(`/courses/${course.id}/links`, linkValues); setLinks(previous => [data, ...previous]); setLinkValues({ title: '', url: '' }); onUpdate(course.id, { link_count: links.length + 1 }); setNotice('Link added to the course.');
  }); }
  return <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="md"><DialogTitle><span className="course-code">{course.coursecode}</span><Typography component="h2" variant="h5" sx={{ mt: 2, fontWeight: 700 }}>{course.coursename}</Typography></DialogTitle><DialogContent>
    <Typography color="text.secondary" variant="body2" sx={{ mb: 2 }}>{[course.department, course.semester, course.is_public ? 'Shared library' : 'Private course'].filter(Boolean).join(' · ')}</Typography>
    {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}{notice && <Alert severity="success" sx={{ mb: 2 }} role="status">{notice}</Alert>}
    {editing && owner ? <form onSubmit={event => { event.preventDefault(); run(async () => { const { data } = await api.put(`/courses/${course.id}`, values); onUpdate(course.id, data.course); setEditing(false); setNotice('Course updated.'); }); }}><CourseFields values={values} setValues={setValues} disabled={busy} /><Stack direction="row" spacing={1} sx={{ my: 2 }}><Button type="submit" variant="contained" disabled={busy}>Save changes</Button><Button disabled={busy} onClick={() => setEditing(false)}>Cancel editing</Button></Stack></form> : <><Typography sx={{ whiteSpace: 'pre-wrap', mb: 2 }}>{course.description}</Typography>{owner && <Button size="small" onClick={() => setEditing(true)} disabled={busy}>Edit course details</Button>}</>}
    <Divider sx={{ my: 2 }} /><Typography variant="h6">Course resources</Typography><Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Notes, past papers, assignments, and helpful links — all in one place.</Typography>
    {loading ? <Typography>Loading resources…</Typography> : <>{!files.length && !links.length && <div className="empty-library" style={{ padding: 25 }}><strong>No resources yet.</strong><p style={{ marginBottom: 0 }}>Upload files or add a link below.</p></div>}
    {files.map(file => <div className="resource-row" key={`file-${file.id}`}><span className="course-symbol" aria-hidden="true">▤</span><div className="resource-info"><div className="resource-name">{file.name}</div><div className="resource-meta">File · {Math.max(1, Math.ceil(file.size / 1024))} KB</div></div><Button disabled={busy} onClick={() => download(file)}>Download ↓</Button>{user && (owner || file.user_id === user.id) && <Button color="error" disabled={busy} onClick={() => { if (window.confirm(`Delete ${file.name}?`)) run(async () => { await api.delete(`/courses/${course.id}/files/${file.id}`); setFiles(previous => previous.filter(item => item.id !== file.id)); onUpdate(course.id, { file_count: files.length - 1 }); }); }}>Delete</Button>}</div>)}
    {links.map(link => <div className="resource-row" key={`link-${link.id}`}><span className="course-symbol" aria-hidden="true">↗</span><div className="resource-info"><div className="resource-name">{link.title}</div><div className="resource-meta">{link.url}</div></div><Button component="a" href={link.url} target="_blank" rel="noopener noreferrer">Open ↗</Button>{user && (owner || link.user_id === user.id) && <Button color="error" disabled={busy} onClick={() => { if (window.confirm(`Remove ${link.title}?`)) run(async () => { await api.delete(`/courses/${course.id}/links/${link.id}`); setLinks(previous => previous.filter(item => item.id !== link.id)); onUpdate(course.id, { link_count: links.length - 1 }); }); }}>Delete</Button>}</div>)}</>}
    {user ? <><div className="form-section-label">CONTRIBUTE TO THIS COURSE</div><div className="upload-area"><Typography fontWeight={700}>Upload files</Typography><Typography variant="body2" color="text.secondary" sx={{ my: 1 }}>Select multiple files at once. Up to 3 MB each; use a Drive link for larger files or folders.</Typography><Button component="label" variant="outlined" disabled={busy || loading}>+ Choose files<input hidden type="file" multiple onChange={upload} disabled={busy || loading} /></Button></div><form onSubmit={addLink}><Typography fontWeight={700}>Or share a link</Typography><Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><TextField label="Resource title" placeholder="Week 1 notes / Drive folder" value={linkValues.title} onChange={event => setLinkValues({ ...linkValues, title: event.target.value })} required disabled={busy} fullWidth margin="normal" slotProps={{ htmlInput: { maxLength: 200 } }} /><TextField label="Drive or website link" type="url" placeholder="https://drive.google.com/…" value={linkValues.url} onChange={event => setLinkValues({ ...linkValues, url: event.target.value })} required disabled={busy} fullWidth margin="normal" slotProps={{ htmlInput: { maxLength: 2000 } }} /></Stack><Typography variant="caption" color="text.secondary">For Drive links, set sharing so your intended readers can open the file. Adding a link here does not change its permissions.</Typography><div><Button type="submit" variant="contained" disabled={busy || loading} sx={{ mt: 2 }}>Add link</Button></div></form></> : <Alert severity="info" sx={{ mt: 3 }}><Link href="/login">Log in</Link> to upload your files or share a link. Everyone can browse.</Alert>}
    <Divider sx={{ my: 3 }} /><Stack direction="row" justifyContent="space-between"><Button onClick={onClose} disabled={busy}>Done</Button>{owner && <Button color="error" disabled={busy} onClick={() => { if (window.confirm('Delete this course and all its contributed files and links?')) run(async () => { await api.delete(`/courses/${course.id}`); onDelete(course.id); }); }}>Delete course</Button>}</Stack>
  </DialogContent></Dialog>;
}
