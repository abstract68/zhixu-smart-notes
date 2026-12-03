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

await evaluate(`
  (() => {
    const input = document.querySelector('.dialog-field > input');
    if (!input) return false;
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, '交互测试课程');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    return true;
  })()
`);
await wait(150);
await evaluate("document.querySelector('.dialog-actions .primary-button')?.click()");
await wait(250);
const courseCreated = await evaluate(`
  JSON.parse(localStorage.getItem('zhixu-app-data-v1'))
    .courses.some((course) => course.name === '交互测试课程')
`);

await command("Page.navigate", {
  url: "http://127.0.0.1:5173/?view=graph",
});
await wait(900);
await evaluate("document.querySelector('.concept-edit-button')?.click()");
await wait(150);
await evaluate(`
  (() => {
    const input = document.querySelector('.concept-edit-form input');
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
    setter.call(input, 'React 核心');
    input.dispatchEvent(new Event('input', { bubbles: true }));
    document.querySelector('.concept-edit-actions .primary-button')?.click();
  })()
`);
await wait(250);
const conceptUpdated = await evaluate(
  "document.querySelector('.concept-detail-panel h2')?.textContent === 'React 核心'",
);

const beforeRelations = await evaluate(
  "document.querySelectorAll('.related-concept-row').length",
);
await evaluate("document.querySelector('.add-relation-button')?.click()");
await wait(120);
await evaluate("document.querySelector('.relation-editor .primary-button')?.click()");
await wait(250);
const afterRelations = await evaluate(
  "document.querySelectorAll('.related-concept-row').length",
);

console.log(JSON.stringify({ courseCreated, conceptUpdated, beforeRelations, afterRelations }));
if (!courseCreated || !conceptUpdated || afterRelations !== beforeRelations + 1) {
  process.exitCode = 1;
}

socket.close();
