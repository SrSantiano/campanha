<?php
require_once __DIR__ . '/../config.php';
header('Content-Type: application/json; charset=utf-8');

if (!isset($_SESSION['player_id'])) { http_response_code(401); echo json_encode(['ok'=>false,'error'=>'não autenticado']); exit; }
$pid = $_SESSION['player_id'];

$raw = file_get_contents('php://input');
$in = $raw ? json_decode($raw, true) : $_POST;
if (!is_array($in)) $in = [];

function toInt($v, $def=0){ $n = intval($v); return $n; }

$pv      = toInt($in['pv'] ?? 0);
$pv_max  = toInt($in['pv_max'] ?? 100);
$san     = toInt($in['san'] ?? 0);
$san_max = toInt($in['san_max'] ?? 100);
$nivel   = toInt($in['nivel'] ?? 1);
$ocupacao = $in['ocupacao'] ?? null;
$curso    = $in['curso'] ?? null;
$img_url  = $in['img_url'] ?? null;
$notas    = $in['notas'] ?? null;
$atributos = isset($in['atributos']) && is_array($in['atributos']) ? $in['atributos'] : new stdClass();
$atributos_json = json_encode($atributos, JSON_UNESCAPED_UNICODE);
$pericias = isset($in['pericias']) && is_array($in['pericias']) ? array_values(array_filter($in['pericias'], fn($s)=>is_string($s)&&$s!=='')) : [];
$pericias_json = json_encode($pericias, JSON_UNESCAPED_UNICODE);
$inventario = isset($in['inventario']) && is_array($in['inventario']) ? $in['inventario'] : [];
$inventario_json = json_encode($inventario, JSON_UNESCAPED_UNICODE);

$stmt = $pdo->prepare('UPDATE players SET pv=?, pv_max=?, san=?, san_max=?, nivel=?, atributos_json=?, pericias_json=?, inventario_json=?, ocupacao=?, curso=?, img_url=?, notas=? WHERE id=?');
$stmt->execute([$pv,$pv_max,$san,$san_max,$nivel,$atributos_json,$pericias_json,$inventario_json,$ocupacao,$curso,$img_url,$notas,$pid]);

echo json_encode(['ok'=>true]);
