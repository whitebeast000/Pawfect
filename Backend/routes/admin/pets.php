<?php
declare(strict_types=1);

$admin = Auth::requireAdmin();
$db = Database::pdo();
$id = $params['id'] ?? null;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $rows = $db->query(
        'select pets.id, pets.name, pets.species, pets.breed, pets.gender,
                pets.date_of_birth, pets.weight_kg, pets.health_status,
                profiles.full_name as owner_name, profiles.email as owner_email
         from pets join profiles on profiles.id = pets.owner_id
         order by pets.created_at desc'
    )->fetchAll();
    Response::json(['items' => $rows]);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE' && $id !== null) {
    $petId = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($petId === false) {
        Response::error('That pet could not be found.', 404);
    }
    $stmt = $db->prepare('delete from pets where id = :id');
    $stmt->execute(['id' => $petId]);
    if ($stmt->rowCount() === 0) {
        Response::error('That pet could not be found.', 404);
    }
    Response::json(['deleted' => true]);
}

Response::error('Route not found.', 404);
