const { WebSocket } = require('../server/node_modules/ws');

const targetUrl = process.argv[2] || 'ws://localhost:4000/ws?matchId=demo';
const CLIENT_COUNT = 50;
const DURATION_MS = 60000;

const hasSince = new URL(targetUrl).searchParams.has('since');

let connectedCount = 0;
let errorCount = 0;
let disconnectCount = 0;
let measureStart = null;
let backlogEnd = null;

const ballTimes = new Map();

function connectClient() {
  return new Promise((resolve) => {
    const ws = new WebSocket(targetUrl);
    ws.on('open', () => {
      connectedCount += 1;
      resolve(ws);
    });
    ws.on('message', (raw) => {
      if (!measureStart) return;
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'ball' && typeof msg.seq === 'number') {
        const now = Date.now();
        if (hasSince && backlogEnd === null && now - measureStart > 2000) {
          backlogEnd = now;
        }
        if (!ballTimes.has(msg.seq)) {
          ballTimes.set(msg.seq, []);
        }
        ballTimes.get(msg.seq).push(now);
      }
    });
    ws.on('error', () => {
      errorCount += 1;
      resolve(ws);
    });
    ws.on('close', () => {
      if (measureStart) disconnectCount += 1;
    });
  });
}

async function main() {
  console.log(`Connecting ${CLIENT_COUNT} WebSocket clients to ${targetUrl}...`);
  const sockets = await Promise.all(
    Array.from({ length: CLIENT_COUNT }, () => connectClient())
  );

  measureStart = Date.now();
  console.log(`Connected: ${connectedCount}/${CLIENT_COUNT}. Measuring for 60s...`);

  await new Promise((r) => setTimeout(r, DURATION_MS));

  for (const ws of sockets) {
    ws.close();
  }

  const allSeqs = [...ballTimes.keys()].sort((a, b) => a - b);
  let missedCount = 0;
  let maxSpreadMs = 0;

  for (const seq of allSeqs) {
    const times = ballTimes.get(seq);
    if (times.length < connectedCount) {
      missedCount += connectedCount - times.length;
    }
    const spread = Math.max(...times) - Math.min(...times);
    if (spread > maxSpreadMs) {
      maxSpreadMs = spread;
    }
  }

  console.log(`Connected: ${connectedCount}/${CLIENT_COUNT}, Errors: ${errorCount}, Disconnects: ${disconnectCount}`);
  if (hasSince && backlogEnd) {
    console.log(`Backlog replay time: ${backlogEnd - measureStart}ms`);
  }
  console.log(`Observed ${allSeqs.length} balls across ${connectedCount} clients.`);
  console.log(`Total missed deliveries: ${missedCount}`);
  console.log(`Max first-to-last client delay: ${maxSpreadMs}ms`);

  if (allSeqs.length === 0) {
    console.error('FAIL: No balls arrived during the 60s window.');
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
