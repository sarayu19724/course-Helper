'use client';
import { useState } from 'react';
import { Alert, Box, Button, TextField, Typography } from '@mui/material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { api, errorMessage } from './api';
export default function AuthForm({ signup = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const router = useRouter();
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const response = await api.post(signup ? '/auth/register' : '/auth/login', { username: data.get('username'), password: data.get('password') });
      if (signup) router.push('/login?registered=1');
      else {
        if (!response.data.token) throw new Error('Missing session');
        localStorage.setItem('jwtToken', response.data.token); router.push('/');
      }
    } catch (error) { setError(errorMessage(error)); } finally { setBusy(false); }
  }
  return <Box component="main" sx={{ maxWidth: 440, mx: 'auto', px: 3, py: 8 }}><Link href="/">← Course Helper</Link><Typography variant="h4" sx={{ mt: 4 }}>{signup ? 'Create your account' : 'Welcome back'}</Typography><Typography sx={{ my: 2 }}>Your courses and files, saved in one place.</Typography>
    {error && <Alert severity="error">{error}</Alert>}
    <Box component="form" onSubmit={submit}><TextField name="username" label="Username" required fullWidth margin="normal" autoComplete="username" slotProps={{ htmlInput: { minLength: 3, maxLength: 100 } }} disabled={busy} /><TextField name="password" label="Password" type="password" required fullWidth margin="normal" autoComplete={signup ? 'new-password' : 'current-password'} slotProps={{ htmlInput: { minLength: signup ? 8 : 1 } }} helperText={signup ? 'At least 8 characters; maximum 72 bytes.' : undefined} disabled={busy} /><Button type="submit" variant="contained" fullWidth disabled={busy} sx={{ my: 2 }}>{busy ? 'Please wait…' : signup ? 'Create account' : 'Log in'}</Button></Box><Link href={signup ? '/login' : '/signup'}>{signup ? 'Already have an account? Log in' : 'New here? Create an account'}</Link>
  </Box>;
}
