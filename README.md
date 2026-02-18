# Chess Coach (Free ChessReps-style Trainer)

A free, lightweight chess opening trainer for friends.  
Learn openings through “reps” (repeatable lines), explore different routes/branches, and spar against a Stockfish bot to practice converting opening advantage into real games.

## What this app does

### ✅ Opening Reps (like Chessreps)
- Pick an opening (e.g., London, Caro-Kann, Sicilian)
- Train lines as “reps”:
  - You’re shown a position and must play the correct move
  - The app checks correctness and keeps you on track
- Supports branching routes (multiple correct responses depending on opponent moves)

### ✅ Explore Mode
- Browse the opening tree like a map
- Click through moves and see where each route leads
- Add notes to a position (optional)

### ✅ Play vs Stockfish
- Play from the start position **or from any opening position**
- Stockfish runs locally in the browser (WASM) so it’s free
- Adjustable skill level / depth

## Tech stack
- **Next.js (App Router) + TypeScript**
- **chess.js** for move legality + PGN/FEN handling
- **react-chessboard** (or similar) for board UI
- **Stockfish (WASM)** for bot play (client-side)
- Storage (pick one):
  - v1: local JSON + `localStorage` (fastest to ship)
  - later: Supabase/Firebase if you want accounts + cloud sync

## MVP scope (what we’re building first)
**Goal:** A working training loop + opening data + Stockfish sparring.

**MVP includes:**
1. Opening picker
2. Training mode (prompt → user move → feedback → next)
3. Simple opening tree support (branching)
4. Import lines via PGN
5. Play vs Stockfish from any position

**Later upgrades (nice-to-have):**
- Spaced repetition scheduling
- Accuracy stats per opening
- Friends leaderboard (only if you want accounts)
- Mobile-first polishing

## Getting started

### 1) Create the project
```bash
npx create-next-app@latest chess-coach --ts --app
cd chess-coach
