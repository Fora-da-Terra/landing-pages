const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../docs/planejamento/model.js');

const answers = () => ({
  segment: 'Indústria', planning: M.questions[0].options[0], image: M.questions[1].options[0],
  attraction: M.questions[2].options[4], integration: M.questions[3].options[0], technology: M.questions[4].options[3],
  tracking: 'Sim, temos dados', challenge: M.challengeNames[0], priority: M.priorities[0],
  nextBudget: 'R$ 5–15 mil', nextBudgetExact: '12000', currentBudget: 'Até R$ 5 mil', clients: '5', value: '50000',
  execution: 'Equipe interna'
});

test('PWR5 preserves full declared structure and identifies continuous improvement without altering scores', () => {
  const result = M.pwr5(answers());
  assert.equal(result.index, 100);
  assert.equal(result.level, 'Evolução e escala');
  assert.ok(result.pillars.every(p => p.recommendation.includes('Próximo avanço')));
  assert.ok(result.pillars.every(p => p.support.includes('Fora da Terra')));
});

test('PWR5 preserves fractional impact, does not penalize traditional channels, and handles unknowns', () => {
  const a = answers(); a.integration = M.questions[3].options[2];
  assert.equal(M.pwr5(a).pillars[3].score, 62.5);
  for (let i = 0; i < 4; i++) { a.attraction = M.questions[2].options[i]; assert.equal(M.pwr5(a).pillars[2].score, 60); }
  a.image = M.questions[1].options[3];
  const result = M.pwr5(a);
  assert.equal(result.partial, true); assert.equal(result.index, null);
  assert.equal(result.pillars[1].score, null); assert.equal(result.pillars[3].score, 62.5);
});

test('all twelve impact combinations match approved weights', () => {
  const expected = [[100,75,50],[80,55,30],[62.5,37.5,12.5],[50,25,0]];
  M.questions[3].options.forEach((integration, i) => ['Sim, temos dados','Parcialmente','Ainda não'].forEach((tracking, j) => {
    assert.equal(M.pwr5({...answers(),integration,tracking}).pillars[3].score,expected[i][j]);
  }));
});

test('budget matrices sum to total investment; exact example matches all six fronts', () => {
  Object.values(M.allocation).forEach(matrix => assert.equal(matrix.reduce((x,y)=>x+y,0),100));
  const result = M.report(answers());
  assert.deepEqual(result.distribution.map(f=>f.min),[1200,1800,1800,4200,1800,1200]);
  assert.equal(result.future.min * 12,144000);
});

test('budgets distinguish exact zero, unknown, bounded and unbounded ranges', () => {
  assert.deepEqual(M.budget({nextBudget:'Indefinido'},'nextBudget'),null);
  assert.deepEqual(M.budget({nextBudget:'Até R$ 5 mil'},'nextBudget'),{min:0,max:5000,exact:false});
  assert.deepEqual(M.budget({nextBudget:'Acima de R$ 60 mil'},'nextBudget'),{min:60000,max:null,exact:false});
  assert.deepEqual(M.budget({nextBudget:'Indefinido',nextBudgetExact:'0'},'nextBudget'),{min:0,max:0,exact:true});
  assert.equal(M.report({...answers(),nextBudget:'Indefinido',nextBudgetExact:''}).distribution[0].min,null);
  assert.match(M.budgetComparison({min:5000,max:15000},{min:15000,max:30000}),/sobrepõem/);
  assert.match(M.budgetComparison({min:0,max:5000},{min:60000,max:null}),/aumento/);
  assert.match(M.budgetComparison({min:60000,max:null},{min:0,max:5000}),/redução/);
});

test('funnel matches example and distinguishes empty, zero, impossible and invalid inputs', () => {
  assert.deepEqual(M.funnel('5',[25,20,20]),{status:'ok',clients:5,sql:25,mql:125,leads:500});
  assert.equal(M.funnel('',[25,20,20]).status,'missing');
  assert.deepEqual(M.funnel('0',[0,0,0]),{status:'ok',clients:0,sql:0,mql:0,leads:0});
  assert.equal(M.funnel('5',[25,0,20]).status,'impossible');
  assert.equal(M.funnel('5',['',20,20]).status,'invalid');
  assert.equal(M.funnel('5',[-1,20,20]).status,'invalid');
  assert.equal(M.funnel('5',[25,20,101]).status,'invalid');
  assert.equal(M.funnel('-1',[25,20,20]).status,'invalid');
  assert.equal(M.funnel('2.5',[25,20,20]).status,'invalid');
});

test('funnel rounds up at each stage rather than only at the end', () => {
  assert.deepEqual(M.funnel(5,[33,33,33]),{status:'ok',clients:5,sql:16,mql:49,leads:149});
  assert.equal(M.funnel(7,[100,100,100]).leads,7);
});

test('all twenty-five challenge/priority combinations produce distinct actions and a specific direction', () => {
  const directions = new Set();
  for(const challenge of M.challengeNames) for(const priority of M.priorities){
    const result=M.report({...answers(),challenge,priority});
    directions.add(result.direction);assert.equal(result.actions.length,4);assert.equal(new Set(result.actions).size,4);
    assert.deepEqual(result.distribution.map(f=>f.percent),M.allocation[priority]);
  }
  assert.equal(directions.size,25);
});

test('missing values do not become zero and unknown pillars prioritize data collection', () => {
  assert.equal(M.report({...answers(),clients:''}).potential,null);
  assert.equal(M.report({...answers(),value:''}).potential,null);
  assert.equal(M.report({...answers(),clients:'0'}).potential,0);
  const result=M.report({...answers(),image:M.questions[1].options[3]});
  assert.match(result.actions[3],/Avalie materiais/);
  assert.match(M.report({...answers(),segment:'Tecnologia / SaaS'}).sector.noun,/tecnologia/);
  assert.match(M.report(answers()).start,/Prazo não informado/);
});
