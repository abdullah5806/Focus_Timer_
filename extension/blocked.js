const quotes = [
  { text: 'Distraction is the thief of your future potential. Protect this focus block.', author: 'FocusTimer Mindset' },
  { text: 'Deep work is the superpower of the 21st century. High-value skills require uninterrupted thought.', author: 'Cal Newport, Deep Work' },
  { text: 'The successful warrior is the average person, with laser-like focus.', author: 'Bruce Lee' },
  { text: 'Your virtual workspace is waiting. Every minute invested earns focus coins.', author: 'FocusTimer Studio' },
  { text: 'Resist the urge to check feeds. Protect your focus and return when the session is done.', author: 'FocusTimer Mindset' }
];

const randomQuote = quotes[Math.floor(Math.random() * quotes.length)];
document.getElementById('quoteText').textContent = `"${randomQuote.text}"`;
document.getElementById('quoteAuthor').textContent = `— ${randomQuote.author}`;
document.getElementById('returnButton').addEventListener('click', () => window.history.back());
