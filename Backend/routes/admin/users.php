<?php
declare(strict_types=1);

$admin = Auth::requireAdmin();
$db = Database::pdo();
$id = $params['id'] ?? null;

if ($id === null) {
    $rows = $db->query(
        'select p.id, p.full_name, p.email, p.role, p.status,
                p.created_at as joined_at, count(pets.id)::int as pet_count
         from profiles p left join pets on pets.owner_id = p.id
         group by p.id order by p.created_at desc'
    )->fetchAll();
    Response::json(['items' => $rows]);
}

if (!preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $id)) {
    Response::error('That user could not be found.', 404);
}

$stmt = $db->prepare('select id, role, status from profiles where id = :id');
$stmt->execute(['id' => $id]);
$target = $stmt->fetch();
if (!$target) {
    Response::error('That user could not be found.', 404);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $status = Request::json()['status'] ?? null;
    if (!in_array($status, ['active', 'blocked'], true)) {
        Response::error('Choose active or blocked for the user status.');
    }
    if ($status === 'blocked' && ($target['role'] === 'admin' || $target['id'] === $admin['id'])) {
        Response::error('You cannot block yourself or another admin.', 403);
    }

    $update = $db->prepare('update profiles set status = :status where id = :id');
    $update->execute(['status' => $status, 'id' => $id]);
    Response::json(['updated' => true]);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    if ($target['role'] === 'admin' || $target['id'] === $admin['id']) {
        Response::error('You cannot delete yourself or another admin.', 403);
    }
    $delete = $db->prepare('delete from profiles where id = :id');
    $delete->execute(['id' => $id]);
    Response::json(['deleted' => true]);
}

Response::error('Route not found.', 404);
