<?php
// GET /vets   (needs the token) - fills the "Veterinarian" dropdown.

Auth::require();
$rows = Database::pdo()->query('select id, full_name from vets where is_active order by id')->fetchAll();
Response::json(['items' => $rows]);
