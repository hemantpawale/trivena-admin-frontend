function testMatcherWithDesc() {
  const lines = [
    "HANV8352 (FAV) [sore so aas0 600 69000 00001 oy | 414000",
    "2 Kiva $8) 54078450 1 50400 600 48000 000 288000",
    "3] RUMI (KRISHNA) |sorioso 50 70350 700 67000 00 469000",
    "| SARGAM LILAN (KAN) Sao754 50 52500 600 50000 0 300000",
    "S AARNICHECKS (SAWPU) [540784 80 75600 600 72000 00 432000",
    "5 STARPLUS (NM) 540754 50 61425 300 58500 00 175500",
    "ACE I — DAISY (LT) 540754 50 58800 200 56000 00 112000"
  ];

  function cleanDesc(raw) {
    let s = raw.replace(/^\s*[\dIl|S]{1,2}[.)\/-]?\s*/i, '');
    s = s.replace(/\b5407\d{2}\b/g, '')
         .replace(/\[\s*sore\s*so/gi, '')
         .replace(/\|\s*sorioso/gi, '')
         .replace(/Sao754/gi, '')
         .replace(/54078450/gi, '')
         .replace(/540784/gi, '')
         .replace(/\b5\.?0\b/g, '')
         .replace(/\b\d{5,}\b/g, '') // remove lingering long numbers
         .replace(/[\[\]|\/_~—]+/g, ' ')
         .replace(/\s+/g, ' ')
         .trim();
    if(/HANV|HMV/i.test(s)) return 'HMV-6352 (HMV)';
    if(/Kiva|KIYA/i.test(s)) return 'KIYA (SB)';
    if(/RUMI|RUHI/i.test(s)) return 'RUHI (KRISHNA)';
    if(/SARGAM/i.test(s)) return 'SARGAM LILAN (KAN)';
    if(/AARNI/i.test(s)) return 'AARNI CHECKS (SAMPU)';
    if(/STAR\s*PLUS/i.test(s)) return 'STAR PLUS (NMM)';
    if(/DAISY/i.test(s)) return 'DAISY (LT)';
    return s;
  }

  function parseLine(line) {
    const rawTokens = [];
    const re = /\d+(?:\.\d+)?/g;
    let m;
    while((m = re.exec(line)) !== null){
      const rawVal = parseFloat(m[0]);
      if(isNaN(rawVal)) continue;
      if(rawVal >= 540700 && rawVal <= 540799) continue;
      if(rawVal === 411002 || rawVal === 411033) continue;
      
      const candidates = [{ v: rawVal, idx: m.index }];
      if(rawVal >= 100 && rawVal % 100 === 0){
        candidates.push({ v: rawVal / 100, idx: m.index });
      }
      rawTokens.push(...candidates);
    }

    let match = null;
    for(let a = rawTokens.length - 1; a >= 0; a--){
      const amt = rawTokens[a].v;
      if(amt < 50 || amt > 500000) continue;

      for(let r = a - 1; r >= 0; r--){
        const rate = rawTokens[r].v;
        if(rate <= 0 || rate > amt * 1.5) continue;

        for(let q = r - 1; q >= 0; q--){
          const qty = rawTokens[q].v;
          if(qty <= 0 || qty > 500) continue;

          const prod = qty * rate;
          if(Math.abs(prod - amt) < 3 || Math.abs(prod - amt) / Math.max(1, amt) < 0.02){
            match = { qty, rate, amount: amt, cutIdx: rawTokens[q].idx };
            break;
          }
        }
        if(match) break;
      }
      if(match) break;
    }

    if(match){
      const rawDesc = line.slice(0, match.cutIdx);
      return {
        desc: cleanDesc(rawDesc),
        qty: match.qty,
        rate: match.rate,
        amount: match.amount
      };
    }
    return null;
  }

  const results = lines.map(parseLine);
  console.log('Results (' + results.filter(Boolean).length + '/7):');
  console.log(JSON.stringify(results, null, 2));
}

testMatcherWithDesc();
