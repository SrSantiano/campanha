<?php
require_once __DIR__ . '/../config.php';
header('Content-Type: application/json; charset=utf-8');

if (empty($_SESSION['is_master'])) {
  http_response_code(403);
  echo json_encode(['ok'=>false,'error'=>'Acesso restrito']);
  exit;
}

$raw = file_get_contents('php://input');
$in = $raw ? json_decode($raw, true) : $_POST;
if (!is_array($in)) $in = [];

$id = isset($in['id']) ? trim((string)$in['id']) : '';
if ($id === '') {
  http_response_code(400);
  echo json_encode(['ok'=>false,'error'=>'ID ausente']);
  exit;
}

$stmtCheck = $pdo->prepare('SELECT id FROM players WHERE id=?');
$stmtCheck->execute([$id]);
if (!$stmtCheck->fetch()) {
  http_response_code(404);
  echo json_encode(['ok'=>false,'error'=>'Personagem nao encontrado']);
  exit;
}

$toInt = static function($value, $default = 0){
  $n = filter_var($value, FILTER_VALIDATE_INT);
  return $n !== false ? $n : $default;
};

$sanitizeString = static function($value){
  $val = trim((string)$value);
  return $val === '' ? null : $val;
};

$inventory = [];
if (isset($in['inventario']) && is_array($in['inventario'])) {
  foreach ($in['inventario'] as $row) {
    $nome = $sanitizeString($row['nome'] ?? '');
    if ($nome === null) continue;
    $qtd = $toInt($row['qtd'] ?? 0, 0);
    $inventory[] = ['nome' => $nome, 'qtd' => $qtd];
  }
}

$pericias = [];
if (isset($in['pericias']) && is_array($in['pericias'])) {
  foreach ($in['pericias'] as $skill) {
    $name = $sanitizeString($skill ?? '');
    if ($name !== null) $pericias[] = $name;
  }
}

$attrs = [];
if (isset($in['atributos']) && is_array($in['atributos'])) {
  $map = [
    'for' => 'for',
    'str' => 'for',
    'res' => 'res',
    'const' => 'res',
    'con' => 'res',
    'des' => 'des',
    'dex' => 'des',
    'agi' => 'des',
    'int' => 'int',
    'sab' => 'sab',
    'wis' => 'sab',
    'car' => 'car',
    'cha' => 'car',
  ];
  foreach ($map as $key => $target) {
    if (array_key_exists($key, $in['atributos'])) {
      $val = $toInt($in['atributos'][$key], 0);
      $attrs[$target] = $val;
    }
  }
}

$payload = [
  'ocupacao' => $sanitizeString($in['ocupacao'] ?? null),
  'curso' => $sanitizeString($in['curso'] ?? null),
  'nivel' => $toInt($in['nivel'] ?? 1, 1),
  'img_url' => $sanitizeString($in['img_url'] ?? null),
  'pv' => $toInt($in['pv'] ?? 0, 0),
  'pv_max' => $toInt($in['pv_max'] ?? 0, 0),
  'san' => $toInt($in['san'] ?? 0, 0),
  'san_max' => $toInt($in['san_max'] ?? 0, 0),
  'notas' => $in['notas'] ?? '',
  'atributos_json' => json_encode($attrs, JSON_UNESCAPED_UNICODE),
  'inventario_json' => json_encode($inventory, JSON_UNESCAPED_UNICODE),
  'pericias_json' => json_encode($pericias, JSON_UNESCAPED_UNICODE),
];

$stmt = $pdo->prepare(
  'UPDATE players SET
    ocupacao = :ocupacao,
    curso = :curso,
    nivel = :nivel,
    img_url = :img_url,
    pv = :pv,
    pv_max = :pv_max,
    san = :san,
    san_max = :san_max,
    atributos_json = :atributos_json,
    inventario_json = :inventario_json,
    pericias_json = :pericias_json,
    notas = :notas
  WHERE id = :id'
);

$payload['id'] = $id;

try {
  $stmt->execute($payload);
  echo json_encode(['ok'=>true]);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false,'error'=>'Falha ao atualizar','detail'=>$e->getMessage()]);
}
