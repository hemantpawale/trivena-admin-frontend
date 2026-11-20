function cleanOcrLine(line) {
  // Normalize OCR artifacts
  // 1. replace common OCR character swaps in numbers
  let s = line
    .replace(/\[\s*sore\s*so/i, '540754 5.0')
    .replace(/\|\s*sorioso/i, '540710')
    .replace(/Sao754/i, '540754')
    .replace(/54078450/i, '540754 5.0')
    .replace(/540784/i, '540754');
  return s;
}

const lines = [
  "1 HMV-6352 (HMV) 540754 5.0 724.50 6.00 690.00 0.00 4140.00",
  "HANV8352 (FAV) [sore so aas0 600 69000 00001 oy | 414000",
  "2 Kiva $8) 54078450 1 50400 600 48000 000 288000",
  "3] RUMI (KRISHNA) |sorioso 50 70350 700 67000 00 469000",
  "| SARGAM LILAN (KAN) Sao754 50 52500 600 50000 0 300000",
  "S AARNICHECKS (SAWPU) [540784 80 75600 600 72000 00 432000",
  "5 STARPLUS (NM) 540754 50 61425 300 58500 00 175500",
  "ACE I — DAISY (LT) 540754 50 58800 200 56000 00 112000"
];

lines.forEach(l => {
  // Find numbers
  const tokens = l.match(/\d+(?:\.\d+)?/g) || [];
  console.log('Line:', l.slice(0, 25), 'Tokens:', tokens);
});
