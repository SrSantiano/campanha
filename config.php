<?php
if (session_status() === PHP_SESSION_NONE) {
  session_start();
}

function respondWithError(string $message, string $detail = ''): void {
  http_response_code(500);
  header('Content-Type: application/json; charset=utf-8');
  echo json_encode([
    'ok' => false,
    'error' => $message,
    'detail' => $detail,
  ]);
  exit;
}

$config = [
  'DB_HOST' => null,
  'DB_NAME' => null,
  'DB_USER' => null,
  'DB_PASS' => null,
];

$localConfigPath = __DIR__ . '/config.local.php';
if (is_file($localConfigPath)) {
  $local = include $localConfigPath;
  if (is_array($local)) {
    $config = array_merge($config, array_intersect_key($local, $config));
  }
}

foreach (array_keys($config) as $key) {
  if ($config[$key] !== null && $config[$key] !== '') {
    continue;
  }
  $envValue = getenv($key);
  if ($envValue !== false && $envValue !== '') {
    $config[$key] = $envValue;
  }
}

if (!$config['DB_HOST']) {
  $config['DB_HOST'] = 'localhost';
}

$missing = [];
foreach (['DB_NAME', 'DB_USER', 'DB_PASS'] as $required) {
  if (!$config[$required]) {
    $missing[] = $required;
  }
}

if ($missing) {
  respondWithError(
    'Configuração de banco ausente',
    'Defina as credenciais: ' . implode(', ', $missing)
  );
}

try {
  $pdo = new PDO(
    sprintf(
      'mysql:host=%s;dbname=%s;charset=utf8mb4',
      $config['DB_HOST'],
      $config['DB_NAME']
    ),
    $config['DB_USER'],
    $config['DB_PASS'],
    [
      PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
      PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
    ]
  );
} catch (PDOException $e) {
  respondWithError(
    'Erro de conexão com o banco de dados',
    $e->getMessage()
  );
}
?>
