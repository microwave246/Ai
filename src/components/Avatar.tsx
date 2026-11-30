import type { Profile } from '../lib/types'

export const AVATARS = ['🦊', '🐼', '🐯', '🦁', '🐸', '🐙', '🦄', '🐲', '👾', '🤖', '👻', '🦉', '🐵', '🐧', '🦈', '🌵']
export const COLORS = [265, 320, 195, 155, 30, 0, 220, 45]

export function avatarBg(color: number) {
  return `linear-gradient(135deg, hsl(${color} 90% 64%), hsl(${(color + 40) % 360} 85% 52%))`
}

export function Avatar({
  profile,
  size = 44,
  online,
}: {
  profile: Pick<Profile, 'avatar' | 'color'>
  size?: number
  online?: boolean
}) {
  return (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.52, background: avatarBg(profile.color) }}>
      <span aria-hidden>{profile.avatar}</span>
      {online !== undefined && <span className={`presence ${online ? 'on' : ''}`} />}
    </span>
  )
}
