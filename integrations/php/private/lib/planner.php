<?php
namespace FDT\Planner;

/** Funcoes sem WordPress, reutilizadas pelos testes locais. Requer PHP 7.4+. */
function schema(): array {
    static $schema;
    if ($schema === null) {
        $schema = json_decode(file_get_contents(__DIR__ . '/questionnaire.json'), true, 512, JSON_THROW_ON_ERROR);
    }
    return $schema;
}

function text_length(string $value): int {
    return preg_match_all('/./us', $value, $unused);
}

function agency(array $answers): bool {
    return in_array($answers['execution'] ?? '', ['Contratar uma agência', 'Trocar de agência', 'Ampliar parceiro atual'], true);
}

function validate(array $input): array {
    $answers = [];
    foreach (schema() as $stage) {
        foreach ($stage['fields'] as $field) {
            $key = $field['key'];
            if ($key === 'when' && !agency($answers)) {
                continue;
            }
            $value = $input[$key] ?? '';
            if (!is_string($value) && !is_int($value) && !is_float($value)) {
                throw new \InvalidArgumentException('Resposta invalida: ' . $key);
            }
            $value = trim((string) $value);
            $required = empty($field['optional']) || ($key === 'valueType' && ($answers['value'] ?? '') !== '');
            if ($value === '') {
                if ($required) {
                    throw new \InvalidArgumentException('Resposta obrigatoria: ' . $key);
                }
                $answers[$key] = '';
                continue;
            }
            if (preg_match('/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/', $value)) {
                throw new \InvalidArgumentException('Caracteres invalidos: ' . $key);
            }
            if (isset($field['options']) && !in_array($value, $field['options'], true)) {
                throw new \InvalidArgumentException('Opcao invalida: ' . $key);
            }
            if (($field['type'] ?? '') === 'number') {
                if (!is_numeric($value) || !is_finite((float) $value) || (float) $value < $field['min'] || (float) $value > $field['max'] || (empty($field['step']) && floor((float) $value) !== (float) $value)) {
                    throw new \InvalidArgumentException('Numero invalido: ' . $key);
                }
            }
            if (text_length($value) > ($field['maxLength'] ?? 2048) || text_length($value) < ($field['minLength'] ?? 1)) {
                throw new \InvalidArgumentException('Tamanho invalido: ' . $key);
            }
            if ($key === 'leadEmail' && !filter_var($value, FILTER_VALIDATE_EMAIL)) {
                throw new \InvalidArgumentException('E-mail invalido.');
            }
            if ($key === 'leadPhone' && !preg_match('/^\d{10,11}$/', preg_replace('/\D/', '', $value))) {
                throw new \InvalidArgumentException('WhatsApp invalido.');
            }
            if ($key === 'website') {
                $url = preg_match('#^https?://#i', $value) ? $value : 'https://' . $value;
                $parts = parse_url($url);
                if (!filter_var($url, FILTER_VALIDATE_URL) || !in_array(strtolower($parts['scheme'] ?? ''), ['http', 'https'], true) || isset($parts['user']) || isset($parts['pass']) || !preg_match('/^(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i', $parts['host'] ?? '')) {
                    throw new \InvalidArgumentException('Site invalido.');
                }
            }
            $answers[$key] = $value;
        }
    }
    $ranges = ['Até R$ 5 mil' => [0, 5000], 'R$ 5–15 mil' => [5000, 15000], 'R$ 15–30 mil' => [15000, 30000], 'R$ 30–60 mil' => [30000, 60000], 'Acima de R$ 60 mil' => [60000, INF]];
    foreach (['currentBudget', 'nextBudget'] as $key) {
        $exact = $answers[$key . 'Exact'];
        if ($exact !== '' && isset($ranges[$answers[$key]])) {
            [$min, $max] = $ranges[$answers[$key]];
            if ((float) $exact < $min || (float) $exact > $max) {
                throw new \InvalidArgumentException('Valor exato fora da faixa: ' . $key);
            }
        }
    }
    return $answers;
}

function level(?float $score): string {
    if ($score === null) return 'A avaliar';
    if ($score <= 20) return 'Fundação estratégica';
    if ($score <= 40) return 'Transformação necessária';
    if ($score <= 60) return 'Estruturação para crescimento';
    if ($score <= 80) return 'Crescimento estruturado';
    return 'Evolução e escala';
}

function diagnostic(array $answers): array {
    $fields = [];
    foreach (schema() as $stage) foreach ($stage['fields'] as $field) $fields[$field['key']] = $field;
    $index = function ($key) use ($answers, $fields) { return array_search($answers[$key], $fields[$key]['options'], true); };
    $impact = [[100, 75, 50], [80, 55, 30], [62.5, 37.5, 12.5], [50, 25, 0]];
    $scores = [
        'Inteligência' => [100, 65, 30, 0][$index('planning')],
        'Imagem' => [100, 60, 25, null][$index('image')],
        'Influência' => [60, 60, 60, 60, 100, null][$index('attraction')],
        'Impacto' => $impact[$index('integration')][$index('tracking')],
        'Inovação' => [25, 50, 75, 100, 0, null][$index('technology')],
    ];
    $partial = in_array(null, $scores, true);
    return ['scores' => $scores, 'level' => $partial ? 'Avaliação parcial' : level(round(array_sum($scores) / 5))];
}

function summary(array $answers, string $id, string $date): string {
    $lines = ['PLANEJAMENTO FDT 2027', 'Submissão: ' . $id, 'Recebido em: ' . $date, 'Versão das regras: 2'];
    foreach (schema() as $stage) {
        $lines[] = '';
        $lines[] = mb_free_upper($stage['title']);
        foreach ($stage['fields'] as $field) {
            $key = $field['key'];
            if (in_array($key, ['leadName', 'leadCompany', 'leadRole', 'leadEmail', 'leadPhone', 'website'], true)) continue;
            $value = $key === 'when' && !agency($answers) ? 'Não se aplica' : (($answers[$key] ?? '') === '' ? 'Não informado' : $answers[$key]);
            $lines[] = rtrim($field['label'], ' :*') . ': ' . $value;
        }
    }
    $diagnostic = diagnostic($answers);
    $lines[] = '';
    $lines[] = 'LEITURA PWR5';
    $lines[] = 'Nível geral: ' . $diagnostic['level'];
    foreach ($diagnostic['scores'] as $name => $score) $lines[] = $name . ': ' . level($score);
    $lines[] = 'Critérios orientativos e estrutura autodeclarada; não é uma nota de perfeição.';
    return implode("\n", $lines);
}

function mb_free_upper(string $value): string {
    return strtr(strtoupper($value), ['á'=>'Á','à'=>'À','â'=>'Â','ã'=>'Ã','é'=>'É','ê'=>'Ê','í'=>'Í','ó'=>'Ó','ô'=>'Ô','õ'=>'Õ','ú'=>'Ú','ü'=>'Ü','ç'=>'Ç']);
}

function field_definitions(): array {
    $mapping = ['segment'=>'segmento','size'=>'colaboradores','leadBusinessModel'=>'modelo_negocio','nextBudget'=>'orcamento_2027','challenge'=>'desafio','priority'=>'prioridade_2027','execution'=>'execucao','when'=>'prazo_inicio'];
    $out = [];
    foreach (schema() as $stage) foreach ($stage['fields'] as $field) {
        if (!isset($mapping[$field['key']])) continue;
        $out[] = ['api_identifier'=>'cf_fdt_' . $mapping[$field['key']], 'data_type'=>'STRING', 'presentation_type'=>'COMBO_BOX', 'name'=>['pt-BR'=>'FDT — ' . $mapping[$field['key']]], 'label'=>['pt-BR'=>$field['label']], 'validation_rules'=>['valid_options'=>array_map(function ($value) { return ['value'=>$value, 'label'=>['pt-BR'=>$value]]; }, $field['options'])]];
    }
    foreach (['planejamento_resumo'=>'TEXT_AREA','planejamento_id'=>'TEXT_INPUT','planejamento_data'=>'TEXT_INPUT','planejamento_versao'=>'TEXT_INPUT'] as $name=>$type) {
        $out[] = ['api_identifier'=>'cf_fdt_' . $name, 'data_type'=>'STRING', 'presentation_type'=>$type, 'name'=>['pt-BR'=>'FDT — ' . $name], 'label'=>['pt-BR'=>'FDT — ' . $name]];
    }
    foreach ($out as &$definition) {
        $definition['name']['default'] = $definition['name']['pt-BR'];
        $definition['label']['default'] = $definition['label']['pt-BR'];
    }
    unset($definition);
    return $out;
}

function conversion(array $answers, string $id, string $date, string $campaign, int $maxChars): array {
    $text = summary($answers, $id, $date);
    if ($maxChars < 1 || text_length($text) > $maxChars) {
        throw new \LengthException('Resumo excede o tamanho validado. Nenhum texto foi truncado.');
    }
    $payload = ['conversion_identifier'=>$campaign, 'email'=>$answers['leadEmail'], 'name'=>$answers['leadName'], 'company_name'=>$answers['leadCompany'], 'job_title'=>$answers['leadRole'], 'mobile_phone'=>'+55' . preg_replace('/\D/', '', $answers['leadPhone']), 'cf_fdt_planejamento_resumo'=>$text, 'cf_fdt_planejamento_id'=>$id, 'cf_fdt_planejamento_data'=>$date, 'cf_fdt_planejamento_versao'=>'2'];
    if ($answers['website'] !== '') $payload['company_site'] = preg_match('#^https?://#i', $answers['website']) ? $answers['website'] : 'https://' . $answers['website'];
    foreach (['segment'=>'segmento','size'=>'colaboradores','leadBusinessModel'=>'modelo_negocio','nextBudget'=>'orcamento_2027','challenge'=>'desafio','priority'=>'prioridade_2027','execution'=>'execucao','when'=>'prazo_inicio'] as $key=>$name) {
        // Limpa prazo anterior se a nova resposta nao o utiliza.
        $payload['cf_fdt_' . $name] = $answers[$key] ?? '';
    }
    return ['event_type'=>'CONVERSION', 'event_family'=>'CDP', 'payload'=>$payload];
}
