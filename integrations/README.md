# Integração RD Station Marketing — endpoint PHP independente

Para obter as credenciais e os tokens, siga o [passo a passo de configuração OAuth](OAUTH-SETUP.md).

Endpoint PHP independente para hospedagem compartilhada, incluindo HostGator. Não carrega WordPress, `wp-load.php`, plugins, banco de dados ou APIs do WordPress. Não usa Node, Composer, Python no servidor, processos permanentes ou serviços do Sites. Requer PHP 7.4+; preferir uma versão 8.x mantida. A saída HTTPS é feita diretamente por cURL, com alternativa via streams/OpenSSL.

O código está preparado e testado offline. Nenhum campo ou contato foi criado no RD. O tamanho real aceito pelo `TEXT_AREA` permanece pendente de teste com credenciais. A landing atual continua somente local e não faz chamadas ao endpoint; a ligação do navegador deve ser habilitada numa etapa posterior, após o teste de texto e a revisão de privacidade.

## Arquivos e credenciais

- `.env`: arquivo privado local na raiz do repositório; ignorado pelo Git. Preservar os valores que o usuário preencher.
- `.env.example`: variáveis e instruções para os scripts locais e o plugin.
- `scripts/rd_tools.py`: preview, provisionamento de campos e teste de ida e volta.
- `scripts/rd_payload.php`: exporta campos e resumo pelo mesmo código PHP do endpoint.
- `php/public/submit.php`: único arquivo que precisa ficar acessível pela web.
- `php/private/lib/`: bibliotecas PHP e contrato do questionário, fora da raiz pública.

Preencha o `.env` local com `RD_ACCESS_TOKEN` e um `RD_TEST_EMAIL` dedicado e ainda inexistente na base. É um access token **OAuth do RD Station Marketing**, não API key, token do CRM ou senha de usuário. Ele precisa das permissões correspondentes a leitura/criação de campos e leitura/escrita de contatos. Os scripts locais não renovam tokens expirados; atualize o access token quando necessário.

Não envie o `.env` para `docs/`, `public_html/`, para o Git ou para o ZIP de distribuição. Na hospedagem, o endpoint lê `.env` dentro da pasta privada ou usa variáveis de ambiente. Não é necessário configurar `wp-config.php`. Não preencha tokens em JavaScript ou em campos públicos do formulário.

## 1. Preview sem rede

Execute na raiz do projeto:

```powershell
python scripts/rd_tools.py preview
python scripts/rd_tools.py fields
python scripts/rd_tools.py probe
```

Nenhum desses comandos acessa a rede. O primeiro calcula o tamanho de um resumo realista produzido em PHP. O segundo mostra as definições dos 12 campos propostos. O terceiro mostra os tamanhos do teste a executar. Use `--fixture caminho.json` para medir um conjunto específico de respostas, no formato do fixture em `tests/fixtures/rd-submission.json`.

O JSON `questionnaire.json` é uma fotografia dos 26 campos atuais. Se as opções do questionário mudarem, esse contrato deve ser atualizado junto; há teste de paridade com a página.

## 2. Testar o campo de texto de verdade

Depois de preencher o `.env`, execute explicitamente:

```powershell
python scripts/rd_tools.py probe --live --allow-write
```

O comando:

1. Verifica que o e-mail de teste ainda não existe; não altera um contato existente.
2. Cria ou reutiliza o campo isolado `cf_fdt_teste_texto`, do tipo `STRING` / `TEXT_AREA`.
3. Cria um contato com nome identificado como teste, usando PATCH por e-mail.
4. Grava o resumo e textos de 2.000, 4.000 e 8.000 caracteres que incluam o resumo, acentos, quebras de linha, euro, emoji e um marcador final.
5. Consulta o contato após cada gravação e compara **exatamente** o texto e o SHA-256, detectando rejeição, ausência, normalização ou truncamento.
6. Salva resultados sem tokens, e-mail ou conteúdo do contato em `.runtime/rd-text-probe.json`.

Tamanhos podem ser alterados com `--sizes 2000,4000,8000,16000`. Tamanhos menores que o resumo com seus marcadores são omitidos. O resultado informa o maior tamanho aprovado, **não um limite oficial do RD**. O comando retorna código 1 se algum texto for rejeitado ou divergente; os testes aprovados continuam registrados no arquivo.

O teste usa atualização de contato sem criar conversão. Ainda assim, alterações de contatos podem interagir com automações da conta: use uma conta de testes ou um endereço isolado dos fluxos comerciais. O campo e o contato ficam na conta para inspeção manual; não há exclusão automática. Para repetir o probe, configure um novo endereço de teste inexistente.

Confira também, na interface do RD, se o texto é legível e as quebras de linha são apresentadas corretamente. Não basta a API retornar sucesso.

## 3. Preparar campos de produção

Após o probe e a inspeção, execute, se desejar criar os campos:

```powershell
python scripts/rd_tools.py fields --live --allow-write
```

São 8 campos de seleção única (segmento, colaboradores, modelo de negócio, orçamento previsto, desafio, prioridade, execução e prazo), um resumo multilinha e 3 controles (ID, data e versão), totalizando 12. Campos existentes não são alterados; tipo ou opções incompatíveis geram erro para revisão.

Dados principais usam `email`, `name`, `company_name`, `job_title`, `mobile_phone` e `company_site`. O resumo agrupa respostas complementares e os níveis PWR5, sem duplicar nome, e-mail, telefone, cargo, empresa ou site. Não inclui o relatório inteiro ou uma nota pública de perfeição.

## 4. Hospedagem do endpoint PHP

Empacotar localmente, sem publicar:

```powershell
python scripts/package_rd_endpoint.py
```

O ZIP `.runtime/fdt-rd-endpoint.zip` contém apenas o endpoint, suas bibliotecas, o contrato JSON e `.env.example`. Não contém `.env`, estado, tokens ou respostas. Não é um plugin e não deve ser instalado pelo painel de plugins do WordPress.

Exemplo de distribuição na HostGator:

```text
/home/SEU_USUARIO/fdt-planner/         ← pasta privada, fora de public_html
  .env                              ← credenciais de produção
  lib/
    planner.php
    runtime.php
    questionnaire.json
  state/                            ← criado pelo PHP; requer permissão de escrita

/home/SEU_USUARIO/public_html/planejamento/api/
  submit.php                        ← único ponto de entrada público
```

Copie o conteúdo de `php/private/` para a pasta privada e `php/public/submit.php` para o local público escolhido. Ajuste **somente o caminho** de `$privateDirectory` em `submit.php` para `/home/SEU_USUARIO/fdt-planner`, ou defina `FDT_RD_PRIVATE_DIR` no ambiente do servidor. Nenhuma credencial deve ficar no arquivo público. O endpoint recusa inicializar se a pasta privada estiver dentro da raiz pública.

Crie `.env` na pasta privada usando `.env.example` como base:

- `FDT_RD_ENABLED=false` inicialmente; mudar para `true` apenas depois dos testes e da revisão da política de privacidade.
- `FDT_RD_ACCESS_TOKEN`: access token OAuth. Se vazio, usa `RD_ACCESS_TOKEN`.
- `FDT_RD_ALLOWED_ORIGIN`: origem HTTPS exata da landing, sem caminho ou barra final.
- `FDT_RD_SUMMARY_MAX_CHARS`: tamanho aprovado pelo probe, sem presumir limite do RD. Valor vazio ou zero mantém o envio bloqueado. O endpoint rejeita textos maiores e nunca trunca respostas.
- `FDT_RD_CONVERSION_ID=fdt-planejador-marketing-2027`.
- `FDT_RD_CLIENT_ID`, `FDT_RD_CLIENT_SECRET` e `FDT_RD_REFRESH_TOKEN`: opcionais para renovação OAuth depois de um 401.

O servidor precisa de cURL com TLS, ou OpenSSL e `allow_url_fopen`. A comunicação mantém verificação de certificado e não segue redirecionamentos. O PHP local disponível nesta sessão não tem cURL/OpenSSL; por isso os testes reais de HTTPS usam Python. Isso não impede testes offline do mesmo PHP da hospedagem.

### Contrato HTTP

```text
POST https://SEU-DOMINIO/planejamento/api/submit.php
Content-Type: application/json
Origin: https://ORIGEM-DA-LANDING
```

O corpo segue `tests/fixtures/rd-submission.json`: `submission_id` UUID v4 e `answers`. Não enviar token do RD pelo navegador. Preservar o UUID em retentativas; uma revisão confirmada das respostas recebe outro UUID. Editar taxas do relatório não gera conversão.

O endpoint valida as respostas, recalcula os níveis PWR5, monta o resumo e registra a conversão diretamente no RD. Não aceita diagnósticos ou resumos arbitrários vindos do navegador. Data de recebimento é definida pelo servidor. Há limite de tamanho, CORS restrito, honeypot opcional e limitação básica por IP. Origin não autentica o visitante; o endpoint continua sendo um formulário público.

### Estado local e retentativas

O controle usa arquivos JSON privados com `flock`, sem WordPress ou banco. Os arquivos recebem permissões restritas e ficam em `state/`, que não deve ser servido pela web, apagado em uma atualização ou incluído em ZIPs.

- `200 / sent`: envio confirmado ou UUID já processado.
- `202 / uncertain`: timeout, 5xx ou execução interrompida após o início do envio. Não repetir automaticamente nem usar outro ID para contornar esse estado.
- `400 / 422`: corrigir JSON, respostas ou tamanho do resumo.
- `403`: origem não autorizada.
- `405 / 415`: usar POST com JSON.
- `409`: processamento concorrente ou UUID com respostas diferentes.
- `429`: limite local de tentativas.
- `502`: RD rejeitou o envio, ou falta transporte HTTPS; admite tentativa posterior com o mesmo UUID após correção.
- `503`: configuração, armazenamento ou endpoint indisponível.

Os recibos contêm hash das respostas, estado, data e ID do evento RD quando disponível; não armazenam o formulário inteiro. Tokens renovados são guardados separadamente, também na pasta privada. Locks são liberados pelo sistema ao encerrar o processo. Um recibo que ficou em `sending` após interrupção é tratado como incerto, para não duplicar o envio.

Para reconciliar um envio incerto, confira `cf_fdt_planejamento_id` e a conversão no RD antes de ajustar administrativamente o recibo para `sent` ou permitir nova tentativa. Não há garantia de exactly-once diante de uma falha de conexão indeterminada ou da remoção dos recibos. O identificador da campanha não é uma chave de idempotência.

A landing continua com o envio desabilitado até validação real e configuração. Ainda não há captura de UTMs, histórico completo de respostas, consentimento promocional, e-mail, PDF ou alterações de automações. Antes de habilitar coleta externa, atualizar os avisos de privacidade que hoje informam armazenamento somente local. Não presumir consentimento promocional.

## Testes locais, sem servidor, credenciais ou rede

```powershell
php tests/rd-core.test.php
php tests/rd-endpoint.test.php
python -m unittest discover -s tests -p test_rd_tools.py -v
node --test tests/rd-schema.test.cjs
```

Os testes cobrem paridade dos 26 campos, Unicode, resumo, pontuações PWR5, validações, tamanho sem truncamento, origem, preflight, idempotência persistida em arquivos, conflitos, timeouts, retentativas e renovação OAuth com transporte simulado. Não comprovam a capacidade real do campo no RD; isso depende do probe autenticado.

Referências: [campos personalizados](https://developers.rdstation.com/reference/post_platform-contacts-fields), [consulta de contato](https://developers.rdstation.com/reference/get_platform-contacts-identifier-value-1), [PATCH de contato](https://developers.rdstation.com/reference/patch_platform-contacts-identifier-value-1) e [conversão](https://developers.rdstation.com/reference/evento-de-convers%C3%A3o-padr%C3%A3o).
