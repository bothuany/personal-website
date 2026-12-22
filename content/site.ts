// Everything the site says. Sources: public/resume.pdf and what Batuhan has said about Insilode. No invented numbers.

export const site = {
  name: "Recep Batuhan Dikmen",
  description:
    "Recep Batuhan Dikmen builds the part you don’t see: backend systems at Turkcell in Istanbul, and Insilode, an open-source editor that shows how code runs.",
  url: "https://recepbatuhandikmen.vercel.app",
  email: "rbdikmen@gmail.com",
  links: [
    { label: "GitHub", href: "https://github.com/bothuany" },
    { label: "LinkedIn", href: "https://linkedin.com/in/recep-batuhan-dikmen" },
    { label: "Medium", href: "https://medium.com/@rbdikmen" },
    { label: "Résumé", href: "/resume.pdf" },
  ],
};

export const hero = {
  rest: "builds the part you don’t see.",
  text: "Software developer at Turkcell, Istanbul.",
};

export const tag = {
  title: "50,000+ people learn on TAG.",
  text: "It’s Turkcell’s training platform, and I’m moving it from Java to .NET 10. This chip has 50,000 bars, one for each of them.",
};

// Top layer first, in the order the chip comes apart.
export const stack = {
  title: "What I’m made of.",
  layers: [
    { place: "Turkcell", when: "2025 to now", what: "Software developer. TAG, the Geleceği Yazanlar APIs, and MCP servers that give coding agents our context." },
    { place: "ATP", when: "2024 to 2025", what: "Junior developer. Full-stack work for five retail clients with hundreds of branches." },
    { place: "Eczacıbaşı Bilişim", when: "2023 to 2024", what: "Intern. A Microsoft Teams bot in .NET and React." },
    { place: "Eskişehir Technical University", when: "2020 to 2024", what: "Computer engineering. 3.65 GPA, honor student." },
  ],
};

export const insilode = {
  title: "I want to watch code run. So I’m building the editor.",
  text: "Insilode is my open-source editor that shows how code runs, not only where it’s written. Right now I’m rewriting it from scratch.",
};

export const ascii = {
  title: "In the end, it’s all text.",
  text: "Java, C#, TypeScript, Python, SQL. Everything I build starts as characters on a screen.",
};

export const contact = { title: "Say hello." };
