import { createTheme } from "@mui/material/styles"

// ResQ AI Design System – mirrors the UI reference color tokens
const palette = {
  navy:   "#0d1e36",
  blue:   "#1769e0",
  red:    "#d93645",
  orange: "#d97706",
  green:  "#15835b",
  line:   "#dfe5ec",
  muted:  "#667085",
}

const theme = createTheme({
  palette: {
    mode: "light",
    primary:   { main: palette.blue,   contrastText: "#fff" },
    error:     { main: palette.red,    contrastText: "#fff" },
    warning:   { main: palette.orange, contrastText: "#fff" },
    success:   { main: palette.green,  contrastText: "#fff" },
    background: { default: "#f4f7fa", paper: "#ffffff" },
    text: {
      primary:   "#172033",
      secondary: palette.muted,
    },
    divider: palette.line,
  },
  typography: {
    fontFamily: "Inter, system-ui, sans-serif",
    h1: { fontWeight: 700 },
    h2: { fontWeight: 700 },
    h3: { fontWeight: 600 },
    h4: { fontWeight: 600 },
    h5: { fontWeight: 600 },
    h6: { fontWeight: 600 },
    button: { textTransform: "none", fontWeight: 600 },
  },
  shape: { borderRadius: 8 },
  components: {
    MuiButton: {
      styleOverrides: {
        root: {
          borderRadius: 6,
          fontWeight: 600,
          fontSize: 12,
          boxShadow: "none",
          "&:hover": { boxShadow: "none" },
        },
        containedPrimary: {
          background: palette.blue,
          "&:hover": { background: "#1255c7" },
        },
      },
    },
    MuiCard: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          border: `1px solid ${palette.line}`,
          boxShadow: "0 1px 2px rgba(16,24,40,0.05)",
        },
      },
    },
    MuiPaper: {
      styleOverrides: {
        root: {
          borderRadius: 8,
          border: `1px solid ${palette.line}`,
          boxShadow: "0 1px 2px rgba(16,24,40,0.05)",
        },
      },
    },
    MuiChip: {
      styleOverrides: {
        root: { borderRadius: 4, fontWeight: 600, fontSize: 10 },
      },
    },
    MuiTableHead: {
      styleOverrides: {
        root: {
          "& .MuiTableCell-head": {
            background: "#f8fafc",
            color: palette.muted,
            fontWeight: 600,
            fontSize: 11,
            textTransform: "uppercase",
            letterSpacing: "0.04em",
          },
        },
      },
    },
    MuiTextField: {
      defaultProps: { size: "small" },
    },
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          fontFamily: "Inter, system-ui, sans-serif",
          background: "#f4f7fa",
        },
      },
    },
  },
})

export default theme


// Named exports for backwards compatibility
export const lightTheme = theme
export const darkTheme = theme
