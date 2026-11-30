# Mindclash

Live trivia duels against your friends.

- **Friend codes**: every player gets a code like `VCSC-25GB`. Add a friend by their code and they show up in your list (and you in theirs) with a live online indicator.
- **Real-time 1v1 matches**: challenge an online friend, pick a category, difficulty and length, and both of you get the same questions at the same moment. Faster correct answers score more (500 for a correct answer, plus up to 500 for speed). You can also send emoji reactions during a match.
- **Questions pulled from online sources**: clearly worded easy/medium questions from [The Trivia API](https://the-trivia-api.com) where it covers the topic, and easy-level questions from [Open Trivia DB](https://opentdb.com) for the rest (each falls back to the other, then to a small built-in pack).
- **Solo practice**, head-to-head win/loss records, match history and a breakdown of every question.

- **Global leaderboard** (optional): each player's best game, this week and all time, plus a "how you compare" panel after every quiz showing your accuracy and points against everyone's average.

## Global leaderboard setup

The leaderboard uses a free [Supabase](https://supabase.com) project:

1. Create a project, open **SQL Editor**, paste `supabase/schema.sql` and run it.
2. Put the project URL and its publishable (anon) key in `.env.production`:

   ```
   VITE_SUPABASE_URL=https://YOUR-PROJECT.supabase.co
   VITE_SUPABASE_KEY=YOUR-PUBLISHABLE-KEY
   ```

The publishable key is meant to be public; row-level security only lets it read scores and add new ones. Without these settings the leaderboard is hidden and everything else works.

## How it works

There is no backend to run. Each player is a [PeerJS](https://peerjs.com) peer whose id comes from their friend code, so browsers connect directly over WebRTC. The public PeerJS cloud server only brokers the connection. The challenger fetches the questions and sends them to the opponent. Profiles, friends and history are stored in the browser's localStorage.

## Develop

```bash
npm install
npm run dev
```

To use your own PeerServer instead of the public one, set `VITE_PEER_HOST`, `VITE_PEER_PORT`, `VITE_PEER_PATH` and `VITE_PEER_SECURE`.

Deployed to GitHub Pages at https://microwave246.github.io/Ai/ on every push to the default branch.
