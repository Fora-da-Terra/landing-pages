<?php
/** Diagnóstico temporário de HTTPS de saída. */
ini_set('display_errors', '0');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

$url = 'https://api.rd.services/platform/conversions';
$status = 0;
$transport = null;

if (function_exists('curl_init')) {
    $transport = 'curl';
    $curl = curl_init($url);
    curl_setopt_array($curl, [
        CURLOPT_NOBODY => true,
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_FOLLOWLOCATION => false,
        CURLOPT_CONNECTTIMEOUT => 5,
        CURLOPT_TIMEOUT => 10,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_SSL_VERIFYHOST => 2,
    ]);
    if (curl_exec($curl) !== false) $status = (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
    curl_close($curl);
} elseif (extension_loaded('openssl') && filter_var(ini_get('allow_url_fopen'), FILTER_VALIDATE_BOOLEAN)) {
    $transport = 'openssl_stream';
    $context = stream_context_create([
        'http' => ['method' => 'HEAD', 'timeout' => 10, 'ignore_errors' => true, 'follow_location' => 0],
        'ssl' => ['verify_peer' => true, 'verify_peer_name' => true],
    ]);
    $responseHeaders = @get_headers($url, false, $context);
    if ($responseHeaders && preg_match('#^HTTP/\S+\s+(\d{3})#', $responseHeaders[0], $parts)) {
        $status = (int) $parts[1];
    }
}

http_response_code($status ? 200 : 503);
echo json_encode([
    'https_ok' => $status !== 0,
    'destino' => 'api.rd.services',
    'transporte' => $transport,
    'http_rd' => $status ?: null,
    'resultado' => $status ? 'Resposta HTTPS recebida' : ($transport ? 'Sem resposta HTTPS' : 'Transporte HTTPS indisponivel no PHP'),
], JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
