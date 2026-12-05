export const tokenKey = 'casa-em-dia-token'

export class ApiError extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}

export async function api(path, { method = 'GET', token, body, signal } = {}) {
  let response
  try {
    response = await fetch(`/api${path}`, {
      method, signal,
      headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
  } catch (error) {
    if (error.name === 'AbortError') throw error
    throw new ApiError(0, 'Falha de conexão com o servidor. Tente novamente.')
  }

  if (response.status === 204) return null
  const data = await response.json().catch(() => null)
  if (!response.ok || data === null) {
    if (response.status === 401 && token && sessionStorage.getItem(tokenKey) === token) {
      window.dispatchEvent(new Event('sessao-expirada'))
    }
    throw new ApiError(response.status, data?.message || 'O servidor não respondeu como esperado.')
  }
  return data
}
