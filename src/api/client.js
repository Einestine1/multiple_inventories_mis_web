import axios from 'axios'

const client = axios.create({
  baseURL: import.meta.env.VITE_API_URL || '',
  timeout: 15000,
})

// Attach JWT on every request
client.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// On 401, clear session and redirect to login
client.interceptors.response.use(
  res => res,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

// Unwrap data and normalise errors to match IMIS pattern:
// returns { success, data } or throws with err.message
export async function api(method, url, payload) {
  try {
    const res = await client({ method, url, data: payload, params: method === 'get' ? payload : undefined })
    return { success: true, data: res.data }
  } catch (err) {
    const message = err.response?.data?.error || err.message || 'Request failed'
    return { success: false, error: message }
  }
}

export default client
