import { writeFileSync } from "node:fs";

const tabs = await fetch("http://127.0.0.1:9225/json").then((response) =>
  response.json(),
);
const page = tabs.find((tab) => tab.type === "page");
if (!page) throw new Error("No page target found");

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

async function screenshot(path) {
  const result = await command("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: false,
  });
  writeFileSync(path, Buffer.from(result.data, "base64"));
}

await command("Page.enable");
await command("Runtime.enable");
await command("Emulation.setDeviceMetricsOverride", {
  width: 1600,
  height: 1000,
  deviceScaleFactor: 1,
  mobile: false,
});
await wait(1000);

await evaluate("document.querySelector('.showcase-timer-controls > button:first-child')?.click()");
await wait(1250);
const timerAdvanced = await evaluate(
  "document.querySelector('.showcase-timer-controls strong')?.textContent !== '00:00'",
);
await evaluate("document.querySelector('.showcase-timer-controls > button:first-child')?.click()");
await evaluate("document.querySelector('.showcase-open-feature')?.click()");
await wait(450);
await command("Page.navigate", {
  url: "http://127.0.0.1:5173/?view=showcase",
});
await wait(850);
const timerPersistedAcrossNavigation = await evaluate(
  "document.querySelector('.showcase-timer-controls strong')?.textContent !== '00:00'",
);
await evaluate("document.querySelectorAll('.agenda-list button')[2]?.click()");
await wait(350);
await screenshot("D:/Xk/Web/screenshot-showcase-architecture.png");
const architectureActive = await evaluate(
  "document.querySelector('.agenda-list button.active strong')?.textContent === '技术架构'",
);
await evaluate("document.querySelectorAll('.agenda-list button')[5]?.click()");
await wait(350);
await screenshot("D:/Xk/Web/screenshot-showcase-graph.png");

const graphActive = await evaluate(
  "document.querySelector('.agenda-list button.active strong')?.textContent === '知识图谱'",
);
const totalSlides = await evaluate(
  "document.querySelectorAll('.agenda-list button').length",
);
const promptContentRemoved = await evaluate(`
  !document.querySelector('.showcase-speaker-notes') &&
  !document.body.innerText.includes('讲解重点') &&
  !document.body.innerText.includes('节奏建议')
`);

console.log(
  JSON.stringify({
    timerAdvanced,
    timerPersistedAcrossNavigation,
    architectureActive,
    graphActive,
    totalSlides,
    promptContentRemoved,
  }),
);
if (
  !timerAdvanced ||
  !timerPersistedAcrossNavigation ||
  !architectureActive ||
  !graphActive ||
  totalSlides !== 8 ||
  !promptContentRemoved
) {
  process.exitCode = 1;
}

socket.close();
