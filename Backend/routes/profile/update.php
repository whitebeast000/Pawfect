<?php
// PUT /profile   { name, phone, city }   (needs the token)
// Saves the changes from the Profile page. The email can't be changed here,
// because a new email would have to be verified again.

$profile = Auth::require();
$data    = Request::json();

$name  = trim((string) ($data['name'] ?? ''));
$phone = trim((string) ($data['phone'] ?? ''));
$city  = trim((string) ($data['city'] ?? ''));

if (textLength($name) < 2 || textLength($name) > 60) {
    Response::error('Please enter your full name.');
}
if ($phone !== '' && !preg_match('/^[0-9+\-\s()]{5,30}$/', $phone)) {
    Response::error('Please enter a valid phone number.');
}
if (textLength($city) > 60) {
    Response::error('The city name is too long.');
}

$db = Database::pdo();
$db->prepare('update profiles set full_name = :n, phone = :p, city = :c where id = :id')
   ->execute([
       'n'  => $name,
       'p'  => $phone === '' ? null : $phone,
       'c'  => $city === '' ? null : $city,
       'id' => $profile['id'],
   ]);

$stmt = $db->prepare('select * from profiles where id = :id');
$stmt->execute(['id' => $profile['id']]);

Response::json([
    'message' => 'Your profile has been saved.',
    'user'    => Auth::publicUser($stmt->fetch()),
]);
