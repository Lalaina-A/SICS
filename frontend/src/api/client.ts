import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios'
import { useNotificationStore } from '../store/notificationStore'

const API_BASE_URL = '/api'

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean
  _suppressNotify?: boolean
}

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
})

// Add request interceptor to include auth token
api.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = localStorage.getItem('access_token')
    if (token) {
      config.headers.set('Authorization', `Bearer ${token}`)
    }
    return config
  },
  (error: AxiosError) => Promise.reject(error)
)

// Add response interceptor for error handling
api.interceptors.response.use(
  (response: AxiosResponse) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined

    if (!originalRequest) {
      return Promise.reject(error)
    }

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true

      try {
        const response = await axios.post(
          `${API_BASE_URL}/auth/refresh`,
          {},
          { withCredentials: true }
        )

        const refreshedToken = response.data?.data?.token
        const refreshedUser = response.data?.data?.user
        if (!refreshedToken) {
          throw new Error('Token refresh failed')
        }

        localStorage.setItem('access_token', refreshedToken)
        if (refreshedUser) {
          localStorage.setItem('user', JSON.stringify(refreshedUser))
        }
        api.defaults.headers.common.Authorization = `Bearer ${refreshedToken}`

        return api(originalRequest)
      } catch (refreshError) {
        localStorage.removeItem('access_token')
        localStorage.removeItem('refresh_token')
        localStorage.removeItem('user')
        window.location.href = '/login'
        return Promise.reject(refreshError)
      }
    }

    if (!originalRequest._suppressNotify) {
      useNotificationStore.getState().notifyError(error)
    }

    return Promise.reject(error)
  }
)

export default api
