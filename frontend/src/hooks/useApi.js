/**
 * API 请求 Hook
 * 封装对后端的请求，提供 loading/error 状态管理
 */
import { useState, useCallback } from 'react'

const BASE_URL = '/api'

export function useApi() {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  const request = useCallback(async (path, options = {}) => {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`${BASE_URL}${path}`, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
      })
      if (!res.ok) {
        const err = await res.json().catch(() => ({ detail: res.statusText }))
        throw new Error(err.detail || `HTTP ${res.status}`)
      }
      return await res.json()
    } catch (e) {
      setError(e.message)
      throw e
    } finally {
      setLoading(false)
    }
  }, [])

  const get = useCallback((path, params = {}) => {
    const qs = new URLSearchParams(params).toString()
    return request(`${path}${qs ? '?' + qs : ''}`)
  }, [request])

  const post = useCallback((path, body) => {
    return request(path, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }, [request])

  return { get, post, loading, error }
}

export function useSSE(path, params, onMessage, onDone) {
  const start = useCallback(() => {
    const qs = new URLSearchParams(params).toString()
    const url = `${BASE_URL}${path}?${qs}`
    const es = new EventSource(url)

    es.onmessage = (e) => {
      if (e.data === '[DONE]') {
        es.close()
        onDone?.()
        return
      }
      try {
        const data = JSON.parse(e.data)
        onMessage(data)
      } catch (_) {}
    }

    es.onerror = () => {
      es.close()
      onDone?.()
    }

    return () => es.close()
  }, [path, params, onMessage, onDone])

  return { start }
}
