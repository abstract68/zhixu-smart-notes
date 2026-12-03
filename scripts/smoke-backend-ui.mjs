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
await command("Emulation.setDeviceMetricsOverride", {
  width: 1440,
  height: 1000,
  deviceScaleFactor: 1,
  mobile: false,
});
await wait(900);

const demoButtonDisabled = await evaluate(
  "document.querySelector('.demo-account-button')?.disabled ?? true",
);
const authServiceState = await evaluate(
  "document.querySelector('.auth-service-note')?.textContent.trim() ?? ''",
);
await evaluate("document.querySelector('.demo-account-button')?.click()");
let appVisible = false;
for (let attempt = 0; attempt < 30; attempt += 1) {
  await wait(200);
  appVisible = await evaluate("Boolean(document.querySelector('.app-shell'))");
  if (appVisible) break;
}
if (!appVisible) {
  console.log(JSON.stringify({ appVisible, demoButtonDisabled, authServiceState }));
  process.exit(1);
}

const token = await evaluate("localStorage.getItem('zhixu-auth-token')");
const storageKey = await evaluate(`
  (() => {
    const user = JSON.parse(localStorage.getItem('zhixu-auth-user'));
    return 'zhixu-app-data-v2::' + user.id;
  })()
`);
await command("Page.navigate", {
  url: "http://127.0.0.1:5173/?view=notes",
});
let backendOnline = false;
for (let attempt = 0; attempt < 20; attempt += 1) {
  await wait(150);
  backendOnline = await evaluate(
    "['online', 'saving'].includes(document.querySelector('.backend-sync-status')?.dataset.state ?? '')",
  );
  if (backendOnline) break;
}
await evaluate("document.querySelector('.add-note-button')?.click()");
await wait(1000);
const newNoteId = await evaluate(`
  JSON.parse(localStorage.getItem('${storageKey}'))
    .notes.find((note) => note.title === '未命名课堂笔记')?.id
`);
await evaluate("document.querySelector('.editor-actions .analyze-button')?.click()");

let clientAnalysisReady = false;
for (let attempt = 0; attempt < 30; attempt += 1) {
  await wait(250);
  clientAnalysisReady = await evaluate(`
    Boolean(
      JSON.parse(localStorage.getItem('${storageKey}'))
        .notes.find((note) => note.id === '${newNoteId}')?.analysis
    )
  `);
  if (clientAnalysisReady) break;
}
await wait(900);

const serverResponse = await fetch("http://127.0.0.1:8000/api/state", {
  headers: { Authorization: `Bearer ${token}` },
});
const serverState = await serverResponse.json();
const serverAnalysisReady = Boolean(
  serverState.notes?.find((note) => note.id === newNoteId)?.analysis,
);

console.log(
  JSON.stringify({
    backendOnline,
    demoButtonDisabled,
    tokenPresent: Boolean(token),
    newNoteId,
    newNoteId,
    clientAnalysisReady,
    serverStatus: serverResponse.status,
    serverAnalysisReady,
    serverDetail: serverState.detail,
  }),
);
if (!backendOnline || !clientAnalysisReady || !serverAnalysisReady) {
  process.exitCode = 1;
}

socket.close();
