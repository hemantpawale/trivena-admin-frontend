const fs = require('fs');
const vm = require('vm');
const html = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html', 'utf8');

const regex = /<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi;
let match;
let scripts = [];
while ((match = regex.exec(html)) !== null) {
  scripts.push(match[1]);
}
const mainScript = scripts[4];

const ctx = {
  console: console,
  setTimeout: () => 1,
  clearTimeout: () => {},
  setInterval: () => 1,
  clearInterval: () => {},
  localStorage: { getItem: () => null, setItem: () => null },
  window: { addEventListener: () => {} },
  document: { addEventListener: () => {}, getElementById: () => ({ innerHTML: '' }), querySelector: () => null, querySelectorAll: () => [] }
};
vm.createContext(ctx);
vm.runInContext(mainScript, ctx);

const dashHtml = vm.runInContext('dashboard()', ctx);
const snapIdx = dashHtml.indexOf('db-snap-rows');
console.log(dashHtml.substring(snapIdx, snapIdx + 600));
