<?php
declare(strict_types=1);

$admin = Auth::requireAdmin();
$db = Database::pdo();
$id = $params['id'] ?? null;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $rows = $db->query(
        "select health_records.id, health_records.title as vaccine_name,
                health_records.record_date as given_on, health_records.next_due,
                pets.name as pet_name, profiles.full_name as owner_name,
                profiles.email as owner_email
         from health_records
         join pets on pets.id = health_records.pet_id
         join profiles on profiles.id = pets.owner_id
         where health_records.type = 'vaccination'
         order by health_records.next_due nulls last, health_records.id desc"
    )->fetchAll();
    Response::json(['items' => $rows]);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE' && $id !== null) {
    $recordId = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
    if ($recordId === false) {
        Response::error('That vaccination could not be found.', 404);
    }
    $stmt = $db->prepare("delete from health_records where id = :id and type = 'vaccination'");
    $stmt->execute(['id' => $recordId]);
    if ($stmt->rowCount() === 0) {
        Response::error('That vaccination could not be found.', 404);
    }
    Response::json(['deleted' => true]);
}

Response::error('Route not found.', 404);
