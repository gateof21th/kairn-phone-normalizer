import { readFileSync, writeFileSync, readdirSync } from "node:fs";

// Calling-code table: [code, trunk0?, lengthMask] where bit L set = national
// length L allowed. Codes are prefix-free.
const TABLE = [
  [1,0,1<<10],[20,1,(1<<8)|(1<<9)|(1<<10)],[27,1,1<<9],[30,0,1<<10],
  [31,1,1<<9],[32,1,(1<<8)|(1<<9)],[33,1,1<<9],[34,0,1<<9],
  [39,0,(1<<6)|(1<<7)|(1<<8)|(1<<9)|(1<<10)|(1<<11)],[40,1,1<<9],
  [41,1,1<<9],[44,1,(1<<9)|(1<<10)],[45,0,1<<8],[46,1,(1<<7)|(1<<8)|(1<<9)],
  [47,0,1<<8],[48,0,1<<9],[49,1,(1<<6)|(1<<7)|(1<<8)|(1<<9)|(1<<10)|(1<<11)],
  [51,1,(1<<8)|(1<<9)],[52,0,1<<10],[55,1,(1<<10)|(1<<11)],[56,0,1<<9],
  [60,1,(1<<8)|(1<<9)|(1<<10)],[61,1,1<<9],[64,1,(1<<8)|(1<<9)|(1<<10)],
  [65,0,1<<8],[66,1,(1<<8)|(1<<9)],[81,1,(1<<9)|(1<<10)],
  [82,1,(1<<8)|(1<<9)|(1<<10)],[84,1,(1<<9)|(1<<10)],[86,1,(1<<10)|(1<<11)],
  [90,1,1<<10],[91,1,1<<10],[92,1,(1<<9)|(1<<10)],[94,1,1<<9],
  [212,1,1<<9],[234,1,(1<<8)|(1<<10)],[254,1,1<<9],[351,0,1<<9],
  [353,1,(1<<7)|(1<<8)|(1<<9)],[380,1,1<<9],[420,0,1<<9],[852,0,1<<8],
  [886,1,(1<<8)|(1<<9)],[966,1,1<<9],[971,1,(1<<8)|(1<<9)],[972,1,(1<<8)|(1<<9)],
];
// info = lengthMask | (trunk ? 4096 : 0); two-digit table uses -1 to mean
// "a three-digit code starts with these two digits".
const T2 = new Int16Array(100);
const T3 = new Int16Array(1000);
for (let i = 0; i < TABLE.length; i++) {
  const code = TABLE[i][0];
  const info = TABLE[i][2] | (TABLE[i][1] ? 4096 : 0);
  if (code >= 100) { T3[code] = info; T2[(code / 10) | 0] = -1; }
  else if (code >= 10) T2[code] = info;
}

let inPath, outPath;
if (process.argv[2]) { inPath = process.argv[2]; outPath = process.argv[3]; }
else {
  const name = readdirSync("/input")[0];
  inPath = "/input/" + name;
  outPath = "/output/" + name.replace(/\.in$/, ".out");
}
const buf = readFileSync(inPath);
const n = buf.length;
let cap = n * 2 + 64;
let out = Buffer.allocUnsafe(cap);
let op = 0;
const d = new Uint8Array(64);

let pos = 0;
while (pos < n) {
  let e = buf.indexOf(10, pos);
  if (e < 0) e = n;
  let end = e;
  if (end > pos && buf[end - 1] === 13) end--; // CR of CRLF
  if (op + 24 > cap) {
    const bigger = Buffer.allocUnsafe(cap * 2);
    out.copy(bigger, 0, 0, op);
    out = bigger; cap *= 2;
  }

  let dc = 0;       // digit count
  let plus = false;
  let bad = false;
  let i = pos;
  for (; i < end; i++) {
    const c = buf[i];
    if (c >= 48 && c <= 57) { d[dc++] = c - 48; continue; }
    if (c === 32 || c === 9 || c === 45 || c === 46 || c === 47 || c === 40 || c === 41) continue;
    if (c === 43) { // +
      if (plus || dc > 0) { bad = true; break; }
      plus = true; continue;
    }
    // First letter or # starts the tail: it must be a valid extension.
    let j = -1;
    if (c === 35) j = i + 1;                                   // #
    else if (c === 120 || c === 88) j = i + 1;                 // x
    else if ((c === 101 || c === 69) && i + 2 < end &&
             (buf[i + 1] === 120 || buf[i + 1] === 88) &&
             (buf[i + 2] === 116 || buf[i + 2] === 84)) {     // ext...
      // "extension" ?
      if (i + 9 <= end &&
          (buf[i+3]===101||buf[i+3]===69) && (buf[i+4]===110||buf[i+4]===78) &&
          (buf[i+5]===115||buf[i+5]===83) && (buf[i+6]===105||buf[i+6]===73) &&
          (buf[i+7]===111||buf[i+7]===79) && (buf[i+8]===110||buf[i+8]===78)) {
        j = i + 9;
      } else if (buf[i + 3] === 46) j = i + 4;                 // ext.
      else j = i + 3;                                          // ext
    }
    if (j < 0) { bad = true; break; }
    while (j < end && (buf[j] === 32 || buf[j] === 9)) j++;
    let extDigits = 0;
    while (j < end && buf[j] >= 48 && buf[j] <= 57) { j++; extDigits++; }
    while (j < end && (buf[j] === 32 || buf[j] === 9)) j++;
    if (extDigits < 1 || extDigits > 6 || j !== end) bad = true;
    break; // number part is over either way
  }

  if (!bad && dc > 0) {
    if (!plus && dc === 10 && d[0] >= 2) {
      // North American national number.
      out[op++] = 43; out[op++] = 49;
      for (let k = 0; k < 10; k++) out[op++] = 48 + d[k];
      out[op++] = 10;
      pos = e + 1;
      continue;
    }
    let start = 0;
    if (!plus) {
      if (d[0] === 0) {
        if (dc >= 2 && d[1] === 0) start = 2;
        else if (dc >= 3 && d[1] === 1 && d[2] === 1) start = 3;
        else bad = true;
      }
    }
    if (!bad) {
      const rem = dc - start;
      let info = 0, codeLen = 0, code = 0;
      if (rem >= 1 && d[start] === 1) { info = 1 << 10; codeLen = 1; code = 1; }
      else if (rem >= 2) {
        const v2 = d[start] * 10 + d[start + 1];
        const t = T2[v2];
        if (t > 0) { info = t; codeLen = 2; code = v2; }
        else if (t < 0 && rem >= 3) {
          const v3 = v2 * 10 + d[start + 2];
          const t3 = T3[v3];
          if (t3 > 0) { info = t3; codeLen = 3; code = v3; }
        }
      }
      if (info === 0) bad = true;
      else {
        let nat = start + codeLen;
        if ((info & 4096) && nat < dc && d[nat] === 0) nat++; // trunk 0
        const len = dc - nat;
        if (!(info & (1 << len)) ||
            (d[nat] === 0 && code !== 39) ||
            (code === 1 && d[nat] < 2)) {
          bad = true;
        } else {
          out[op++] = 43;
          for (let k = start; k < start + codeLen; k++) out[op++] = 48 + d[k];
          for (let k = nat; k < dc; k++) out[op++] = 48 + d[k];
          out[op++] = 10;
          pos = e + 1;
          continue;
        }
      }
    }
  }
  // INVALID
  out[op++] = 73; out[op++] = 78; out[op++] = 86; out[op++] = 65;
  out[op++] = 76; out[op++] = 73; out[op++] = 68; out[op++] = 10;
  pos = e + 1;
}
writeFileSync(outPath, out.subarray(0, op));
