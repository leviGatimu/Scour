import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const b = await chromium.launch();
try {
  const context = await b.newContext({ viewport: { width: 393, height: 851 } });
  const p = await context.newPage();
  await p.goto('http://127.0.0.1:3101/');
  const a = await new AxeBuilder({ page: p }).withTags(['wcag2aa', 'wcag21aa']).analyze();
  console.log(
    JSON.stringify(
      a.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
      })),
      null,
      2,
    ),
  );
  await p.goto('http://127.0.0.1:3101/schools/ishami-schools-demo');
  console.log(
    JSON.stringify(
      await p.evaluate(() =>
        [...document.querySelectorAll('*')]
          .filter((e) => e.getBoundingClientRect().right > document.documentElement.clientWidth)
          .map((e) => ({
            tag: e.tagName,
            class: e.className,
            right: e.getBoundingClientRect().right,
            text: e.textContent.slice(0, 50),
          }))
          .slice(0, 12),
      ),
      null,
      2,
    ),
  );
  await p.screenshot({ path: 'docs/school-phone-before.png', fullPage: true });
} finally {
  await b.close();
}
