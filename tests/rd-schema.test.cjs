const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const {execFileSync} = require('node:child_process');
const M = require('../docs/planejamento/model.js');
test('PHP questionnaire contract matches all 26 live browser fields', () => {
  const source = fs.readFileSync(require.resolve('../docs/planejamento/app.js'),'utf8').split('const form =')[0];
  const context = {window:{FDTModel:M}};
  vm.createContext(context);
  vm.runInContext(source+'\nthis.exported=stages;',context);
  const current=JSON.parse(JSON.stringify(context.exported));
  const backend=JSON.parse(fs.readFileSync(require.resolve('../integrations/php/private/lib/questionnaire.json'),'utf8'));
  assert.deepEqual(current,backend);
  assert.equal(backend.flatMap(s=>s.fields).length,26);
});
test('PHP and JS use the same declared PWR5 levels for partial and fractional cases', () => {
  const fixture=JSON.parse(fs.readFileSync(require.resolve('./fixtures/rd-submission.json'),'utf8'));
  const php = `require 'integrations/php/private/lib/planner.php'; $a=json_decode(stream_get_contents(STDIN),true); echo json_encode(\\FDT\\Planner\\diagnostic(\\FDT\\Planner\\validate($a)));`;
  for(const image of M.questions[1].options) for(const tracking of ['Sim, temos dados','Parcialmente','Ainda não']){
    const a={...fixture.answers,image,tracking,integration:'Trabalham independentemente'};
    const result=JSON.parse(execFileSync('php',['-r',php],{input:JSON.stringify(a),encoding:'utf8'}));
    const expected=M.pwr5(a);
    assert.equal(result.level,expected.level);
    assert.deepEqual(Object.values(result.scores),expected.pillars.map(p=>p.score));
  }
});
