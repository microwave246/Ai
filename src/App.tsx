import { useCallback, useEffect, useRef, useState } from 'react'
import { Avatar } from './components/Avatar'
import { Logo } from './components/Logo'
import { Modal } from './components/Modal'
import { net, type NetStatus } from './lib/net'
import { compare, onlineEnabled, submitScore, type Comparison } from './lib/online'
import { correctCount, total } from './lib/scoring'
import { setSoundEnabled, sfx } from './lib/sound'
import * as store from './lib/storage'
import { categoryById, fetchQuestions } from './lib/trivia'
import type { Friend, HistoryEntry, MatchSettings, Msg, Profile } from './lib/types'
import { Home } from './screens/Home'
import { Leaderboard } from './screens/Leaderboard'
import { Match, type MatchInfo, type MatchOutcome } from './screens/Match'
import { Onboarding } from './screens/Onboarding'
import { Results } from './screens/Results'
import { Setup } from './screens/Setup'

type View =
  | { k: 'home' }
  | { k: 'setup'; opponent: string | null; category: number }
  | { k: 'match'; info: MatchInfo }
  | { k: 'results'; outcome: MatchOutcome }
  | { k: 'profile' }
  | { k: 'leaderboard' }

interface Outgoing {
  id: string
  to: string
  settings: MatchSettings
  status: 'waiting' | 'declined' | 'preparing'
}
interface Incoming {
  id: string
  from: string
  settings: MatchSettings
}
interface Toast {
  id: number
  text: string
}

export default function App() {
  const [profile, setProfile] = useState<Profile | null>(store.loadProfile)
  const [friends, setFriends] = useState<Friend[]>(store.loadFriends)
  const [history, setHistory] = useState<HistoryEntry[]>(store.loadHistory)
  const [online, setOnline] = useState<Set<string>>(new Set())
  const [netStatus, setNetStatus] = useState<NetStatus>('connecting')
  const [sound, setSound] = useState(store.loadSound)
  const [view, setView] = useState<View>({ k: 'home' })
  const [outgoing, setOutgoing] = useState<Outgoing | null>(null)
  const [incoming, setIncoming] = useState<Incoming[]>([])
  const [waitingStart, setWaitingStart] = useState<{ id: string; from: string } | null>(null)
  const [loading, setLoading] = useState<string | null>(null)
  const [toasts, setToasts] = useState<Toast[]>([])
  const [comparisons, setComparisons] = useState<Record<string, Comparison | null>>({})

  const live = useRef({ profile, friends, view, outgoing, waitingStart })
  live.current = { profile, friends, view, outgoing, waitingStart }

  useEffect(() => store.saveFriends(friends), [friends])
  useEffect(() => store.saveHistory(history), [history])
  useEffect(() => {
    store.saveSound(sound)
    setSoundEnabled(sound)
  }, [sound])

  const toast = useCallback((text: string) => {
    const id = Math.random()
    setToasts((t) => [...t, { id, text }])
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])

  const friendName = (code: string) => live.current.friends.find((f) => f.code === code)?.name ?? 'Your friend'

  // ── Networking ────────────────────────────────────────────────────────────
  const code = profile?.code
  useEffect(() => {
    if (!code) return
    net.start(code, () => live.current.friends.map((f) => f.code))
    return () => net.stop()
  }, [code])

  // Re-introduce ourselves when our profile changes.
  useEffect(() => {
    if (!profile) return
    for (const f of live.current.friends) net.send(f.code, { t: 'hello', profile })
  }, [profile])

  const startHosting = useCallback(async (o: Outgoing) => {
    const { questions } = await fetchQuestions(o.settings.category, o.settings.amount)
    // Challenge may have been cancelled while we were fetching.
    if (live.current.outgoing?.id !== o.id) return
    if (!net.send(o.to, { t: 'start', id: o.id, settings: o.settings, questions })) {
      setOutgoing(null)
      toast(`${friendName(o.to)} disconnected`)
      return
    }
    setOutgoing(null)
    setView({ k: 'match', info: { id: o.id, questions, settings: o.settings, opponent: o.to, role: 'host' } })
  }, [toast])

  const handleMessage = useCallback(
    (from: string, msg: Msg) => {
      const s = live.current
      switch (msg.t) {
        case 'hello': {
          const p = msg.profile
          if (p.code !== from) return
          // Answer a first hello so both sides learn each other's profile even if
          // one of the opening messages is dropped.
          if (!msg.reply && s.profile) net.send(from, { t: 'hello', profile: s.profile, reply: true })
          const clean = { code: from, name: String(p.name).slice(0, 18), avatar: String(p.avatar).slice(0, 8), color: Number(p.color) || 0 }
          setFriends((fs) => {
            const existing = fs.find((f) => f.code === from)
            if (existing) return fs.map((f) => (f.code === from ? { ...f, ...clean } : f))
            toast(`${clean.name} added you as a friend`)
            sfx.ping()
            return [...fs, { ...clean, addedAt: Date.now(), wins: 0, losses: 0, draws: 0 }]
          })
          break
        }
        case 'challenge': {
          const busy = s.view.k === 'match' || !!s.outgoing || !!s.waitingStart
          if (busy) {
            net.send(from, { t: 'challenge-reply', id: msg.id, accept: false })
            return
          }
          sfx.ping()
          setIncoming((inc) => [...inc.filter((i) => i.from !== from), { id: msg.id, from, settings: msg.settings }])
          break
        }
        case 'challenge-cancel':
          setIncoming((inc) => inc.filter((i) => i.id !== msg.id))
          break
        case 'challenge-reply': {
          const o = s.outgoing
          if (!o || o.id !== msg.id || o.to !== from || o.status !== 'waiting') return
          if (msg.accept) {
            const next = { ...o, status: 'preparing' as const }
            setOutgoing(next)
            live.current.outgoing = next
            void startHosting(next)
          } else {
            setOutgoing({ ...o, status: 'declined' })
          }
          break
        }
        case 'start': {
          if (s.waitingStart?.id !== msg.id || s.waitingStart.from !== from) return
          setWaitingStart(null)
          setView({ k: 'match', info: { id: msg.id, questions: msg.questions, settings: msg.settings, opponent: from, role: 'guest' } })
          break
        }
      }
    },
    [startHosting, toast],
  )

  useEffect(() => {
    return net.on({
      status: setNetStatus,
      message: handleMessage,
      presence: (c, isOn) => {
        setOnline((prev) => {
          if (prev.has(c) === isOn) return prev
          const n = new Set(prev)
          if (isOn) n.add(c)
          else n.delete(c)
          return n
        })
        const s = live.current
        if (isOn && s.profile) net.send(c, { t: 'hello', profile: s.profile })
        if (!isOn) {
          setIncoming((inc) => inc.filter((i) => i.from !== c))
          if (s.outgoing?.to === c && s.outgoing.status === 'waiting') setOutgoing({ ...s.outgoing, status: 'declined' })
          if (s.waitingStart?.from === c) {
            setWaitingStart(null)
            toast(`${friendName(c)} disconnected`)
          }
        }
      },
    })
  }, [handleMessage, toast])

  // Don't wait forever for a host's questions.
  useEffect(() => {
    if (!waitingStart) return
    const t = setTimeout(() => {
      setWaitingStart(null)
      toast("The match couldn't start. Try again.")
    }, 45000)
    return () => clearTimeout(t)
  }, [waitingStart, toast])

  // ── Actions ───────────────────────────────────────────────────────────────
  const addFriend = (c: string): string | null => {
    if (!profile) return null
    if (c === profile.code) return "That's your own code"
    if (friends.some((f) => f.code === c)) return 'Already in your friends list'
    setFriends((fs) => [...fs, { code: c, name: `Player ${c.slice(0, 4)}`, avatar: '❔', color: 220, addedAt: Date.now(), wins: 0, losses: 0, draws: 0 }])
    net.connect(c)
    toast('Friend added')
    return null
  }

  const removeFriend = (c: string) => setFriends((fs) => fs.filter((f) => f.code !== c))

  const challenge = (to: string, settings: MatchSettings) => {
    const o: Outgoing = { id: store.uid(), to, settings, status: 'waiting' }
    if (!net.send(to, { t: 'challenge', id: o.id, settings })) {
      toast(`${friendName(to)} is offline`)
      return
    }
    setOutgoing(o)
    setView({ k: 'home' })
  }

  const cancelOutgoing = () => {
    if (outgoing?.status === 'waiting') net.send(outgoing.to, { t: 'challenge-cancel', id: outgoing.id })
    setOutgoing(null)
  }

  const respond = (inc: Incoming, accept: boolean) => {
    setIncoming((all) => all.filter((i) => i.id !== inc.id))
    if (!net.send(inc.from, { t: 'challenge-reply', id: inc.id, accept })) {
      if (accept) toast(`${friendName(inc.from)} went offline`)
      return
    }
    if (accept) {
      // Decline anything else that was queued up.
      incoming.filter((i) => i.id !== inc.id).forEach((i) => net.send(i.from, { t: 'challenge-reply', id: i.id, accept: false }))
      setIncoming([])
      setWaitingStart({ id: inc.id, from: inc.from })
    }
  }

  const startSolo = async (settings: MatchSettings) => {
    setLoading('Fetching fresh questions…')
    const { questions, source } = await fetchQuestions(settings.category, settings.amount)
    setLoading(null)
    if (source === 'offline') toast("Couldn't reach the trivia servers — using the offline pack")
    setView({ k: 'match', info: { id: store.uid(), questions, settings, opponent: null, role: 'solo' } })
  }

  const finishMatch = (o: MatchOutcome) => {
    const qs = o.info.questions
    const mine = total(o.mine, qs)
    const theirs = total(o.theirs, qs)
    setHistory((h) => [
      {
        id: o.info.id,
        at: Date.now(),
        opponent: o.info.opponent,
        category: o.info.settings.category,
        myScore: mine,
        oppScore: o.opponentLeft ? Math.min(theirs, mine - 1) : theirs,
        correct: correctCount(o.mine, qs),
        total: qs.length,
      },
      ...h,
    ])
    if (o.info.opponent) {
      const result = o.opponentLeft || mine > theirs ? 'wins' : mine < theirs ? 'losses' : 'draws'
      setFriends((fs) => fs.map((f) => (f.code === o.info.opponent ? { ...f, [result]: f[result] + 1 } : f)))
    }
    setView({ k: 'results', outcome: o })

    // Compare against everyone, then add this game to the global leaderboard.
    if (onlineEnabled && profile && !o.opponentLeft) {
      const id = o.info.id
      const entry = {
        player_code: profile.code,
        name: profile.name,
        avatar: profile.avatar,
        color: profile.color,
        category: o.info.settings.category,
        score: mine,
        correct: correctCount(o.mine, qs),
        total: qs.length,
        mode: o.info.opponent ? ('duel' as const) : ('solo' as const),
      }
      compare(entry.category, mine / qs.length)
        .catch(() => null)
        .then((c) => setComparisons((all) => ({ ...all, [id]: c })))
        .finally(() => submitScore(entry).catch((e) => console.warn('Score not saved', e)))
    }
  }

  // ── Render ────────────────────────────────────────────────────────────────
  if (!profile) {
    return (
      <Shell>
        <Onboarding onDone={(p) => (store.saveProfile(p), setProfile(p))} />
      </Shell>
    )
  }

  const friendOf = (c: string | null) => (c ? (friends.find((f) => f.code === c) ?? null) : null)
  const inGame = view.k === 'match'

  return (
    <Shell>
      {!inGame && (
        <header className="topbar">
          <button className="logo-btn" onClick={() => setView({ k: 'home' })} aria-label="Home">
            <Logo />
          </button>
          <div className="topbar-right">
            <span className={`net-pill ${netStatus}`} title="Connection status">
              <i />
              {netStatus === 'online' ? 'Online' : netStatus === 'connecting' ? 'Connecting' : netStatus === 'taken' ? 'Open elsewhere' : 'Offline'}
            </span>
            {onlineEnabled && (
              <button className="icon-btn" onClick={() => setView({ k: 'leaderboard' })} aria-label="Leaderboard">
                🏆
              </button>
            )}
            <button className="icon-btn" onClick={() => setSound((s) => !s)} aria-label={sound ? 'Mute sounds' : 'Unmute sounds'}>
              {sound ? '🔊' : '🔇'}
            </button>
            <button className="me-chip" onClick={() => setView({ k: 'profile' })} aria-label="Edit profile">
              <Avatar profile={profile} size={34} />
              <span className="me-name">{profile.name}</span>
            </button>
          </div>
        </header>
      )}

      {netStatus === 'taken' && (
        <div className="banner">
          Mindclash is open in another tab or device with this profile.
          <button className="btn sm secondary" onClick={() => net.retry(profile.code)}>
            Use here
          </button>
        </div>
      )}

      <main className={inGame ? 'main game' : 'main'}>
        {view.k === 'home' && (
          <Home
            profile={profile}
            friends={friends}
            online={online}
            history={history}
            onAddFriend={addFriend}
            onRemoveFriend={removeFriend}
            onChallenge={(c) => setView({ k: 'setup', opponent: c, category: 0 })}
            onSolo={(cat) => setView({ k: 'setup', opponent: null, category: cat })}
            onLeaderboard={onlineEnabled ? () => setView({ k: 'leaderboard' }) : undefined}
            onToast={toast}
          />
        )}
        {view.k === 'leaderboard' && (
          <Leaderboard me={profile} friendCodes={new Set(friends.map((f) => f.code))} onBack={() => setView({ k: 'home' })} />
        )}
        {view.k === 'profile' && (
          <Onboarding
            initial={profile}
            onCancel={() => setView({ k: 'home' })}
            onDone={(p) => {
              store.saveProfile(p)
              setProfile(p)
              setView({ k: 'home' })
            }}
          />
        )}
        {view.k === 'setup' && (
          <Setup
            opponent={friendOf(view.opponent)}
            initialCategory={view.category}
            online={!!view.opponent && online.has(view.opponent)}
            onBack={() => setView({ k: 'home' })}
            onStart={(s) => (view.opponent ? challenge(view.opponent, s) : void startSolo(s))}
          />
        )}
        {view.k === 'match' && (
          <Match
            key={view.info.id}
            info={view.info}
            me={profile}
            opponent={friendOf(view.info.opponent)}
            opponentOnline={!!view.info.opponent && online.has(view.info.opponent)}
            onFinish={finishMatch}
            onQuit={() => setView({ k: 'home' })}
          />
        )}
        {view.k === 'results' && (
          <Results
            outcome={view.outcome}
            me={profile}
            opponent={friendOf(view.outcome.info.opponent)}
            opponentOnline={!!view.outcome.info.opponent && online.has(view.outcome.info.opponent)}
            comparison={onlineEnabled && !view.outcome.opponentLeft ? comparisons[view.outcome.info.id] : null}
            onLeaderboard={onlineEnabled ? () => setView({ k: 'leaderboard' }) : undefined}
            onHome={() => setView({ k: 'home' })}
            onRematch={() => {
              const { info } = view.outcome
              if (info.opponent) challenge(info.opponent, info.settings)
              else void startSolo(info.settings)
            }}
          />
        )}
      </main>

      {outgoing && (
        <Modal>
          {(() => {
            const f = friendOf(outgoing.to)
            const cat = categoryById(outgoing.settings.category)
            return (
              <div className="challenge-modal">
                {f && (
                  <div className={`pulse-avatar ${outgoing.status === 'declined' ? 'still' : ''}`}>
                    <Avatar profile={f} size={80} />
                  </div>
                )}
                <h2>
                  {outgoing.status === 'waiting' && `Waiting for ${f?.name ?? 'friend'}…`}
                  {outgoing.status === 'preparing' && 'Challenge accepted!'}
                  {outgoing.status === 'declined' && `${f?.name ?? 'Friend'} can’t play right now`}
                </h2>
                <p className="muted">
                  {outgoing.status === 'preparing'
                    ? 'Pulling fresh questions from the trivia vault…'
                    : `${cat.emoji} ${cat.name} · ${outgoing.settings.amount} questions`}
                </p>
                {outgoing.status === 'preparing' ? (
                  <div className="spinner" />
                ) : (
                  <button className="btn ghost" onClick={cancelOutgoing}>
                    {outgoing.status === 'declined' ? 'Close' : 'Cancel challenge'}
                  </button>
                )}
              </div>
            )
          })()}
        </Modal>
      )}

      {!outgoing && !inGame && incoming.length > 0 && (
        <Modal>
          {(() => {
            const inc = incoming[0]
            const f = friendOf(inc.from)
            const cat = categoryById(inc.settings.category)
            return (
              <div className="challenge-modal">
                <div className="eyebrow">Incoming challenge</div>
                {f && (
                  <div className="pulse-avatar">
                    <Avatar profile={f} size={80} />
                  </div>
                )}
                <h2>{f?.name ?? 'A friend'} wants to clash!</h2>
                <div className="challenge-cat" style={{ ['--h' as string]: cat.hue }}>
                  <span>{cat.emoji}</span> {cat.name}
                </div>
                <p className="muted">
                  {inc.settings.amount} questions
                </p>
                <div className="row gap full">
                  <button className="btn ghost grow" onClick={() => respond(inc, false)}>
                    Decline
                  </button>
                  <button className="btn primary grow" onClick={() => respond(inc, true)}>
                    Accept
                  </button>
                </div>
              </div>
            )
          })()}
        </Modal>
      )}

      {(waitingStart || loading) && (
        <Modal>
          <div className="challenge-modal">
            <div className="spinner" />
            <h2>{loading ?? 'Get ready…'}</h2>
            <p className="muted">{loading ? 'Hang tight, this only takes a moment.' : `${friendName(waitingStart!.from)} is loading the questions.`}</p>
          </div>
        </Modal>
      )}

      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className="toast glass">
            {t.text}
          </div>
        ))}
      </div>
    </Shell>
  )
}

function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="shell">
      <div className="aurora" aria-hidden>
        <span className="blob b1" />
        <span className="blob b2" />
        <span className="blob b3" />
        <span className="grain" />
      </div>
      {children}
    </div>
  )
}
