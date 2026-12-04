<?php
require_once __DIR__ . '/../integrations/php/private/lib/planner.php';

function check($condition, $message) {
    if (!$condition) throw new RuntimeException($message);
}
function rejects(callable $fn, $class) {
    try { $fn(); } catch (Throwable $e) { check($e instanceof $class, 'Tipo inesperado: ' . get_class($e)); return; }
    throw new RuntimeException('Deveria rejeitar a entrada.');
}
$fixture = json_decode(file_get_contents(__DIR__ . '/fixtures/rd-submission.json'), true);
$answers = \FDT\Planner\validate($fixture['answers']);
$summary = \FDT\Planner\summary($answers, $fixture['submission_id'], '2026-12-02T12:00:00+00:00');
check(strpos($summary, 'Indústria') !== false, 'Acentos ausentes.');
check(strpos($summary, 'SUA INDÚSTRIA') !== false, 'Caixa alta Unicode invalida.');
check(strpos($summary, 'Não informado') !== false, 'Campos vazios nao explicitados.');
check(strpos($summary, $answers['leadEmail']) === false, 'E-mail duplicado no resumo.');
check(\FDT\Planner\text_length('ação 🚀') === 6, 'Contagem Unicode incorreta.');
$payload = \FDT\Planner\conversion($answers, $fixture['submission_id'], '2026-12-02', 'teste-fdt', 8000);
check($payload['payload']['mobile_phone'] === '+5511999999999', 'Normalizacao do WhatsApp.');
check($payload['payload']['cf_fdt_planejamento_resumo'] === \FDT\Planner\summary($answers, $fixture['submission_id'], '2026-12-02'), 'Texto divergente.');
rejects(function () use ($answers, $fixture) { \FDT\Planner\conversion($answers, $fixture['submission_id'], 'data', 'teste', 100); }, LengthException::class);
foreach (['leadEmail'=>'invalido', 'leadPhone'=>'123', 'clients'=>'-1', 'segment'=>'inventado', 'website'=>'javascript:alert(1)', 'currentBudgetExact'=>'9000'] as $key=>$invalid) {
    rejects(function () use ($fixture, $key, $invalid) { $input=$fixture['answers']; $input[$key]=$invalid; \FDT\Planner\validate($input); }, InvalidArgumentException::class);
}
$input=$fixture['answers']; $input['clients']='0'; $input['execution']='Equipe interna'; $input['when']='qualquer';
$zero=\FDT\Planner\validate($input);
check($zero['clients']==='0' && !isset($zero['when']), 'Zero ou condicional tratados incorretamente.');
check(strpos(\FDT\Planner\summary($zero, 'id', 'data'), 'Não se aplica')!==false, 'Condicional nao identificada.');
$defs=\FDT\Planner\field_definitions();
check(count($defs)===1, 'Esperado um campo.');
$customFields = array_filter(array_keys($payload['payload']), function ($key) {
    return strpos($key, 'cf_') === 0;
});
check(array_values($customFields) === ['cf_fdt_planejamento_resumo'], 'Esperado apenas o campo de resumo no envio.');
check($defs[0]['api_identifier'] === 'cf_fdt_planejamento_resumo' && $defs[0]['presentation_type'] === 'TEXT_AREA', 'Definicao do resumo invalida.');
$input=$answers; $input['integration']='Trabalham independentemente';
check(\FDT\Planner\diagnostic($input)['scores']['Impacto']===62.5, 'Impacto fracionario incorreto.');
$input['image']='Nunca avaliamos essa questão';
check(\FDT\Planner\diagnostic($input)['level']==='Avaliação parcial', 'N/A virou zero.');
echo "PASS: schema, Unicode, resumo, campo unico, validacoes, condicionais, limite sem truncamento e PWR5.\n";
