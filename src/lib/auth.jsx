import { createContext, useContext, useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { api, tokenKey } from './api'

const Auth = createContext(null)

export function AuthProvider({ children }) {
  const client = useQueryClient()
  const [token, setToken] = useState(() => sessionStorage.getItem(tokenKey))
  const [expired, setExpired] = useState(false)
  const profile = useQuery({
    queryKey: ['perfil', token],
    queryFn: ({ signal }) => api('/auth/me', { token, signal }),
    enabled: Boolean(token),
    retry: false,
  })

  useEffect(() => {
    function expire() {
      sessionStorage.removeItem(tokenKey)
      setToken(null)
      setExpired(true)
      client.clear()
    }
    window.addEventListener('sessao-expirada', expire)
    return () => window.removeEventListener('sessao-expirada', expire)
  }, [client])

  function signIn(newToken) {
    client.clear()
    sessionStorage.setItem(tokenKey, newToken)
    setExpired(false)
    setToken(newToken)
  }

  function signOut() {
    sessionStorage.removeItem(tokenKey)
    setToken(null)
    client.clear()
  }

  return <Auth.Provider value={{ token, profile, expired, signIn, signOut }}>{children}</Auth.Provider>
}

export function useAuth() {
  return useContext(Auth)
}

export function useRemote(key, path) {
  const { token } = useAuth()
  return useQuery({
    queryKey: [...key, path, token],
    queryFn: ({ signal }) => api(path, { token, signal }),
    enabled: Boolean(token && path),
  })
}
