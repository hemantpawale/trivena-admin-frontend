const fs = require('fs');
let code = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/dashboard-impl.js', 'utf8');

// Fix line 378
code = code.replace(/<strong>'\s*\+\s*margin\s*\+\s*'%<\/strong>'\s*\+\s*\n\s*<\/div>'/g, "<strong>' + margin + '%</strong>' +\n       '</div>'");
code = code.replace(/\n\s*<\/div>'\s*\+\s*\n\s*<div class="db-snap-mar-track">/g, "\n       '</div>' +\n      '<div class=\"db-snap-mar-track\">");

fs.writeFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/dashboard-impl.js', code);

// Test syntax with node vm
const vm = require('vm');
try {
  new vm.Script(code);
  console.log('SUCCESS! dashboard-impl.js passes vm.Script validation!');
} catch (e) {
  console.log('Validation error:', e.message);
  const match = e.stack.match(/dashboard-impl\.js:(\d+)/);
  if (match) {
    const lineNum = parseInt(match[1]);
    const lines = code.split('\n');
    console.log('Error around line', lineNum, ':');
    for (let j = Math.max(0, lineNum - 5); j <= Math.min(lines.length - 1, lineNum + 5); j++) {
      console.log((j + 1) + ': ' + lines[j]);
    }
  }
}
