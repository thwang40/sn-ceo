import { spawn } from "node:child_process";
import fs from "node:fs";
import puppeteer from "/tmp/pw/node_modules/puppeteer-core/lib/esm/puppeteer/puppeteer-core.js";

const PORT = 8766;
const BASE = `http://127.0.0.1:${PORT}/`;
const OUT = "/workspace/audio/sentences.json";

function splitSentences(text) {
  const clean = String(text || "").replace(/\s+/g, " ").trim();
  if (!clean) return [];
  return clean
    .split(/(?<=[。！？])/)
    .map((part) => part.trim())
    .filter((sentence) => sentence && /[\u4e00-\u9fff]/.test(sentence));
}

const server = spawn("python3", ["-m", "http.server", String(PORT), "--bind", "127.0.0.1"], {
  cwd: "/workspace",
  stdio: "ignore"
});

async function waitForServer() {
  const start = Date.now();
  while (Date.now() - start < 8000) {
    try {
      const res = await fetch(BASE);
      if (res.ok) return;
    } catch (e) {
      /* 還沒起來 */
    }
    await new Promise((r) => setTimeout(r, 150));
  }
  throw new Error("server timeout");
}

const seen = new Set();
function add(list) {
  (list || []).forEach((sentence) => {
    splitSentences(sentence).forEach((part) => seen.add(part));
  });
}

async function grab(page) {
  const list = await page.evaluate(() => SNAudio.collect(document.body));
  add(list);
}

async function clickSafe(page, target) {
  const handle = typeof target === "string" ? await page.$(target) : target;
  if (!handle) return false;
  await handle.evaluate((el) => {
    const chrome = document.getElementById("site-chrome");
    const offset = (chrome ? chrome.getBoundingClientRect().height : 0) + 12;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: "instant" });
    el.click();
  });
  return true;
}

async function quizPasses(page) {
  if (!(await page.$("#quiz .choice"))) return;
  async function answer(index) {
    const count = await page.$$eval("#quiz .q-card", (els) => els.length);
    for (let i = 0; i < count; i++) {
      await page.evaluate((cardIndex, choiceIndex) => {
        const card = document.querySelectorAll("#quiz .q-card")[cardIndex];
        const choices = card.querySelectorAll(".choice");
        const pick = choices[Math.min(choiceIndex, choices.length - 1)];
        if (pick) pick.click();
      }, i, index);
    }
    await page.evaluate(() => {
      const submit = document.querySelector("#quiz-submit");
      if (submit) submit.click();
    });
    await grab(page);
  }
  await answer(0);
  const retry = await page.$("#quiz-retry");
  if (retry) {
    await clickSafe(page, retry);
    await answer(2);
  }
}

await waitForServer();
const browser = await puppeteer.launch({
  executablePath: "/usr/local/bin/google-chrome",
  headless: true,
  args: ["--no-sandbox", "--disable-dev-shm-usage"]
});

try {
  const page = await browser.newPage();
  await page.setViewport({ width: 390, height: 844 });
  const sample = "句子一。句子二沒有句號";
  await page.goto(BASE + "index.html", { waitUntil: "networkidle0" });
  const remote = await page.evaluate((text) => SNAudio.split(text), sample);
  const local = splitSentences(sample);
  if (JSON.stringify(remote) !== JSON.stringify(local)) {
    throw new Error("split mismatch " + JSON.stringify(remote) + " vs " + JSON.stringify(local));
  }

  for (const path of ["index.html", "notebook.html", "diagnosis.html", "sources.html"]) {
    await page.goto(BASE + path, { waitUntil: "networkidle0" });
    await grab(page);
  }

  await page.goto(BASE + "statements.html", { waitUntil: "networkidle0" });
  await grab(page);
  for (let n = 0; n < 16; n++) {
    const card = await page.$("#pile [data-card]");
    if (!card) break;
    const id = await card.evaluate((el) => el.getAttribute("data-card"));
    await clickSafe(page, card);
    for (const group of ["asset", "liability", "equity", "is", "cfo", "cfi", "cff"]) {
      const btn = await page.$(`[data-group-btn="${group}"]`);
      if (!btn) continue;
      await clickSafe(page, btn);
      await grab(page);
      const feedback = await page.$eval("#assembly-feedback", (el) => el.textContent);
      if (feedback.startsWith("對")) break;
      const back = await page.$(`[data-placed="${id}"]`);
      if (back) await clickSafe(page, back);
    }
  }
  for (let step = 0; step < 6; step++) {
    const choice = await page.$('#scenario [data-choice="0"]');
    if (!choice) break;
    await clickSafe(page, choice);
    await grab(page);
    const next = await page.$("#next-step");
    if (next) await clickSafe(page, next);
  }
  await quizPasses(page);

  await page.goto(BASE + "treasure.html", { waitUntil: "networkidle0" });
  await grab(page);
  const treasureExtra = await page.evaluate(() => {
    return SNCompanies.list.flatMap((company) => [
      "答對。是" + company.name + "，" + company.industry + "。",
      "先看原因。是" + company.name + "，" + company.industry + "。",
      company.explain
    ]);
  });
  add(treasureExtra);
  for (let i = 0; i < 8; i++) {
    const choice = await page.$("#hunt [data-pick]");
    if (!choice) break;
    await clickSafe(page, choice);
    await grab(page);
    const next = await page.$("#next-card");
    if (next) await clickSafe(page, next);
  }
  await quizPasses(page);

  await page.goto(BASE + "growth.html", { waitUntil: "networkidle0" });
  await grab(page);
  for (const preset of ["steady", "fast", "stock", "margin"]) {
    await clickSafe(page, `[data-preset="${preset}"]`);
    await grab(page);
  }
  await quizPasses(page);

  await page.goto(BASE + "books.html", { waitUntil: "networkidle0" });
  await grab(page);
  await clickSafe(page, "#check-order");
  await grab(page);
  const scenes = await page.$$('#scenes [data-i="0"]');
  for (const scene of scenes) await clickSafe(page, scene);
  await grab(page);
  await quizPasses(page);

  await page.goto(BASE + "gravity.html", { waitUntil: "networkidle0" });
  await grab(page);
  const cases = await page.$$("article.panel");
  for (const card of cases) {
    const choice = await card.$('[data-i="0"]');
    if (choice) await clickSafe(page, choice);
  }
  await grab(page);
  await quizPasses(page);
} finally {
  await browser.close();
  server.kill();
}

const sentences = Array.from(seen).sort();
fs.mkdirSync("/workspace/audio", { recursive: true });
fs.writeFileSync(OUT, JSON.stringify({ sentences }, null, 2) + "\n");
console.log("sentences", sentences.length);
