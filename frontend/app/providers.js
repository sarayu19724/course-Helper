'use client';
import { createTheme, ThemeProvider, CssBaseline } from '@mui/material';
const theme = createTheme({
  palette: { mode: 'light', primary: { main: '#2563eb' }, secondary: { main: '#2563eb' }, background: { default: '#f5f8ff', paper: '#ffffff' }, text: { primary: '#142b50', secondary: '#536783' } },
  typography: { fontFamily: 'Arial, Helvetica, sans-serif', button: { textTransform: 'none', fontWeight: 700 }, h4: { fontWeight: 700 }, h6: { fontWeight: 700 } },
  shape: { borderRadius: 12 },
  components: {
    MuiButton: { defaultProps: { disableElevation: true }, styleOverrides: { root: { padding: '10px 20px' } } },
    MuiOutlinedInput: { styleOverrides: { root: { background: '#fff' }, notchedOutline: { borderColor: '#a8b9d2' } } },
    MuiDialog: { styleOverrides: { paper: { borderRadius: 20 } } },
    MuiDialogTitle: { styleOverrides: { root: { fontSize: 24, fontWeight: 700, paddingTop: 26 } } },
  },
});
export default function Providers({ children }) { return <ThemeProvider theme={theme}><CssBaseline />{children}</ThemeProvider>; }

