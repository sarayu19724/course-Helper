'use client';
import { useState } from 'react';
import { Alert, Button, Dialog, DialogContent, DialogTitle, TextField, Stack } from '@mui/material';
import { api, errorMessage } from './api';
export const emptyCourse = { coursename: '', coursecode: '', credits: '', description: '', image: '' };
export function CourseFields({ values, setValues, disabled }) {
  return Object.entries({ coursename: 'Course name', coursecode: 'Course code', credits: 'Credits', description: 'Description', image: 'Image URL (optional)' }).map(([name, label]) => (
    <TextField key={name} name={name} label={label} value={values[name]} onChange={event => setValues({ ...values, [name]: event.target.value })} disabled={disabled} required={['coursename','coursecode','credits'].includes(name)} type={name === 'credits' ? 'number' : name === 'image' ? 'url' : 'text'} slotProps={name === 'credits' ? { htmlInput: { min: 0, max: 1000, step: 'any' } } : undefined} multiline={name === 'description'} rows={name === 'description' ? 3 : undefined} fullWidth margin="normal" />
  ));
}
export default function DialogForm({ open, onClose, onSuccess }) {
  const [values, setValues] = useState(emptyCourse);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault(); setBusy(true); setError('');
    try {
      const { data } = await api.post('/courses', values);
      onSuccess(data.course); setValues(emptyCourse); onClose();
    } catch (error) { setError(errorMessage(error)); } finally { setBusy(false); }
  }
  return <Dialog open={open} onClose={busy ? undefined : onClose} fullWidth maxWidth="sm"><DialogTitle>Add course</DialogTitle><DialogContent><form onSubmit={submit}>
    {error && <Alert severity="error">{error}</Alert>}
    <CourseFields values={values} setValues={setValues} disabled={busy} />
    <Stack direction="row" spacing={2} sx={{ mt: 2 }}><Button type="submit" variant="contained" disabled={busy}>{busy ? 'Saving…' : 'Save course'}</Button><Button onClick={onClose} disabled={busy}>Cancel</Button></Stack>
  </form></DialogContent></Dialog>;
}
