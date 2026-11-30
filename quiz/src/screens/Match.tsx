import { useCallback, useEffect, useRef, useState } from 'react'
import { Avatar } from '../components/Avatar'
import { CountUp } from '../components/CountUp'
import { Modal } from '../components/Modal'
import { net } from '../lib/net'
import { points, QUESTION_MS, total } from '../lib/scoring'
import { sfx } from '../lib/sound'
import { categoryById } from '../lib/trivia'
import type { Answer, Friend, MatchSettings, Profile, Question } from '../lib/types'

const REVEAL_MS = 2800
const GRACE_MS = 3000
const LETTERS = ['A', 'B', 'C', 'D']
const EMOTES = ['🔥', '😂', '😱', '👏', '🤯', '😎']

export interface MatchInfo {
  id: string
  questions: Question[]
  settings: MatchSettings
  opponent: string | null
  role: 'host' | 'guest' | 'solo'
}

export interface MatchOutcome {
  info: MatchInfo
  mine: Answer[]
  theirs: Answer[]
  opponentLeft: boolean
}

type Phase = 'countdown' | 'question' | 'reveal'

interface Props {
  info: MatchInfo
  me: Profile
  opponent: Friend | null
  opponentOnline: boolean
  onFinish: (o: MatchOutcome) => void
  onQuit: () => void
}

export function Match({ info, me, opponent, opponentOnline, onFinish, onQuit }: Props) {
  const { questions, role } = info
  const solo = role === 'solo'
  const [phase, setPhase] = useState<Phase>('countdown')
  const [count, setCount] = useState(3)
  const [index, setIndex] = useState(0)
  const [mine, setMine] = useState<Answer[]>([])
  const [theirs, setTheirs] = useState<Answer[]>([])
  const [remaining, setRemaining] = useState(QUESTION_MS)
  const [emotes, setEmotes] = useState<{ id: number; emoji: string; mine: boolean }[]>([])
  const [confirmQuit, setConfirmQuit] = useState(false)

  const qStart = useRef(0)
  const finished = useRef(false)
  const state = useRef({ index, mine, theirs, phase })
  state.current = { index, mine, theirs, phase }

  const q = questions[index]
  const myA = mine[index]
  const theirA = theirs[index]
  const driver = role !== 'guest' || !opponentOnline

  const finish = useCallback(
    (opponentLeft = false) => {
      if (finished.current) return
      finished.current = true
      const { mine: m, theirs: t } = state.current
      onFinish({ info, mine: m, theirs: t, opponentLeft })
    },
    [info, onFinish],
  )

  const goTo = useCallback((i: number) => {
    // Anything left unanswered on earlier questions counts as a miss.
    setMine((m) => fill(m, i))
    setTheirs((t) => fill(t, i))
    setIndex(i)
    setPhase('question')
    setRemaining(QUESTION_MS)
    qStart.current = performance.now()
  }, [])

  // 3-2-1 countdown
  useEffect(() => {
    if (phase !== 'countdown') return
    if (count === 0) {
      sfx.go()
      goTo(0)
      return
    }
    sfx.tick()
    const t = setTimeout(() => setCount((c) => c - 1), 800)
    return () => clearTimeout(t)
  }, [phase, count, goTo])

  const answer = useCallback(
    (choice: number | null) => {
      const s = state.current
      if (s.phase !== 'question' || s.mine[s.index]) return
      const ms = choice === null ? QUESTION_MS : Math.min(QUESTION_MS, performance.now() - qStart.current)
      const a: Answer = { choice, ms }
      setMine((m) => {
        const n = [...m]
        n[s.index] = a
        return n
      })
      if (choice !== null) sfx.tap()
      if (info.opponent) net.send(info.opponent, { t: 'answer', id: info.id, index: s.index, choice, ms })
    },
    [info.id, info.opponent],
  )

  // Question timer
  useEffect(() => {
    if (phase !== 'question') return
    const iv = setInterval(() => {
      const left = Math.max(0, QUESTION_MS - (performance.now() - qStart.current))
      setRemaining(left)
      if (left <= 0) answer(null)
      // If the opponent never answers (lag/dropped), stop waiting after a grace period.
      if (left <= 0 && performance.now() - qStart.current > QUESTION_MS + GRACE_MS) {
        setTheirs((t) => {
          if (t[state.current.index]) return t
          const n = [...t]
          n[state.current.index] = { choice: null, ms: QUESTION_MS }
          return n
        })
      }
    }, 100)
    return () => clearInterval(iv)
  }, [phase, answer])

  // Opponent dropped mid-question: don't wait on them.
  useEffect(() => {
    if (solo || opponentOnline || phase !== 'question') return
    setTheirs((t) => {
      if (t[index]) return t
      const n = [...t]
      n[index] = { choice: null, ms: QUESTION_MS }
      return n
    })
  }, [solo, opponentOnline, phase, index])

  // Reveal once both have answered
  useEffect(() => {
    if (phase !== 'question' || !myA || (!solo && !theirA)) return
    setPhase('reveal')
    if (myA.choice === q.correct) sfx.correct()
    else sfx.wrong()
  }, [phase, myA, theirA, solo, q])

  // Advance after reveal
  useEffect(() => {
    if (phase !== 'reveal') return
    const last = index === questions.length - 1
    if (!last && !driver) return // guest waits for the host's "next"
    const t = setTimeout(() => {
      if (last) return finish()
      if (info.opponent) net.send(info.opponent, { t: 'next', id: info.id, index: index + 1 })
      goTo(index + 1)
    }, REVEAL_MS)
    return () => clearTimeout(t)
  }, [phase, index, driver, questions.length, finish, goTo, info.id, info.opponent])

  // Messages from opponent
  useEffect(() => {
    if (!info.opponent) return
    return net.on({
      message: (from, msg) => {
        if (from !== info.opponent || !('id' in msg) || msg.id !== info.id) return
        if (msg.t === 'answer') {
          setTheirs((t) => {
            if (t[msg.index]) return t
            const n = [...t]
            n[msg.index] = { choice: msg.choice, ms: msg.ms }
            return n
          })
        } else if (msg.t === 'next') {
          if (msg.index > state.current.index && msg.index < questions.length) goTo(msg.index)
        } else if (msg.t === 'leave') {
          finish(true)
        } else if (msg.t === 'emote') {
          pushEmote(msg.emoji, false)
        }
      },
    })
  }, [info.id, info.opponent, questions.length, goTo, finish])

  const pushEmote = (emoji: string, isMine: boolean) => {
    const id = Math.random()
    setEmotes((e) => [...e.slice(-5), { id, emoji, mine: isMine }])
    setTimeout(() => setEmotes((e) => e.filter((x) => x.id !== id)), 2200)
  }

  const sendEmote = (emoji: string) => {
    pushEmote(emoji, true)
    if (info.opponent) net.send(info.opponent, { t: 'emote', id: info.id, emoji })
  }

  const quit = () => {
    if (info.opponent) net.send(info.opponent, { t: 'leave', id: info.id })
    finished.current = true
    onQuit()
  }

  const myScore = total(mine, questions)
  const theirScore = total(theirs, questions)
  const revealed = phase === 'reveal'
  const secs = Math.ceil(remaining / 1000)
  const pct = remaining / QUESTION_MS
  const cat = categoryById(info.settings.category)

  if (phase === 'countdown') {
    return (
      <div className="match countdown-screen">
        <div className="versus">
          <PlayerBadge p={me} label="You" />
          {opponent ? (
            <>
              <div className="vs">VS</div>
              <PlayerBadge p={opponent} label={opponent.name} />
            </>
          ) : null}
        </div>
        <div className="muted">
          {cat.emoji} {cat.name} · {questions.length} questions
        </div>
        <div className="countdown" key={count}>
          {count || 'GO'}
        </div>
      </div>
    )
  }

  return (
    <div className="match page-enter">
      <header className="match-top">
        <div className="score-chip">
          <Avatar profile={me} size={38} />
          <div>
            <div className="score-name">You</div>
            <div className="score-val">
              <CountUp value={myScore} />
            </div>
          </div>
        </div>
        <div className="q-progress">
          <div className="q-count">
            {index + 1}
            <span>/{questions.length}</span>
          </div>
          <button className="quit" onClick={() => setConfirmQuit(true)} aria-label="Quit match">
            ✕
          </button>
        </div>
        {opponent ? (
          <div className="score-chip right">
            <div>
              <div className="score-name">{opponent.name}</div>
              <div className="score-val">
                <CountUp value={theirScore} />
              </div>
            </div>
            <Avatar profile={opponent} size={38} online={opponentOnline} />
          </div>
        ) : (
          <div className="score-chip right ghosted" />
        )}
      </header>

      <div className="dots">
        {questions.map((qq, i) => {
          const a = mine[i]
          const cls = i === index ? 'cur' : !a || i > index || (i === index && !revealed) ? '' : a.choice === qq.correct ? 'ok' : 'bad'
          return <span key={i} className={`dot ${cls}`} />
        })}
      </div>

      <div className="timer">
        <div
          className={`timer-fill ${secs <= 5 && !revealed ? 'hot' : ''}`}
          style={{ transform: `scaleX(${revealed ? (myA ? Math.max(0, 1 - myA.ms / QUESTION_MS) : 0) : pct})` }}
        />
      </div>

      <div className="question-card glass" key={index}>
        <div className="q-meta">
          <span className="chip">{q.category}</span>
          <span className={`chip diff-${q.difficulty}`}>{q.difficulty}</span>
          <span className={`secs ${secs <= 5 && !revealed ? 'hot' : ''}`}>{revealed ? '' : `${secs}s`}</span>
        </div>
        <h2 className="q-text">{q.text}</h2>
      </div>

      <div className="answers">
        {q.answers.map((ans, i) => {
          const picked = myA?.choice === i
          const theirPick = revealed && theirA?.choice === i
          let cls = 'answer'
          if (revealed) {
            if (i === q.correct) cls += ' correct'
            else if (picked) cls += ' wrong'
            else cls += ' dim'
          } else if (picked) cls += ' picked'
          return (
            <button key={i} className={cls} style={{ animationDelay: `${i * 60}ms` }} disabled={!!myA || revealed} onClick={() => answer(i)}>
              <span className="letter">{LETTERS[i]}</span>
              <span className="answer-text">{ans}</span>
              <span className="pickers">
                {revealed && picked && <Avatar profile={me} size={26} />}
                {theirPick && opponent && <Avatar profile={opponent} size={26} />}
              </span>
            </button>
          )
        })}
      </div>

      <div className="match-foot">
        {revealed ? (
          <div className="reveal-line">
            <span className={`gain ${points(myA, q) ? 'pos' : 'zero'}`}>
              {points(myA, q) ? `+${points(myA, q)}` : myA?.choice === null ? "Time's up" : 'Missed'}
            </span>
            {opponent && (
              <span className="muted small">
                {opponent.name}: {points(theirA, q) ? `+${points(theirA, q)}` : theirA?.choice === null ? 'no answer' : 'missed'}
              </span>
            )}
          </div>
        ) : opponent ? (
          <div className={`opp-status ${theirA ? 'locked' : ''}`}>
            {!opponentOnline ? `${opponent.name} disconnected` : theirA ? `${opponent.name} locked in ✓` : `${opponent.name} is thinking…`}
          </div>
        ) : myA ? (
          <div className="opp-status">Locked in</div>
        ) : (
          <div className="opp-status muted">Faster answers earn more points</div>
        )}

        {opponent && (
          <div className="emote-bar">
            {EMOTES.map((e) => (
              <button key={e} onClick={() => sendEmote(e)} aria-label={`Send ${e}`}>
                {e}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="emote-layer" aria-hidden>
        {emotes.map((e) => (
          <span key={e.id} className={`emote-float ${e.mine ? 'mine' : 'theirs'}`}>
            {e.emoji}
          </span>
        ))}
      </div>

      {confirmQuit && (
        <Modal onClose={() => setConfirmQuit(false)}>
          <h2>Leave match?</h2>
          <p className="muted">{opponent ? `${opponent.name} will win by forfeit.` : 'Your progress in this quiz will be lost.'}</p>
          <div className="row gap">
            <button className="btn ghost grow" onClick={() => setConfirmQuit(false)}>
              Keep playing
            </button>
            <button className="btn danger grow" onClick={quit}>
              Leave
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

function fill(arr: Answer[], upTo: number): Answer[] {
  let changed = false
  const n = [...arr]
  for (let i = 0; i < upTo; i++) {
    if (!n[i]) {
      n[i] = { choice: null, ms: QUESTION_MS }
      changed = true
    }
  }
  return changed ? n : arr
}

function PlayerBadge({ p, label }: { p: Profile; label: string }) {
  return (
    <div className="player-badge">
      <Avatar profile={p} size={84} />
      <div className="player-badge-name">{label}</div>
    </div>
  )
}
