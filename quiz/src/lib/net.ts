import Peer, { type DataConnection, type PeerOptions } from 'peerjs'
import type { Msg } from './types'

const PREFIX = 'mindclash-v1-'
const toPeerId = (code: string) => PREFIX + code.replace('-', '')
const fromPeerId = (id: string) => {
  const raw = id.startsWith(PREFIX) ? id.slice(PREFIX.length) : id
  return `${raw.slice(0, 4)}-${raw.slice(4)}`
}

export type NetStatus = 'connecting' | 'online' | 'offline' | 'taken'

type Listener = {
  message?: (from: string, msg: Msg) => void
  presence?: (code: string, online: boolean) => void
  status?: (s: NetStatus) => void
}

function peerOptions(): PeerOptions {
  const env = import.meta.env
  const opts: PeerOptions = { debug: 0 }
  // Allow a self-hosted PeerServer (e.g. for local testing); defaults to the public PeerJS cloud.
  if (env.VITE_PEER_HOST) {
    opts.host = env.VITE_PEER_HOST
    opts.port = Number(env.VITE_PEER_PORT || 443)
    opts.path = env.VITE_PEER_PATH || '/'
    opts.secure = env.VITE_PEER_SECURE !== 'false'
  }
  return opts
}

/**
 * Thin peer-to-peer layer: every player is a PeerJS peer whose id is derived from
 * their friend code, so "adding a friend" is just knowing their code. Messages go
 * directly between browsers over WebRTC data channels.
 */
export class Network {
  private peer: Peer | null = null
  private conns = new Map<string, DataConnection>()
  private pending = new Map<string, number>()
  private listeners = new Set<Listener>()
  private pollTimer = 0
  private watch: () => string[] = () => []
  status: NetStatus = 'connecting'

  start(code: string, watch: () => string[]) {
    this.watch = watch
    this.stop()
    this.setStatus('connecting')
    const peer = new Peer(toPeerId(code), peerOptions())
    this.peer = peer

    peer.on('open', () => {
      this.setStatus('online')
      this.pollFriends()
    })
    peer.on('connection', (conn) => this.attach(conn))
    peer.on('disconnected', () => {
      if (this.peer !== peer || peer.destroyed) return
      this.setStatus('connecting')
      setTimeout(() => !peer.destroyed && peer.reconnect(), 1500)
    })
    peer.on('error', (err) => {
      const type = (err as { type?: string }).type
      if (type === 'peer-unavailable') {
        const m = /(mindclash-v1-[A-Z0-9]+)/.exec(err.message)
        if (m) this.markOffline(fromPeerId(m[1]))
      } else if (type === 'unavailable-id') {
        this.setStatus('taken')
      } else if (type === 'network' || type === 'server-error' || type === 'socket-error') {
        this.setStatus('offline')
        setTimeout(() => {
          if (this.peer === peer && !peer.destroyed) {
            if (peer.disconnected) peer.reconnect()
          }
        }, 4000)
      }
    })

    this.pollTimer = window.setInterval(() => this.pollFriends(), 12000)
  }

  stop() {
    clearInterval(this.pollTimer)
    this.conns.forEach((c) => c.close())
    this.conns.clear()
    this.pending.clear()
    this.peer?.destroy()
    this.peer = null
  }

  /** Retry a peer id that was "taken" (e.g. the app was open in another tab that has since closed). */
  retry(code: string) {
    this.start(code, this.watch)
  }

  on(l: Listener) {
    this.listeners.add(l)
    return () => {
      this.listeners.delete(l)
    }
  }

  isOnline(code: string) {
    return this.conns.get(code)?.open ?? false
  }

  connect(code: string) {
    const peer = this.peer
    if (!peer || peer.disconnected || this.status !== 'online') return
    if (this.conns.get(code)?.open || this.pending.has(code)) return
    const conn = peer.connect(toPeerId(code), { reliable: true })
    // If nothing happens in 10s, consider them offline and allow a retry.
    this.pending.set(
      code,
      window.setTimeout(() => {
        if (!conn.open) {
          conn.close()
          this.markOffline(code)
        }
      }, 10000),
    )
    this.attach(conn)
  }

  send(code: string, msg: Msg): boolean {
    const conn = this.conns.get(code)
    if (!conn?.open) {
      this.connect(code)
      return false
    }
    conn.send(msg)
    return true
  }

  private pollFriends() {
    for (const code of this.watch()) this.connect(code)
  }

  private markOffline(code: string) {
    const t = this.pending.get(code)
    if (t) clearTimeout(t)
    this.pending.delete(code)
    if (!this.conns.get(code)?.open) this.emit((l) => l.presence?.(code, false))
  }

  private attach(conn: DataConnection) {
    const code = fromPeerId(conn.peer)
    conn.on('open', () => {
      const t = this.pending.get(code)
      if (t) clearTimeout(t)
      this.pending.delete(code)
      this.conns.set(code, conn)
      this.emit((l) => l.presence?.(code, true))
    })
    conn.on('data', (data) => {
      if (data && typeof data === 'object' && 't' in data) {
        this.emit((l) => l.message?.(code, data as Msg))
      }
    })
    const closed = () => {
      if (this.conns.get(code) === conn) {
        this.conns.delete(code)
        this.emit((l) => l.presence?.(code, false))
      }
    }
    conn.on('close', closed)
    conn.on('error', closed)
  }

  private setStatus(s: NetStatus) {
    this.status = s
    this.emit((l) => l.status?.(s))
  }

  private emit(fn: (l: Listener) => void) {
    this.listeners.forEach(fn)
  }
}

export const net = new Network()
