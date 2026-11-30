import { useState } from 'react'
import { AVATARS, Avatar, COLORS, avatarBg } from '../components/Avatar'
import { Logo } from '../components/Logo'
import { generateCode } from '../lib/storage'
import type { Profile } from '../lib/types'

export function Onboarding({ initial, onDone, onCancel }: { initial?: Profile; onDone: (p: Profile) => void; onCancel?: () => void }) {
  const [name, setName] = useState(initial?.name ?? '')
  const [avatar, setAvatar] = useState(initial?.avatar ?? AVATARS[Math.floor(Math.random() * AVATARS.length)])
  const [color, setColor] = useState(initial?.color ?? COLORS[0])
  const trimmed = name.trim()

  const submit = () => {
    if (!trimmed) return
    onDone({ code: initial?.code ?? generateCode(), name: trimmed.slice(0, 18), avatar, color })
  }

  return (
    <div className="onboarding page-enter">
      {!initial && (
        <div className="onboarding-hero">
          <Logo size={44} />
          <h1 className="display">
            Outsmart your
            <br />
            <span className="grad-text">friends. Live.</span>
          </h1>
          <p className="muted lead">Real-time trivia duels across 24 categories, with fresh questions every round.</p>
        </div>
      )}

      <div className="glass card onboarding-card">
        <h2>{initial ? 'Edit your player' : 'Create your player'}</h2>
        <div className="preview">
          <Avatar profile={{ avatar, color }} size={88} />
          <div>
            <div className="preview-name">{trimmed || 'Your name'}</div>
            <div className="muted small">Ready to clash</div>
          </div>
        </div>

        <label className="field">
          <span>Display name</span>
          <input
            autoFocus
            value={name}
            maxLength={18}
            placeholder="e.g. QuizWizard"
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit()}
          />
        </label>

        <div className="field">
          <span>Avatar</span>
          <div className="avatar-grid">
            {AVATARS.map((a) => (
              <button key={a} className={`avatar-opt ${a === avatar ? 'sel' : ''}`} onClick={() => setAvatar(a)} aria-label={`Avatar ${a}`}>
                {a}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <span>Colour</span>
          <div className="color-row">
            {COLORS.map((c) => (
              <button
                key={c}
                className={`swatch ${c === color ? 'sel' : ''}`}
                style={{ background: avatarBg(c) }}
                onClick={() => setColor(c)}
                aria-label={`Colour ${c}`}
              />
            ))}
          </div>
        </div>

        <div className="row gap">
          {onCancel && (
            <button className="btn ghost" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button className="btn primary grow" disabled={!trimmed} onClick={submit}>
            {initial ? 'Save' : "Let's play"}
          </button>
        </div>
      </div>
    </div>
  )
}
