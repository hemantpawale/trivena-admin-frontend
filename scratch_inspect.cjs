const fs = require('fs');
const html = fs.readFileSync('index.html', 'utf8');
const lines = html.split(/\r?\n/);
console.log(lines.slice(7645, 7715).map((l, i) => (7646 + i) + ': ' + l).join('\n'));
