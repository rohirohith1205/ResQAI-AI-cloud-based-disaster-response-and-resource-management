import React from "react"
import ReactDOM from "react-dom/client"
import { BrowserRouter } from "react-router-dom"
import { Toaster } from "react-hot-toast"
import { ThemeProvider } from "@mui/material/styles"
import CssBaseline from "@mui/material/CssBaseline"
import App from "./App.jsx"
import { AuthProvider } from "./context/AuthContext.jsx"
import { WebSocketProvider } from "./context/WebSocketContext.jsx"
import theme from "./theme.js"
import "./index.css"

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <BrowserRouter>
        <AuthProvider>
          <WebSocketProvider>
            <App />
            <Toaster
              position="top-right"
              gutter={8}
              toastOptions={{
                style: {
                  borderRadius: 8,
                  background: "#0d1e36",
                  color: "#ffffff",
                  fontSize: "11px",
                  fontWeight: 500,
                  border: "1px solid #27405f",
                  boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
                },
                success: { iconTheme: { primary: "#15835b", secondary: "#fff" } },
                error: { iconTheme: { primary: "#d93645", secondary: "#fff" } },
                duration: 3500,
              }}
            />
          </WebSocketProvider>
        </AuthProvider>
      </BrowserRouter>
    </ThemeProvider>
  </React.StrictMode>
)
