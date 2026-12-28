/* =========================================================
   EDIT THIS FILE to personalise the gift.
   Everything on the page reads from here.
   ========================================================= */
window.BIRTHDAY = {
  // Your brother's name (shown in the title, credits, cake, letter)
  name: "Taha",

  // His last name (shown with his first name in the title and the credits)
  lastName: "Kashmiri",

  // Your name, as it should appear on the letter and the opening card
  from: "Your sibling",

  // Born 28 December 2007, so he turns 19 on 28 December 2026.
  // Sets the number of candles (capped at 12 for looks).
  age: 19,

  // Birthday date shown on the "Now showing" line. Leave null for today.
  // Format: "2026-12-28"
  date: "2026-12-28",

  // Photo. The site tries these file names in the root folder, in order.
  // Put his picture next to index.html with any of these names,
  // or add your own file name at the front of the list.
  photos: [
    "Taha.jpeg",
    "brother.jpg", "brother.jpeg", "brother.png", "brother.webp",
    "photo.jpg", "photo.jpeg", "photo.png", "photo.webp",
    "image.jpg", "image.jpeg", "image.png", "image.webp",
    "him.jpg", "him.png", "me.jpg", "pic.jpg", "1.jpg", "1.png"
  ],

  // End-credits: role on the left, the name is filled in on the right.
  // Use {name} anywhere to insert his name.
  credits: [
    ["Older-or-younger, but always the cooler one", "{name}"],
    ["Head of late-night snack operations", "{name}"],
    ["Lead in every backseat argument", "{name}"],
    ["Keeper of every family secret", "{name}"],
    ["Chief laugh officer", "{name}"],
    ["Unpaid life coach", "{name}"],
    ["Best partner in crime", "{name}"],
    ["Bodyguard, on call since day one", "{name}"],
    ["Director of terrible jokes", "{name}"],
    ["The one I'd call first", "{name}"],
    ["Special thanks", "Mom & Dad, for making him"]
  ],

  // The letter. Separate paragraphs with a blank line.
  letter:
`Happy birthday. I wanted to give you something you couldn't just unwrap and put on a shelf, so I made you a whole premiere instead.

Growing up with you was the best plot twist I could have asked for. You taught me how to stand up for myself, how to laugh when things go sideways, and how to lose at video games with dignity (mostly).

I don't say it enough, so here it is in lights: I'm proud of you, I'm grateful for you, and I'm lucky that out of everyone in the world, I got you as my brother.

Have the best year yet. You've earned every bit of it.`,

  // Music. One song per part of the site; it crossfades as he scrolls.
  // Each song is generated live in the browser (original tracks).
  // To use your own MP3 instead, set file, e.g. file: "songs/my-song.mp3"
  songs: [
    { title: "Golden Hour", file: null },  // title, photo and credits
    { title: "Paper Planes", file: null }, // the letter
    { title: "Confetti", file: null }      // the cake and the finale
  ],

  // Line that appears after the candles are blown out
  afterWish: "Wish received. It's already on its way."
};
