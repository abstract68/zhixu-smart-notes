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

const loginVisible = await evaluate("Boolean(document.querySelector('.auth-page'))");
await evaluate("document.querySelector('.demo-account-button')?.click()");

let appVisible = false;
for (let attempt = 0; attempt < 30; attempt += 1) {
  await wait(200);
  appVisible = await evaluate("Boolean(document.querySelector('.app-shell'))");
  if (appVisible) break;
}

const loggedInUser = await evaluate(
  "document.querySelector('.profile-card strong')?.textContent",
);
const hasCourses = await evaluate(
  "document.querySelectorAll('.sidebar-courses > button').length >= 3",
);
const tokenPresent = await evaluate(
  "Boolean(localStorage.getItem('zhixu-auth-token'))",
);
const userCacheKey = await evaluate(`
  (() => {
    const user = JSON.parse(localStorage.getItem('zhixu-auth-user'));
    return Boolean(localStorage.getItem('zhixu-app-data-v2::' + user.id));
  })()
`);

await evaluate("document.querySelector('.profile-card')?.click()");
await wait(500);
const logoutReturnedToLogin = await evaluate("Boolean(document.querySelector('.auth-page'))");

console.log(
  JSON.stringify({
    loginVisible,
    appVisible,
    loggedInUser,
    hasCourses,
    tokenPresent,
    userCacheKey,
    logoutReturnedToLogin,
  }),
);
if (
  !loginVisible ||
  !appVisible ||
  loggedInUser !== "胥可" ||
  !hasCourses ||
  !tokenPresent ||
  !userCacheKey ||
  !logoutReturnedToLogin
) {
  process.exitCode = 1;
}

socket.close();
