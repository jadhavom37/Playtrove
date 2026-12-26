/** Everything the "About the developer" and studio sections say. Edit it here. */
export const PROFILE = {
  name: "Om Jadhav",
  role: "Software developer with AI and game development experience",
  intro: [
    "I built Playtrove. I make games in Unity and C#, and the web and AI systems that go around them.",
    "I'm finishing an MS in Computer Science at Pace University in New York, focused on artificial intelligence and game programming. Away from the editor, I've played Valorant for the Pace University Esports Club.",
  ],
  work: [
    {
      title: "Games",
      text: "Unity games taken from first prototype to Google Play release, tuned to run smoothly on low cost Android phones.",
    },
    {
      title: "AI",
      text: "Cobuilt AgentMesh, an engine that coordinates seven AI agents. Published machine learning research in IRJMETS in 2024.",
      link: { label: "Visit AgentMesh", url: "https://agent-mesh-web.onrender.com/" },
    },
    {
      title: "Web",
      text: "Full stack apps with React, Next.js, Python, Node.js and PostgreSQL. This site is one of them.",
    },
  ],
  links: [
    { label: "GitHub", url: "https://github.com/jadhavom37" },
    { label: "LinkedIn", url: "https://www.linkedin.com/in/jadhavom37/" },
    { label: "itch.io", url: "https://omyy37.itch.io/" },
  ],
};

export const STUDIO = {
  // Must match the developer name on the studio's games in the catalogue.
  name: "Blood Nexus Studio",
  text: "Our partner studio in Mumbai makes mobile games in Unity, and Om has been a game developer there since 2024. New releases from the studio will be listed here.",
  url: "https://play.google.com/store/apps/developer?id=Blood+Nexus+Studio",
};
