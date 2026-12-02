<?php
require_once __DIR__ . '/../integrations/php/private/lib/runtime.php';
function verify($condition, $message) { if (!$condition) throw new RuntimeException($message); }
$directory = sys_get_temp_dir() . '/fdt-endpoint-test-' . bin2hex(random_bytes(8));
$store = new \FDT\Endpoint\Store($directory);
$config = ['FDT_RD_ENABLED'=>'true','FDT_RD_ALLOWED_ORIGIN'=>'https://lp.example.com','FDT_RD_ACCESS_TOKEN'=>'offline-only','FDT_RD_SUMMARY_MAX_CHARS'=>'8000'];
$fixture = json_decode(file_get_contents(__DIR__ . '/fixtures/rd-submission.json'), true);
$calls = 0; $nextCode = 200;
$transport = function ($url, $body, $token) use (&$calls, &$nextCode) { $calls++; return ['status'=>$nextCode, 'json'=>['event_uuid'=>'offline-event']]; };
$request = function ($data, $origin='https://lp.example.com', $method='POST', $override=null) use ($config, $store, $transport) {
    return \FDT\Endpoint\handle($method, $origin, json_encode($data), '127.0.0.1', $override ?? $config, $store, $transport);
};
try {
    verify($request($fixture,'https://evil.example')['code']===403, 'Origem externa aceita.');
    verify($request($fixture,'https://lp.example.com','OPTIONS')['code']===204, 'Preflight invalido.');
    verify($request($fixture,'https://lp.example.com','GET')['code']===405, 'Metodo GET aceito.');
    verify($request($fixture,'https://lp.example.com','POST',array_merge($config,['FDT_RD_ENABLED'=>'false']))['code']===503, 'Endpoint desativado aceito.');
    verify($calls===0, 'Request antes da validacao.');
    verify($request($fixture)['code']===200, 'Envio nao aceito.');
    verify($calls===1, 'Mais de uma chamada.');
    $result=$request($fixture);verify($result['body']['duplicate']===true && $calls===1, 'Retry duplicou conversao.');
    $changed=$fixture;$changed['answers']['leadCompany']='Outro nome';
    verify($request($changed)['code']===409, 'UUID com outro conteudo aceito.');
    $nextCode=0;$fixture['submission_id']='00000000-0000-4000-8000-000000000002';
    verify($request($fixture)['code']===202, 'Timeout nao marcado incerto.');
    $before=$calls;verify($request($fixture)['code']===202 && $calls===$before, 'Retry de timeout duplicou.');
    $nextCode=429;$fixture['submission_id']='00000000-0000-4000-8000-000000000003';
    verify($request($fixture)['code']===502, 'RD 429 nao tratado.');
    $nextCode=200;verify($request($fixture)['code']===200, 'Erro definitivo nao permite retry.');
    verify($calls===4, 'Contagem inesperada de chamadas.');
    // Confirmar que o estado persiste fora de qualquer banco/WordPress.
    verify(count(glob($directory . '/*.json'))>=4, 'Estado nao persistiu.');
    // Um novo Store tambem reconhece a submissao ja enviada.
    $newStore = new \FDT\Endpoint\Store($directory);
    $result=\FDT\Endpoint\handle('POST','https://lp.example.com',json_encode($fixture),'127.0.0.2',$config,$newStore,$transport);
    verify($result['body']['duplicate']===true && $calls===4, 'Novo processo esqueceu idempotencia.');
    // Renovacao OAuth direta, sem WordPress.
    $oauthConfig=array_merge($config,['FDT_RD_CLIENT_ID'=>'fake-id','FDT_RD_CLIENT_SECRET'=>'fake-secret','FDT_RD_REFRESH_TOKEN'=>'fake-refresh']);
    $queue=[['status'=>401,'json'=>null],['status'=>200,'json'=>['access_token'=>'fake-new-token','refresh_token'=>'fake-new-refresh']],['status'=>200,'json'=>['event_uuid'=>'new-event']]];
    $oauth=function($url,$body,$token) use (&$queue) { return array_shift($queue); };
    verify(\FDT\Endpoint\send($oauthConfig,$store,$oauth,[])['status']===200 && count($queue)===0,'Refresh OAuth falhou.');
    echo "PASS: endpoint PHP independente, origem, preflight, envio, idempotencia em arquivos, conflitos, timeout, retry e OAuth. Sem rede ou WordPress.\n";
} finally {
    foreach (glob($directory . '/*.json') as $file) unlink($file);
    rmdir($directory);
}
