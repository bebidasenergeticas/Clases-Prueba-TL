const { chromium } = require('playwright');
const path = require('path');

(async () => {
  const [,, htmlPath, outPath] = process.argv;
  const browser = await chromium.launch();
  const page = await browser.newPage();
  await page.goto('file://' + path.resolve(htmlPath), { waitUntil: 'networkidle' });
  await page.evaluate(() => document.fonts.ready);
  const footer = `
    <div style="width:100%; font-family:Inter, sans-serif; font-size:7px; color:#8A8A9C; padding:0 14mm; display:flex; justify-content:space-between; letter-spacing:.06em;">
      <span><b style="color:#0B0B12; font-weight:700;">DE USUARIOS A CREADORES</b> &nbsp;·&nbsp; Top Learning | E1598 &nbsp;·&nbsp; 10 de diciembre de 2026</span>
      <span><span class="pageNumber"></span> / <span class="totalPages"></span></span>
    </div>`;
  await page.pdf({
    path: outPath,
    format: 'A4',
    printBackground: true,
    preferCSSPageSize: true,
    displayHeaderFooter: true,
    headerTemplate: '<div></div>',
    footerTemplate: footer,
    margin: { top: '11mm', bottom: '14mm', left: '14mm', right: '14mm' },
    tagged: true,
    outline: true,
  });
  await browser.close();
})();
