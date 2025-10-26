<?php
require_once __DIR__ . '/../config.php';
header('Content-Type: application/json; charset=utf-8');

function input_json() {
  $raw = file_get_contents('php://input');
  if ($raw) { $j = json_decode($raw, true); if (is_array($j)) return $j; }
  return $_POST;
}

$in = input_json();
$username = trim($in['username'] ?? '');
$password = (string)($in['password'] ?? '');

if ($username === '' || $password === '') {
  http_response_code(400);
  echo json_encode(['ok'=>false,'error'=>'Parâmetros ausentes']);
  exit;
}

$stmt = $pdo->prepare('SELECT id, username, password_hash, player_id FROM users WHERE username = ?');
$stmt->execute([$username]);
$u = $stmt->fetch();

if (!$u || !password_verify($password, $u['password_hash'])) {
  http_response_code(401);
  echo json_encode(['ok'=>false,'error'=>'Credenciais inválidas']);
  exit;
}

$_SESSION['uid'] = $u['id'];
$_SESSION['username'] = $u['username'];
$_SESSION['player_id'] = $u['player_id'];
$_SESSION['is_master'] = ($u['username'] === 'mestre');

echo json_encode([
  'ok'=>true,
  'player_id'=>$u['player_id'],
  'username'=>$u['username'],
  'is_master'=>$_SESSION['is_master']
]);
