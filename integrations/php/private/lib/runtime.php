<?php
namespace FDT\Endpoint;
require_once __DIR__ . '/planner.php';

/** Estado em arquivos privados, sem banco de dados ou dependencias de WordPress. */
class Store {
    private $directory;
    public function __construct(string $directory) {
        if (!is_dir($directory) && !mkdir($directory, 0700, true) && !is_dir($directory)) throw new \RuntimeException('Diretorio privado indisponivel.');
        $this->directory = $directory;
    }
    public function locked(string $key, callable $callback): array {
        $path = $this->directory . '/' . hash('sha256', $key) . '.json';
        $handle = fopen($path, 'c+');
        if (!$handle) throw new \RuntimeException('Armazenamento indisponivel.');
        chmod($path, 0600);
        if (!flock($handle, LOCK_EX | LOCK_NB)) { fclose($handle); return response(409, ['status'=>'processing', 'message'=>'Em processamento; preserve o ID.']); }
        try {
            $raw = stream_get_contents($handle);
            $state = $raw === '' ? [] : json_decode($raw, true, 512, JSON_THROW_ON_ERROR);
            if (!is_array($state)) throw new \RuntimeException('Estado privado invalido.');
            $save = function (array $record) use ($handle) {
                $encoded = json_encode($record, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
                rewind($handle);
                if (!ftruncate($handle, 0) || fwrite($handle, $encoded) !== strlen($encoded) || !fflush($handle)) throw new \RuntimeException('Falha ao gravar estado privado.');
            };
            return $callback($state, $save);
        } finally { flock($handle, LOCK_UN); fclose($handle); }
    }
}

function response(int $code, array $body): array { return ['code'=>$code, 'body'=>$body]; }

/** Chamada HTTPS direta; nao inclui wp-load.php ou qualquer API do WordPress. */
function http(array $body, string $apiKey): array {
    $url = 'https://api.rd.services/platform/conversions?api_key=' . rawurlencode($apiKey);
    $headers = ['Content-Type: application/json', 'Accept: application/json'];
    $json = json_encode($body, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    if (function_exists('curl_init')) {
        $curl = curl_init($url);
        curl_setopt_array($curl, [CURLOPT_POST=>true, CURLOPT_POSTFIELDS=>$json, CURLOPT_HTTPHEADER=>$headers, CURLOPT_RETURNTRANSFER=>true, CURLOPT_FOLLOWLOCATION=>false, CURLOPT_CONNECTTIMEOUT=>10, CURLOPT_TIMEOUT=>25, CURLOPT_SSL_VERIFYPEER=>true, CURLOPT_SSL_VERIFYHOST=>2]);
        $result = curl_exec($curl);
        $code = $result === false ? 0 : (int) curl_getinfo($curl, CURLINFO_HTTP_CODE);
        return ['status'=>$code, 'json'=>is_string($result) ? json_decode($result, true) : null];
    }
    if (!extension_loaded('openssl') || !filter_var(ini_get('allow_url_fopen'), FILTER_VALIDATE_BOOLEAN)) return ['status'=>-1, 'json'=>null];
    $context = stream_context_create(['http'=>['method'=>'POST', 'header'=>implode("\r\n", $headers), 'content'=>$json, 'timeout'=>25, 'ignore_errors'=>true, 'follow_location'=>0], 'ssl'=>['verify_peer'=>true, 'verify_peer_name'=>true]]);
    $stream = @fopen($url, 'rb', false, $context);
    if (!$stream) return ['status'=>0, 'json'=>null];
    try {
        $meta = stream_get_meta_data($stream);
        $code = 0;
        foreach ($meta['wrapper_data'] ?? [] as $header) if (preg_match('#^HTTP/\S+\s+(\d{3})#', $header, $match)) $code = (int) $match[1];
        $result = stream_get_contents($stream, 65536);
        return ['status'=>$code, 'json'=>json_decode($result, true)];
    } finally { fclose($stream); }
}

function handle(string $method, string $origin, string $raw, string $ip, array $config, Store $store, callable $transport, string $contentType = 'application/json'): array {
    $allowed = rtrim($config['FDT_RD_ALLOWED_ORIGIN'] ?? '', '/');
    if (!preg_match('#^https://[^/]+$#', $allowed) || $origin !== $allowed) return response(403, ['error'=>'origin_not_allowed']);
    if ($method === 'OPTIONS') return response(204, []);
    if ($method !== 'POST') return response(405, ['error'=>'method_not_allowed']);
    if (strtolower(trim(explode(';', $contentType)[0])) !== 'application/json') return response(415, ['error'=>'application_json_required']);
    if (($config['FDT_RD_ENABLED'] ?? '') !== 'true' || (int) ($config['FDT_RD_SUMMARY_MAX_CHARS'] ?? 0) < 1 || empty($config['FDT_RD_API_KEY'])) return response(503, ['error'=>'integration_not_configured']);
    if (strlen($raw) > 65536) return response(413, ['error'=>'request_too_large']);
    try { $input = json_decode($raw, true, 512, JSON_THROW_ON_ERROR); } catch (\JsonException $e) { return response(400, ['error'=>'invalid_json']); }
    if (!is_array($input) || !is_array($input['answers'] ?? null) || !is_string($input['submission_id'] ?? null) || !preg_match('/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i', $input['submission_id']) || !empty($input['company_fax'])) return response(400, ['error'=>'invalid_submission']);
    $rate = $store->locked('rate:' . hash_hmac('sha256', $ip, $config['FDT_RD_API_KEY']), function ($state, $save) {
        if (time() - ($state['start'] ?? 0) >= 600) $state = ['start'=>time(), 'count'=>0];
        if (($state['count'] ?? 0) >= 10) return response(429, ['error'=>'rate_limit']);
        $state['count'] = ($state['count'] ?? 0) + 1;
        $save($state);
        return response(200, []);
    });
    if ($rate['code'] !== 200) return $rate;
    try { $answers = \FDT\Planner\validate($input['answers']); } catch (\InvalidArgumentException $e) { return response(422, ['error'=>'invalid_answers', 'message'=>$e->getMessage()]); }
    $id = strtolower($input['submission_id']);
    $hash = hash('sha256', json_encode($answers, JSON_THROW_ON_ERROR));
    return $store->locked('submission:' . $id, function ($state, $save) use ($id, $hash, $answers, $config, $transport) {
        if ($state && ($state['hash'] ?? '') !== $hash) return response(409, ['error'=>'submission_conflict']);
        if (($state['status'] ?? '') === 'sent') return response(200, ['status'=>'sent', 'submission_id'=>$id, 'duplicate'=>true]);
        if (in_array($state['status'] ?? '', ['sending', 'uncertain'], true)) return response(202, ['status'=>'uncertain', 'submission_id'=>$id]);
        $date = $state['date'] ?? gmdate('c');
        try { $payload = \FDT\Planner\conversion($answers, $id, $date, $config['FDT_RD_CONVERSION_ID'] ?? 'fdt-planejador-marketing-2027', (int) $config['FDT_RD_SUMMARY_MAX_CHARS']); } catch (\LengthException $e) { return response(422, ['error'=>'summary_too_large', 'message'=>$e->getMessage()]); }
        $receipt = ['hash'=>$hash, 'date'=>$date, 'status'=>'sending'];
        $save($receipt);
        $result = $transport($payload, $config['FDT_RD_API_KEY']);
        $code = $result['status'];
        $receipt['status'] = $code >= 200 && $code < 300 ? 'sent' : (($code >= 400 && $code < 500) || $code === -1 ? 'failed' : 'uncertain');
        $receipt['http_status'] = $code;
        $receipt['event_uuid'] = $result['json']['event_uuid'] ?? null;
        $save($receipt);
        if ($receipt['status'] === 'sent') return response(200, ['status'=>'sent', 'submission_id'=>$id]);
        if ($receipt['status'] === 'uncertain') return response(202, ['status'=>'uncertain', 'submission_id'=>$id]);
        return response(502, ['error'=>'rd_rejected', 'submission_id'=>$id]);
    });
}
