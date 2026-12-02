# Orientações para agentes

## Escopo e comunicação

- Este arquivo se aplica a todo o repositório.
- Comunicar-se com o usuário em português do Brasil.
- Ler `README.md` e, ao trabalhar no RD Station, `integrations/README.md`.
- Consultar `PLANO-IMPLEMENTACAO-FDT-2027.md` para o planejamento funcional. Instruções posteriores do usuário prevalecem sobre o briefing original e o plano.
- Preservar alterações existentes e não relacionadas à tarefa. Não descartar trabalho não commitado.
- Não delegar a outros agentes sem solicitação explícita do usuário.

## Trabalho local, publicação e Git

- Por padrão, trabalhar somente nos arquivos locais.
- A página é estática: abrir `docs/planejamento/index.html` diretamente no navegador via `file://`. Não iniciar servidor sem solicitação explícita.
- Não usar o plugin Sites sem autorização explícita. O usuário pediu confirmação antes do uso; a tentativa de configurar essa permissão no ambiente falhou. Não presumir que o sistema fará essa confirmação automaticamente.
- Não criar sites hospedados, publicar, instalar na hospedagem, fazer deploy ou sincronizar com serviços externos sem solicitação explícita para a ação.
- Fazer commit e push somente quando solicitados. Uma solicitação anterior já concluída não autoriza pushes futuros.
- O repositório usa GitHub Pages com raiz em `docs/`. Pushes podem publicar alterações automaticamente; considerar isso ao executar um push autorizado.
- Manter `docs/index.html` com corpo vazio e preservar `docs/CNAME` e outras configurações de domínio existentes.
- `planejamento-b2b/` é um checkout antigo de hospedagem, ignorado pelo Git. Não editar, sincronizar, empacotar ou publicar essa cópia.

## Estrutura do projeto

| Caminho | Responsabilidade |
| --- | --- |
| `docs/planejamento/index.html` | Landing e estrutura do questionário/relatório |
| `docs/planejamento/v2/` | Cópia independente com recursos próprios e chave de armazenamento separada |
| `docs/planejamento/app.js` | Perguntas, validações, navegação e armazenamento |
| `docs/planejamento/model.js` | Regras PWR5, matrizes, orçamento, funil e recomendações |
| `docs/planejamento/report.js` e `report.css` | Resultado online, gráficos e taxas editáveis |
| `docs/planejamento/styles.css` | Layout base |
| `docs/planejamento/identity.css` | Identidade visual fornecida pelo cliente |
| `docs/planejamento/assets/` | Imagens, logo e favicons do cliente |
| `docs/planejamento/visuals.js` | Movimento da arte, respeitando movimento reduzido |
| `integrations/php/public/submit.php` | Endpoint PHP independente para submit ao RD |
| `integrations/php/private/lib/` | Validação, resumo, cliente HTTPS e estado privado |
| `scripts/` | Ferramentas locais de preview, teste e empacotamento |
| `tests/` | Testes de regras, navegador, PHP e integração simulada |
| `.runtime/` | Resultados locais e ZIPs gerados; ignorados pelo Git |

## Identidade visual e experiência

- A referência visual vigente é o HTML fornecido pelo cliente: `planejador-fdt-2027-final.html`. Os recursos necessários já foram extraídos e estão em `assets/`; o site não deve depender de arquivos em Downloads.
- Preservar logo, imagens originais, fundo estrelado, arte da Terra e indústria lunar. Usar `identity.css` como referência de cores e tipografia, incluindo rosa `#ff004d` e verde `#0dffb1`.
- Não restaurar o logo aproximado ou a ilustração antiga feita em CSS no lugar das imagens do cliente.
- Preservar o funcionamento em desktop, celular e teclado, com textos legíveis e movimento reduzido quando solicitado pelo navegador.
- Textos de ajuda/legendas das perguntas devem ficar imediatamente abaixo do título, antes das opções ou do input.
- Priorizar seleção por clique. Evitar novos campos digitáveis ou etapas desnecessárias.
- Manter cinco etapas e o contrato atual de 26 campos, salvo alteração explícita de escopo.

## Regras do planejador

- Exibir o resultado diretamente na página. PDF e envio por e-mail foram adiados; não reintroduzir essas entregas sem solicitação.
- Mostrar maturidade por níveis qualitativos e oportunidades de evolução, sem nota numérica ou percentual público de perfeição.
- Preservar as pontuações originais internamente; não reduzir artificialmente resultados para justificar contratação. Todos os níveis devem apresentar próximos avanços e a contribuição possível da FDT.
- N/A não equivale a zero. Avaliação parcial não tem classificação geral nem polígono fechado no radar.
- Percentuais de distribuição orçamentária continuam somando 100%, pois representam a divisão dos recursos.
- Dados opcionais ausentes não viram zero. Meta zero é válida; sem meta não há projeção de volumes.
- Calcular o funil de trás para frente, arredondando para cima em cada etapa. Exemplo: 5 clientes, taxas 25% / 20% / 20% → 25 SQLs → 125 MQLs → 500 leads.
- Taxas do funil são hipóteses editáveis, não benchmarks ou garantias. Taxa zero com meta positiva torna o cenário inviável.
- Não inventar valores médios de faixas, teto de orçamento aberto, datas de início ou dados comerciais ausentes.
- Preservar respostas antigas válidas ao mudar o formulário. A chave atual é `fdt:planejamento-b2b:2027:v1`, com formato interno `version: 2`.
- A cópia em `/planejamento/v2/` usa `fdt:planejamento-b2b:2027:v2` para isolar o estado da versão original. Confirmar a versão alvo antes de editar; não sincronizar ou apagar a outra cópia sem necessidade da tarefa.
- Se o armazenamento estiver indisponível, permitir uso em memória e informar a limitação.

## Integração RD Station e hospedagem

- A integração de produção deve ser um **endpoint PHP independente na HostGator**. Não carregar WordPress, `wp-load.php`, plugins, banco ou APIs do WordPress, mesmo que a hospedagem também tenha WordPress.
- Scripts locais podem usar Python, PHP ou Node já disponíveis. Preferir bibliotecas padrão e evitar dependências desnecessárias.
- Usar HTTPS direto com cURL ou streams/OpenSSL, sem dependências de framework.
- A landing ainda não envia dados ao backend. Não habilitar envios apenas porque surgiram credenciais no `.env`; é necessário escopo explícito e validação do fluxo real.
- Ao alterar perguntas, opções ou validações, atualizar o contrato em `integrations/php/private/lib/questionnaire.json` e conferir paridade com o navegador.
- Dados principais usam campos padrão do RD. Campos de segmentação e resumo seguem as definições centralizadas no PHP.
- O resumo deve ser legível, preservar acentos/quebras de linha e nunca truncar respostas silenciosamente.
- O limite real do `TEXT_AREA` ainda depende de teste autenticado. Não afirmar um limite oficial com base apenas em testes locais ou no maior tamanho testado.
- Não criar campos, contatos, conversões ou executar os comandos `--live --allow-write` sem autorização explícita para a operação na conta.
- Preservar o UUID nas retentativas da mesma submissão. Não reenviar automaticamente após timeout ou estado incerto; conferir o resultado no RD antes de reconciliar.
- Editar taxas do relatório não deve disparar nova conversão.
- Não tratar dados de consentimento promocional como presumidos. Atualizar os avisos de privacidade antes de habilitar coleta externa real.
- Não integrar Agendor, analisar sites automaticamente ou adicionar API de IA sem nova solicitação.

## Credenciais e arquivos privados

- `.env` é local e ignorado pelo Git; `.env.example` documenta variáveis sem valores secretos.
- Não sobrescrever nem esvaziar um `.env` já preenchido pelo usuário.
- Não imprimir tokens, senhas, cabeçalhos de autenticação ou conteúdo de arquivos de credenciais em saídas de ferramentas, relatórios ou mensagens.
- Não colocar segredos em `docs/`, JavaScript, fixtures, documentação, argumentos de comandos ou ZIPs de instalação.
- O endpoint lê `.env` em sua pasta privada ou variáveis do servidor. Manter bibliotecas, credenciais e estado fora de `public_html`; não usar `wp-config.php`.
- Não enviar `.env` para `public_html/` ou outros diretórios servidos pela web.
- Usar dados fictícios nos testes offline. Probes reais exigem campo isolado e contato de teste dedicado.

## Verificação

Executar as verificações relacionadas à alteração; não iniciar servidor para os testes de navegador.

Regras do relatório:

```powershell
node --test tests/planner-model.test.cjs
```

Backend PHP, contrato e ferramentas locais, sem rede:

```powershell
php tests/rd-core.test.php
php tests/rd-endpoint.test.php
python -m unittest discover -s tests -p test_rd_tools.py -v
node --test tests/rd-schema.test.cjs
```

Verificar sintaxe PHP com `php -l caminho.php` e JavaScript com `node --check caminho.js` quando pertinente. Conferir `git diff --check` antes de concluir mudanças de código.

O teste `tests/planner-browser.test.cjs` usa Playwright e Chrome e abre o HTML via `file://`. Usar `PLAYWRIGHT_PATH` e `CHROME_PATH` quando necessário, sem assumir que caminhos temporários de sessões antigas continuam existindo.

Preview RD sem rede:

```powershell
python scripts/rd_tools.py preview
python scripts/rd_tools.py fields
python scripts/rd_tools.py probe
```

Empacotamento local, sem publicação:

```powershell
python scripts/package_rd_endpoint.py
```

Informar o que foi verificado e distinguir testes simulados de validação real no RD ou na hospedagem. Não afirmar instalação, entrega de dados ou publicação sem confirmação.
