<?php
/** Exporta a mesma estrutura usada pelo plugin; nao faz requisicoes. */
require_once __DIR__ . '/../integrations/php/private/lib/planner.php';
try {
    $command = $argv[1] ?? 'summary';
    if ($command === 'fields') {
        $result = \FDT\Planner\field_definitions();
    } else {
        $path = $argv[2] ?? __DIR__ . '/../tests/fixtures/rd-submission.json';
        $input = json_decode(file_get_contents($path), true, 512, JSON_THROW_ON_ERROR);
        $answers = \FDT\Planner\validate($input['answers']);
        $result = ['summary'=>\FDT\Planner\summary($answers, $input['submission_id'], '2026-12-02T12:00:00+00:00')];
        $result['characters'] = \FDT\Planner\text_length($result['summary']);
        $result['utf8_bytes'] = strlen($result['summary']);
    }
    echo json_encode($result, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR) . "\n";
} catch (Throwable $e) {
    fwrite(STDERR, 'Falha ao preparar payload: ' . $e->getMessage() . "\n");
    exit(1);
}
