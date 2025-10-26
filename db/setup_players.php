<?php
// Simple setup script to create tables and seed initial players/users.
// Usage: deploy the project, then visit /db/setup_players.php once.

require_once __DIR__ . '/../config.php';

function execSql(PDO $pdo, string $sql): void {
  $pdo->exec($sql);
}

$sqlPlayers = <<<SQL
CREATE TABLE IF NOT EXISTS players (
  id VARCHAR(50) PRIMARY KEY,
  nome VARCHAR(120) NOT NULL,
  img_url TEXT NULL,
  idade INT NULL,
  ocupacao VARCHAR(120) NULL,
  curso VARCHAR(120) NULL,
  pv INT DEFAULT 0,
  pv_max INT DEFAULT 100,
  san INT DEFAULT 0,
  san_max INT DEFAULT 100,
  nivel INT DEFAULT 1,
  atributos_json JSON NULL,
  pericias_json JSON NULL,
  inventario_json JSON NULL,
  notas TEXT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL;

$sqlUsers = <<<SQL
CREATE TABLE IF NOT EXISTS users (
  id INT AUTO_INCREMENT PRIMARY KEY,
  username VARCHAR(60) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  player_id VARCHAR(50) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
SQL;

execSql($pdo, $sqlPlayers);
// In case the table already existed without the JSON columns, try to add them.
try { $pdo->exec("ALTER TABLE players ADD COLUMN atributos_json JSON NULL"); } catch (Throwable $e) {}
try { $pdo->exec("ALTER TABLE players ADD COLUMN pericias_json JSON NULL"); } catch (Throwable $e) {}
try { $pdo->exec("ALTER TABLE players ADD COLUMN inventario_json JSON NULL"); } catch (Throwable $e) {}
execSql($pdo, $sqlUsers);

$players = [
  [
    'id' => 'thiago',
    'nome' => 'Thiago',
    'img_url' => 'img/thiago.png',
    'idade' => 22,
    'ocupacao' => 'Estudante',
    'curso' => 'Historia',
    'pv' => 100, 'pv_max' => 100,
    'san' => 97, 'san_max' => 100,
    'nivel' => 1,
    'atributos' => ['for'=>0,'res'=>0,'des'=>0,'int'=>0,'car'=>0,'sab'=>0],
    'pericias' => ['Historia Moderna','Filosofia','Motos','Percepcao'],
    'inventario' => [['nome'=>'Lanterna','qtd'=>1],['nome'=>'Celular','qtd'=>1]],
    'notas' => 'Coluna machucada, amante de motos, natureza, filosofia.'
  ],
  [
    'id' => 'pedro',
    'nome' => 'Pedro',
    'img_url' => 'img/pedro.png',
    'idade' => 22,
    'ocupacao' => 'Estudante',
    'curso' => 'Historia',
    'pv' => 100, 'pv_max' => 100,
    'san' => 97, 'san_max' => 100,
    'nivel' => 1,
    'atributos' => ['for'=>2,'res'=>1,'des'=>3,'int'=>2,'car'=>3,'sab'=>1],
    'pericias' => ['Corrida','Luta'],
    'inventario' => [
      ['nome'=>'Kit Fumo','qtd'=>1],
      ['nome'=>'Caderno e Caneta','qtd'=>1],
      ['nome'=>'Isqueiro Bic','qtd'=>1]
    ],
    'notas' => 'Musico; gosta de historia, dificuldade de se dedicar.'
  ],
  [
    'id' => 'veronica',
    'nome' => 'Veronica',
    'img_url' => 'img/veronica.jpg',
    'idade' => 22,
    'ocupacao' => 'Estudante',
    'curso' => 'Biologia',
    'pv' => 100, 'pv_max' => 100,
    'san' => 97, 'san_max' => 100,
    'nivel' => 1,
    'atributos' => ['for'=>2,'res'=>3,'des'=>1,'int'=>2,'car'=>2,'sab'=>1],
    'pericias' => ['Investigacao','Primeiros Socorros'],
    'inventario' => [['nome'=>'Kit medico','qtd'=>1]],
    'notas' => 'Boa em evidencias e documentacao.'
  ],
  [
    'id' => 'marilia',
    'nome' => 'Marilia',
    'img_url' => 'img/marilia.jpg',
    'idade' => 22,
    'ocupacao' => 'Professora/Estudante',
    'curso' => 'Letras',
    'pv' => 100, 'pv_max' => 100,
    'san' => 97, 'san_max' => 100,
    'nivel' => 1,
    'atributos' => ['for'=>0,'res'=>0,'des'=>0,'int'=>0,'car'=>0,'sab'=>0],
    'pericias' => ['Ocultismo','Empatia'],
    'inventario' => [['nome'=>'Diario antigo','qtd'=>1]],
    'notas' => 'Sensivel a sinais e simbolos.'
  ],
  [
    'id' => 'calebe',
    'nome' => 'Calebe',
    'img_url' => 'img/calebe.jpg',
    'idade' => 22,
    'ocupacao' => 'Artesao',
    'curso' => 'Nenhum',
    'pv' => 100, 'pv_max' => 100,
    'san' => 97, 'san_max' => 100,
    'nivel' => 1,
    'atributos' => ['for'=>3,'res'=>2,'des'=>2,'int'=>2,'car'=>0,'sab'=>0],
    'pericias' => ['Ocultismo','Empatia'],
    'inventario' => [['nome'=>'Ferramentas','qtd'=>1]],
    'notas' => 'Observador e ligado a simbolos.'
  ],
  [
    'id' => 'mestre',
    'nome' => 'Narrador',
    'img_url' => null,
    'idade' => null,
    'ocupacao' => 'Mestre',
    'curso' => null,
    'pv' => 0, 'pv_max' => 0,
    'san' => 0, 'san_max' => 0,
    'nivel' => 0,
    'atributos' => ['for'=>0,'res'=>0,'des'=>0,'int'=>0,'car'=>0,'sab'=>0],
    'pericias' => [],
    'inventario' => [],
    'notas' => ''
  ],
];

$users = [
  ['username'=>'thiago','password'=>'thiago123','player_id'=>'thiago'],
  ['username'=>'pedro','password'=>'pedro123','player_id'=>'pedro'],
  ['username'=>'veronica','password'=>'veronica123','player_id'=>'veronica'],
  ['username'=>'marilia','password'=>'marilia123','player_id'=>'marilia'],
  ['username'=>'calebe','password'=>'calebe123','player_id'=>'calebe'],
  ['username'=>'mestre','password'=>'1234','player_id'=>'mestre'],
];

$stmtPlayers = $pdo->prepare(
  "INSERT INTO players (id,nome,img_url,idade,ocupacao,curso,pv,pv_max,san,san_max,nivel,atributos_json,pericias_json,inventario_json,notas)
   VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
   ON DUPLICATE KEY UPDATE
     nome=VALUES(nome),
     img_url=VALUES(img_url),
     idade=VALUES(idade),
     ocupacao=VALUES(ocupacao),
     curso=VALUES(curso),
     pv=VALUES(pv),
     pv_max=VALUES(pv_max),
     san=VALUES(san),
     san_max=VALUES(san_max),
     nivel=VALUES(nivel),
     atributos_json=VALUES(atributos_json),
     pericias_json=VALUES(pericias_json),
     inventario_json=VALUES(inventario_json),
     notas=VALUES(notas)"
);

foreach ($players as $player) {
  $stmtPlayers->execute([
    $player['id'],
    $player['nome'],
    $player['img_url'],
    $player['idade'],
    $player['ocupacao'],
    $player['curso'],
    $player['pv'],
    $player['pv_max'],
    $player['san'],
    $player['san_max'],
    $player['nivel'],
    json_encode($player['atributos'], JSON_UNESCAPED_UNICODE),
    json_encode($player['pericias'], JSON_UNESCAPED_UNICODE),
    json_encode($player['inventario'], JSON_UNESCAPED_UNICODE),
    $player['notas']
  ]);
}

$stmtUsers = $pdo->prepare(
  "INSERT INTO users (username,password_hash,player_id)
   VALUES (?,?,?)
   ON DUPLICATE KEY UPDATE
     password_hash=VALUES(password_hash),
     player_id=VALUES(player_id)"
);

foreach ($users as $user) {
  $hash = password_hash($user['password'], PASSWORD_BCRYPT);
  $stmtUsers->execute([$user['username'], $hash, $user['player_id']]);
}

$normalizeAttrs = static function ($raw) {
  $map = [
    'for' => 'for',
    'forca' => 'for',
    'força' => 'for',
    'str' => 'for',
    'res' => 'res',
    'const' => 'res',
    'con' => 'res',
    'constituiçao' => 'res',
    'constituição' => 'res',
    'agi' => 'des',
    'des' => 'des',
    'dex' => 'des',
    'destreza' => 'des',
    'int' => 'int',
    'inteligencia' => 'int',
    'inteligência' => 'int',
    'sab' => 'sab',
    'sabedoria' => 'sab',
    'wis' => 'sab',
    'car' => 'car',
    'carisma' => 'car',
    'cha' => 'car',
  ];

  $clean = ['for'=>0,'res'=>0,'des'=>0,'int'=>0,'sab'=>0,'car'=>0];
  if (is_string($raw)) {
    $decoded = json_decode($raw, true);
    if (is_array($decoded)) {
      $raw = $decoded;
    } else {
      $raw = [];
    }
  }
  if (!is_array($raw)) {
    return $clean;
  }
  foreach ($raw as $key => $value) {
    $lower = strtolower((string)$key);
    if (!isset($map[$lower])) continue;
    $target = $map[$lower];
    $num = filter_var($value, FILTER_VALIDATE_INT);
    $clean[$target] = ($num !== false) ? $num : 0;
  }
  return $clean;
};

$stmtAll = $pdo->query('SELECT id, atributos_json FROM players');
$updateAttrsStmt = $pdo->prepare('UPDATE players SET atributos_json = ? WHERE id = ?');
while ($row = $stmtAll->fetch(PDO::FETCH_ASSOC)) {
  $normalized = $normalizeAttrs($row['atributos_json'] ?? null);
  $normalizedJson = json_encode($normalized, JSON_UNESCAPED_UNICODE);
  if ($normalizedJson !== ($row['atributos_json'] ?? '')) {
    $updateAttrsStmt->execute([$normalizedJson, $row['id']]);
  }
}

header('Content-Type: text/plain; charset=utf-8');
echo 'OK - database ready.';
