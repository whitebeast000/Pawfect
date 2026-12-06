<?php
declare(strict_types=1);

$admin = Auth::requireAdmin();
$db = Database::pdo();
$id = $params['id'] ?? null;

if ($_SERVER['REQUEST_METHOD'] === 'GET' && $id === null) {
    $rows = $db->query('select id, full_name, phone, is_active from vets order by full_name, id')->fetchAll();
    foreach ($rows as &$row) {
        $row['is_active'] = filter_var($row['is_active'], FILTER_VALIDATE_BOOLEAN);
    }
    unset($row);
    Response::json(['items' => $rows]);
}

$body = Request::json();
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $name = $body['full_name'] ?? null;
    $phone = $body['phone'] ?? '';
    if (!is_string($name) || textLength(trim($name)) < 2 || textLength(trim($name)) > 120) {
        Response::error('Enter a veterinarian name between 2 and 120 characters.');
    }
    if (!is_string($phone) || (trim($phone) !== '' && !preg_match('/^[0-9+\-\s()]{5,30}$/', trim($phone)))) {
        Response::error('Enter a valid phone number.');
    }
    $isActive = $body['is_active'] ?? true;
    if (!is_bool($isActive)) {
        Response::error('The active status must be true or false.');
    }
    $stmt = $db->prepare('insert into vets (full_name, phone, is_active) values (:name, :phone, :is_active) returning id, full_name, phone, is_active');
    $stmt->execute([
        'name' => trim($name),
        'phone' => trim($phone) === '' ? null : trim($phone),
        'is_active' => $isActive,
    ]);
    Response::json(['item' => $stmt->fetch()], 201);
}

if ($id === null) {
    Response::error('Route not found.', 404);
}
$vetId = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
if ($vetId === false) {
    Response::error('That veterinarian could not be found.', 404);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $set = [];
    $values = ['id' => $vetId];
    if (array_key_exists('full_name', $body)) {
        $name = $body['full_name'];
        if (!is_string($name) || textLength(trim($name)) < 2 || textLength(trim($name)) > 120) {
            Response::error('Enter a veterinarian name between 2 and 120 characters.');
        }
        $set[] = 'full_name = :name';
        $values['name'] = trim($name);
    }
    if (array_key_exists('phone', $body)) {
        $phone = $body['phone'];
        if (!is_string($phone) || (trim($phone) !== '' && !preg_match('/^[0-9+\-\s()]{5,30}$/', trim($phone)))) {
            Response::error('Enter a valid phone number.');
        }
        $set[] = 'phone = :phone';
        $values['phone'] = trim($phone) === '' ? null : trim($phone);
    }
    if (array_key_exists('is_active', $body)) {
        if (!is_bool($body['is_active'])) {
            Response::error('The active status must be true or false.');
        }
        $set[] = 'is_active = :is_active';
        $values['is_active'] = $body['is_active'];
    }
    if (!$set) {
        Response::error('Provide at least one veterinarian field to update.');
    }
    $stmt = $db->prepare('update vets set ' . implode(', ', $set) . ' where id = :id returning id, full_name, phone, is_active');
    $stmt->execute($values);
    $vet = $stmt->fetch();
    if (!$vet) {
        Response::error('That veterinarian could not be found.', 404);
    }
    $vet['is_active'] = filter_var($vet['is_active'], FILTER_VALIDATE_BOOLEAN);
    Response::json(['item' => $vet]);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $stmt = $db->prepare('delete from vets where id = :id');
    $stmt->execute(['id' => $vetId]);
    if ($stmt->rowCount() === 0) {
        Response::error('That veterinarian could not be found.', 404);
    }
    Response::json(['deleted' => true]);
}

Response::error('Route not found.', 404);
