import { useEffect, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { fetchLeaderboard, type LeaderRow } from '../lib/online'
import type { Profile } from '../lib/types'

const MEDALS = ['🥇', '🥈', '🥉']

export function Leaderboard({ me, friendCodes, onBack }: { me: Profile; friendCodes: Set<string>; onBack: () => void }) {
  const [period, setPeriod] = useState<'week' | 'all'>('week')
  const [rows, setRows] = useState<LeaderRow[] | null>(null)
  const [error, setError] = useState(false)

  useEffect(() => {
    let live = true
    setRows(null)
    setError(false)
    fetchLeaderboard(period)
      .then((r) => live && setRows(r))
      .catch(() => live && setError(true))
    return () => {
      live = false
    }
  }, [period])

  const myRank = rows ? rows.findIndex((r) => r.player_code === me.code) : -1

  return (
    <div className="leaderboard page-enter">
      <button className="back" onClick={onBack}>
        ← Back
      </button>
      <div className="section-head plain">
        <div>
          <div className="eyebrow">Global</div>
          <h1>Leaderboard</h1>
          <div className="muted small">Each player's best game, scaled to 10 questions.</div>
        </div>
        <div className="seg">
          <button className={period === 'week' ? 'on' : ''} onClick={() => setPeriod('week')}>
            This week
          </button>
          <button className={period === 'all' ? 'on' : ''} onClick={() => setPeriod('all')}>
            All time
          </button>
        </div>
      </div>

      <div className="glass card">
        {error && <div className="empty">Couldn't load the leaderboard. Check your connection and try again.</div>}
        {!error && !rows && (
          <div className="empty">
            <div className="spinner center" />
          </div>
        )}
        {rows && rows.length === 0 && (
          <div className="empty">
            <div className="empty-emoji">🏆</div>
            <div>No scores yet {period === 'week' ? 'this week' : ''}. Finish a quiz to claim the top spot.</div>
          </div>
        )}
        {rows && rows.length > 0 && (
          <ol className="board">
            {rows.map((r, i) => {
              const isMe = r.player_code === me.code
              return (
                <li key={r.player_code} className={isMe ? 'me' : ''}>
                  <span className="rank">{MEDALS[i] ?? i + 1}</span>
                  <Avatar profile={r} size={38} />
                  <div className="grow board-name">
                    <span>{isMe ? `${r.name} (you)` : r.name}</span>
                    {friendCodes.has(r.player_code) && <span className="badge solo">friend</span>}
                  </div>
                  <div className="board-score">
                    <b>{r.best.toLocaleString()}</b>
                    <span className="small muted">
                      {r.correct}/{r.total}
                    </span>
                  </div>
                </li>
              )
            })}
          </ol>
        )}
        {rows && rows.length > 0 && myRank === -1 && (
          <div className="muted small board-foot">You're not in the top {rows.length} yet. Play a quiz to get on the board.</div>
        )}
      </div>
    </div>
  )
}
