const tabs = await fetch("http://127.0.0.1:9223/json").then((response) =>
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

await command("Page.enable");
await command("Runtime.enable");
await command("Emulation.setDeviceMetricsOverride", {
  width: 1440,
  height: 1000,
  deviceScaleFactor: 1,
  mobile: false,
});
await wait(800);

if (await evaluate("Boolean(document.querySelector('.auth-page'))")) {
  await evaluate("document.querySelector('.demo-account-button')?.click()");
  for (let attempt = 0; attempt < 30; attempt += 1) {
    await wait(200);
    if (await evaluate("Boolean(document.querySelector('.app-shell'))")) break;
  }
}

await command("Page.navigate", {
  url: "http://127.0.0.1:5173/?view=notes",
});
await wait(900);
const inboxCourseVisible = await evaluate(`
  Array.from(document.querySelectorAll('.sidebar-courses > button'))
    .some((item) => item.textContent.includes('未归档笔记'))
`);

await evaluate("document.querySelector('.add-note-button')?.click()");
await wait(350);

const storageKey = await evaluate(`
  (() => {
    const user = JSON.parse(localStorage.getItem('zhixu-auth-user'));
    return 'zhixu-app-data-v2::' + user.id;
  })()
`);
const createdNote = await evaluate(`
  (() => {
    const data = JSON.parse(localStorage.getItem('${storageKey}'));
    return data.notes.find((note) => note.title === '未命名课堂笔记');
  })()
`);

await evaluate(`
  (() => {
    const select = document.querySelector('.course-selector select');
    const setter = Object.getOwnPropertyDescriptor(
      HTMLSelectElement.prototype,
      'value'
    ).set;
    setter.call(select, 'web');
    select.dispatchEvent(new Event('change', { bubbles: true }));
  })()
`);
await wait(1300);

const token = await evaluate("localStorage.getItem('zhixu-auth-token')");
const serverState = await fetch("http://127.0.0.1:8000/api/state", {
  headers: { Authorization: `Bearer ${token}` },
}).then((response) => response.json());
const movedOnServer =
  serverState.notes?.find((note) => note.id === createdNote?.id)?.courseId === "web";

await evaluate(`
  window.confirm = () => true;
  document.querySelector('.edge-icon.danger-hover')?.click();
`);
await wait(1200);

console.log(
  JSON.stringify({
    inboxCourseVisible,
    defaultCourseId: createdNote?.courseId,
    movedOnServer,
  }),
);
if (!inboxCourseVisible || createdNote?.courseId !== "inbox" || !movedOnServer) {
  process.exitCode = 1;
}

socket.close();
