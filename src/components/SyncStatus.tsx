import { Cloud, CloudOff, RefreshCw } from 'lucide-react'
import { useData } from '../context/DataContext'

const MAP = {
  synced: { Icon: Cloud, text: 'Saved', hint: 'All changes are saved to your account.' },
  pending: { Icon: RefreshCw, text: 'Saving…', hint: 'Changes are stored on this device and will upload shortly.' },
  offline: { Icon: CloudOff, text: 'Offline', hint: 'You can keep logging. Changes upload when you are back online.' },
} as const

export default function SyncStatus() {
  const { sync } = useData()
  const { Icon, text, hint } = MAP[sync]
  return (
    <span role="status" title={hint} aria-label={`${text}. ${hint}`}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs ${sync === 'offline' ? 'bg-champagne/50' : 'bg-blush'}`}>
      <Icon size={13} aria-hidden />{text}
    </span>
  )
}
