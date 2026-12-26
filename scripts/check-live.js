const { WebSocket } = require('../server/node_modules/ws');

const targetUrl = process.argv[2] || 'ws://localhost:4000/ws?matchId=demo';
const DURATION_MS = 15 * 60 * 1000;

let lastTime = null;
let maxGapMs = 0;
let lastSeq = null;
let lastInnings = null;
let lastCycle = null;

const seenSeqs = new Set();
const missingSeqs = [];
const repeatedSeqs = [];
const inningsChanges = [];
const cycleChanges = [];

const ws = new WebSocket(targetUrl);

ws.on('open', () => {
  console.log(`Connected to ${targetUrl} for 15 minutes...`);
});

ws.on('message', (raw) => {
  const msg = JSON.parse(raw.toString());
  if (msg.type !== 'ball' || typeof msg.seq !== 'number') return;

  const now = Date.now();
  if (lastTime !== null) {
    const gap = now - lastTime;
    if (gap > maxGapMs) maxGapMs = gap;
  }
  lastTime = now;

  if (seenSeqs.has(msg.seq)) {
    repeatedSeqs.push(msg.seq);
  } else {
    seenSeqs.add(msg.seq);
  }

  if (lastSeq !== null && msg.seq > lastSeq + 1) {
    for (let s = lastSeq + 1; s < msg.seq; s += 1) {
      missingSeqs.push(s);
    }
  }
  lastSeq = msg.seq;

  const ball = msg.ball;
  if (ball) {
    if (lastInnings !== null && ball.innings !== lastInnings) {
      inningsChanges.push({ seq: msg.seq, from: lastInnings, to: ball.innings });
    }
    lastInnings = ball.innings;

    if (lastCycle !== null && ball.cycle !== lastCycle) {
      cycleChanges.push({ seq: msg.seq, from: lastCycle, to: ball.cycle });
    }
    lastCycle = ball.cycle;
  }
});

ws.on('error', (err) => {
  console.error('WebSocket error:', err.message);
});

setTimeout(() => {
  ws.close();
  console.log('--- 15-minute Live Check Summary ---');
  console.log(`Total unique balls: ${seenSeqs.size}`);
  console.log(`Longest gap between balls: ${maxGapMs}ms`);
  console.log(`Missing seqs: ${missingSeqs.length ? missingSeqs.join(', ') : 'none'}`);
  console.log(`Repeated seqs: ${repeatedSeqs.length ? repeatedSeqs.join(', ') : 'none'}`);
  console.log(`Innings changes: ${JSON.stringify(inningsChanges)}`);
  console.log(`Cycle changes: ${JSON.stringify(cycleChanges)}`);
  process.exit(0);
}, DURATION_MS);
