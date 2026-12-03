const tabs = await fetch("http://127.0.0.1:9223/json").then((response) => response.json());
const page = tabs.find((tab) => tab.type === "page");
if (!page) throw new Error("No Chrome page target found");

const socket = new WebSocket(page.webSocketDebuggerUrl);
const pending = new Map();
let nextId = 1;

await new Promise((resolve, reject) => {
  socket.addEventListener("open", resolve, { once: true });
  socket.addEventListener("error", reject, { once: true });
});

socket.addEventListener("message", (event) => {
  const message = JSON.parse(event.data);
  if (!message.id) return;
  const task = pending.get(message.id);
  if (!task) return;
  pending.delete(message.id);
  if (message.error) task.reject(new Error(message.error.message));
  else task.resolve(message.result);
});

function command(method, params = {}) {
  const id = nextId++;
  socket.send(JSON.stringify({ id, method, params }));
  return new Promise((resolve, reject) => pending.set(id, { resolve, reject }));
}

const wait = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));

async function evaluate(expression) {
  const result = await command("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  return result.result?.value;
}

await command("Page.enable");
await command("Runtime.enable");
await command("Page.navigate", { url: "http://127.0.0.1:5173/?view=review" });
await wait(900);

const firstConcept = await evaluate(
  "document.querySelector('.review-question h2')?.textContent",
);
await evaluate("document.querySelector('.reveal-answer')?.click()");
await wait(120);
const answerRevealed = await evaluate("Boolean(document.querySelector('.review-answer'))");
await evaluate("document.querySelector('.review-rating.mastered')?.click()");
await wait(250);
const masteredRecorded = await evaluate(`
  (() => {
    const data = JSON.parse(localStorage.getItem('zhixu-app-data-v1'));
    return Object.entries(data.reviewRecords).some(
      ([key, record]) => key.endsWith('::' + '${firstConcept}'.toLowerCase()) &&
        record.status === 'mastered'
    );
  })()
`);

await command("Page.navigate", {
  url: "http://127.0.0.1:5173/?view=graph&graphScope=global",
});
await wait(1000);
const globalGraphActive = await evaluate(
  "document.querySelector('.graph-scope-tabs button.active')?.textContent.trim() === '全局图谱'",
);
const globalNodes = await evaluate(
  "Number(document.querySelector('.graph-count')?.textContent.match(/\\d+/)?.[0] || 0)",
);

console.log(
  JSON.stringify({ firstConcept, answerRevealed, masteredRecorded, globalGraphActive, globalNodes }),
);
if (!firstConcept || !answerRevealed || !masteredRecorded || !globalGraphActive || globalNodes < 10) {
  process.exitCode = 1;
}

socket.close();
