"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Chessground } from "chessground";
import type { Api } from "chessground/api";
import type { Config } from "chessground/config";
import "chessground/assets/chessground.base.css";
import "chessground/assets/chessground.brown.css";
import "chessground/assets/chessground.cburnett.css";

import { OPENINGS, type Opening } from "@/data/openings";
import { getNodeForHistory, randomChoice } from "@/lib/moveTree";

type Color = "white" | "black";

function turnColor(chess: Chess): Color {
  return chess.turn() === "b" ? "black" : "white";
}

export default function TrainPage() {
  const game = useMemo(() => new Chess(), []);
  const boardRef = useRef<HTMLDivElement | null>(null);
  const apiRef = useRef<Api | null>(null);

  // UI state
  const [openingId, setOpeningId] = useState(OPENINGS[0]?.id ?? "");
  const opening = OPENINGS.find((o) => o.id === openingId);

  const [status, setStatus] = useState("Select an opening, then Start rep.");
  const [historySan, setHistorySan] = useState<string[]>([]);
  const [isComplete, setIsComplete] = useState(false);

  // Refs (avoid stale closures)
  const openingRef = useRef<Opening | undefined>(opening);
  const playerRef = useRef<Color>(opening?.color ?? "white");
  const historyRef = useRef<string[]>([]);
  const completeRef = useRef(false);

  useEffect(() => {
    openingRef.current = opening;
    playerRef.current = opening?.color ?? "white";
  }, [opening]);

  function setHistoryBoth(next: string[]) {
    historyRef.current = next;
    setHistorySan(next);
  }

  function setCompleteBoth(v: boolean) {
    completeRef.current = v;
    setIsComplete(v);
  }

  function getAllowedMovesFromTree(): string[] {
    const op = openingRef.current;
    if (!op) return [];
    const node = getNodeForHistory(op.tree, historyRef.current);
    if (!node) return [];
    return Object.keys(node.next);
  }

  function syncBoard() {
    const op = openingRef.current;
    if (!op) return;

    const sideToMove = turnColor(game);
    const player = playerRef.current;

    const cfg: Partial<Config> = {
      fen: game.fen(),
      turnColor: sideToMove,
      movable: {
        // Only allow the player to move pieces and only if rep isn't complete
        color: sideToMove === player && !completeRef.current ? player : undefined,
        dests: sideToMove === player && !completeRef.current ? calcDests(game) : new Map(),
        showDests: true,
      },
    };

    apiRef.current?.set(cfg);

    // Completion detection based on tree node
    const node = getNodeForHistory(op.tree, historyRef.current);
    if (node && Object.keys(node.next).length === 0 && node.isEnd) {
      setCompleteBoth(true);
      setStatus("Line complete ✅ Start another rep.");
    }
  }

  function botAutoPlayIfNeeded() {
    const op = openingRef.current;
    if (!op) return;

    const player = playerRef.current;

    while (!completeRef.current && turnColor(game) !== player) {
      const node = getNodeForHistory(op.tree, historyRef.current);
      if (!node) {
        setStatus("Bot stuck (off-tree). Reset and try again.");
        setCompleteBoth(true);
        break;
      }

      const options = Object.keys(node.next);

      if (options.length === 0) {
        if (node.isEnd) {
          setCompleteBoth(true);
          setStatus("Line complete ✅ Start another rep.");
        } else {
          setCompleteBoth(true);
          setStatus("No continuation found. Add more lines for this opening.");
        }
        break;
      }

      const chosen = randomChoice(options);

      let botMove: any = null;
      try {
        botMove = game.move(chosen);
      } catch {
        botMove = null;
      }

      if (!botMove) {
        setStatus(`Bot failed move: ${chosen}`);
        setCompleteBoth(true);
        break;
      }

      setHistoryBoth([...historyRef.current, botMove.san]);
      setStatus(`Bot played: ${botMove.san}`);
    }

    syncBoard();
  }

  const onUserMove = useCallback((from: string, to: string) => {
    const op = openingRef.current;
    if (!op) return;

    const player = playerRef.current;

    if (completeRef.current) {
      syncBoard();
      return;
    }

    // Only allow user to move on their turn
    if (turnColor(game) !== player) {
      syncBoard();
      return;
    }

    const node = getNodeForHistory(op.tree, historyRef.current);
    if (!node) {
      setStatus("Off-tree position. Reset and try again.");
      setCompleteBoth(true);
      syncBoard();
      return;
    }

    const allowed = Object.keys(node.next);
    if (allowed.length === 0) {
      if (node.isEnd) {
        setCompleteBoth(true);
        setStatus("Line complete ✅ Start another rep.");
      } else {
        setCompleteBoth(true);
        setStatus("No continuation found. Add more lines.");
      }
      syncBoard();
      return;
    }

    let attempted: any = null;
    try {
      attempted = game.move({ from, to, promotion: "q" });
    } catch {
      setStatus("Illegal move — try again.");
      syncBoard();
      setTimeout(() => setStatus("Your move."), 700);
      return;
    }

    if (!attempted) {
      setStatus("Illegal move — try again.");
      syncBoard();
      setTimeout(() => setStatus("Your move."), 700);
      return;
    }

    // Tree enforcement: move must exist from this node
    if (!node.next[attempted.san]) {
      game.undo();
      const preview = allowed.slice(0, 6).join(", ");
      setStatus(
        `Wrong for this opening. Allowed: ${preview}${allowed.length > 6 ? ", ..." : ""}`
      );
      syncBoard();
      return;
    }

    // Accept
    setHistoryBoth([...historyRef.current, attempted.san]);
    setStatus(`Correct: ${attempted.san}`);
    syncBoard();

    // Bot responds following a valid branch
    botAutoPlayIfNeeded();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function startRep() {
    const op = openingRef.current;
    if (!op) return;

    game.reset();
    setHistoryBoth([]);
    setCompleteBoth(false);
    setStatus(`Rep started: ${op.name}`);
    syncBoard();

    // If player is black, bot plays first (future-proof)
    botAutoPlayIfNeeded();
  }

  function reset() {
    const op = openingRef.current;
    game.reset();
    setHistoryBoth([]);
    setCompleteBoth(false);
    setStatus(op ? `Selected: ${op.name}. Click "Start rep".` : "Select an opening.");
    syncBoard();
  }

  // Init board once
  useEffect(() => {
    if (!boardRef.current) return;

    apiRef.current = Chessground(boardRef.current, {
      fen: game.fen(),
      turnColor: "white",
      movable: {
        color: "white",
        dests: calcDests(game),
        showDests: true,
        events: { after: onUserMove },
      },
    });

    reset();

    return () => {
      apiRef.current?.destroy?.();
      apiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When opening changes, reset rep
  useEffect(() => {
    reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [openingId]);

  const player = playerRef.current;
  const allowedNow = getAllowedMovesFromTree();

  return (
    <main className="min-h-screen p-6 flex flex-col gap-6 items-center">
      <h1 className="text-2xl font-semibold">Training (Branching)</h1>

      <div className="w-full max-w-xl rounded-2xl shadow p-4 bg-white">
        <div className="flex items-center gap-2 mb-3">
          <label className="text-sm text-gray-700">Opening:</label>

          <select
            className="border rounded-lg px-2 py-1"
            value={openingId}
            onChange={(e) => setOpeningId(e.target.value)}
          >
            {OPENINGS.map((o) => (
              <option key={o.id} value={o.id}>
                {o.name}
              </option>
            ))}
          </select>

          <button
            className="ml-auto px-3 py-2 rounded-xl bg-black text-white"
            onClick={startRep}
            disabled={!opening}
          >
            Start rep
          </button>
        </div>

        <div ref={boardRef} style={{ width: "100%", aspectRatio: "1 / 1" }} />
      </div>

      <div className="w-full max-w-xl rounded-2xl shadow p-4 bg-white">
        <div className="text-sm">{status}</div>

        <div className="mt-1 text-xs text-gray-500">
          Turn: {turnColor(game)} • You: {player} • Moves played: {historySan.length}{" "}
          {isComplete ? "• Complete" : ""}
        </div>

        <div className="mt-2 text-xs text-gray-500">
          Allowed next (tree):{" "}
          {allowedNow.length
            ? allowedNow.slice(0, 8).join(", ") + (allowedNow.length > 8 ? ", ..." : "")
            : "none"}
        </div>

        <div className="mt-3 flex gap-2">
          <button className="px-3 py-2 rounded-xl border" onClick={reset}>
            Reset
          </button>

          <button
            className="px-3 py-2 rounded-xl border"
            onClick={() => {
              // Undo last move
              const last = game.undo();
              if (!last) {
                setStatus("Nothing to undo.");
                syncBoard();
                return;
              }

              // Undo from history
              const hist = [...historyRef.current];
              hist.pop();
              setHistoryBoth(hist);
              setCompleteBoth(false);
              setStatus(`Undid: ${last.san}`);

              // Optional: if it's not player's turn after undo, undo one more
              if (turnColor(game) !== playerRef.current) {
                const last2 = game.undo();
                if (last2) {
                  const hist2 = [...historyRef.current];
                  hist2.pop();
                  setHistoryBoth(hist2);
                  setStatus(`Undid: ${last2.san}`);
                }
              }

              syncBoard();
            }}
          >
            Undo
          </button>
        </div>
      </div>
    </main>
  );
}

function calcDests(chess: Chess) {
  const dests = new Map<string, string[]>();
  const moves = chess.moves({ verbose: true }) as any[];
  for (const m of moves) {
    if (!dests.has(m.from)) dests.set(m.from, []);
    dests.get(m.from)!.push(m.to);
  }
  return dests;
}
