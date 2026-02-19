"use client";

import { useMemo, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";

export default function TrainPage() {
  const game = useMemo(() => new Chess(), []);
  const [fen, setFen] = useState(game.fen());
  const [status, setStatus] = useState("Play a move to start.");

  function onDrop(sourceSquare: string, targetSquare: string) {
    try {
      const move = game.move({
        from: sourceSquare,
        to: targetSquare,
        promotion: "q", // auto-queen for now
      });

      if (!move) return false;

      setFen(game.fen());
      setStatus(`Last move: ${move.san}`);
      return true;
    } catch {
      return false;
    }
  }

  return (
    <main className="min-h-screen p-6 flex flex-col gap-6 items-center">
      <h1 className="text-2xl font-semibold">Training (Prototype)</h1>

      <div className="w-full max-w-xl rounded-2xl shadow p-4 bg-white">
        <Chessboard position={fen} onPieceDrop={onDrop} />
      </div>

      <div className="w-full max-w-xl rounded-2xl shadow p-4 bg-white">
        <div className="text-sm text-gray-600">{status}</div>
        <div className="mt-3 flex gap-2">
          <button
            className="px-3 py-2 rounded-xl bg-black text-white"
            onClick={() => {
              game.reset();
              setFen(game.fen());
              setStatus("Reset. Play a move.");
            }}
          >
            Reset
          </button>

          <button
            className="px-3 py-2 rounded-xl border"
            onClick={() => {
              const undone = game.undo();
              if (undone) {
                setFen(game.fen());
                setStatus(`Undid: ${undone.san}`);
              }
            }}
          >
            Undo
          </button>
        </div>
      </div>
    </main>
  );
}
