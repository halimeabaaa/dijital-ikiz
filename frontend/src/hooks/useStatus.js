import { useState, useEffect, useRef, useCallback } from 'react'
import { fetchStatus } from '../api'

const POLL_MS = 1000

function getWsUrl() {
  const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  const base = import.meta.env.VITE_WS_ORIGIN || `${window.location.host}`
  return `${proto}//${base}/ws/status`
}

/**
 * Canlı durum: önce WebSocket dener, başarısızsa HTTP polling'e düşer.
 * @returns { status, error, isLive, revalidate }
 */
export function useStatus() {
  const [status, setStatus] = useState(null)
  const [error, setError] = useState(null)
  const [isLive, setIsLive] = useState(false)
  const [usePolling, setUsePolling] = useState(false)
  const wsRef = useRef(null)

  const setData = useCallback((data) => {
    setStatus(data)
    setError(null)
  }, [])

  const poll = useCallback(() => {
    fetchStatus()
      .then(setData)
      .catch((e) => setError(e.message))
  }, [setData])

  // WebSocket (ilk tercih)
  useEffect(() => {
    if (usePolling) return
    const url = getWsUrl()
    const ws = new WebSocket(url)
    wsRef.current = ws

    ws.onopen = () => setIsLive(true)
    ws.onmessage = (ev) => {
      try {
        const data = JSON.parse(ev.data)
        setData(data)
      } catch (_) {
        setError('Geçersiz veri')
      }
    }
    ws.onerror = () => {
      setError('WebSocket bağlantı hatası')
      setIsLive(false)
      setUsePolling(true)
    }
    ws.onclose = () => {
      wsRef.current = null
      setIsLive(false)
      setUsePolling(true)
    }

    return () => {
      if (ws.readyState === WebSocket.OPEN) ws.close()
      wsRef.current = null
    }
  }, [usePolling, setData])

  // Polling yedek (WebSocket yoksa)
  useEffect(() => {
    if (!usePolling) return
    poll()
    const id = setInterval(poll, POLL_MS)
    return () => clearInterval(id)
  }, [usePolling, poll])

  const revalidate = useCallback(() => {
    poll()
  }, [poll])

  return { status, error, isLive, revalidate }
}
