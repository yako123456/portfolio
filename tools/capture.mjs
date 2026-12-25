// サイトで使う画像を作り直して images/ に保存する。
//
//   node tools/capture.mjs            全部
//   node tools/capture.mjs w01 ogp    一部だけ（w01 / w02 / w03 / ogp / icon）
//
// - ブラウザの操作には、隣の ../train-map に入っている Playwright を借りる
//   （このリポジトリには何もインストールしない）
// - W01・W02 は公開中のサイトを撮る
// - W03 は公開デモだと起動待ちが長くログインも要るので、../mimamori をデモ版として
//   このPCの中で起動して撮る。データは一時フォルダに作り、終わったら消す
//   （別の場所にあるときは環境変数 MIMAMORI_DIR で指定する）
import { spawn, spawnSync } from "node:child_process";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { createServer } from "node:net";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const IMAGES = path.join(ROOT, "images");
const TRAIN_MAP = path.resolve(ROOT, "../train-map");
const MIMAMORI = process.env.MIMAMORI_DIR ?? path.resolve(ROOT, "../mimamori");

const { chromium } = createRequire(path.join(TRAIN_MAP, "package.json"))("@playwright/test");

// 作品の画面は 3:2 で撮り、2倍の解像度から縮めて文字をくっきりさせる
const VIEW = { width: 960, height: 640 };
const IMAGE_WIDTH = 1200;

const targets = {
  // 新宿から30分以内に行ける駅
  async w01(browser) {
    const page = await openPage(browser, VIEW);
    await page.goto("https://yako123456.github.io/train-map/", { waitUntil: "networkidle" });
    await page.getByRole("combobox", { name: "出発駅" }).fill("新宿");
    await page.getByRole("spinbutton").fill("30");
    await page.getByRole("button", { name: "行ける駅を探す" }).click();
    await page.locator("#results").getByText("出発: 新宿").waitFor();
    // 地図のタイルがすべて出そろうまで待つ
    await page.waitForFunction(() => {
      const tiles = [...document.querySelectorAll(".leaflet-tile")];
      return tiles.length > 0 && tiles.every((t) => t.classList.contains("leaflet-tile-loaded"));
    });
    await page.waitForTimeout(500);
    await saveWebp(page, "w01-train-map.webp");
  },

  // 6レーンのプレイ画面。オートプレイで、ノーツと判定が出そろうまで進める
  async w02(browser) {
    const page = await openPage(browser, { width: 900, height: 600 }, { hasTouch: true, isMobile: true });
    await page.goto("https://yako123456.github.io/otimono/", { waitUntil: "networkidle" });
    await page.locator("#touchConfig").check();
    await page.locator("#laneCountConfig").selectOption("6");
    await page.locator("#chordConfig").check();
    await page.locator("#autoPlayConfig").check();
    await page.locator("#startBtn").click();
    await page.waitForTimeout(6500);
    await saveWebp(page, "w02-otimono.webp");
  },

  // デモ版のホーム画面
  async w03(browser) {
    const server = await startMimamori();
    try {
      const page = await openPage(browser, VIEW);
      // tools/seed.js が作るデモ用アカウント。このPCの中で動かしたサーバーにだけ送る
      await page.request.post(`${server.url}/api/auth/login`, {
        data: { login_id: "taro", password: "password" },
      });
      await page.goto(server.url, { waitUntil: "networkidle" });
      await page.evaluate(() => document.fonts.ready);
      await page.waitForTimeout(500);
      await saveWebp(page, "w03-mimamori.webp");
    } finally {
      await server.stop();
    }
  },

  // URL を貼ったときに出るカードの画像
  async ogp(browser) {
    const page = await openPage(browser, { width: 1200, height: 630 }, { deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(path.join(ROOT, "tools/ogp.html")).href, { waitUntil: "networkidle" });
    await page.evaluate(() => document.fonts.ready);
    save("ogp.png", await page.screenshot());
  },

  // SVG のアイコンに対応していない所（iPhone のホーム画面など）で使う PNG
  async icon(browser) {
    const page = await openPage(browser, { width: 180, height: 180 }, { deviceScaleFactor: 1 });
    await page.goto(pathToFileURL(path.join(IMAGES, "icon.svg")).href);
    save("icon.png", await page.screenshot());
  },
};

async function openPage(browser, viewport, options = {}) {
  const context = await browser.newContext({
    viewport,
    deviceScaleFactor: 2,
    locale: "ja-JP",
    timezoneId: "Asia/Tokyo",
    colorScheme: "light",
    ...options,
  });
  return context.newPage();
}

function save(name, buffer) {
  writeFileSync(path.join(IMAGES, name), buffer);
  console.log(`${name}  ${Math.round(buffer.length / 1024)}KB`);
}

// 画面を撮り、ブラウザの canvas で縮小して WebP にする
async function saveWebp(page, name) {
  const png = await page.screenshot();
  const blank = await page.context().newPage();
  const base64 = await blank.evaluate(
    async ({ src, width }) => {
      const img = new Image();
      img.src = src;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = width;
      canvas.height = Math.round((img.height * width) / img.width);
      const context = canvas.getContext("2d");
      context.imageSmoothingQuality = "high";
      context.drawImage(img, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL("image/webp", 0.8).split(",")[1];
    },
    { src: `data:image/png;base64,${png.toString("base64")}`, width: IMAGE_WIDTH },
  );
  save(name, Buffer.from(base64, "base64"));
}

// 空いているポート番号をひとつ調べる
function freePort() {
  return new Promise((resolve, reject) => {
    const probe = createServer().once("error", reject);
    probe.listen(0, () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

async function startMimamori() {
  const port = await freePort();
  const dataDir = mkdtempSync(path.join(tmpdir(), "mimamori-capture-"));
  const env = { ...process.env, DATA_DIR: dataDir, DEMO_MODE: "1", PORT: String(port), TZ: "Asia/Tokyo" };
  const node = (script) => ["--disable-warning=ExperimentalWarning", script];
  const seed = spawnSync(process.execPath, node("tools/seed.js"), { cwd: MIMAMORI, env, encoding: "utf8" });
  if (seed.status !== 0) throw new Error(`サンプルデータを作れませんでした\n${seed.stderr}`);

  const child = spawn(process.execPath, node("server.js"), { cwd: MIMAMORI, env, stdio: "ignore" });
  const exited = new Promise((resolve) => child.once("exit", resolve));
  const stop = async () => {
    child.kill();
    await exited;
    rmSync(dataDir, { recursive: true, force: true });
  };

  const url = `http://localhost:${port}`;
  for (let i = 0; i < 50; i++) {
    if (await fetch(`${url}/login`).then((r) => r.ok, () => false)) return { url, stop };
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  await stop();
  throw new Error("見守りネットワークを起動できませんでした");
}

const names = process.argv.slice(2);
const unknown = names.filter((name) => !targets[name]);
if (unknown.length > 0) {
  console.error(`知らない名前です: ${unknown.join(", ")}（使えるのは ${Object.keys(targets).join(" / ")}）`);
  process.exit(1);
}

mkdirSync(IMAGES, { recursive: true });
const browser = await chromium.launch();
const jobs = names.length > 0 ? names : Object.keys(targets);
const results = await Promise.allSettled(jobs.map((name) => targets[name](browser)));
await browser.close();

results.forEach((result, i) => {
  if (result.status === "rejected") {
    console.error(`${jobs[i]} を作れませんでした: ${result.reason.message}`);
    process.exitCode = 1;
  }
});
