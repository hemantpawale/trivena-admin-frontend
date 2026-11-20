const fs = require('fs');
const html = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html', 'utf8');

const regex = /<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi;
let match;
let i = 0;
while ((match = regex.exec(html)) !== null) {
  i++;
  console.log(`Script ${i}: length ${match[1].length}, starts with: ${match[1].slice(0, 60).replace(/\n/g, ' ')}`);
}
