import { useEffect, useState } from 'react'
import { WifiOff } from 'lucide-react'

export default function ConnectionBanner() {
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const show = () => setVisible(true)
    const hide = () => setVisible(false)
    window.addEventListener('bedwise:connection-lost', show)
    window.addEventListener('bedwise:connection-restored', hide)
    return () => {
      window.removeEventListener('bedwise:connection-lost', show)
      window.removeEventListener('bedwise:connection-restored', hide)
    }
  }, [])

  if (!visible) return null
  return (
    <div className="connection-banner" role="status">
      <WifiOff size={16} /> Connection lost. Retrying available data…
      <button type="button" onClick={() => setVisible(false)} aria-label="Dismiss connection message">Dismiss</button>
    </div>
  )
}
