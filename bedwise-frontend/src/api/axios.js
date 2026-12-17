import axios from 'axios'

export const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '/',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

export function setAuthHeader(username, password) {
  const token = btoa(`${username}:${password}`)
  axiosInstance.defaults.headers.common['Authorization'] = `Basic ${token}`
}

export function clearAuthHeader() {
  delete axiosInstance.defaults.headers.common['Authorization']
}

axiosInstance.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) {
      clearAuthHeader()
      window.dispatchEvent(new Event('bedwise:auth-expired'))
    }
    if (error.response?.status === 403) {
      window.dispatchEvent(new Event('bedwise:forbidden'))
    }
    if (!error.response) {
      window.dispatchEvent(new Event('bedwise:connection-lost'))
    }
    return Promise.reject(error)
  },
)

export default axiosInstance
