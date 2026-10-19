'use client';
import Link from 'next/link';
import { Button } from '@mui/material';
export function Brand() { return <Link href="/" className="brand"><span className="brand-mark" aria-hidden="true">▤</span>Course Helper</Link>; }
export default function Nav({ user, authStatus = 'guest', onLogout }) { return <header className="site-nav"><div className="nav-inner"><Brand /><div className="nav-links">{user ? <><span style={{ fontSize: 13 }}>{user.username}</span><Button onClick={onLogout}>Log out</Button></> : authStatus === 'checking' ? <span role="status">Checking login…</span> : authStatus === 'unavailable' ? <Button onClick={onLogout}>Clear session</Button> : <><Button component={Link} href="/login">Log in</Button><Button component={Link} href="/signup" variant="contained">Sign up</Button></>}</div></div></header>; }
