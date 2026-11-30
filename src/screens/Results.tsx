import { useEffect } from 'react'
import { Avatar } from '../components/Avatar'
import { Confetti } from '../components/Confetti'
import { CountUp } from '../components/CountUp'
import type { Comparison } from '../lib/online'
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
  /** undefined = loading, null = unavailable/not shown */
  comparison?: Comparison | null
  onRematch: () => void
  onHome: () => void
  onLeaderboard?: () => void
}

export function Results({ outcome, me, opponent, opponentOnline, comparison, onRematch, onHome, onLeaderboard }: Props) {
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
          <div className="muted small">
            {myCorrect}/{qs.length} correct{avgMs ? ` · ${(avgMs / 1000).toFixed(1)}s avg` : ''}
          </div>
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

      <div className="results-actions">
        <button className="btn ghost lg" onClick={onHome}>
          Home
        </button>
        <button className="btn primary lg grow" disabled={!solo && !opponentOnline} onClick={onRematch}>
          {solo ? 'Play again' : opponentOnline ? 'Rematch' : `${opponent.name} is offline`}
        </button>
      </div>

      {onLeaderboard && comparison !== null && (
        <CompareCard
          comparison={comparison}
          accuracy={myCorrect / qs.length}
          ppq={myScore / qs.length}
          topic={cat.name}
          onLeaderboard={onLeaderboard}
        />
      )}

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
                  <span>{points(a, q) ? `+${points(a, q)}` : '0'}</span>
                  {!solo && (
                    <span className="bd-opp">
                      {opponent.avatar} {points(theirs[i], q) ? `+${points(theirs[i], q)}` : '0'}
                    </span>
                  )}
                </span>
              </li>
            )
          })}
        </ol>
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

function CompareCard({
  comparison,
  accuracy,
  ppq,
  topic,
  onLeaderboard,
}: {
  comparison: Comparison | undefined
  accuracy: number
  ppq: number
  topic: string
  onLeaderboard: () => void
}) {
  if (!comparison) {
    return (
      <div className="glass card compare">
        <h2>How you compare</h2>
        <div className="muted small">Comparing with everyone's scores…</div>
      </div>
    )
  }
  const beat = Math.round(comparison.beat * 100)
  return (
    <div className="glass card compare">
      <div className="section-head">
        <h2>How you compare</h2>
        <button className="btn ghost sm" onClick={onLeaderboard}>
          🏆 Leaderboard
        </button>
      </div>
      <div className="beat">
        You scored higher than <b className="grad-text">{beat}%</b> of {comparison.scope === 'topic' ? `${topic} games` : 'all games'}
      </div>
      <CompareBar label="Accuracy" mine={accuracy} avg={comparison.accuracy} max={1} fmt={(v) => `${Math.round(v * 100)}%`} />
      <CompareBar label="Points per question" mine={ppq} avg={comparison.ppq} max={1000} fmt={(v) => Math.round(v).toLocaleString()} />
      <div className="muted small">
        Based on {comparison.games.toLocaleString()} {comparison.games === 1 ? 'game' : 'games'} played {comparison.scope === 'topic' ? `in ${topic}` : 'by everyone'}.
      </div>
    </div>
  )
}

function CompareBar({ label, mine, avg, max, fmt }: { label: string; mine: number; avg: number; max: number; fmt: (v: number) => string }) {
  const pct = (v: number) => `${Math.max(2, Math.min(100, (v / max) * 100))}%`
  return (
    <div className="cmp">
      <div className="cmp-label">{label}</div>
      <div className="cmp-row">
        <span className="cmp-who">You</span>
        <div className="cmp-track">
          <div className="cmp-fill mine" style={{ width: pct(mine) }} />
        </div>
        <span className="cmp-val">{fmt(mine)}</span>
      </div>
      <div className="cmp-row">
        <span className="cmp-who muted">Average</span>
        <div className="cmp-track">
          <div className="cmp-fill avg" style={{ width: pct(avg) }} />
        </div>
        <span className="cmp-val muted">{fmt(avg)}</span>
      </div>
    </div>
  )
}
