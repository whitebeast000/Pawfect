<?php
// POST /profile/password   { current_password, new_password }   (needs the token)
// Changes the password of a logged-in person.

$profile = Auth::require();
$data    = Request::json();

$current = (string) ($data['current_password'] ?? '');
$new     = (string) ($data['new_password'] ?? '');

if (!password_verify($current, $profile['password_hash'])) {
    Response::error('Your current password is not correct.', 400, ['code' => 'wrong_password']);
}
if (strlen($new) < 8) {
    Response::error('Your new password must contain at least 8 characters.');
}
if ($new === $current) {
    Response::error('Please choose a password you have not used just now.');
}

Database::pdo()->prepare('update profiles set password_hash = :h where id = :id')
    ->execute(['h' => password_hash($new, PASSWORD_DEFAULT), 'id' => $profile['id']]);

Response::json(['message' => 'Your password has been changed.']);
