import React from 'react'
import ReactDOM from 'react-dom/client'

const apiUrl = import.meta.env.VITE_API_URL || '(same origin)'
console.log('%c RSoft IMIS Web ', 'background:#1677ff;color:#fff;font-weight:bold;padding:2px 6px;border-radius:3px;')
console.log(`  API URL : ${apiUrl}`)

import { BrowserRouter } from 'react-router-dom'
import { ConfigProvider, App as AntApp } from 'antd'
import { AuthProvider } from './context/AuthContext.jsx'
import { AppConfigProvider } from './context/AppConfigContext.jsx'
import App from './App.jsx'

ReactDOM.createRoot(document.getElementById('root')).render(
  <BrowserRouter>
    <ConfigProvider theme={{ token: { colorPrimary: '#1677ff' } }}>
      <AntApp>
        <AuthProvider>
          <AppConfigProvider>
            <App />
          </AppConfigProvider>
        </AuthProvider>
      </AntApp>
    </ConfigProvider>
  </BrowserRouter>
)
