import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { CATEGORIES, categoryById } from '../lib/trivia'
import { normalizeCode } from '../lib/storage'
import type { Friend, HistoryEntry, Profile } from '../lib/types'

interface Props {
  profile: Profile
  friends: Friend[]
  online: Set<string>
  history: HistoryEntry[]
  onAddFriend: (code: string) => string | null
  onRemoveFriend: (code: string) => void
  onChallenge: (code: string) => void
  onSolo: (category: number) => void
  onToast: (text: string) => void
  onLeaderboard?: () => void
}

export function Home({ profile, friends, online, history, onAddFriend, onRemoveFriend, onChallenge, onSolo, onToast, onLeaderboard }: Props) {
  const [code, setCode] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [managing, setManaging] = useState(false)

  const sorted = [...friends].sort((a, b) => Number(online.has(b.code)) - Number(online.has(a.code)) || a.name.localeCompare(b.name))
  const onlineCount = friends.filter((f) => online.has(f.code)).length
  const played = history.length
  const wins = history.filter((h) => h.opponent && h.myScore > h.oppScore).length
  const best = history.reduce((m, h) => Math.max(m, h.myScore), 0)

  const add = () => {
    const normalized = normalizeCode(code)
    if (!normalized) return setError('Friend codes look like ABCD-1234')
    const err = onAddFriend(normalized)
    if (err) return setError(err)
    setCode('')
    setError(null)
  }

  const copy = async () => {
    const text = `Add me on Mindclash! My friend code is ${profile.code}\n${location.href}`
    try {
      if (navigator.share && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ title: 'Mindclash', text })
        return
      }
      await navigator.clipboard.writeText(profile.code)
      onToast('Friend code copied')
    } catch {
      /* user cancelled share */
    }
  }

  return (
    <div className="home page-enter">
      <section className="glass card code-card">
        <div className="code-card-glow" />
        <div className="code-main">
          <div className="eyebrow">Your friend code</div>
          <div className="friend-code" data-testid="my-code">
            {profile.code}
          </div>
          <p className="muted small">Share it so friends can add you and challenge you to a duel.</p>
          <button className="btn primary" onClick={copy}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <rect x="9" y="9" width="12" height="12" rx="3" />
              <path d="M5 15V5a2 2 0 0 1 2-2h10" />
            </svg>
            Copy & share
          </button>
        </div>

        <div className="code-stats">
          <Stat label="Matches" value={played} />
          <Stat label="Wins" value={wins} />
          <Stat label="Best" value={best.toLocaleString()} />
        </div>
      </section>

      {onLeaderboard && (
        <button className="glass board-link" onClick={onLeaderboard}>
          <span className="board-link-icon">🏆</span>
          <span className="grow">
            <b>Global leaderboard</b>
            <span className="muted small">See how your best score ranks against everyone</span>
          </span>
          <span className="board-link-arrow">→</span>
        </button>
      )}

      <section className="glass card">
        <div className="section-head">
          <div>
            <h2>Friends</h2>
            <div className="muted small">
              {friends.length === 0 ? 'Add someone to start a duel' : `${onlineCount} of ${friends.length} online`}
            </div>
          </div>
          {friends.length > 0 && (
            <button className="btn ghost sm" onClick={() => setManaging((m) => !m)}>
              {managing ? 'Done' : 'Manage'}
            </button>
          )}
        </div>

        <div className="add-friend">
          <input
            value={code}
            placeholder="Enter friend code"
            aria-label="Friend code"
            onChange={(e) => {
              setCode(e.target.value.toUpperCase())
              setError(null)
            }}
            onKeyDown={(e) => e.key === 'Enter' && add()}
          />
          <button className="btn secondary" onClick={add} disabled={!code.trim()}>
            Add friend
          </button>
        </div>
        {error && <div className="error-text">{error}</div>}

        <ul className="friend-list">
          {sorted.map((f) => {
            const isOn = online.has(f.code)
            const games = f.wins + f.losses + f.draws
            return (
              <li key={f.code} className="friend">
                <Avatar profile={f} size={46} online={isOn} />
                <div className="friend-meta">
                  <div className="friend-name">{f.name}</div>
                  <div className="muted small">
                    {isOn ? <span className="online-text">Online now</span> : 'Offline'}
                    {games > 0 && (
                      <>
                        {' · '}
                        <span className="record">
                          {f.wins}W {f.losses}L{f.draws ? ` ${f.draws}D` : ''}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                {managing ? (
                  <button className="btn danger sm" onClick={() => onRemoveFriend(f.code)}>
                    Remove
                  </button>
                ) : (
                  <button className="btn primary sm" disabled={!isOn} onClick={() => onChallenge(f.code)}>
                    Challenge
                  </button>
                )}
              </li>
            )
          })}
        </ul>
        {friends.length === 0 && (
          <div className="empty">
            <div className="empty-emoji">👋</div>
            <div>No friends yet. Swap codes with a friend to start playing.</div>
          </div>
        )}
      </section>

      <section>
        <div className="section-head plain">
          <div>
            <h2>Practice solo</h2>
            <div className="muted small">Warm up on any topic. Fresh questions every time.</div>
          </div>
        </div>
        <div className="cat-scroller">
          {CATEGORIES.map((c) => (
            <button
              key={c.id}
              className={`cat-tile ${c.id === 0 ? 'featured' : ''}`}
              style={{ ['--h' as string]: c.hue }}
              onClick={() => onSolo(c.id)}
            >
              <span className="cat-emoji">{c.emoji}</span>
              <span className="cat-name">{c.name}</span>
              {c.id === 0 && <span className="cat-sub">Questions from every topic</span>}
            </button>
          ))}
        </div>
      </section>

      {history.length > 0 && (
        <section className="glass card">
          <div className="section-head">
            <h2>Recent matches</h2>
          </div>
          <ul className="history">
            {history.slice(0, 6).map((h) => {
              const opp = friends.find((f) => f.code === h.opponent)
              const result = !h.opponent ? 'solo' : h.myScore > h.oppScore ? 'win' : h.myScore < h.oppScore ? 'loss' : 'draw'
              const cat = categoryById(h.category)
              return (
                <li key={h.id}>
                  <span className="hist-cat">{cat.emoji}</span>
                  <div className="grow">
                    <div className="hist-title">{h.opponent ? `vs ${opp?.name ?? 'Friend'}` : 'Solo practice'}</div>
                    <div className="muted small">
                      {cat.name} · {h.correct}/{h.total} correct
                    </div>
                  </div>
                  <div className="hist-score">
                    <span className={`badge ${result}`}>{result}</span>
                    <span className="small muted">
                      {h.myScore.toLocaleString()}
                      {h.opponent ? ` – ${h.oppScore.toLocaleString()}` : ' pts'}
                    </span>
                  </div>
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="stat">
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  )
}
