# Configuração OAuth — RD Station Marketing

Este guia configura o acesso à API para criar campos, enviar respostas e consultar o contato para verificar o texto armazenado. Usa um aplicativo privado de **RD Station Marketing**, não RD Station CRM.

O `access_token` OAuth é diferente dos tokens público e privado das integrações antigas. Não usar esses tokens antigos em `RD_ACCESS_TOKEN`.

## 1. Criar o aplicativo privado

1. Acesse o [App Publisher do RD](https://appstore.rdstation.com/).
2. Faça login com uma conta que tenha acesso ao RD Station Marketing da FDT.
3. Escolha criar um aplicativo privado.
4. Selecione o produto **RD Station Marketing**.
5. Nome sugerido: **Fora da Terra — Planejador 2027**.

Não é necessário publicar o aplicativo na loja para usar a integração internamente.

[Guia oficial de criação do aplicativo](https://developers.rdstation.com/reference/criar-aplicativo-appstore).

## 2. Cadastrar o callback e guardar as credenciais

Cadastre exatamente esta URL de callback:

```text
https://pages.foradaterra.com.br/
```

Essa home já existe. No fluxo manual, ela recebe o código na barra de endereço; não precisa executar PHP nem carregar WordPress. Não usar o endpoint de submit como callback.

Salve o aplicativo e adicione as credenciais recebidas ao `.env` local, sem enviá-las pelo chat ou colocá-las no repositório:

```dotenv
FDT_RD_CLIENT_ID=valor_do_client_id
FDT_RD_CLIENT_SECRET=valor_do_client_secret
```

Esses valores são exemplos de preenchimento. O `.env.example` documenta as variáveis e o `.env` real é ignorado pelo Git. Preserve outras variáveis já preenchidas.

## 3. Autorizar a conexão com a conta

Abra o [gerador de URL de autorização do RD](https://developers.rdstation.com/reference/gerar-code) e preencha:

| Parâmetro | Valor |
| --- | --- |
| Client ID | O `client_id` do aplicativo |
| Redirect URI | `https://pages.foradaterra.com.br/` |
| State | Um valor aleatório que você deve guardar e conferir no retorno |

A Redirect URI precisa coincidir exatamente com a URL cadastrada, incluindo a barra final.

Abra a URL gerada, selecione a conta da FDT e confirme a autorização. O navegador retornará para um endereço semelhante a:

```text
https://pages.foradaterra.com.br/?code=CODIGO&state=VALOR
```

Confira se o `state` retornado corresponde ao que você informou. Copie somente o valor do parâmetro `code`, sem o `&state=...`.

O código é de uso único e, segundo a documentação do RD Station Marketing, tem validade de uma hora. Se ele expirar ou já tiver sido utilizado, repita a autorização para gerar outro. Atualizações do callback podem levar até uma hora para serem refletidas pelo RD.

## 4. Trocar o código pelos tokens

Abra a [página oficial de obtenção dos tokens](https://developers.rdstation.com/reference/obter-tokens-acesso), preencha os parâmetros e use **Try It**:

- `client_id`: identificador do aplicativo.
- `client_secret`: segredo do aplicativo.
- `code`: código recebido no passo anterior.

Essa operação corresponde a um POST em:

```text
https://api.rd.services/auth/token?token_by=code
```

A resposta deve conter `access_token`, `refresh_token` e `expires_in`.

Guarde os valores no `.env`:

```dotenv
RD_ACCESS_TOKEN=access_token_recebido
FDT_RD_REFRESH_TOKEN=refresh_token_recebido
RD_TEST_EMAIL=endereco_dedicado_a_testes
FDT_RD_ENABLED=false
```

O endpoint PHP aceita `RD_ACCESS_TOKEN` quando `FDT_RD_ACCESS_TOKEN` estiver vazio. Evite manter um valor antigo em `FDT_RD_ACCESS_TOKEN`, pois ele tem prioridade sobre `RD_ACCESS_TOKEN`.

O access token tem prazo de validade; consulte `expires_in` na resposta. O endpoint PHP pode renovar o token usando Client ID, Client Secret e Refresh Token. Os scripts locais de teste não fazem renovação automática: atualize `RD_ACCESS_TOKEN` se ele expirar.

## 5. Escolher o e-mail de teste

`RD_TEST_EMAIL` é o endereço de um **contato de teste**, não o login de um usuário do RD. Use um endereço dedicado que ainda não exista na base, de preferência uma caixa de testes sob seu controle.

O probe cria esse contato, grava textos com vários tamanhos e consulta o que foi salvo. O próprio script não envia e-mail, mas a criação ou alteração do contato pode acionar automações existentes na conta. Mantenha-o fora dos fluxos comerciais ou use uma conta de testes.

Para evitar alterar dados reais, o script recusa um `RD_TEST_EMAIL` já existente. O contato e o campo de teste não são excluídos automaticamente e ficam disponíveis para inspeção no painel do RD.

## 6. Conferir o preview local

Na raiz do projeto, execute:

```powershell
python scripts/rd_tools.py preview
python scripts/rd_tools.py probe
```

Esses comandos não acessam a rede nem criam campos ou contatos. O preview usa o mesmo gerador de resumo PHP do endpoint de produção.

## 7. Testar no RD quando autorizado

Com as credenciais preenchidas e a execução real autorizada:

```powershell
python scripts/rd_tools.py probe --live --allow-write
```

Esse comando cria ou reutiliza um campo isolado de teste e cria o contato dedicado. Compara o conteúdo enviado com o recuperado, verificando acentos, quebras de linha, marcador final e SHA-256 para detectar truncamento.

O resultado é salvo em `.runtime/rd-text-probe.json`, sem credenciais ou dados do contato. O maior tamanho aprovado é apenas um tamanho testado, não um limite oficial do RD. Confira também a apresentação do texto na interface da plataforma.

Depois de validar o campo, o provisionamento dos campos de produção é uma operação separada:

```powershell
python scripts/rd_tools.py fields --live --allow-write
```

Manter `FDT_RD_ENABLED=false` até configurar o endpoint, validar o limite do resumo e ajustar os avisos de privacidade da landing. Preencher o `.env` ou seguir este guia não publica o endpoint nem habilita envios pela página.

Veja detalhes da hospedagem PHP independente, campos e testes em [README da integração](README.md).
