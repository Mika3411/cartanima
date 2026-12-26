import { spawn } from 'node:child_process';
import fs from 'node:fs';
const ici = new URL('.', import.meta.url), liste = fs.readdirSync(ici).filter((n) => n.endsWith('.test.mjs')); let mal = 0;
const lancer = (f) => new Promise((fin) => { const p = spawn(process.execPath, [new URL(f, ici).pathname]); let t = ''; p.stdout.on('data', (d) => { t += d; }); p.stderr.on('data', (d) => { t += d; }); p.on('close', (c) => { console.log(c ? 'RATÉ' : 'ok', f); if (c) { mal++; console.log(t.slice(-900)); } fin(); }); });
await Promise.all(Array.from({ length: 4 }, async () => { while (liste.length) await lancer(liste.pop()); }));
process.exit(mal ? 1 : 0);
