# Plano de implementação — Planejador de Marketing Industrial 2027

Base: `C:\Users\andre\Downloads\Briefing_Funcional_FDT_2027.docx`, briefing funcional versão 2.0.

Status: implementação da experiência local autorizada em 02/12/2026.

## Ajustes de escopo posteriores ao briefing

- Exibir o resultado diretamente na página. PDF, envio por e-mail e integrações ficam para uma fase posterior.
- Apresentar maturidade por níveis qualitativos e oportunidades de evolução, sem nota numérica ou percentual de perfeição. Preservar as pontuações do briefing internamente para orientar a análise, sem reduzir artificialmente os resultados.
- Mostrar, inclusive nos níveis mais altos, o próximo avanço e como a FDT pode contribuir. O radar representa faixas qualitativas da estrutura declarada.
- Os percentuais da distribuição orçamentária continuam somando 100% porque representam a divisão dos recursos, não maturidade.
- Manter funcionamento local por abertura direta do HTML. Não iniciar servidor, publicar, fazer push ou usar Sites sem solicitação explícita.

Esses ajustes prevalecem sobre as entregas de PDF, e-mail e nota numérica descritas nas etapas futuras abaixo.

## Objetivo e limites

Evoluir a landing page existente em `docs/planejamento/`, preservando a identidade visual, o layout e as cinco etapas do questionário. Substituir a confirmação de respostas salvas por um planejamento personalizado com relatório online, PDF e, após configuração das integrações, entrega por e-mail e registro no RD Station.

- Manter a home `docs/index.html` em branco e o caminho `/planejamento/`.
- Preservar a experiência com pouca digitação, retorno às etapas e revisão de respostas.
- Usar regras condicionais e textos predefinidos, sem necessidade de API de IA.
- Não implementar Agendor, análise automatizada de sites, novos módulos, redistribuição dinâmica de orçamento ou calendário detalhado.
- Trabalhar localmente. Não iniciar servidor, publicar, fazer deploy ou push, nem usar Sites, sem nova solicitação explícita.
- Usar `docs/planejamento/` como fonte atual; não sincronizar o checkout antigo `planejamento-b2b/`.

## 1. Adaptar o questionário

Manter o fluxo: landing → Sua indústria → Cenário atual → Metas para 2027 → Sua estratégia → Identificação → Resultado. O resultado não é uma nova etapa de perguntas.

### Campos e comportamento

- Completar os 26 campos especificados no briefing, preservando alternativas e obrigatoriedade onde indicado.
- Inserir cinco perguntas PWR5 no cenário atual, de seleção única, sem exibir os nomes dos pilares durante o preenchimento:
  - Planejamento conectado às metas comerciais.
  - Imagem compatível com a capacidade técnica e operacional.
  - Forma de atração de novos clientes.
  - Integração entre marketing e vendas.
  - Tecnologias de marketing e vendas.
- Adicionar site institucional opcional, aceitando domínio ou URL válida, sem análise automática do endereço.
- Trocar a nomenclatura genérica por indústria onde solicitado, adaptando concordância e personalização para tecnologia/SaaS, serviços, distribuição e outros segmentos B2B.
- Manter a pergunta de prazo condicionada ao modelo de execução, conforme o formulário atual; prazo ausente não deve ser inventado.
- Alterar o botão final para **Gerar meu planejamento 2027**.
- Preservar progresso, retorno e revisão sem perder respostas.
- Versionar o armazenamento e migrar respostas antigas válidas, solicitando os novos campos necessários.

### Validações e privacidade

- Aceitar meta inteira não negativa, incluindo zero, e manter o campo opcional.
- Não aceitar valores negativos nem converter ausência de informação em zero.
- Exigir tipo de valor somente quando o valor médio estiver informado.
- Em conflito entre faixa e orçamento exato, pedir correção ou confirmação explícita do valor exato.
- Validar sintaxe de e-mail, formato de WhatsApp e site opcional.
- Inserir aviso de privacidade junto à identificação.
- Separar consentimento para comunicações promocionais da entrega solicitada; não condicionar o planejamento ao aceite promocional.
- Atualizar os textos que hoje afirmam que não há relatório ou envio de dados, conforme o modo de operação efetivamente habilitado.
- Retirar a promessa de cerca de quatro minutos até medir o novo preenchimento.

## 2. Organizar as regras de cálculo

Separar questionário, regras de negócio e apresentação em arquivos próprios. Centralizar pontuações, matrizes e textos para facilitar conferência e ajustes.

### Diagnóstico PWR5

- Implementar as pontuações de Inteligência, Imagem, Influência, Impacto e Inovação exatamente conforme o briefing.
- Preservar valores fracionários de Impacto, incluindo 62,5.
- Não tratar N/A como zero.
- Calcular o índice geral pela média dos cinco pilares, arredondada ao inteiro mais próximo para exibição e classificação.
- Quando houver N/A, mostrar avaliação parcial, pontuações conhecidas e dados a levantar, sem índice geral e sem fechar o polígono do radar.
- Apresentar os critérios como proprietários e orientativos, não como benchmarks.
- Não penalizar canais tradicionais; Influência considera diversidade e integração declaradas.

### Direcionamento e prioridades

- Implementar a matriz de desafio atual × prioridade estratégica para definir o título do direcionamento.
- Combinar recomendações do desafio, da prioridade e das lacunas PWR5, evitando repetição.
- Exibir até quatro prioridades distintas: duas do desafio, uma da prioridade e uma do pilar com maior necessidade de evolução.
- Resolver empates pela relação com o desafio e depois pela ordem dos pilares.
- Recomendar levantamento de dados quando houver pilar não avaliado e isso for relevante.
- Personalizar por segmento, modelo de execução e prazo informado.

### Orçamento

- Usar exclusivamente a matriz da prioridade declarada; não mudar percentuais em função do PWR5.
- Conferir que cada matriz soma 100%.
- Calcular anual = mensal × 12 e valor por frente = orçamento × percentual.
- Com valor exato, mostrar mensal e anual por frente.
- Com faixa, mostrar os limites sem inventar médias; até R$ 5 mil usa 0–5 mil como convenção proposta, e acima de R$ 60 mil mantém apenas limite inferior.
- Com orçamento indefinido, mostrar somente percentuais.
- Comparar atual e futuro apenas quando valores exatos ou faixas não sobrepostas sustentarem a conclusão; não afirmar aumento ou redução quando houver sobreposição ou igualdade.
- Explicar que se trata de investimento total de marketing, não de honorários ou cotação da FDT.

### Funil comercial

- Iniciar com Lead → MQL de 25%, MQL → SQL de 20% e SQL → venda de 20%, identificados como hipóteses ilustrativas.
- Permitir editar as três taxas e restaurar os padrões.
- Calcular de trás para frente, arredondando para cima em cada etapa.
- Conferir o exemplo: 5 clientes → 25 SQLs → 125 MQLs → 500 leads.
- Sem meta, não projetar volumes; meta zero gera volumes zero.
- Taxa zero com meta positiva representa cenário inviável, sem divisão por zero; não aceitar taxas negativas ou acima de 100% como cenários válidos.
- Calcular valor potencial somente com meta e valor médio informados, distinguindo venda pontual e valor anual de contrato de receita reconhecida.
- Explicar MQL e SQL e as limitações de ciclo comercial, sazonalidade e capacidade.

## 3. Construir o relatório online

A implementação atual não tem relatório. Usar os 14 blocos do briefing como estrutura de referência, preservando a linguagem visual da landing:

1. Cabeçalho personalizado com nome, segmento e data.
2. Resumo executivo com orçamento, meta e valor potencial.
3. Diagnóstico PWR5 com nível qualitativo e radar, ou avaliação parcial; sem nota numérica pública nesta versão.
4. Leitura dos cinco pilares, recomendações e lacunas.
5. Distribuição orçamentária com gráfico, valores e percentuais.
6. Funil projetado com leads, MQLs, SQLs e clientes.
7. Ajuste interativo de taxas e premissas.
8. Leitura estratégica baseada em desafio e prioridade.
9. Orientações específicas por segmento.
10. Prioridades práticas sem duplicações.
11. Plano de ação de 90 dias, com ação e entrega concreta em cada fase.
12. Visão resumida dos períodos restantes de 2027.
13. Síntese com três decisões iniciais; PDF reservado para uma fase posterior.
14. CTA para conversar com especialista pelo WhatsApp.

O plano de 90 dias deve organizar fundamentos nos dias 1–30, executar uma iniciativa nos dias 31–60 e medir e ajustar nos dias 61–90. Adaptar o conteúdo ao desafio, prioridade, segmento e execução. Não inventar datas de início, duplicar fases ou extrapolar o calendário de 2027.

Incluir o rodapé orientativo completo do briefing e manter a classificação comercial fora da apresentação ao participante.

## 4. Gerar PDF consistente com o relatório

- Disponibilizar download de PDF no navegador, com identidade FDT, gráficos, caracteres corretos e paginação legível.
- Selecionar uma biblioteca adequada para uso local e distribuir os recursos necessários com o projeto.
- Usar a mesma estrutura de dados no relatório online e no PDF para evitar divergências de valores e recomendações.
- Fazer o download refletir as taxas atualmente editadas pelo participante.
- Preservar uma versão inicial para a entrega automática por e-mail; não reenviar a cada edição das taxas.

## 5. Integrar RD Station e e-mail

O questionário, os cálculos, os gráficos e o PDF podem funcionar como página estática. A entrega automática de e-mail e a integração segura com RD Station precisam de um serviço de backend separado, com credenciais fora do navegador. GitHub Pages permanece responsável pelos arquivos estáticos.

### Submissão e processamento

- Criar um endpoint para receber e validar novamente a submissão.
- Registrar as 26 respostas, origem da campanha, data, pontuações PWR5 e classificação comercial no RD Station.
- Identificar submissões e novas tentativas para evitar registros e e-mails duplicados.
- Atualizar por e-mail do participante, preservando histórico quando possível e distinguindo nova submissão de simples reprocessamento.
- Registrar falhas e permitir novas tentativas.
- Não impedir a visualização ou o download do resultado se uma integração falhar.
- Enviar automaticamente uma cópia inicial por e-mail, como PDF anexo ou link privado, conforme o serviço escolhido.
- Não usar link público previsível para relatórios pessoais.
- Informar corretamente o estado de envio; não apresentar integração simulada como entrega concluída.

### Qualificação comercial

- Implementar o score comercial de até 100 pontos separado do PWR5.
- Usar segmento, orçamento previsto, intenção e prazo, seguindo a proposta do documento.
- Aplicar a faixa correspondente ao valor exato, quando informado; nos limites coincidentes, usar a faixa superior conforme proposta.
- Classificar como frio (0–39), morno (40–69) ou quente (70–100).
- Não inferir incapacidade financeira de orçamento desconhecido.
- Manter temperatura e score fora do relatório e do e-mail do participante.
- Registrar tag de campanha e temperatura; definir automações comerciais respeitando permissões de comunicação.

## 6. Configurações necessárias para as integrações

Antes de habilitar serviços reais e publicar, definir:

- Serviço de backend e endereço do endpoint.
- Credenciais, identificação da campanha e mapeamento de campos no RD Station.
- Serviço de e-mail, remetente e mecanismo de entrega do relatório.
- Número oficial de WhatsApp e mensagem do CTA.
- Texto e URL da política de privacidade e consentimento promocional.
- Confirmação das opções do modelo de negócio; atualmente B2B, B2C e B2B e B2C.

Não colocar credenciais no HTML, JavaScript público, documentação ou repositório.

Os pesos do score comercial, regra de seleção de prioridades, convenções de limites orçamentários, taxas iniciais e formato de entrega são propostas operacionais do briefing. Centralizá-los como configurações ajustáveis, sem tratá-los como decisões já aprovadas individualmente.

## 7. Validação e critérios de aceite

- Confirmar cinco etapas, 26 campos e pouca digitação; nenhuma etapa extra para PWR5.
- Testar ida e volta, recuperação do progresso, revisão e migração de respostas antigas.
- Testar PWR5 máximo, mínimo, Impacto de 62,5, arredondamento e avaliação parcial com N/A.
- Testar orçamento exato, por faixa, acima de R$ 60 mil, indefinido, valor zero, conflito e comparação entre faixas sobrepostas.
- Conferir matrizes somando 100% e o exemplo de R$ 12 mil mensais para Aquisição.
- Conferir funil de cinco clientes, edição e restauração de taxas, taxa zero, meta zero ou ausente e valor médio ausente.
- Testar deduplicação de prioridades e coerência entre desafio, segmento, execução e início tardio.
- Conferir os 14 blocos e consistência dos dados entre tela, PDF e cópia inicial enviada.
- Testar gráficos, caracteres, quebras de página e PDF atualizado após edição das taxas.
- Testar validação de submissão no backend, mapeamento RD Station, classificação, duplicidade, falhas e reprocessamento.
- Testar WhatsApp, privacidade, navegação por teclado e experiência em desktop e celular.
- Medir o tempo real antes de anunciar duração.

## Ordem proposta de implementação

1. Questionário, validações e migração do armazenamento local.
2. Regras de cálculo e testes dos exemplos do briefing.
3. Relatório online com os 14 blocos e gráficos.
4. Download de PDF e conferência visual.
5. Revisão local com a FDT.
6. Configuração do backend, RD Station, e-mail e WhatsApp.
7. Testes de integração e validação final.
8. Publicação somente mediante nova solicitação explícita.

A primeira entrega funciona localmente, sem depender das integrações: questionário, diagnóstico, orçamento, funil e recomendações diretamente na página. PDF e serviços externos serão tratados em uma próxima fase, mediante nova solicitação e definição das configurações necessárias.
