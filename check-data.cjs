const fs = require('fs');
const html = fs.readFileSync('C:/Users/impac/.gemini/antigravity/scratch/trivena/index.html', 'utf8');

// Find default selling array
const sellIdx = html.indexOf('let selling');
if (sellIdx !== -1) {
  console.log('selling def:', html.substring(sellIdx, sellIdx + 400));
}

// Find default products array
const prodIdx = html.indexOf('let products');
if (prodIdx !== -1) {
  console.log('products def:', html.substring(prodIdx, prodIdx + 400));
}
