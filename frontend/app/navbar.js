'use client';
import { AppBar, Toolbar, Typography, Button } from '@mui/material';
import Link from 'next/link';
export default function Nav({ loggedIn }) {
  return <AppBar position="static"><Toolbar><Typography variant="h6" sx={{ flexGrow: 1 }}>Course Helper</Typography>{loggedIn ? <Button color="inherit" onClick={() => { localStorage.removeItem('jwtToken'); window.dispatchEvent(new Event('auth-change')); }}>Log out</Button> : <Button color="inherit" component={Link} href="/login">Log in</Button>}</Toolbar></AppBar>;
}
