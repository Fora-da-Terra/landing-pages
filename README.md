# Planejamento de marketing B2B — Fora da Terra

Landing page estática com questionário de cinco etapas e 26 campos, adaptada ao briefing funcional FDT 2027. O resultado é exibido diretamente na página: diagnóstico PWR5, distribuição orçamentária, funil editável, prioridades e roteiro de 90 dias. A identidade combina azul profundo com destaques em rosa e violeta.

## Executar localmente

Este projeto deve permanecer apenas localmente. Não publicar, fazer deploy nem sincronizar com hospedagem externa sem uma nova solicitação explícita do usuário.

Abra `docs/planejamento/index.html` diretamente no navegador. Não é necessário iniciar servidor nem instalar dependências de build.

A home `docs/index.html` fica em branco. A landing page e seus arquivos ficam em `docs/planejamento/`, correspondendo ao caminho `/planejamento/` quando `docs/` for servido como raiz.

Há uma cópia independente em `docs/planejamento/v2/`, acessível por `/planejamento/v2/` ou abrindo seu `index.html` diretamente. Ela inclui os próprios scripts, estilos e imagens para evitar reutilização dos recursos da URL anterior. Usa a chave de armazenamento `fdt:planejamento-b2b:2027:v2`, preservando as respostas da versão original. As duas pastas são cópias separadas; ao editar, confirmar qual versão é o alvo da tarefa.

`docs/planejamento/` é a versão local atual. `planejamento-b2b/` é um checkout anterior de hospedagem; não sincronizar nem publicar sem solicitação explícita.

## Respostas

As respostas são salvas automaticamente no `localStorage`, com a chave `fdt:planejamento-b2b:2027:v1`. A chave foi preservada para migrar respostas da versão anterior. O JSON usa `version: 2`, com `year`, `step`, `answers`, `completed`, `updatedAt`, `generatedAt` e `rates`. Os novos campos são `planning`, `image`, `attraction`, `integration`, `technology` e `website`.

As quatro primeiras etapas usam seleções de uma opção e quatro campos numéricos opcionais. O tipo de valor é obrigatório somente quando o valor médio é preenchido; o prazo aparece somente para contratação, troca de agência ou ampliação de parceiro atual. A quinta etapa usa quatro campos de identificação obrigatórios, dois selects e site institucional opcional. O progresso é salvo no navegador. Ao gerar o relatório em /planejamento/ no domínio de produção, a página envia as respostas ao endpoint da Hostinger.

Ao recarregar a página, as respostas, a etapa ou o relatório e as taxas válidas do funil são recuperados. Respostas antigas são preservadas, mas o participante volta à etapa das novas perguntas PWR5 antes de gerar um resultado completo. A revisão mantém os dados preenchidos; gerar novamente restaura as premissas iniciais do funil. Se o armazenamento estiver bloqueado, a experiência funciona em memória, com aviso de que não haverá persistência. “Apagar meus dados locais” limpa as respostas e o relatório.

O relatório apresenta níveis qualitativos de estrutura e próximos avanços, sem nota numérica ou percentual de perfeição. As pontuações originais do briefing permanecem no cálculo interno, sem redução artificial. O radar representa as cinco faixas qualitativas; respostas N/A não valem zero e impedem classificação geral e polígono fechado. Mesmo no nível mais alto, cada pilar mostra como evoluir e como a FDT pode ajudar. Percentuais do orçamento continuam somando 100%, pois distribuem o investimento.

PDF, envio de e-mail e score comercial ficam para uma próxima fase. O CTA usa o e-mail oficial já conhecido; o WhatsApp precisa ser confirmado e configurado em `report.js` antes de ser habilitado. O navegador envia apenas as respostas e o identificador da submissão. A chave de API fica no servidor.

O backend RD Station é um endpoint PHP independente na Hostinger. O teste de produção confirmou que o resumo chegou ao RD em um único campo, com correspondência exata. Veja [integração e scripts de teste](integrations/README.md).

## Eventos do GA4

O arquivo compartilhado `docs/planejamento/analytics.js` carrega o container `GTM-K9HB77M5` em `/planejamento/`, `/planejamento/v2/` e `/planejamento/v3/` no domínio `https://pages.foradaterra.com.br`. Importe [planejamento-ga4.json](integrations/gtm/planejamento-ga4.json) pelo menu **Administrador → Importar contêiner → Mesclar**. O arquivo inclui a Tag do Google para `G-2MZEKE3HL4` com a visualização automática de página desativada, além das duas tags de evento e seus acionadores.

- `planner_report_generated` registra a geração do relatório após validar as respostas.
- `generate_lead` registra a confirmação do envio ao RD Station na página padrão e na v3. A v2 gera o relatório localmente. Marque `generate_lead` como evento principal na propriedade do GA4 para medir leads.

Os eventos não incluem respostas nem dados profissionais. A abertura de um relatório salvo e a edição das taxas não disparam esses eventos.

## Organização e verificação

- `app.js`: questionário, validações, migração e armazenamento.
- `model.js`: pontuações PWR5, matrizes, orçamento, funil e recomendações.
- `report.js` e `report.css`: relatório online, gráficos SVG/CSS, taxas editáveis e contato.
- `styles.css`: identidade e layout da landing.
- `identity.css`: identidade visual recebida em `planejador-fdt-2027-final.html`, aplicada à landing, ao formulário e ao relatório.
- `assets/`: logo, favicons, fundo estrelado, Terra e indústria lunar extraídos do HTML do cliente, preservando os arquivos originais. A máscara SVG também fica embutida no CSS para permitir abertura direta via `file://`.
- `visuals.js`: movimento sutil da imagem da Terra, desativado para toque e preferência por movimento reduzido.

Testes das regras, sem dependências:

```powershell
node --test tests/planner-model.test.cjs
```

O teste de navegador `tests/planner-browser.test.cjs` usa Playwright e Chrome, abrindo o HTML via `file://`, sem servidor. Informe `PLAYWRIGHT_PATH` caso o pacote esteja instalado fora do projeto e `CHROME_PATH` se o Chrome estiver em outro caminho.

A tipografia segue o arquivo do cliente: Nexa quando instalada no dispositivo, com Manrope e fontes do sistema como alternativas. As fontes de fallback também são solicitadas ao Google Fonts. As imagens da identidade estão armazenadas localmente; não dependem do HTML em Downloads.
