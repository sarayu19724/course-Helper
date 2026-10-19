'use client';
import { useState } from 'react';
import { Alert, Button, TextField } from '@mui/material';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Brand } from './navbar';
import { api, errorMessage } from './api';
import { saveSession } from './session.mjs';
export default function AuthForm({ signup = false }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState(false);
  const router = useRouter();
  const registering = signup && !created;
  async function submit(event) {
    event.preventDefault(); setError(''); setBusy(true);
    const data = new FormData(event.currentTarget);
    try {
      const response = await api.post(registering ? '/auth/register' : '/auth/login', { username: data.get('username'), email: data.get('email'), password: data.get('password') });
      if (registering) setCreated(true);
      else {
        saveSession(localStorage, response.data.token, response.data.user);
        window.dispatchEvent(new Event('auth-change'));
        router.replace('/');
      }
    } catch (error) { setError(error.isAxiosError ? errorMessage(error) : error.message); } finally { setBusy(false); }
  }
  return <main className="auth-page"><Brand /><section className="auth-form"><h1>{registering ? 'Create an account' : 'Log in'}</h1><p className="intro">{registering ? 'Sign up to add courses, files, and links.' : 'Use your email or username to continue.'}</p>
    {created && <Alert severity="success" sx={{ mb: 2 }}>Account created. Log in below to continue.</Alert>}{error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
    <form onSubmit={submit}>
    {registering && <TextField name="email" label="Email" placeholder="you@iitk.ac.in" helperText="Gmail or IITK email address" type="email" required fullWidth margin="normal" autoComplete="email" disabled={busy} />}
    <TextField name="username" label={registering ? 'Username' : 'Email or username'} required fullWidth margin="normal" autoComplete="username" slotProps={{ htmlInput: registering ? { minLength: 3, maxLength: 50, pattern: '[a-zA-Z0-9_.\\-]+' } : { maxLength: 254 } }} disabled={busy} />
    <TextField name="password" label="Password" type="password" required fullWidth margin="normal" autoComplete={registering ? 'new-password' : 'current-password'} slotProps={{ htmlInput: { minLength: registering ? 8 : 1 } }} helperText={registering ? 'At least 8 characters. Use a new password for this app.' : undefined} disabled={busy} />
    <Button type="submit" variant="contained" fullWidth disabled={busy} sx={{ mt: 2, py: 1.5 }}>{busy ? 'Please wait…' : registering ? 'Create account' : 'Log in'}</Button></form>
    <p className="auth-switch">{registering ? <>Already have an account? <Link href="/login">Log in</Link></> : <>No account yet? <Link href="/signup">Sign up</Link></>}</p><p className="auth-switch"><Link href="/">Back to courses</Link></p>
    </section></main>;
}
