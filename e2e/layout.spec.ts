import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const routes = ["/", "/discover", "/lab", "/atlas", "/about"] as const;
const viewports = [
  { name: "mobile", width: 360, height: 800 },
  { name: "tablet", width: 768, height: 1024 },
  { name: "desktop", width: 1280, height: 800 },
] as const;

// axe-core covers a subset of WCAG; passing is necessary, not sufficient.
const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const focusedHref = (page: Page) =>
  page.evaluate(() => (document.activeElement as HTMLAnchorElement | null)?.getAttribute("href") ?? null);

for (const route of routes) {
  for (const vp of viewports) {
    test.describe(`${route} @ ${vp.width}px`, () => {
      test.use({ viewport: { width: vp.width, height: vp.height } });

      test("renders without horizontal overflow or clipped content", async ({ page }) => {
        await page.goto(route);
        await expect(page.locator("h1")).toHaveCount(1);
        const result = await page.evaluate(() => {
          const width = document.documentElement.clientWidth;
          const offenders = [...document.body.querySelectorAll<HTMLElement>("*")]
            .filter((el) => {
              const r = el.getBoundingClientRect();
              return r.width > 0 && (r.right > width + 1 || r.left < -1);
            })
            .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
          return { scroll: document.documentElement.scrollWidth, width, offenders };
        });
        expect(result.scroll).toBeLessThanOrEqual(result.width);
        expect(result.offenders).toEqual([]);
      });

      test("has no axe violations (WCAG 2.2 AA tags)", async ({ page }) => {
        await page.goto(route);
        const { violations } = await new AxeBuilder({ page }).withTags(AXE_TAGS).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
      });
    });
  }
}

test.describe("keyboard navigation and focus", () => {
  test.use({ viewport: { width: 1280, height: 800 } });

  test("skip link is the first stop, becomes visible and moves focus to main content", async ({ page }) => {
    await page.goto("/discover");
    await page.keyboard.press("Tab");
    const skip = page.getByRole("link", { name: "Skip to content" });
    await expect(skip).toBeFocused();
    await expect(skip).toBeInViewport();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#main-content$/);
    await expect(page.locator("#main-content")).toBeFocused();
  });

  test("Tab reaches every navigation and footer link in order with a visible focus indicator", async ({ page }) => {
    await page.goto("/");
    const expected = await page.evaluate(() =>
      [...document.querySelectorAll<HTMLAnchorElement>("a[href]")]
        .filter((a) => !a.classList.contains("sr-only"))
        .map((a) => a.getAttribute("href")),
    );
    const seen: (string | null)[] = [];
    await page.keyboard.press("Tab"); // skip link
    for (let i = 0; i < expected.length; i++) {
      await page.keyboard.press("Tab");
      seen.push(await focusedHref(page));
      const outline = await page.evaluate(() => {
        const s = getComputedStyle(document.activeElement as Element);
        return { style: s.outlineStyle, width: parseFloat(s.outlineWidth) };
      });
      expect(outline.style).not.toBe("none");
      expect(outline.width).toBeGreaterThanOrEqual(2);
    }
    expect(seen).toEqual(expected);
  });
});

test.describe("reduced motion", () => {
  test("link transitions are suppressed only under prefers-reduced-motion: reduce", async ({ browser }) => {
    const durationOf = async (reducedMotion: "reduce" | "no-preference") => {
      const context = await browser.newContext({ reducedMotion });
      const page = await context.newPage();
      await page.goto("/");
      const value = await page.evaluate(() => {
        const s = getComputedStyle(document.querySelector("nav a") as Element);
        return { transition: parseFloat(s.transitionDuration.split(",")[0]), scroll: getComputedStyle(document.documentElement).scrollBehavior };
      });
      await context.close();
      return value;
    };
    const normal = await durationOf("no-preference");
    const reduced = await durationOf("reduce");
    expect(normal.transition).toBeGreaterThanOrEqual(0.2);
    expect(reduced.transition).toBeLessThanOrEqual(0.001);
    expect(reduced.scroll).toBe("auto");
  });
});

test.describe("links", () => {
  test("navigation and footer links resolve and footer headings are not oversized", async ({ page, request }) => {
    await page.goto("/");
    const hrefs = await page.locator("nav a[href], footer a[href]").evaluateAll((as) =>
      [...new Set(as.map((a) => (a as HTMLAnchorElement).getAttribute("href") as string))],
    );
    expect(hrefs).toEqual(expect.arrayContaining(["/", ...routes.slice(1)]));
    for (const href of hrefs) {
      expect((await request.get(href)).status(), href).toBe(200);
    }
    const sizes = await page.locator("footer h2").evaluateAll((hs) => hs.map((h) => parseFloat(getComputedStyle(h).fontSize)));
    expect(sizes.length).toBeGreaterThan(0);
    for (const size of sizes) expect(size).toBeLessThanOrEqual(16);
  });
});
