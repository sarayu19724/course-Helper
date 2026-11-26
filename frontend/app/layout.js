import './globals.css';
import Providers from './providers';
export const metadata = { title: 'Course Helper', description: 'Browse and share course files, notes, and links.' };
export default function RootLayout({ children }) { return <html lang="en" suppressHydrationWarning><body><Providers>{children}</Providers></body></html>; }
