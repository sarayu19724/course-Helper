'use client';
import { useState } from 'react';
import { Alert, Button, Dialog, DialogContent, DialogTitle, TextField, Stack, FormControlLabel, Switch, Typography } from '@mui/material';
import { api, errorMessage } from './api';
export const emptyCourse = { coursename: '', coursecode: '', credits: '', description: '', image: '', department: '', semester: '', is_public: true };
export function CourseFields({ values, setValues, disabled }) {
  const change = event => setValues({ ...values, [event.target.name]: event.target.value });
  return <><div className="form-section-label">COURSE DETAILS</div><TextField name="coursename" label="Course name" placeholder="Introduction to Programming" value={values.coursename} onChange={change} disabled={disabled} required fullWidth margin="normal" slotProps={{ htmlInput: { maxLength: 200 } }} /><Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><TextField name="coursecode" label="Course code" placeholder="ESC101" value={values.coursecode} onChange={change} disabled={disabled} required fullWidth margin="normal" slotProps={{ htmlInput: { maxLength: 100 } }} /><TextField name="credits" label="Credits (optional)" type="number" value={values.credits} onChange={change} disabled={disabled} fullWidth margin="normal" slotProps={{ htmlInput: { min: 0, max: 1000, step: 'any' } }} /></Stack>
  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}><TextField name="department" label="Department (optional)" placeholder="Computer Science" value={values.department} onChange={change} disabled={disabled} fullWidth margin="normal" slotProps={{ htmlInput: { maxLength: 100 } }} /><TextField name="semester" label="Semester / year (optional)" placeholder="2026 · Semester 1" value={values.semester} onChange={change} disabled={disabled} fullWidth margin="normal" slotProps={{ htmlInput: { maxLength: 100 } }} /></Stack>
  <TextField name="description" label="About this course (optional)" placeholder="What is this course about? What resources would help?" value={values.description} onChange={change} disabled={disabled} multiline rows={3} fullWidth margin="normal" slotProps={{ htmlInput: { maxLength: 10000 } }} />
  <FormControlLabel control={<Switch checked={values.is_public} onChange={event => setValues({ ...values, is_public: event.target.checked })} disabled={disabled} />} label="Share with everyone" /><Typography variant="body2" color="text.secondary">{values.is_public ? 'Anyone can read and download materials. Logged-in students can contribute.' : 'Only you can see and contribute to this course.'}</Typography></>;
}
export default function DialogForm({ open, onClose, onSuccess }) {
  const [values, setValues] = useState(emptyCourse);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try { const { data } = await api.post('/courses', values); onSuccess(data.course); setValues(emptyCourse); onClose(); }
    catch (error) { setError(errorMessage(error)); } finally { setBusy(false); }
  }
  return <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="sm"><DialogTitle>Add course</DialogTitle><DialogContent><Typography color="text.secondary" variant="body2">Create the course first. Next, add as many files and links as you need.</Typography><form onSubmit={submit}>{error && <Alert severity="error" sx={{ mt: 2 }}>{error}</Alert>}<CourseFields values={values} setValues={setValues} disabled={busy} /><Stack direction="row" spacing={2} sx={{ mt: 3, mb: 1 }}><Button type="submit" variant="contained" disabled={busy}>{busy ? 'Saving…' : 'Create & add resources →'}</Button><Button onClick={onClose} disabled={busy}>Cancel</Button></Stack></form></DialogContent></Dialog>;
}
