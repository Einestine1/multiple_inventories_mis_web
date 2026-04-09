import { api } from './client'

// ─── Dashboard ────────────────────────────────────────────────────────────────
export const getDashboardStats        = ()           => api('get',    '/api/dashboard')

// ─── Categories ───────────────────────────────────────────────────────────────
export const getCategories            = ()           => api('get',    '/api/categories')
export const createCategory           = (data)       => api('post',   '/api/categories', data)
export const updateCategory           = (id, data)   => api('put',    `/api/categories/${id}`, data)
export const deleteCategory           = (id)         => api('delete', `/api/categories/${id}`)

// ─── Makers ───────────────────────────────────────────────────────────────────
export const getMakers                = ()           => api('get',    '/api/makers')
export const createMaker              = (data)       => api('post',   '/api/makers', data)
export const updateMaker              = (id, data)   => api('put',    `/api/makers/${id}`, data)
export const deleteMaker              = (id)         => api('delete', `/api/makers/${id}`)

// ─── Items ────────────────────────────────────────────────────────────────────
export const getItems                 = ()           => api('get',    '/api/items')
export const createItem               = (data)       => api('post',   '/api/items', data)
export const updateItem               = (id, data)   => api('put',    `/api/items/${id}`, data)
export const updateItemGlobalMinStock = (id, value)  => api('patch',  `/api/items/${id}/global-min-stock`, { value })
export const deleteItem               = (id)         => api('delete', `/api/items/${id}`)

// ─── Stock ────────────────────────────────────────────────────────────────────
export const getStock                 = ()           => api('get',    '/api/stock')
export const getStockMovements        = (itemId)     => api('get',    '/api/stock/movements', itemId ? { itemId } : undefined)
export const createStockMovement      = (data)       => api('post',   '/api/stock/movements', data)
export const updateStockMovement      = (id, data)   => api('put',    `/api/stock/movements/${id}`, data)
export const deleteStockMovement      = (id)         => api('delete', `/api/stock/movements/${id}`)

// ─── Global Stock ─────────────────────────────────────────────────────────────
export const getGlobalStock               = ()           => api('get',    '/api/global-stock')
export const getGlobalStockMovements      = ()           => api('get',    '/api/global-stock/movements')
export const createGlobalStockMovement    = (data)       => api('post',   '/api/global-stock/movements', data)
export const updateGlobalStockMovement    = (id, data)   => api('put',    `/api/global-stock/movements/${id}`, data)
export const deleteGlobalStockMovement    = (id)         => api('delete', `/api/global-stock/movements/${id}`)

// ─── Shipments ────────────────────────────────────────────────────────────────
export const getShipments             = ()           => api('get',    '/api/shipments')
export const getShipmentItems         = (id)         => api('get',    `/api/shipments/${id}/items`)
export const createShipment           = (data)       => api('post',   '/api/shipments', data)
export const deleteShipment           = (id)         => api('delete', `/api/shipments/${id}`)

// ─── Reports ──────────────────────────────────────────────────────────────────
export const getLocalStockReport      = (start, end) => api('get', '/api/reports/local-stock',  { start, end })
export const getGlobalStockReport     = (start, end) => api('get', '/api/reports/global-stock', { start, end })
export const getGlobalSalesReport     = (start, end) => api('get', '/api/reports/global-sales', { start, end })

// ─── Profit ───────────────────────────────────────────────────────────────────
export const getAllProfitSheets        = ()           => api('get',    '/api/profit')
export const getProfitSheet           = (id)         => api('get',    `/api/profit/${id}`)
export const createProfitSheet        = (data)       => api('post',   '/api/profit', data)
export const updateProfitSheet        = (id, data)   => api('put',    `/api/profit/${id}`, data)
export const deleteProfitSheet        = (id)         => api('delete', `/api/profit/${id}`)

// ─── Exchange Rates ───────────────────────────────────────────────────────────
export const getExchangeRates         = ()           => api('get',    '/api/exchange-rates')
export const getExchangeRateForDate   = (date)       => api('get',    '/api/exchange-rates/for-date', { date })
export const setExchangeRate          = (data)       => api('post',   '/api/exchange-rates', data)
export const deleteExchangeRate       = (id)         => api('delete', `/api/exchange-rates/${id}`)

// ─── Users ────────────────────────────────────────────────────────────────────
export const getUsers                 = ()           => api('get',    '/api/users')
export const createUser               = (data)       => api('post',   '/api/users', data)
export const updateUser               = (id, data)   => api('put',    `/api/users/${id}`, data)
export const changePassword           = (id, pwd)    => api('put',    `/api/users/${id}/password`, { password: pwd })
export const deleteUser               = (id)         => api('delete', `/api/users/${id}`)
