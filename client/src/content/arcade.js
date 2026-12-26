/** What the site says about each built-in game. The server uses this too. */
export const ARCADE_INFO = [
  {
    slug: "ludo",
    title: "Ludo",
    players: "2 to 4 players, or the computer",
    blurb: "Race four tokens home and send everyone else back to the start.",
    rules: [
      "Roll a 6 to bring a token out of the yard.",
      "Land on an opponent to send that token back. Squares marked with a star are safe.",
      "You roll again after a 6, a capture or bringing a token home. Three sixes in a row loses the turn.",
      "Tokens need an exact roll to get home. The first player with all four home wins.",
    ],
  },
  {
    slug: "snakes-and-ladders",
    title: "Snakes and Ladders",
    players: "2 to 4 players, or the computer",
    blurb: "Climb the ladders, avoid the snakes and reach 100 first.",
    rules: [
      "Roll the die and move forward that many squares.",
      "Land at the foot of a ladder to climb it, or on a snake's head to slide down.",
      "You need an exact roll to finish on 100.",
    ],
  },
  {
    slug: "snake",
    title: "Snake",
    players: "1 player",
    blurb: "Eat apples to grow without hitting a wall or yourself.",
    rules: [
      "Steer with the arrow keys, W A S D, a swipe or the on-screen buttons.",
      "Each apple makes you longer and a little faster.",
      "Hitting a wall or your own tail ends the run. Space pauses.",
    ],
  },
  {
    slug: "2048",
    title: "2048",
    players: "1 player",
    blurb: "Slide matching tiles together until one says 2048.",
    rules: [
      "Use the arrow keys or swipe to slide every tile at once.",
      "Two tiles with the same number merge into one.",
      "The game ends when nothing can move.",
    ],
  },
  {
    slug: "four-in-a-row",
    title: "Four in a Row",
    players: "1 or 2 players",
    blurb: "Drop discs and line up four before your opponent does.",
    rules: [
      "Pick a column to drop a disc into it.",
      "Line up four of your discs in any direction to win.",
    ],
  },
  {
    slug: "tic-tac-toe",
    title: "Tic-tac-toe",
    players: "1 or 2 players",
    blurb: "The computer never loses. Can you hold it to a draw?",
    rules: ["Take turns filling squares.", "Three in a row wins."],
  },
  {
    slug: "memory",
    title: "Cover Match",
    players: "1 player",
    blurb: "Find the pairs, dealt from real covers in the Playtrove catalogue.",
    rules: ["Turn over two cards at a time.", "Find all eight pairs in as few turns as you can."],
  },
  {
    slug: "minesweeper",
    title: "Minesweeper",
    players: "1 player",
    blurb: "Use the numbers to clear the field without hitting a mine.",
    rules: [
      "A number shows how many mines touch that square.",
      "Right-click to flag a mine, or switch on flag mode on a phone.",
      "Open every square without a mine to win. Your first pick is always safe.",
    ],
  },
];
