/** The moods to pick from on the homepage. `filter` is what the games API gets. */
export const MOODS = [
  { label: "Relaxing", heading: "To unwind with", filter: { tag: "Relaxing" } },
  { label: "A great story", heading: "For a great story", filter: { tag: "Story Rich" } },
  { label: "A real challenge", heading: "For a real challenge", filter: { tag: "Difficult" } },
  { label: "With friends", heading: "To play with friends", filter: { tag: "Co-op" } },
  { label: "Something funny", heading: "To laugh at", filter: { tag: "Funny" } },
  { label: "Scary", heading: "To play with the lights on", filter: { genre: "Horror" } },
];

export const TAGLINE = [
  "There are more games out there than you will ever have time to play.",
  "Playtrove helps you find the one that is worth tonight.",
];

export const STEPS = [
  {
    title: "Pick a mood",
    text: "Choose how you want to feel, or browse by genre, tag and critic score.",
  },
  {
    title: "Look before you play",
    text: "Every game has its own page with screenshots, scores and what it is about, on one screen.",
  },
  {
    title: "Play it or keep it",
    text: "Start arcade games right here, follow the link to the others, or save them to your library with a free account.",
  },
];
