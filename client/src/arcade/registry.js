import { lazy } from "react";
import { ARCADE_INFO } from "../content/arcade";

const GAMES = {
  ludo: lazy(() => import("./games/Ludo")),
  "snakes-and-ladders": lazy(() => import("./games/SnakesAndLadders")),
  snake: lazy(() => import("./games/Snake")),
  2048: lazy(() => import("./games/Game2048")),
  "four-in-a-row": lazy(() => import("./games/FourInARow")),
  "tic-tac-toe": lazy(() => import("./games/TicTacToe")),
  memory: lazy(() => import("./games/Memory")),
  minesweeper: lazy(() => import("./games/Minesweeper")),
};

/** Every built-in game. Each one is only downloaded when someone opens it. */
export const ARCADE_GAMES = ARCADE_INFO.map((info) => ({ ...info, Game: GAMES[info.slug] }));
