const MOTIVATIONAL_QUOTES = [
  {
    text: "Riyaz is not just practicing notes; it is aligning your soul with the swar until they become one.",
    author: "Pandit Bhimsen Joshi"
  },
  {
    text: "Music is search. If you get it in one lifetime, you are lucky. Keep seeking, keep practicing.",
    author: "Ustad Amir Khan"
  },
  {
    text: "Swar is Ishwar (God). Sing with complete surrender, and the note will shine on its own.",
    author: "M. S. Subbulakshmi"
  },
  {
    text: "Five minutes of absolute, mindful focus on 'Sa' is worth more than five hours of distracted practice.",
    author: "Kishori Amonkar"
  },
  {
    text: "Consistency is the mother of mastery. Even on days your voice doesn't support you, sit with the Tanpura and listen.",
    author: "Bade Ghulam Ali Khan"
  },
  {
    text: "Do not run after speed (drut lay). Establish your foundation in the slow tempo (vilambit). That is where true riyaz lives.",
    author: "Pandit Jasraj"
  },
  {
    text: "Your voice is an instrument given by nature. Respect it by warming up daily with gentle humming and vowels.",
    author: "Kumar Gandharva"
  },
  {
    text: "To master a Raag, you must live with it, talk to it, and respect its nature. Riyaz is the path of building that relationship.",
    author: "Ustad Amir Khan"
  },
  {
    text: "Swar is a delicate thread. Pull it too hard and it breaks; leave it too loose and it goes out of tune. Balance is riyaz.",
    author: "Pandit Hariprasad Chaurasia"
  },
  {
    text: "Riyaz is the process of cleaning the mirror of your mind so that the music can reflect clearly.",
    author: "Ustad Zakir Hussain"
  },
  {
    text: "The music is not in the notes, but in the silence between them.",
    author: "Pandit Ravi Shankar"
  },
  {
    text: "A student who practices 'Sa' with honesty and love has already mastered half of classical singing.",
    author: "Tansen"
  }
];

// Returns a quote based on the day of the year (so it changes daily, but stays the same throughout the day)
export function getDailyQuote() {
  const today = new Date();
  const dayOfYear = Math.floor((today - new Date(today.getFullYear(), 0, 0)) / (1000 * 60 * 60 * 24));
  const index = dayOfYear % MOTIVATIONAL_QUOTES.length;
  return MOTIVATIONAL_QUOTES[index];
}

// Returns a completely random quote
export function getRandomQuote() {
  const index = Math.floor(Math.random() * MOTIVATIONAL_QUOTES.length);
  return MOTIVATIONAL_QUOTES[index];
}
