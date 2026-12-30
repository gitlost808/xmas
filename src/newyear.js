// New Year, in the visitor's own time zone: a countdown from 26 December, a party on 1 January, nothing otherwise.
export const newYear = now => {
  const y = now.getFullYear(), month = now.getMonth(), day = now.getDate();
  if (month === 0 && day === 1) return { mode: 'party', text: `HAPPY ${y}`, year: y, since: (now - new Date(y, 0, 1)) / 1000 };
  if (month !== 11 || day < 26) return { mode: 'off', text: '' };
  const left = (new Date(y + 1, 0, 1) - now) / 1000, s = Math.ceil(left);
  const two = n => String(n).padStart(2, '0');
  const text = s <= 10 ? String(s) : `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}`;
  return { mode: 'count', text, year: y + 1, left };
};

// five rows per glyph, only the characters the texts above need
const rows = {
  0: ['###', '# #', '# #', '# #', '###'], 1: ['## ', ' # ', ' # ', ' # ', '###'], 2: ['###', '  #', '###', '#  ', '###'],
  3: ['###', '  #', '###', '  #', '###'], 4: ['# #', '# #', '###', '  #', '  #'], 5: ['###', '#  ', '###', '  #', '###'],
  6: ['###', '#  ', '###', '# #', '###'], 7: ['###', '  #', '  #', '  #', '  #'], 8: ['###', '# #', '###', '# #', '###'],
  9: ['###', '# #', '###', '  #', '###'], ':': [' ', '#', ' ', '#', ' '], ' ': ['  ', '  ', '  ', '  ', '  '],
  H: ['# #', '# #', '###', '# #', '# #'], A: ['###', '# #', '###', '# #', '# #'], P: ['###', '# #', '###', '#  ', '#  '],
  Y: ['# #', '# #', '###', ' # ', ' # '],
};
// text as filled cells on a grid five high
export const pixels = text => {
  const cells = [];
  let x = 0;
  for (const ch of text) {
    rows[ch].forEach((row, y) => [...row].forEach((c, i) => { if (c === '#') cells.push([x + i, y]); }));
    x += rows[ch][0].length + 1;
  }
  return { cells, width: x - 1 };
};
