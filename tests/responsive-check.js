async (page) => {
  const results = [], errors = [], dimensions = [];
  const check = (condition, name) => { if (!condition) throw Error(name); results.push(name); };
  page.on("pageerror", error => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("http://127.0.0.1:8080/");
  await page.evaluate(() => localStorage.removeItem("trafiku-urban-v1"));
  await page.reload();
  await page.locator(".bus-marker").first().waitFor();

  for (const [width, height] of [[1440,1000],[1366,768],[1280,720],[1024,768],[390,844],[375,812],[360,800],[390,667],[844,390]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const size = await page.evaluate(() => {
      const app = document.querySelector("#app").getBoundingClientRect();
      const nav = document.querySelector("#navigation").getBoundingClientRect();
      return { width: app.width, height: app.height, ratio: app.width / app.height,
        horizontalOverflow: document.documentElement.scrollWidth > innerWidth + 1,
        bottom: nav.bottom, viewportHeight: innerHeight };
    });
    dimensions.push({ viewport: [width, height], ...size });
    check(!size.horizontalOverflow, `${width}x${height}: no page overflow`);
    check(size.bottom <= size.viewportHeight + 1, `${width}x${height}: navigation stays visible`);
    if (width > 520) check(Math.abs(size.ratio - 390/844) < .001, `${width}x${height}: reference phone ratio`);
    await page.getByRole("link", {name:"Plan", exact:true}).click();
    await page.locator("#journey-form").waitFor();
    await page.getByRole("link", {name:"Ticket", exact:true}).click();
    await page.getByRole("heading", {name:"Tickets", exact:true}).waitFor();
    await page.getByRole("link", {name:"Map", exact:true}).click();
    await page.screenshot({path:`output/playwright/nov30-map-${width}x${height}.png`});
    check(true, `${width}x${height}: all three navigation targets work`);
  }

  // Real hit testing catches map pointer offsets introduced by preview scaling.
  await page.setViewportSize({width:1366,height:768});
  const hit = await page.evaluate(() => {
    for (const stop of document.querySelectorAll(".stop-marker")) {
      const rect = stop.getBoundingClientRect(), x = rect.x + rect.width/2, y = rect.y + rect.height/2;
      if (document.elementFromPoint(x,y)?.closest(".stop-marker") === stop) {
        stop.dataset.qaHit = "true"; return true;
      }
    }
    return false;
  });
  check(hit, "Scaled map has a reachable stop marker");
  await page.locator('[data-qa-hit="true"]').click();
  await page.locator("#stop-sheet").waitFor();
  check(true,"Scaled-map pointer selection opens the stop board");
  await page.locator('[data-action="dismiss-sheet"]').click();
  await page.locator('#filters [data-filter="4"]').click();
  const filters = await page.locator('#filters [aria-pressed="true"]').evaluateAll(nodes => nodes.map(node=>node.dataset.filter));
  check(filters.includes("4"), "Line selection still works in scaled preview");

  await page.setViewportSize({width:390,height:844});
  await page.getByRole("link", {name:"Plan",exact:true}).click();
  await page.screenshot({path:"output/playwright/nov30-plan.png"});
  await page.locator('input[name="from"]').fill("rrethi 24h");
  await page.locator('input[name="to"]').fill("furra saranda");
  await page.locator('#journey-form button[type="submit"]').click();
  await page.locator('[data-line="1>4"]').waitFor();
  await page.screenshot({path:"output/playwright/nov30-routes.png"});
  await page.locator('[data-line="1>4"]').click();
  await page.locator('[data-action="save"]').waitFor();
  await page.screenshot({path:"output/playwright/nov30-details.png"});
  await page.locator('[data-action="save"]').click();
  await page.getByRole("link", {name:"Plan",exact:true}).click();
  await page.locator('[data-action="saved"]').click();
  await page.locator("[data-saved]").waitFor();
  await page.screenshot({path:"output/playwright/nov30-saved.png"});
  await page.getByRole("link", {name:"Ticket",exact:true}).click();
  await page.screenshot({path:"output/playwright/nov30-ticket.png"});
  await page.locator('[data-action="open-settings"]').click();
  await page.screenshot({path:"output/playwright/nov30-settings.png"});
  check(errors.length===0, "No uncaught JavaScript errors");
  return {passed:results.length,results,dimensions,errors};
}
