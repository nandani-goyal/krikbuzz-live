const { WebSocket } = require('../server/node_modules/ws');

const targetUrl = process.argv[2] || 'ws://localhost:4000/ws?matchId=demo&since=0';
const CLIENT_COUNT = 50;
const DURATION_MS = 15000;

const ballTimes = new Map();
const clientSeqs = Array.from({ length: CLIENT_COUNT }, () => new Set());

function connectClient(index) {
  return new Promise((resolve) => {
    const ws = new WebSocket(targetUrl);
    ws.on('open', () => resolve(ws));
    ws.on('message', (raw) => {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'ball' && typeof msg.seq === 'number') {
        const now = Date.now();
        clientSeqs[index].add(msg.seq);
        if (!ballTimes.has(msg.seq)) {
          ballTimes.set(msg.seq, []);
        }
        ballTimes.get(msg.seq).push(now);
      }
    });
    ws.on('error', () => resolve(ws));
  });
}

async function main() {
  console.log(`Connecting ${CLIENT_COUNT} WebSocket clients to ${targetUrl}...`);
  const sockets = await Promise.all(
    Array.from({ length: CLIENT_COUNT }, (_, i) => connectClient(i))
  );

  await new Promise((r) => setTimeout(r, DURATION_MS));

  for (const ws of sockets) {
    ws.close();
  }

  const allSeqs = [...ballTimes.keys()].sort((a, b) => a - b);
  let missedCount = 0;
  let maxSpreadMs = 0;

  for (const seq of allSeqs) {
    const times = ballTimes.get(seq);
    if (times.length < CLIENT_COUNT) {
      missedCount += CLIENT_COUNT - times.length;
    }
    const spread = Math.max(...times) - Math.min(...times);
    if (spread > maxSpreadMs) {
      maxSpreadMs = spread;
    }
  }

  console.log(`Observed ${allSeqs.length} balls across ${CLIENT_COUNT} clients.`);
  console.log(`Total missed deliveries: ${missedCount}`);
  console.log(`Max first-to-last client delay: ${maxSpreadMs}ms`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
