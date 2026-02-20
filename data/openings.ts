import { buildMoveTree, type TreeNode } from "@/lib/moveTree";

export type Opening = {
  id: string;
  name: string;
  color: "white" | "black";
  lines: string[];
  tree: TreeNode;
};

const RAW_OPENINGS = [
  {
    id: "london",
    name: "London System (starter)",
    color: "white" as const,
    lines: [
      "d4 d5 Nf3 Nf6 Bf4",
      "d4 d5 Nf3 Nf6 Bf4 c5 e3",
      "d4 d5 Nf3 Nf6 Bf4 e6 e3",
      // Add more routes whenever you want:
      // "d4 d5 Nf3 Nf6 Bf4 c5 e3 Nc6"
    ],
  },
];

export const OPENINGS: Opening[] = RAW_OPENINGS.map((o) => ({
  ...o,
  tree: buildMoveTree(o.lines),
}));
