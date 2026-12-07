(function (root) {
  'use strict';

  const questions = [
    { key: 'planning', label: 'Seu planejamento de marketing está conectado às metas comerciais?', options: ['Sim, documentado e acompanhado', 'Temos planejamento, mas não acompanhamos regularmente', 'Realizamos ações pontuais', 'Ainda não temos planejamento'] },
    { key: 'image', label: 'A imagem da sua indústria representa sua capacidade técnica e operacional?', options: ['Sim, estamos bem posicionados', 'Parcialmente, precisamos evoluir', 'Não, comunicação desatualizada', 'Nunca avaliamos essa questão'] },
    { key: 'attraction', label: 'Como sua indústria atrai novos clientes?', options: ['Indicações e relacionamentos', 'Representantes e prospecção comercial', 'Feiras e eventos industriais', 'Marketing digital', 'Diferentes canais de forma integrada', 'Não sabemos identificar'] },
    { key: 'integration', label: 'Como funciona a integração entre marketing e vendas?', options: ['Integrada, metas compartilhadas', 'Integração parcial', 'Trabalham independentemente', 'Sem estrutura de marketing'] },
    { key: 'technology', label: 'Quais tecnologias sua indústria utiliza em marketing e vendas?', options: ['Planilhas e controles manuais', 'CRM comercial', 'CRM e automação', 'CRM, automação e inteligência de dados integrados', 'Nenhuma', 'Não sei informar'] }
  ];
  const priorities = ['Aquisição', 'Conversão', 'Posicionamento', 'Expansão', 'Estruturação'];
  const fronts = ['Inteligência e planejamento', 'Branding e comunicação', 'Site e estrutura digital', 'Growth e demanda', 'CRM, automação e tecnologia', 'Eventos e relacionamento'];
  const allocation = {
    'Aquisição': [10, 15, 15, 35, 15, 10], 'Conversão': [10, 10, 25, 20, 30, 5],
    'Posicionamento': [15, 40, 20, 10, 5, 10], 'Expansão': [15, 15, 15, 30, 10, 15], 'Estruturação': [20, 25, 25, 15, 10, 5]
  };
  const challengeNames = ['Gerar demanda', 'Melhorar qualidade dos leads', 'Aumentar conversão', 'Fortalecer marca', 'Estruturar estratégia'];
  const directions = [
    ['Aquisição estruturada', 'Aproveitamento da demanda', 'Autoridade e demanda', 'Novos mercados', 'Fundação de aquisição'],
    ['Aquisição qualificada', 'Qualificação comercial', 'Aderência de público', 'Segmentação de mercados', 'Processo de qualificação'],
    ['Aquisição eficiente', 'Eficiência comercial', 'Valor percebido', 'Validação comercial', 'Integração marketing e vendas'],
    ['Marca geradora de demanda', 'Reputação e confiança', 'Transformação de marca', 'Posicionamento em novos mercados', 'Padronização da comunicação'],
    ['Planejamento de aquisição', 'Organização do funil', 'Estratégia de marca', 'Planejamento de expansão', 'Fundação estratégica']
  ];
  const challengeActions = [
    ['Definir públicos e ofertas prioritários.', 'Avaliar canais e estabelecer metas de oportunidades.'],
    ['Definir o perfil ideal de cliente e revisar a segmentação.', 'Padronizar critérios de qualificação com o comercial.'],
    ['Mapear o funil e avaliar motivos de perda.', 'Revisar atendimento, tempo de resposta e acompanhamento comercial.'],
    ['Avaliar posicionamento e organizar evidências técnicas.', 'Fortalecer a consistência da comunicação nos pontos de contato.'],
    ['Definir objetivos, públicos e orçamento.', 'Organizar responsáveis e estabelecer indicadores compartilhados.']
  ];
  const priorityActions = ['Testar uma iniciativa mensurável de aquisição.', 'Otimizar processos de conversão.', 'Fortalecer a percepção de valor da marca.', 'Validar um novo mercado antes de ampliar investimentos.', 'Organizar a infraestrutura de marketing e vendas.'];
  const sectors = {
    'Indústria': { noun: 'sua indústria', focus: 'aplicações, engenharia, compradores e capacidade produtiva', action: 'Organize aplicações, diferenciais técnicos e provas de capacidade para apoiar engenharia e compras.' },
    'Tecnologia / SaaS': { noun: 'sua empresa de tecnologia', focus: 'soluções, demonstrações e recorrência', action: 'Conecte casos de uso e demonstrações ao valor da solução; acompanhe oportunidades e recorrência separadamente.' },
    'Serviços B2B': { noun: 'sua empresa', focus: 'autoridade e contratos de serviços', action: 'Transforme experiência e contratos em cases que expliquem escopo, abordagem e evidências de valor.' },
    'Distribuição / Atacado': { noun: 'sua distribuidora', focus: 'portfólio, fornecedores e carteira', action: 'Priorize linhas, regiões e perfis de compradores, conectando portfólio e disponibilidade ao relacionamento comercial.' },
    'Outro B2B': { noun: 'sua empresa', focus: 'soluções, relacionamento e oportunidades', action: 'Mapeie decisores e critérios de compra; conecte suas soluções a problemas concretos do mercado.' }
  };
  const executions = {
    'Contratar uma agência': 'Defina critérios de experiência no segmento, estratégia, integração e mensuração antes de contratar.',
    'Trocar de agência': 'Mapeie lacunas, metas e a transição de acessos, dados e entregas antes da troca.',
    'Ampliar parceiro atual': 'Revise entregas, indicadores e necessidades com o parceiro antes de ampliar o escopo.',
    'Equipe interna': 'Avalie competências, capacidade de execução e necessidades de apoio especializado da equipe.',
    'Ainda estamos avaliando': 'Compare custos, competências e objetivos para escolher o modelo de execução.'
  };
  const starts = {
    'Imediatamente': 'Organize a execução a partir de agora, definindo responsáveis e recursos.',
    'Nos próximos 3 meses': 'Use o período de preparação para alinhar metas, responsáveis e recursos.',
    'Primeiro semestre de 2027': 'Planeje a implementação no primeiro semestre e confirme a data de início com os responsáveis.',
    'Sem previsão': 'Defina um cronograma viável antes de assumir compromissos de execução.'
  };
  const support = [
    'A Fora da Terra pode apoiar inteligência de mercado, segmentação e ciclos de revisão estratégica.',
    'A Fora da Terra pode traduzir diferenciais em posicionamento, cases e comunicação consistente.',
    'A Fora da Terra pode conectar canais, campanhas e relacionamento à jornada dos compradores.',
    'A Fora da Terra pode ajudar a integrar processos, metas e indicadores de marketing e vendas.',
    'A Fora da Terra pode apoiar integração de CRM, automação e uso de dados na operação.'
  ];
  const notices = [
    ['Base de planejamento organizada. Próximo avanço: aprofundar inteligência de mercado e revisar segmentos e metas periodicamente.', 'Há direção definida, mas falta rotina de acompanhamento. Revise indicadores mensalmente e prioridades a cada trimestre.', 'As ações são pontuais. Conecte objetivos, públicos, orçamento e indicadores em um plano comum.', 'Comece pelos fundamentos: metas comerciais, mercados prioritários e recursos disponíveis.'],
    ['A percepção declarada é positiva. Próximo avanço: ampliar cases, evidências de valor e autoridade técnica.', 'Revise site, materiais e consistência da comunicação para refletir melhor a capacidade da operação.', 'Reavalie posicionamento, identidade e experiência antes de ampliar a divulgação.', 'Avalie materiais, concorrentes e a percepção dos clientes antes de concluir como a marca está posicionada.'],
    ['Preserve indicações e relacionamentos; avalie canais complementares e registre a origem das oportunidades.', 'Apoie representantes e prospecção com materiais técnicos, campanhas e social selling.', 'Defina metas e ações antes, durante e depois dos eventos, com acompanhamento das oportunidades.', 'Avalie canais, ofertas, qualidade dos contatos e integração comercial; presença digital não comprova eficiência.', 'Há diversidade integrada declarada. Próximo avanço: medir a contribuição de cada canal e otimizar recursos.', 'Registre a origem dos contatos e oportunidades para entender a contribuição dos canais.'],
    [],
    ['Avalie um CRM compatível com a operação e organize os processos antes da adoção.', 'Integre o CRM comercial a formulários, site e campanhas, com critérios consistentes de registro.', 'Aprimore segmentação, fluxos e critérios de qualificação entre CRM e automação.', 'Há uma base tecnológica integrada declarada. Próximo avanço: melhorar qualidade dos dados, automações e processos específicos.', 'Organize os processos e adote tecnologia adequada à capacidade da equipe.', 'Faça um inventário das ferramentas e integrações antes de decidir novos investimentos.']
  ];
  const ranges = { 'Até R$ 5 mil': [0, 5000], 'R$ 5–15 mil': [5000, 15000], 'R$ 15–30 mil': [15000, 30000], 'R$ 30–60 mil': [30000, 60000], 'Acima de R$ 60 mil': [60000, null] };
  const DEFAULT_RATES = [25, 20, 20];
  const number = value => value === undefined || value === null || String(value).trim() === '' ? null : Number.isFinite(Number(value)) ? Number(value) : null;
  const level = score => score === null ? 'A avaliar' : score <= 20 ? 'Fundação estratégica' : score <= 40 ? 'Transformação necessária' : score <= 60 ? 'Estruturação para crescimento' : score <= 80 ? 'Crescimento estruturado' : 'Evolução e escala';

  function pwr5(a) {
    const indices = questions.map(q => q.options.indexOf(a[q.key]));
    const tracking = ['Sim, temos dados', 'Parcialmente', 'Ainda não'].indexOf(a.tracking);
    const impact = [[100, 75, 50], [80, 55, 30], [62.5, 37.5, 12.5], [50, 25, 0]];
    const scores = [
      [100, 65, 30, 0][indices[0]] ?? null,
      [100, 60, 25, null][indices[1]] ?? null,
      [60, 60, 60, 60, 100, null][indices[2]] ?? null,
      impact[indices[3]]?.[tracking] ?? null,
      [25, 50, 75, 100, 0, null][indices[4]] ?? null
    ];
    const impactText = scores[3] === null ? 'Levante dados de integração e conversão para avaliar o pilar.' : indices[3] === 0 && tracking === 0 ? 'Metas e mensuração estão conectadas. Próximo avanço: melhorar qualidade, conversão e eficiência com dados reais.' : indices[3] === 0 ? 'A integração já existe. Estabeleça indicadores consistentes para orientar as decisões.' : tracking === 0 ? 'Use os dados disponíveis para criar metas e responsabilidades compartilhadas com o comercial.' : indices[3] === 1 ? 'Padronize processos, critérios de qualificação e rotina de acompanhamento entre as equipes.' : indices[3] === 2 ? 'Alinhe responsabilidades, metas e passagem de oportunidades entre departamentos.' : 'Organize qualificação, CRM e acompanhamento das oportunidades antes de ampliar esforços.';
    const pillars = ['Inteligência', 'Imagem', 'Influência', 'Impacto', 'Inovação'].map((name, i) => ({ name, score: scores[i], level: level(scores[i]), recommendation: i === 3 ? impactText : notices[i][indices[i]] || 'Levante informações sobre este pilar para definir o próximo avanço.', support: support[i] }));
    const partial = scores.some(s => s === null);
    const index = partial ? null : Math.round(scores.reduce((sum, s) => sum + s, 0) / scores.length);
    return { pillars, partial, index, level: partial ? 'Avaliação parcial' : level(index) };
  }

  function budget(a, key) {
    const exact = number(a[`${key}Exact`]);
    if (exact !== null && exact >= 0) return { min: exact, max: exact, exact: true };
    const range = ranges[a[key]];
    return range ? { min: range[0], max: range[1], exact: false } : null;
  }

  function budgetComparison(current, future) {
    if (!current || !future) return 'Defina valores comparáveis para avaliar a evolução do investimento.';
    if (current.exact && future.exact && current.min === future.min) return 'O investimento informado permanece igual. Revise prioridades e eficiência dentro da verba disponível.';
    if (current.max !== null && future.min > current.max) return 'Há aumento de investimento indicado. Expanda gradualmente e acompanhe os resultados antes de escalar.';
    if (future.max !== null && future.max < current.min) return 'Há redução de investimento indicada. Concentre esforços nas iniciativas e públicos prioritários.';
    return 'As faixas se sobrepõem ou não permitem uma comparação conclusiva. Não é possível afirmar aumento ou redução.';
  }

  function funnel(target, rates) {
    const clients = number(target);
    if (clients === null) return { status: 'missing', message: 'Informe uma meta de novos clientes para dimensionar o funil. Sem meta, não projetamos volumes.' };
    if (!Number.isInteger(clients) || clients < 0) return { status: 'invalid', message: 'A meta deve ser um número inteiro não negativo.' };
    if (!Array.isArray(rates) || rates.length !== 3 || rates.some(r => number(r) === null || Number(r) < 0 || Number(r) > 100)) return { status: 'invalid', message: 'Informe três taxas de 0 a 100%. Taxas positivas são necessárias para uma meta maior que zero.' };
    if (clients > 0 && rates.some(r => Number(r) === 0)) return { status: 'impossible', message: 'Com taxa zero, uma meta positiva é inviável neste cenário. Ajuste a taxa para projetar o funil.' };
    const safeCeil = value => Math.ceil(value - Number.EPSILON * Math.max(1, Math.abs(value)));
    const sql = clients === 0 ? 0 : safeCeil(clients / (Number(rates[2]) / 100));
    const mql = clients === 0 ? 0 : safeCeil(sql / (Number(rates[1]) / 100));
    const leads = clients === 0 ? 0 : safeCeil(mql / (Number(rates[0]) / 100));
    if (![sql, mql, leads].every(Number.isSafeInteger)) return { status: 'invalid', message: 'As taxas produzem volumes além do limite de precisão. Revise as premissas.' };
    return { status: 'ok', clients, sql, mql, leads };
  }

  function report(a) {
    const diagnostic = pwr5(a);
    const challengeIndex = Math.max(0, challengeNames.indexOf(a.challenge));
    const priorityIndex = Math.max(0, priorities.indexOf(a.priority));
    const affinity = [[2, 3, 0, 1, 4], [0, 3, 2, 1, 4], [3, 4, 0, 2, 1], [1, 2, 0, 3, 4], [0, 3, 4, 1, 2]][challengeIndex];
    const weakest = [...diagnostic.pillars].sort((x, y) => (x.score ?? -1) - (y.score ?? -1) || affinity.indexOf(diagnostic.pillars.indexOf(x)) - affinity.indexOf(diagnostic.pillars.indexOf(y)))[0];
    const actions = [...new Set([...challengeActions[challengeIndex], priorityActions[priorityIndex], weakest.recommendation])].slice(0, 4);
    const future = budget(a, 'nextBudget');
    const distribution = fronts.map((name, i) => { const percent = allocation[priorities[priorityIndex]][i]; return { name, percent, min: future ? future.min * percent / 100 : null, max: future?.max === null || !future ? null : future.max * percent / 100 }; });
    const clients = number(a.clients), value = number(a.value);
    return { diagnostic, sector: sectors[a.segment] || sectors['Outro B2B'], direction: directions[challengeIndex][priorityIndex], actions, current: budget(a, 'currentBudget'), future, distribution, potential: clients !== null && value !== null ? clients * value : null, execution: executions[a.execution] || executions['Ainda estamos avaliando'], start: starts[a.when] || 'Prazo não informado. Combine uma data de início com os responsáveis para transformar as fases em um cronograma.' };
  }

  const api = { questions, priorities, fronts, allocation, challengeNames, sectors, ranges, DEFAULT_RATES, number, level, pwr5, budget, budgetComparison, funnel, report };
  root.FDTModel = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window === 'undefined' ? globalThis : window);
