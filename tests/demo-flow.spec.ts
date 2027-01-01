// The full pitch, start to finish, on three devices at once.
import { expect, test, type Browser, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { CAMERA_FILE } from "../playwright.config";

const EVENT = "The Kite and the Moon";

test("the empty home page fills itself after a reset", async ({ page }) => {
  process.loadEnvFile(".env.local");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  expect(url, "This test changes event dates, so it only runs locally").toMatch(/127\.0\.0\.1|localhost/);
  const admin = createClient(url, process.env.SUPABASE_SECRET_KEY!);
  await admin.from("events").update({ starts_at: "2000-01-01" }).gt("starts_at", "2000-01-02").throwOnError();

  await page.goto("/");
  await expect(page.getByText("No upcoming events")).toBeVisible();
  await page.getByRole("main").getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByRole("link", { name: new RegExp(EVENT) }).first()).toBeVisible();
});

test("buy, resell, scan and watch the dashboard", async ({ browser }) => {
  const fan = await phone(browser);
  const door = await phone(browser);
  const organiser = await (await browser.newContext({ viewport: { width: 1280, height: 900 } })).newPage();

  await fan.goto("/");
  await fan.getByRole("button", { name: /Sign in/ }).click();
  await fan.getByRole("dialog").getByRole("button", { name: "Reset demo" }).click();
  await expect(fan.getByRole("dialog").getByText("Demo restored")).toBeVisible();
  await fan.getByRole("button", { name: "Close" }).click();

  await switchTo(organiser, "Organiser", "/dashboard");
  await organiser.getByRole("link", { name: new RegExp(EVENT) }).click();
  await expect(organiser.getByText("Live", { exact: true })).toBeVisible();
  await expectStats(organiser, { "Sold of 450": "0", Resold: "0", "Checked in": "0" });

  // 1. Ali buys a ticket and sees his QR
  await switchTo(fan, "Ali", "/");
  await openEvent(fan);
  await fan.getByRole("link", { name: "Buy Stalls" }).click();
  await expect(fan.getByText("RM 99.75").first()).toBeVisible();
  await payAndOpenTicket(fan);
  const aliQr = await readQr(fan);
  await expectStats(organiser, { "Sold of 450": "1", Resold: "0" });

  // 2. Ali lists it at face value
  await fan.getByRole("link", { name: "Resell" }).click();
  await expect(fan.getByLabel("Your price (RM)")).toHaveValue("95.00");
  await fan.getByRole("button", { name: /List for/ }).click();
  await expect(fan.getByText("Listed for resale")).toBeVisible();
  const aliTicketUrl = fan.url();

  // 3. Siti buys it and gets a new QR
  await switchTo(fan, "Siti", "/");
  await openEvent(fan);
  await fan.getByRole("link", { name: "Buy resale Stalls" }).click();
  await payAndOpenTicket(fan);
  const sitiTicketUrl = fan.url();
  const sitiQr = await readQr(fan);
  expect(sitiQr.code).not.toBe(aliQr.code);
  await expectStats(organiser, { "Sold of 450": "1", Resold: "1", "Checked in": "0" });

  // 4. Ali's old QR scans red
  await switchTo(door, "Door Staff", "/scan");
  await scan(door, aliQr.frame);
  await expectResult(door, "Not valid", "Cancelled: this ticket was resold");

  // 5. Siti's QR scans green
  await scan(door, sitiQr.frame);
  await expectResult(door, "Valid", "Siti");
  await expect(fan.getByText("Used", { exact: true })).toBeVisible(); // her phone updates itself

  // 6. Scanned again, by typing the code this time
  await door.getByRole("button", { name: "Scan next ticket" }).click();
  await door.getByLabel("Or enter the code").fill(sitiQr.code);
  await door.getByRole("button", { name: "Check" }).click();
  await expectResult(door, "Not valid", /Already used.*First scanned/);

  // 7. The dashboard shows the sale, resale and check-in without being reloaded
  await expectStats(organiser, { "Sold of 450": "1", Resold: "1", "Checked in": "1", Revenue: "RM 95.00" });
  await expect(organiser.getByRole("listitem").filter({ hasText: "Siti" })).toContainText("bought on resale");

  // Each fan sees only their own side of the sale
  await fan.goto(aliTicketUrl);
  await expect(fan.getByText("We could not find that")).toBeVisible();
  await switchTo(fan, "Ali", "/");
  await fan.goto(aliTicketUrl);
  await expect(fan.getByText("This ticket was resold")).toBeVisible();
  await fan.goto(sitiTicketUrl);
  await expect(fan.getByText("We could not find that")).toBeVisible();
});

test("choose a seat on the stadium map", async ({ browser }) => {
  const page = await phone(browser);
  await switchTo(page, "Ali", "/");
  await openEvent(page, "Gema Raksasa");
  await page.getByRole("button", { name: /^Section 110,/ }).click();
  const seat = page.getByRole("button", { name: /^Row 7, Seat \d+$/ }).first();
  const name = (await seat.getAttribute("aria-label"))!;
  await seat.click();
  await page.getByRole("link", { name: /Buy this seat/ }).click();
  await expect(page.getByText(`Section 110, ${name}`)).toBeVisible();
  await payAndOpenTicket(page);
  await expect(page.getByText(`Section 110, ${name}`).first()).toBeVisible();

  // The seat is now taken for everyone
  await openEvent(page, "Gema Raksasa");
  await page.getByLabel("Section", { exact: true }).selectOption("110");
  await expect(page.getByRole("button", { name: `${name}, taken` })).toBeDisabled();
});

async function phone(browser: Browser) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  return context.newPage();
}

async function switchTo(page: Page, account: string, home: string) {
  if (page.url() === "about:blank") await page.goto("/");
  await page.getByRole("banner").getByRole("button", { name: /^Demo/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: new RegExp(`^${account}`) }).click();
  await page.waitForURL(home);
  await expect(page.getByRole("banner").getByRole("button", { name: `Demo ${account}` })).toBeVisible();
}

test("theatres and sports venues have seat maps", async ({ page }) => {
  for (const [title, section] of [["Puteri Bayu", "102"], ["Southern Charity Cup", "301"]]) {
    await openEvent(page, title);
    await page.getByRole("button", { name: new RegExp(`^Section ${section},`) }).click();
    await page.getByRole("button", { name: /^Row 3, Seat \d+$/ }).first().click();
    await page.getByRole("link", { name: /Buy this seat/ }).click();
    await expect(page.getByText(new RegExp(`Section ${section}, Row 3`))).toBeVisible();
  }
});

test("search and categories narrow the events", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Sports", exact: true }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Sports" })).toBeVisible();
  await expect(page.getByRole("link", { name: /Southern Charity Cup/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Static Season/ })).toHaveCount(0);
  await page.getByRole("searchbox").fill("penang");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page.getByRole("link", { name: /Island Beats Weekender/ })).toBeVisible();
  await expect(page.getByRole("link", { name: /Southern Charity Cup/ })).toHaveCount(0);
});

async function openEvent(page: Page, title = EVENT) {
  await page.goto("/");
  await page.getByRole("searchbox").fill(title);
  await page.getByRole("button", { name: "Search" }).click();
  await page.getByRole("main").getByRole("link", { name: new RegExp(title) }).click();
  await expect(page.getByRole("heading", { name: "Resale tickets" })).toBeVisible();
}

async function payAndOpenTicket(page: Page) {
  await page.getByRole("button", { name: /^Pay RM/ }).click();
  await expect(page.getByRole("heading", { name: "Payment successful" })).toBeVisible();
  await page.getByRole("link", { name: "View my ticket" }).click();
  await expect(page.getByText("Active", { exact: true })).toBeVisible();
}

async function expectStats(page: Page, stats: Record<string, string>) {
  for (const [label, value] of Object.entries(stats)) {
    const tile = page.locator("dl > div").filter({ has: page.getByText(label, { exact: true }) });
    await expect(tile.getByRole("definition"), label).toHaveText(value);
  }
}

async function expectResult(page: Page, heading: string, reason: string | RegExp) {
  const result = page.getByRole("alertdialog");
  await expect(result.getByRole("heading", { name: heading, exact: true })).toBeVisible();
  await expect(result).toContainText(reason);
}

// Draws the QR code on screen into a 640x480 greyscale camera frame.
async function readQr(page: Page) {
  const svg = page.locator("svg", { has: page.locator("title", { hasText: "Ticket QR code" }) }).first();
  const frame = await svg.evaluate(async (element) => {
    const image = new Image();
    image.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(element))}`;
    await image.decode();
    const context = Object.assign(document.createElement("canvas"), { width: 640, height: 480 }).getContext("2d")!;
    context.fillStyle = "#777";
    context.fillRect(0, 0, 640, 480);
    context.drawImage(image, 170, 90, 300, 300);
    return Array.from(context.getImageData(0, 0, 640, 480).data.filter((_, i) => i % 4 === 0));
  });
  const code = (await page.getByTestId("code").innerText()).replace(/\s/g, "");
  return { code, frame };
}

async function scan(page: Page, frame: number[]) {
  mkdirSync(dirname(CAMERA_FILE), { recursive: true });
  const picture = Buffer.concat([Buffer.from("FRAME\n"), Buffer.from(frame), Buffer.alloc((640 * 480) / 2, 128)]);
  writeFileSync(CAMERA_FILE, Buffer.concat([Buffer.from("YUV4MPEG2 W640 H480 F10:1 Ip A1:1 C420\n"), ...Array(10).fill(picture)]));
  await page.goto("/scan");
  const events = page.getByLabel("Checking tickets for");
  // Chosen on the first scan, then remembered by the phone.
  if ((await events.inputValue()) === "") await events.selectOption({ label: await page.locator("option", { hasText: EVENT }).innerText() });
}
