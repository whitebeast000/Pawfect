<?php
declare(strict_types=1);

$admin = Auth::requireAdmin();
$db = Database::pdo();
$id = $params['id'] ?? null;

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    $rows = $db->query(
        "select appointments.id, appointments.appointment_date,
                to_char(appointments.appointment_time, 'HH24:MI') as appointment_time,
                appointments.reason, appointments.status,
                pets.name as pet_name, profiles.full_name as owner_name,
                profiles.email as owner_email, coalesce(vets.full_name, '—') as vet_name
         from appointments
         join pets on pets.id = appointments.pet_id
         join profiles on profiles.id = pets.owner_id
         left join vets on vets.id = appointments.vet_id
         order by appointments.appointment_date desc, appointments.appointment_time desc"
    )->fetchAll();
    Response::json(['items' => $rows]);
}

if ($id === null) {
    Response::error('Route not found.', 404);
}
$appointmentId = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);
if ($appointmentId === false) {
    Response::error('That appointment could not be found.', 404);
}

if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    $status = Request::json()['status'] ?? null;
    if (!in_array($status, ['scheduled', 'completed', 'cancelled'], true)) {
        Response::error('Choose scheduled, completed, or cancelled for the appointment status.');
    }
    $stmt = $db->prepare('update appointments set status = :status where id = :id');
    $stmt->execute(['status' => $status, 'id' => $appointmentId]);
    if ($stmt->rowCount() === 0) {
        Response::error('That appointment could not be found.', 404);
    }
    Response::json(['updated' => true]);
}

if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $stmt = $db->prepare('delete from appointments where id = :id');
    $stmt->execute(['id' => $appointmentId]);
    if ($stmt->rowCount() === 0) {
        Response::error('That appointment could not be found.', 404);
    }
    Response::json(['deleted' => true]);
}

Response::error('Route not found.', 404);
