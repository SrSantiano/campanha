<?php
require_once __DIR__ . '/../config.php';
header('Content-Type: application/json; charset=utf-8');

try {
  $stmt = $pdo->prepare("SELECT id,nome,img_url,idade,ocupacao,curso,pv,pv_max,san,san_max,nivel,atributos_json,pericias_json,inventario_json,notas FROM players WHERE LOWER(id) <> 'mestre' ORDER BY nome");
  $stmt->execute();
  $rows = $stmt->fetchAll();
  echo json_encode(['ok'=>true,'players'=>$rows], JSON_UNESCAPED_UNICODE);
} catch (Throwable $e) {
  http_response_code(500);
  echo json_encode(['ok'=>false,'error'=>$e->getMessage()]);
}
