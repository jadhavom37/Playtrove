import { ARCADE_INFO } from "./arcade.js";
import { PROFILE, STUDIO } from "./profile.js";

/** Shown on the About page, and given to search engines as questions and answers. */
export const FAQ = [
  {
    question: "What is Playtrove?",
    // A blank line starts a new paragraph.
    answer: `Playtrove is game discovery, player reviews and my own project showcase, all in one place. You can browse hundreds of games by genre, tag and critic score, look through screenshots, save favourites and write reviews.

My own games from itch.io are here too, and I've partnered with ${STUDIO.name} to feature the games they make. Playtrove is how I bring my passion for gaming together with my computer science background.`,
  },
  {
    question: "Who made Playtrove?",
    answer: `${PROFILE.name}, a ${PROFILE.role.charAt(0).toLowerCase()}${PROFILE.role.slice(1)} based in New York, built Playtrove. ${STUDIO.name} is its partner studio.`,
  },
  {
    question: "Can I play games on Playtrove?",
    answer: `Yes. The arcade has ${ARCADE_INFO.length} games that run in your browser without a download or an account: ${ARCADE_INFO.map((game) => game.title).join(", ")}. Other games link to the store or page where you can get them.`,
  },
  {
    question: "How does the daily guessing game work?",
    answer:
      "Each day has one mystery game, shown as a blurred screenshot. You have six guesses to name it, and every wrong guess sharpens the picture and unlocks a clue. A new game arrives at midnight in New York.",
  },
  {
    question: "Where do the scores and pictures come from?",
    answer:
      "Critic scores and most pictures come from Steam's store pages. Player ratings come from reviews on Playtrove.",
  },
  {
    question: "Is Playtrove free, and do I need an account?",
    answer:
      "Playtrove is free. You only need an account to save games to your library or write reviews.",
  },
];
