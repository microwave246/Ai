import { useEffect } from 'react'
import { Avatar } from '../components/Avatar'
import { Confetti } from '../components/Confetti'
import { CountUp } from '../components/CountUp'
import { correctCount, points, total } from '../lib/scoring'
import { sfx } from '../lib/sound'
import { categoryById } from '../lib/trivia'
import type { Friend, Profile } from '../lib/types'
import type { MatchOutcome } from './Match'

interface Props {
  outcome: MatchOutcome
  me: Profile
  opponent: Friend | null
  opponentOnline: boolean
  onRematch: () => void
  onHome: () => void
}

export function Results({ outcome, me, opponent, opponentOnline, onRematch, onHome }: Props) {
  const { info, mine, theirs, opponentLeft } = outcome
  const qs = info.questions
  const myScore = total(mine, qs)
  const theirScore = total(theirs, qs)
  const myCorrect = correctCount(mine, qs)
  const solo = !opponent
  const won = !solo && (opponentLeft || myScore > theirScore)
  const draw = !solo && !opponentLeft && myScore === theirScore
  const great = solo && myCorrect / qs.length >= 0.7
  const cat = categoryById(info.settings.category)
  const answered = mine.filter((a) => a && a.choice !== null)
  const avgMs = answered.length ? answered.reduce((s, a) => s + a.ms, 0) / answered.length : 0

  useEffect(() => {
    if (won || great) sfx.win()
    else if (!draw) sfx.lose()
  }, [won, great, draw])

  const title = solo
    ? great
      ? 'Brilliant run!'
      : myCorrect / qs.length >= 0.4
        ? 'Nice work'
        : 'Keep practising'
    : opponentLeft
      ? `${opponent.name} left — you win!`
      : won
        ? 'Victory!'
        : draw
          ? "It's a draw"
          : 'Defeat'

  return (
    <div className="results page-enter">
      {(won || great) && <Confetti />}
      <div className={`result-banner ${won || great ? 'win' : draw ? 'draw' : solo ? '' : 'loss'}`}>
        <div className="eyebrow">
          {cat.emoji} {cat.name}
        </div>
        <h1 className="display">{title}</h1>
      </div>

      {solo ? (
        <div className="glass card solo-score">
          <Avatar profile={me} size={72} />
          <div className="big-score">
            <CountUp value={myScore} duration={1200} />
          </div>
          <div className="muted">points</div>
        </div>
      ) : (
        <div className="podium">
          <PodiumSide p={me} name="You" score={myScore} correct={myCorrect} total={qs.length} lead={won} />
          <div className="vs small-vs">VS</div>
          <PodiumSide
            p={opponent}
            name={opponent.name}
            score={theirScore}
            correct={correctCount(theirs, qs)}
            total={qs.length}
            lead={!won && !draw}
          />
        </div>
      )}

      <div className="stats">
        <div className="glass stat">
          <div className="stat-value">
            {myCorrect}/{qs.length}
          </div>
          <div className="stat-label">Correct</div>
        </div>
        <div className="glass stat">
          <div className="stat-value">{Math.round((myCorrect / qs.length) * 100)}%</div>
          <div className="stat-label">Accuracy</div>
        </div>
        <div className="glass stat">
          <div className="stat-value">{avgMs ? `${(avgMs / 1000).toFixed(1)}s` : '—'}</div>
          <div className="stat-label">Avg. answer</div>
        </div>
      </div>

      <div className="glass card">
        <h2>Question breakdown</h2>
        <ol className="breakdown">
          {qs.map((q, i) => {
            const a = mine[i]
            const ok = a?.choice === q.correct
            return (
              <li key={i} className={ok ? 'ok' : 'bad'}>
                <span className="mark">{ok ? '✓' : '✕'}</span>
                <div className="grow">
                  <div className="bd-q">{q.text}</div>
                  <div className="small muted">
                    Answer: <b className="bd-a">{q.answers[q.correct]}</b>
                    {!ok && a?.choice != null && <> · You said {q.answers[a.choice]}</>}
                  </div>
                </div>
                <span className="bd-pts">
                  {points(a, q) ? `+${points(a, q)}` : '0'}
                  {!solo && <span className="muted"> / {points(theirs[i], q) ? `+${points(theirs[i], q)}` : '0'}</span>}
                </span>
              </li>
            )
          })}
        </ol>
      </div>

      <div className="results-actions">
        <button className="btn ghost lg" onClick={onHome}>
          Home
        </button>
        <button className="btn primary lg grow" disabled={!solo && !opponentOnline} onClick={onRematch}>
          {solo ? 'Play again' : opponentOnline ? 'Rematch ⚔️' : `${opponent.name} is offline`}
        </button>
      </div>
    </div>
  )
}

function PodiumSide({ p, name, score, correct, total, lead }: { p: Profile; name: string; score: number; correct: number; total: number; lead: boolean }) {
  return (
    <div className={`podium-side glass ${lead ? 'lead' : ''}`}>
      {lead && <div className="crown">👑</div>}
      <Avatar profile={p} size={72} />
      <div className="podium-name">{name}</div>
      <div className="big-score">
        <CountUp value={score} duration={1200} />
      </div>
      <div className="muted small">
        {correct}/{total} correct
      </div>
    </div>
  )
}
