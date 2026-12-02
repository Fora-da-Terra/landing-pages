// Preenche o formulario real via file:// e salva exemplos ficticios em .runtime.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { chromium } = require(process.env.PLAYWRIGHT_PATH || 'playwright');
const M = require('../docs/planejamento/model.js');

const root = path.resolve(__dirname, '..');
const output = path.join(root, '.runtime', 'planejamentos-teste');
const profiles = [
  {
    slug: '01-estrutura-inicial', title: 'Estrutura inicial · indústria',
    description: 'Marketing pouco estruturado; investimento de R$ 5 mil/mês e foco em organizar a operação.',
    selections: { segment: 0, size: 1, currentBudget: 0, challenge: 4, tracking: 2, planning: 3, image: 2, attraction: 0, integration: 3, technology: 0, valueType: 0, nextBudget: 0, priority: 4, execution: 0, when: 1, leadRole: 2, leadBusinessModel: 0 },
    typed: { currentBudgetExact: '3000', clients: '5', value: '15000', nextBudgetExact: '5000', leadName: 'Ana — participante fictícia', leadCompany: 'TESTE — Indústria Horizonte', leadEmail: 'fdt-inicial@example.com', leadPhone: '11999990001', website: 'example.com' }
  },
  {
    slug: '02-estrutura-intermediaria', title: 'Estrutura intermediária · distribuição',
    description: 'Operação com dados de vendas, mas equipes independentes; foco na qualidade dos leads.',
    selections: { segment: 3, size: 2, currentBudget: 1, challenge: 1, tracking: 0, planning: 1, image: 1, attraction: 1, integration: 2, technology: 2, valueType: 0, nextBudget: 2, priority: 1, execution: 1, when: 0, leadRole: 1, leadBusinessModel: 0 },
    typed: { currentBudgetExact: '12000', clients: '24', value: '30000', nextBudgetExact: '20000', leadName: 'Bruno — participante fictício', leadCompany: 'TESTE — Distribuidora Órbita', leadEmail: 'fdt-intermediario@example.com', leadPhone: '11999990002', website: 'example.com' }
  },
  {
    slug: '03-estrutura-avancada', title: 'Estrutura avançada · tecnologia / SaaS',
    description: 'Todos os pilares com estrutura declarada alta; expansão, contratos recorrentes e verba acima de R$ 60 mil.',
    selections: { segment: 1, size: 3, currentBudget: 3, challenge: 0, tracking: 0, planning: 0, image: 0, attraction: 4, integration: 0, technology: 3, valueType: 1, nextBudget: 4, priority: 3, execution: 2, when: 2, leadRole: 0, leadBusinessModel: 0 },
    typed: { currentBudgetExact: '45000', clients: '60', value: '120000', nextBudgetExact: '80000', leadName: 'Carla — participante fictícia', leadCompany: 'TESTE — Plataforma Aurora', leadEmail: 'fdt-avancado@example.com', leadPhone: '11999990003', website: 'example.com' }
  },
  {
    slug: '04-avaliacao-parcial', title: 'Avaliação parcial · serviços B2B',
    description: 'Pilares ainda não avaliados, sem meta nem orçamento definidos; o relatório explicita as lacunas.',
    selections: { segment: 2, size: 0, currentBudget: 5, challenge: 2, tracking: 2, planning: 2, image: 3, attraction: 5, integration: 1, technology: 5, nextBudget: 5, priority: 1, execution: 3, leadRole: 3, leadBusinessModel: 2 },
    typed: { currentBudgetExact: '', clients: '', value: '', nextBudgetExact: '', leadName: 'Daniel — participante fictício', leadCompany: 'TESTE — Serviços Vértice', leadEmail: 'fdt-parcial@example.com', leadPhone: '11999990004', website: '' }
  }
];

const esc = text => String(text).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

(async () => {
  fs.mkdirSync(output, { recursive: true });
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
  const results = [];
  try {
    for (const profile of profiles) {
      const context = await browser.newContext({ viewport: { width: 1440, height: 1100 }, reducedMotion: 'reduce' });
      const page = await context.newPage();
      page.setDefaultTimeout(12000);
      const errors = [], externalAttempts = [];
      page.on('pageerror', error => errors.push(error.message));
      await page.route(/^https?:\/\//, route => {
        const hostname = new URL(route.request().url()).hostname;
        if (['fonts.googleapis.com', 'fonts.gstatic.com'].includes(hostname)) return route.continue();
        externalAttempts.push(hostname);
        return route.abort();
      });
      await page.goto(pathToFileURL(path.join(root, 'docs/planejamento/index.html')).href);
      const schema = await page.evaluate(() => stages.map(stage => stage.fields.map(field => ({ key: field.key, type: field.type, options: field.options }))));
      for (let step = 0; step < schema.length; step++) {
        for (const field of schema[step]) {
          const container = page.locator(`[data-field="${field.key}"]`);
          if (!await container.isVisible()) continue;
          if (field.options) {
            const index = profile.selections[field.key];
            if (index === undefined) continue;
            if (field.type === 'select') await page.locator(`[name="${field.key}"]`).selectOption({ label: field.options[index] });
            else await page.locator(`input[name="${field.key}"]`).nth(index).check();
          } else {
            await page.locator(`[name="${field.key}"]`).fill(profile.typed[field.key] ?? '');
          }
        }
        await page.locator('#next').click();
        assert.equal(await page.locator('#form-error').isVisible(), false, `Validation: ${profile.slug}, step ${step + 1}`);
      }
      assert.equal(await page.locator('#planning-report').isVisible(), true);
      await page.evaluate(() => document.fonts.ready);
      // Forca a carga das imagens lazy antes de capturar o fundo e o relatorio.
      await page.locator('.bottom-cta').scrollIntoViewIfNeeded();
      await page.locator('.bottom-cta-art').evaluate(image => image.decode());
      const report = page.locator('#planning-report');
      const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('fdt:planejamento-b2b:2027:v1')));
      const expected = M.report(saved.answers);
      assert.equal(saved.completed, true);
      assert.match(await page.locator('#pwr-diagnostic').innerText(), new RegExp(expected.diagnostic.level));
      if (profile.slug === '02-estrutura-intermediaria') assert.equal(expected.diagnostic.pillars[3].score, 62.5);
      if (profile.slug === '03-estrutura-avancada') assert.equal(expected.diagnostic.index, 100);
      if (profile.slug === '04-avaliacao-parcial') {
        assert.equal(expected.diagnostic.index, null);
        assert.match(await page.locator('#funnel-output').innerText(), /Sem meta/);
      }
      assert.deepEqual(errors, []);
      assert.deepEqual(externalAttempts, [], 'Nenhum servico de negocio deve ser chamado.');
      const directory = path.join(output, profile.slug);
      fs.mkdirSync(directory, { recursive: true });
      fs.writeFileSync(path.join(directory, 'respostas.json'), JSON.stringify(saved, null, 2) + '\n');
      await report.screenshot({ path: path.join(directory, 'resultado-completo.png') });
      await page.evaluate(() => window.scrollTo(0, document.getElementById('planning-report').offsetTop - 20));
      await page.screenshot({ path: path.join(directory, 'resumo-desktop.png') });
      await page.locator('#pwr-diagnostic').screenshot({ path: path.join(directory, 'diagnostico-pwr5.png') });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.evaluate(() => window.scrollTo(0, document.getElementById('planning-report').offsetTop - 10));
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
      await page.screenshot({ path: path.join(directory, 'resumo-celular.png') });
      const result = { slug: profile.slug, title: profile.title, description: profile.description, company: saved.answers.leadCompany, level: expected.diagnostic.level, monthlyBudget: saved.answers.nextBudgetExact || saved.answers.nextBudget, clients: saved.answers.clients === '' ? null : Number(saved.answers.clients), generatedAt: saved.generatedAt };
      results.push(result);
      console.log(JSON.stringify(result));
      await context.close();
    }
  } finally { await browser.close(); }
  fs.writeFileSync(path.join(output, 'cenarios.json'), JSON.stringify(results, null, 2) + '\n');
  fs.writeFileSync(path.join(output, 'index.html'), `<!doctype html><html lang="pt-BR"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Planejamentos FDT — cenários de teste</title><style>body{margin:0;background:#061331;color:#f6f7ff;font:16px/1.7 system-ui,sans-serif}main{max-width:1250px;margin:auto;padding:40px 24px}h1{line-height:1.2}p{color:#bac6df}section{padding:26px;background:#0b1d45;border:1px solid #29365c;border-radius:12px;margin-top:24px}img{display:block;width:100%;height:auto;border-radius:8px;margin-top:20px}nav{display:flex;gap:20px;flex-wrap:wrap}a{color:#ff87ab}strong{color:#0dffb1}small{color:#bac6df}</style><main><h1>Planejamentos FDT 2027</h1><p>Quatro perfis fictícios, preenchidos pelo formulário real em navegador isolado. Sem envio ao RD. Clique nas imagens para ampliar ou abra o resultado completo.</p>${results.map(result => `<section><h2>${esc(result.title)}</h2><p>${esc(result.description)}</p><p><strong>${esc(result.level)}</strong><br>${esc(result.company)} · Meta: ${result.clients === null ? 'não definida' : result.clients + ' clientes'}</p><nav><a href="${result.slug}/resultado-completo.png">Resultado completo</a><a href="${result.slug}/diagnostico-pwr5.png">Diagnóstico PWR5</a><a href="${result.slug}/resumo-celular.png">Resumo no celular</a><a href="${result.slug}/respostas.json">Respostas utilizadas</a></nav><a href="${result.slug}/resumo-desktop.png"><img src="${result.slug}/resumo-desktop.png" alt="Resumo do planejamento: ${esc(result.title)}" loading="lazy"></a></section>`).join('')}<p><small>Artefatos locais para revisão. Nenhuma alteração no código da página ou nas respostas salvas no navegador do usuário.</small></p></main>`);
  console.log('Galeria local: ' + path.join(output, 'index.html'));
})().catch(error => { console.error(error); process.exitCode = 1; });
