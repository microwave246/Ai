import { useState } from 'react'
import { Avatar } from '../components/Avatar'
import { CATEGORIES } from '../lib/trivia'
import type { Friend, MatchSettings } from '../lib/types'

const LENGTHS = [5, 10, 15]

export function Setup({
  opponent,
  initialCategory,
  online,
  onStart,
  onBack,
}: {
  opponent: Friend | null
  initialCategory: number
  online: boolean
  onStart: (s: MatchSettings) => void
  onBack: () => void
}) {
  const [category, setCategory] = useState(initialCategory)
  const [amount, setAmount] = useState(10)

  return (
    <div className="setup page-enter">
      <button className="back" onClick={onBack}>
        ← Back
      </button>
      <div className="setup-head">
        {opponent ? (
          <>
            <Avatar profile={opponent} size={56} online={online} />
            <div>
              <div className="eyebrow">Challenge</div>
              <h1>{opponent.name}</h1>
            </div>
          </>
        ) : (
          <div>
            <div className="eyebrow">Solo practice</div>
            <h1>Pick your topic</h1>
          </div>
        )}
      </div>

      <div className="cat-grid">
        {CATEGORIES.map((c) => (
          <button
            key={c.id}
            className={`cat-tile ${c.id === 0 ? 'featured' : ''} ${c.id === category ? 'sel' : ''}`}
            style={{ ['--h' as string]: c.hue }}
            onClick={() => setCategory(c.id)}
          >
            <span className="cat-emoji">{c.emoji}</span>
            <span className="cat-name">{c.name}</span>
            {c.id === 0 && <span className="cat-sub">Questions from every topic</span>}
          </button>
        ))}
      </div>

      <div className="setup-bar glass">
        <div className="setup-opts">
          <span className="setup-note">Moderate difficulty</span>
          <div className="seg" role="radiogroup" aria-label="Questions">
            {LENGTHS.map((n) => (
              <button key={n} className={n === amount ? 'on' : ''} onClick={() => setAmount(n)}>
                {n} Qs
              </button>
            ))}
          </div>
        </div>
        <button className="btn primary lg" disabled={!!opponent && !online} onClick={() => onStart({ category, difficulty: 'medium', amount })}>
          {opponent ? (online ? 'Send challenge' : 'Friend went offline') : 'Start quiz'}
        </button>
      </div>
    </div>
  )
}
