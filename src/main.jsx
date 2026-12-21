import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import '@fontsource/noto-serif/latin-400.css'
import '@fontsource/noto-serif/latin-500.css'
import '@fontsource/noto-serif/latin-600.css'
import '@fontsource/noto-serif/latin-700.css'
import '@fontsource/noto-serif/latin-400-italic.css'
import './index.css'
import './styles/liquid-glass.css'
import './styles/fx.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>,
)