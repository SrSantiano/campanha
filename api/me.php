<?php
require_once __DIR__ . '/../config.php';
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['uid'])) {
  echo json_encode(['ok'=>false]);
  exit;
}

echo json_encode([
  'ok'=>true,
  'username'=>$_SESSION['username'] ?? null,
  'player_id'=>$_SESSION['player_id'] ?? null,
  'is_master'=>!empty($_SESSION['is_master']),
]);
