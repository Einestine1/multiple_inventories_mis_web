import { createContext, useContext, useState } from 'react'

const AppConfigContext = createContext(null)

const DEFAULTS = {
  appName: 'RSoft IMIS',
  appSubtitle: 'Inventory Management System',
  localStockLabel: 'Local Stock (Pakistan)',
  globalStockLabel: 'Global Stock (USA)',
}

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem('appConfig'))
    return { ...DEFAULTS, ...saved }
  } catch {
    return DEFAULTS
  }
}

export function AppConfigProvider({ children }) {
  const [config, setConfig] = useState(load)

  const saveConfig = (updates) => {
    const next = { ...config, ...updates }
    localStorage.setItem('appConfig', JSON.stringify(next))
    setConfig(next)
  }

  return (
    <AppConfigContext.Provider value={{ ...config, saveConfig }}>
      {children}
    </AppConfigContext.Provider>
  )
}

export function useAppConfig() {
  return useContext(AppConfigContext)
}
