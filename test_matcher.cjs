function testMatcher() {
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

  function parseLine(line) {
    const rawTokens = [];
    const re = /\d+(?:\.\d+)?/g;
    let m;
    while((m = re.exec(line)) !== null){
      const rawVal = parseFloat(m[0]);
      if(isNaN(rawVal)) continue;
      // Exclude HSN 5407xx from qty/rate/amt matching
      if(rawVal >= 540700 && rawVal <= 540799) continue;
      // Exclude Pune postal code
      if(rawVal === 411002 || rawVal === 411033) continue;
      
      const candidates = [{ v: rawVal, idx: m.index }];
      if(rawVal >= 100 && rawVal % 100 === 0){
        candidates.push({ v: rawVal / 100, idx: m.index });
      }
      rawTokens.push(...candidates);
    }

    // Try finding (qty, rate, amt) where qty * rate ≈ amt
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

    return match;
  }

  lines.forEach((l, i) => {
    const res = parseLine(l);
    console.log(`Line ${i+1}:`, res ? `MATCH: Qty=${res.qty}, Rate=${res.rate}, Amt=${res.amount}` : 'NO MATCH');
  });
}

testMatcher();
