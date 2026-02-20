import { Chess } from "chess.js";

export type TreeNode = {
  fen: string;
  next: Record<string, TreeNode>; // key = SAN move
  isEnd?: boolean;
};

export function buildMoveTree(lines: string[]): TreeNode {
  const rootGame = new Chess();
  const root: TreeNode = { fen: rootGame.fen(), next: {} };

  for (const line of lines) {
    const moves = line.trim().split(/\s+/).filter(Boolean);
    const g = new Chess();
    let node = root;

    for (const san of moves) {
      const move = g.move(san);
      if (!move) break;

      const key = move.san; // normalized SAN from chess.js
      if (!node.next[key]) {
        node.next[key] = { fen: g.fen(), next: {} };
      }
      node = node.next[key];
    }

    node.isEnd = true;
  }

  return root;
}

export function getNodeForHistory(root: TreeNode, historySan: string[]): TreeNode | null {
  let node: TreeNode = root;
  for (const san of historySan) {
    const next = node.next[san];
    if (!next) return null;
    node = next;
  }
  return node;
}

export function randomChoice<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}
