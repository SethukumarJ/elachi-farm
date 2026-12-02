import fs from "node:fs";
import path from "node:path";

const SCRATCH_DIR = "/Users/sethukumarj/.gemini/antigravity/brain/46051681-b2bd-4da0-9f33-8ad26ed99958/scratch";
const BASE_URL = "http://localhost:3100";

const targets = await fetch("http://127.0.0.1:9229/json").then((r) => r.json());
const pageTarget = targets.find((t) => t.type === "page") || targets[0];
if (!pageTarget) throw new Error("No page target found");

const ws = new WebSocket(pageTarget.webSocketDebuggerUrl);
await new Promise((resolve, reject) => {
  ws.addEventListener("open", resolve);
  ws.addEventListener("error", reject);
});
// test comment
let idCounter = 1;
const pending = new Map();
const consoleErrors = [];
const pageErrors = [];

ws.addEventListener("message", (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) {
    const { resolve, reject } = pending.get(msg.id);
    pending.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  } else if (msg.method === "Runtime.exceptionThrown") {
    pageErrors.push(msg.params.exceptionDetails?.text || "Runtime exception");
  } else if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
    consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description).join(" "));
  }
});

function cdp(method, params = {}) {
  const id = idCounter++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evalJs(expression) {
  const res = await cdp("Runtime.evaluate", {
    expression,
    awaitPromise: true,
    returnByValue: true,
  });
  if (res.exceptionDetails) {
    throw new Error(res.exceptionDetails.text || "Eval error");
  }
  return res.result?.value;
}

async function setViewport(width, height) {
  await cdp("Emulation.setDeviceMetricsOverride", {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: width < 768,
  });
  await new Promise((r) => setTimeout(r, 250));
}

async function navigate(url) {
  await cdp("Page.navigate", { url });
  await new Promise((r) => setTimeout(r, 900));
  await evalJs(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))`);
}

async function screenshot(name) {
  const { data } = await cdp("Page.captureScreenshot", { format: "png" });
  fs.writeFileSync(path.join(SCRATCH_DIR, name), Buffer.from(data, "base64"));
}

await cdp("Page.enable");
await cdp("Runtime.enable");

// 1. Check login page and try signing in
await setViewport(375, 812);
await navigate(`${BASE_URL}/login`);
const loginOverflow = await evalJs(`({
  scrollWidth: document.documentElement.scrollWidth,
  innerWidth: window.innerWidth,
  url: location.href
})`);
await screenshot("01-login-mobile.png");

const loginResult = await evalJs(`(async () => {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: 'admin', password: 'elachi-admin' })
  });
  return { ok: res.ok, status: res.status };
})()`);

console.log("Login check:", loginOverflow, "Auth:", loginResult);

const viewports = [
  { name: "mobile-320", width: 320, height: 568 },
  { name: "mobile-375", width: 375, height: 812 },
  { name: "tablet-768", width: 768, height: 1024 },
  { name: "laptop-1024", width: 1024, height: 768 },
  { name: "desktop-1440", width: 1440, height: 900 },
];

const routes = loginResult.ok
  ? ["/", "/ledger", "/insights", "/changelog", "/users", "/ledger?new=1"]
  : ["/login"];

const report = [];

for (const vp of viewports) {
  await setViewport(vp.width, vp.height);
  for (const route of routes) {
    await navigate(`${BASE_URL}${route}`);
    await new Promise((r) => setTimeout(r, 400));
    const metrics = await evalJs(`({
      url: location.pathname + location.search,
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflowX: document.documentElement.scrollWidth > window.innerWidth,
      bodyHeight: document.body.scrollHeight,
      hasHeader: !!document.querySelector('header'),
      headerHeight: document.querySelector('header')?.getBoundingClientRect().height || 0,
      hasDialog: !!document.querySelector('[role="dialog"]')
    })`);
    report.push({ viewport: vp.name, ...metrics });

    if (vp.name === "mobile-375" || vp.name === "tablet-768" || vp.name === "desktop-1440") {
      const slug = route === "/" ? "overview" : route.replace(/[^a-z0-9]+/gi, "-").replace(/^-|-$/g, "");
      await screenshot(`${vp.name}-${slug}.png`);
    }
  }
}

// Test mobile navigation drawer on 375px
if (loginResult.ok) {
  await setViewport(375, 812);
  await navigate(`${BASE_URL}/`);
  await evalJs(`document.querySelector('button[aria-label="Open navigation menu"]')?.click()`);
  await new Promise((r) => setTimeout(r, 300));
  const drawerCheck = await evalJs(`({
    drawerOpen: !!document.querySelector('[role="dialog"][aria-label="Navigation menu"]'),
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  })`);
  await screenshot("mobile-375-drawer.png");
  console.log("Drawer check:", drawerCheck);
}

console.log("REPORT:", JSON.stringify(report, null, 2));
console.log("CONSOLE_ERRORS:", consoleErrors);
console.log("PAGE_ERRORS:", pageErrors);

ws.close();

