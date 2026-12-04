<?php
/** Endpoint PHP independente. Nao carregar WordPress. PHP 7.4+. */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');

// Na hospedagem, ajustar somente este caminho (ou FDT_RD_PRIVATE_DIR no servidor).
$privateDirectory = dirname(__DIR__, 3) . '/fdt-planner';
try {
    $private = realpath($privateDirectory);
    $documentRoot = realpath($_SERVER['DOCUMENT_ROOT'] ?? __DIR__);
    $within = function ($child, $parent) {
        $child = rtrim(str_replace('\\', '/', $child), '/');
        $parent = rtrim(str_replace('\\', '/', $parent), '/');
        return $child === $parent || strpos($child, $parent . '/') === 0;
    };
    if (!$private || !$documentRoot || $within($private, $documentRoot)) throw new RuntimeException('Diretorio privado precisa ficar fora da raiz publica.');
    require_once $private . '/lib/runtime.php';
    $configPath = $private . '/config.php';
    if (!is_file($configPath)) throw new RuntimeException('Configuracao privada indisponivel.');
    $config = require $configPath;
    if (!is_array($config)) throw new RuntimeException('Configuracao privada invalida.');
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    $allowed = rtrim($config['FDT_RD_ALLOWED_ORIGIN'] ?? '', '/');
    if ($origin !== '' && $origin === $allowed && preg_match('#^https://[^/]+$#', $allowed)) {
        header('Access-Control-Allow-Origin: ' . $allowed);
        header('Vary: Origin');
        header('Access-Control-Allow-Methods: POST, OPTIONS');
        header('Access-Control-Allow-Headers: Content-Type');
    }
    $raw = file_get_contents('php://input', false, null, 0, 65537);
    $result = \FDT\Endpoint\handle($_SERVER['REQUEST_METHOD'] ?? '', $origin, $raw, $_SERVER['REMOTE_ADDR'] ?? '', $config, new \FDT\Endpoint\Store($private . '/state'), '\\FDT\\Endpoint\\http', $_SERVER['CONTENT_TYPE'] ?? '');
    http_response_code($result['code']);
    if ($result['code'] !== 204) echo json_encode($result['body'], JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
} catch (Throwable $e) {
    // Nunca retornar tokens, caminhos internos, respostas do RD ou dados pessoais.
    http_response_code(503);
    echo '{"error":"endpoint_unavailable"}';
}
