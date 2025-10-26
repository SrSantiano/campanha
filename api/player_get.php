<?php
require_once __DIR__ . '/../config.php';
header('Content-Type: application/json; charset=utf-8');

$id = $_GET['id'] ?? '';
if ($id === '') { http_response_code(400); echo json_encode(['ok'=>false,'error'=>'id ausente']); exit; }

$stmt = $pdo->prepare('SELECT id,nome,img_url,idade,ocupacao,curso,pv,pv_max,san,san_max,nivel,atributos_json,pericias_json,inventario_json,notas FROM players WHERE id=?');
$stmt->execute([$id]);
$p = $stmt->fetch();

if (!$p) { http_response_code(404); echo json_encode(['ok'=>false,'error'=>'não encontrado']); exit; }

$isOwner = isset($_SESSION['player_id']) && $_SESSION['player_id'] === $id;

echo json_encode(['ok'=>true,'player'=>$p,'isOwner'=>$isOwner], JSON_UNESCAPED_UNICODE);
