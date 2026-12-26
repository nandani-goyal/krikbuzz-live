const { WebSocket } = require('../server/node_modules/ws');

const targetUrl = process.argv[2] || 'ws://localhost:4000/ws?matchId=demo';
const CLIENT_COUNT = 50;
const LIVE_WINDOW_MS = 60000;
const RECONNECT_WAIT_MS = 15000;

const parsedUrl = new URL(targetUrl);
const hasSince = parsedUrl.searchParams.has('since');
const sinceVal = hasSince ? Number(parsedUrl.searchParams.get('since')) : null;

function runSession(urlForIndex, liveWindowMs, waitForBacklog) {
  let connectedCount = 0;
  let errorCount = 0;
  let disconnectCount = 0;

  const clientSeqs = Array.from({ length: CLIENT_COUNT }, () => []);
  const ballTimes = new Map();
  let highestSeq = 0;
  let lastMessageAt = Date.now();
  let liveCutoffSeq = null;

  function connectClient(index) {
    return new Promise((resolve) => {
      const ws = new WebSocket(urlForIndex(index));
      ws.on('open', () => {
        connectedCount += 1;
        resolve(ws);
      });
      ws.on('message', (raw) => {
        const msg = JSON.parse(raw.toString());
        if (msg.type !== 'ball' || typeof msg.seq !== 'number') return;

        const now = Date.now();
        lastMessageAt = now;
        if (msg.seq > highestSeq) highestSeq = msg.seq;
        clientSeqs[index].push(msg.seq);

        if (liveCutoffSeq !== null && msg.seq > liveCutoffSeq) {
          if (!ballTimes.has(msg.seq)) ballTimes.set(msg.seq, []);
          ballTimes.get(msg.seq).push(now);
        }
      });
      ws.on('error', () => {
        errorCount += 1;
        resolve(ws);
      });
      ws.on('close', () => {
        disconnectCount += 1;
      });
    });
  }

  return (async () => {
    const sockets = await Promise.all(
      Array.from({ length: CLIENT_COUNT }, (_, i) => connectClient(i))
    );

    if (waitForBacklog) {
      // Wait until backlog burst settles (1s quiet), then record cutoff seq.
      while (Date.now() - lastMessageAt < 1000) {
        await new Promise((r) => setTimeout(r, 200));
      }
    }

    liveCutoffSeq = highestSeq;
    await new Promise((r) => setTimeout(r, liveWindowMs));

    for (const ws of sockets) {
      if (ws.readyState === WebSocket.OPEN) ws.close();
    }

    return { connectedCount, errorCount, disconnectCount, clientSeqs, ballTimes, liveCutoffSeq };
  })();
}

function validateClientSeqs(clientSeqs, minExpectedFirst) {
  const issues = [];
  for (let i = 0; i < clientSeqs.length; i += 1) {
    const seqs = clientSeqs[i];
    if (seqs.length === 0) {
      issues.push(`Client ${i}: received 0 balls`);
      continue;
    }
    if (minExpectedFirst !== null && seqs[0] < minExpectedFirst) {
      issues.push(`Client ${i}: first seq ${seqs[0]} < expected ${minExpectedFirst}`);
    }
    for (let k = 1; k < seqs.length; k += 1) {
      if (seqs[k] <= seqs[k - 1]) {
        issues.push(`Client ${i}: duplicate/out-of-order seq ${seqs[k]} after ${seqs[k - 1]}`);
        break;
      }
      if (seqs[k] !== seqs[k - 1] + 1) {
        issues.push(`Client ${i}: gap between ${seqs[k - 1]} and ${seqs[k]}`);
        break;
      }
    }
  }
  return issues;
}

async function main() {
  console.log(`Connecting ${CLIENT_COUNT} clients to ${targetUrl} for ${LIVE_WINDOW_MS / 1000}s...`);
  const phase1 = await runSession(() => targetUrl, LIVE_WINDOW_MS, hasSince);

  const liveSeqs = [...phase1.ballTimes.keys()].sort((a, b) => a - b);
  let maxSpreadMs = 0;
  let missedLive = 0;

  for (const seq of liveSeqs) {
    const times = phase1.ballTimes.get(seq);
    if (times.length < phase1.connectedCount) {
      missedLive += phase1.connectedCount - times.length;
    }
    const spread = Math.max(...times) - Math.min(...times);
    if (spread > maxSpreadMs) maxSpreadMs = spread;
  }

  console.log(
    `Phase 1 — Connected: ${phase1.connectedCount}/${CLIENT_COUNT}, Errors: ${phase1.errorCount}, Disconnects: ${phase1.disconnectCount}`
  );
  console.log(
    `Live cutoff seq: ${phase1.liveCutoffSeq}, Live balls: ${liveSeqs.length}, Missed live: ${missedLive}, Max live delay: ${maxSpreadMs}ms`
  );

  const issues1 = validateClientSeqs(phase1.clientSeqs, hasSince ? sinceVal + 1 : null);
  if (issues1.length > 0 || liveSeqs.length === 0 || missedLive > 0 || maxSpreadMs >= 1000) {
    console.error('FAIL in Phase 1:', {
      issues: issues1.slice(0, 5),
      liveBalls: liveSeqs.length,
      missedLive,
      maxSpreadMs,
    });
    process.exit(1);
  }

  // Reconnect test: wait 15s, then reconnect each client with its last seq.
  const lastSeqs = phase1.clientSeqs.map((s) => s[s.length - 1]);
  console.log(`Waiting ${RECONNECT_WAIT_MS / 1000}s before reconnect test...`);
  await new Promise((r) => setTimeout(r, RECONNECT_WAIT_MS));

  const phase2 = await runSession(
    (i) => {
      const u = new URL(targetUrl);
      u.searchParams.set('since', String(lastSeqs[i]));
      return u.toString();
    },
    10000,
    false
  );

  const issues2 = [];
  for (let i = 0; i < CLIENT_COUNT; i += 1) {
    const seqs = phase2.clientSeqs[i];
    if (seqs.length === 0) {
      issues2.push(`Client ${i}: received 0 balls on reconnect`);
      continue;
    }
    if (seqs[0] !== lastSeqs[i] + 1) {
      issues2.push(`Client ${i}: expected first reconnect seq ${lastSeqs[i] + 1}, got ${seqs[0]}`);
    }
  }
  issues2.push(...validateClientSeqs(phase2.clientSeqs, null));

  console.log(`Reconnect test — Connected: ${phase2.connectedCount}/${CLIENT_COUNT}, Issues: ${issues2.length}`);
  if (issues2.length > 0) {
    console.error('FAIL in Reconnect test:', issues2.slice(0, 5));
    process.exit(1);
  }

  console.log('PASS: All 50 clients received ordered, gap-free balls, 0 live missed, <1000ms delay, and passed 15s reconnect.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
