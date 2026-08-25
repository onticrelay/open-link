const expression = process.argv.slice(2).join(' ');
if (!expression) throw new Error('Usage: node scripts/android-cdp.mjs <JavaScript expression>');
const pages = await fetch('http://127.0.0.1:9222/json').then((response) => response.json());
const page = pages.find((candidate) => candidate.type === 'page');
if (!page) throw new Error('No debuggable WebView page found');
const socket = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((resolve, reject) => { socket.addEventListener('open', resolve, { once: true }); socket.addEventListener('error', reject, { once: true }); });
const result = await new Promise((resolve, reject) => {
  socket.addEventListener('message', (event) => {
    const message = JSON.parse(String(event.data));
    if (message.id !== 1) return;
    if (message.error) reject(new Error(JSON.stringify(message.error))); else resolve(message.result.result);
  });
  socket.send(JSON.stringify({ id: 1, method: 'Runtime.evaluate', params: { expression, awaitPromise: true, returnByValue: true } }));
});
socket.close();
console.log(JSON.stringify(result.value ?? result.description ?? null, null, 2));
