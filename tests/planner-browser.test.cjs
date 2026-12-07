const assert = require('node:assert/strict');
const path = require('node:path');
const os = require('node:os');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // Testar offline, diretamente pelo arquivo, sem iniciar servidor.
    await page.route('https://**/*', route => route.abort());
    await page.goto(pathToFileURL(path.resolve(__dirname, '../docs/planejamento/index.html')).href);
    assert.equal(await page.locator('.planner-card').evaluate(card => getComputedStyle(card).backgroundColor), 'rgb(255, 255, 255)');
    assert.equal(await page.evaluate(() => typeof window.trackPlannerEvent), 'undefined');
    const analyticsEvents = [];
    await page.exposeFunction('trackPlannerEvent', name => { analyticsEvents.push(name); });
    const radio = (name, index = 0) => page.locator(`[name="${name}"]`).nth(index).check();
    const next = () => page.locator('#next').click();
    assert.equal(await page.evaluate(() => stages.flatMap(s => s.fields).length), 26);
    await page.locator('#next').click();
    assert.equal(await page.locator('#form-error').isVisible(), true);
    await radio('segment'); await radio('size', 1); await next();
    assert.equal(await page.locator('#step-content input[type="radio"]').count(), 38);
    await radio('currentBudget', 1); await page.locator('#currentBudgetExact').fill('12000');
    await radio('challenge'); await radio('tracking');
    await radio('planning'); await radio('image'); await radio('attraction', 4); await radio('integration'); await radio('technology', 3);
    await page.reload();
    assert.equal(await page.locator('[name="technology"]').nth(3).isChecked(), true);
    await next(); await page.locator('#clients').fill('5'); await page.locator('#value').fill('50000'); await radio('valueType');
    await radio('nextBudget', 1); await page.locator('#nextBudgetExact').fill('12000'); await next();
    await radio('priority'); await radio('execution');
    assert.equal(await page.locator('[data-field="when"]').isVisible(), true);
    await radio('when', 1); await next();
    await page.locator('#leadName').fill('Participante de teste'); await page.locator('#leadCompany').fill('Indústria de teste <script>');
    await page.locator('#leadRole').selectOption({ index: 1 }); await page.locator('#leadEmail').fill('teste@example.com');
    await page.locator('#leadPhone').fill('11999999999'); await page.locator('#leadBusinessModel').selectOption({ index: 1 });
    await page.locator('#website').fill('javascript:alert(1)'); await next();
    assert.equal(await page.locator('#form-error').isVisible(), true);
    assert.deepEqual(analyticsEvents, []);
    await page.locator('#website').fill('example.com'); await next();
    assert.equal(await page.locator('#planning-report').isVisible(), true);
    assert.equal(await page.locator('#planejador').isVisible(), false);
    assert.equal(await page.locator('#submission-status').innerText(), '');
    assert.deepEqual(analyticsEvents, ['planner_report_generated']);
    const submission = await page.evaluate(async () => {
      const requests = [];
      const originalFetch = window.fetch;
      window.fetch = async (url, options) => {
        const payload = JSON.parse(options.body);
        requests.push({ url, method: options.method, payload });
        return requests.length === 1
          ? new Response('{"error":"rd_rejected"}', { status: 502 })
          : new Response(JSON.stringify({ status: 'sent', submission_id: payload.submission_id }));
      };
      try {
        await sendSubmission();
        await sendSubmission();
        await sendSubmission();
        return { requests, status: state.submission.status };
      } finally {
        window.fetch = originalFetch;
      }
    });
    assert.equal(submission.status, 'sent');
    assert.deepEqual(analyticsEvents, ['planner_report_generated', 'generate_lead']);
    assert.equal(submission.requests.length, 2);
    assert.deepEqual(submission.requests[0], submission.requests[1]);
    assert.equal(submission.requests[0].url, 'https://andrepereira.com.br/fora-da-terra/api/submit.php');
    assert.equal(submission.requests[0].method, 'POST');
    assert.match(submission.requests[0].payload.submission_id, /^[a-f0-9-]{36}$/);
    assert.equal(submission.requests[0].payload.answers.leadEmail, 'teste@example.com');
    assert.equal(await page.locator('#planning-report > .report-block').count(), 12); // Cabeçalho e CTA completam os 14 blocos.
    assert.ok((await page.locator('.report-heading h2').innerText()).includes('<script>'));
    assert.equal(await page.locator('#planning-report script').count(), 0);
    assert.match(await page.locator('#funnel-output').innerText(), /500/);
    assert.ok(!(await page.locator('#pwr-diagnostic').innerText()).includes('100%'));
    assert.match(await page.locator('#pwr-diagnostic').innerText(), /Evolução e escala/);
    await page.locator('#funnel-rate-2').fill('0');
    assert.match(await page.locator('#funnel-output').innerText(), /inviável/);
    await page.locator('#reset-funnel-rates').click();
    assert.match(await page.locator('#funnel-output').innerText(), /500/);
    await page.locator('#funnel-rate-2').fill('100'); await page.reload();
    assert.equal(await page.locator('#funnel-rate-2').inputValue(), '100');
    assert.deepEqual(analyticsEvents, ['planner_report_generated', 'generate_lead']);
    await page.screenshot({ path: path.join(os.tmpdir(), 'fdt-report-desktop.png'), fullPage: true });
    for (const width of [360, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, `overflow at ${width}`);
      if (width === 390) await page.screenshot({ path: path.join(os.tmpdir(), 'fdt-report-mobile.png'), fullPage: true });
    }
    // Restaurar versão anterior: mantém identificação e volta às novas perguntas PWR5.
    await page.evaluate(() => {
      const key = 'fdt:planejamento-b2b:2027:v1'; const saved = JSON.parse(localStorage.getItem(key));
      saved.version = 1; saved.step = 4;
      for (const key of ['planning', 'image', 'attraction', 'integration', 'technology', 'website']) delete saved.answers[key];
      localStorage.setItem(key, JSON.stringify(saved));
    });
    await page.reload();
    assert.equal(await page.locator('[name="planning"]').first().isVisible(), true);
    assert.equal(await page.evaluate(() => state.answers.leadEmail), 'teste@example.com');
    // Caso parcial, sem polígono fechado nem classificação geral.
    await page.evaluate(() => {
      state.answers.planning = FDTModel.questions[0].options[0]; state.answers.image = FDTModel.questions[1].options[3];
      state.answers.attraction = FDTModel.questions[2].options[4]; state.answers.integration = FDTModel.questions[3].options[0];
      state.answers.technology = FDTModel.questions[4].options[3]; state.completed = true; persist(); render();
    });
    assert.match(await page.locator('#pwr-diagnostic').innerText(), /Avaliação parcial/);
    assert.equal(await page.locator('.pwr-radar polygon[fill="#d452c72b"]').count(), 0);
    await page.locator('#report-review').click();
    assert.equal(await page.locator('[name="segment"]').first().isChecked(), true);
    // Zero e ausência não se confundem no relatório.
    await page.evaluate(() => { state.answers.clients = '0'; state.answers.value = ''; state.completed = true; render(); });
    assert.match(await page.locator('#executive-summary').innerText(), /Dados não informados/);
    assert.equal(await page.locator('.funnel-grid strong').first().innerText(), '0');
    await page.evaluate(() => { state.answers.clients = ''; render(); });
    assert.match(await page.locator('#funnel-output').innerText(), /Sem meta/);
    // Sem armazenamento, continua funcionando em memória.
    await page.evaluate(() => { Storage.prototype.setItem = () => { throw new Error('blocked'); }; state.completed = false; state.step = 0; render(); });
    await next();
    assert.match(await page.locator('.step-title').innerText(), /Cenário atual/);
    assert.match(await page.locator('#save-status').innerText(), /indisponível/);
    assert.deepEqual(errors, []);
    console.log('PASS: 26 campos, validação, resultado, radar completo/parcial, funil, restauração, migração v1, segurança de texto, zero/ausência, storage bloqueado e 4 tamanhos de tela. Sem servidor.');
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
