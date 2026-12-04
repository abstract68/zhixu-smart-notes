const port = process.argv[2] ?? "9224";
const tabs = await fetch(`http://127.0.0.1:${port}/json`).then((response) =>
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

const result = await command("Runtime.evaluate", {
  expression: process.argv[3] ?? "document.body.innerText",
  returnByValue: true,
  awaitPromise: true,
});
if (result.exceptionDetails) {
  console.error(JSON.stringify(result.exceptionDetails, null, 2));
  process.exitCode = 1;
} else {
  console.log(result.result?.value ?? "");
}
socket.close();
