<?php
// PUT /profile   { name, phone, city }   (needs the token)
// Saves the changes from the Profile page. The email can't be changed here,
// because a new email would have to be verified again.

$profile = Auth::require();
$data    = Request::json();

$name  = trim((string) ($data['name'] ?? ''));
$phone = trim((string) ($data['phone'] ?? ''));
$city  = trim((string) ($data['city'] ?? ''));
$hasAvatar = array_key_exists('avatar_url', $data);
$avatar = $data['avatar_url'] ?? null;

if (textLength($name) < 2 || textLength($name) > 60) {
    Response::error('Please enter your full name.');
}
if ($phone !== '' && !preg_match('/^[0-9+\-\s()]{5,30}$/', $phone)) {
    Response::error('Please enter a valid phone number.');
}
if (textLength($city) > 60) {
    Response::error('The city name is too long.');
}
if ($hasAvatar && $avatar !== null && $avatar !== '') {
    if (!is_string($avatar) || !str_starts_with($avatar, 'data:image/')) {
        Response::error('Choose a valid profile image.');
    }
    if (strlen($avatar) > 400000) {
        Response::error('The profile image is too large.');
    }
}

$db = Database::pdo();
$sql = 'update profiles set full_name = :n, phone = :p, city = :c';
$values = [
    'n' => $name,
    'p' => $phone === '' ? null : $phone,
    'c' => $city === '' ? null : $city,
    'id' => $profile['id'],
];
if ($hasAvatar) {
    $sql .= ', avatar_url = :avatar';
    $values['avatar'] = $avatar === '' ? null : $avatar;
}
$sql .= ' where id = :id';
$db->prepare($sql)->execute($values);

$stmt = $db->prepare('select * from profiles where id = :id');
$stmt->execute(['id' => $profile['id']]);

Response::json([
    'message' => 'Your profile has been saved.',
    'user'    => Auth::publicUser($stmt->fetch()),
]);
