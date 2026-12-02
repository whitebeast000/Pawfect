<?php
// GET /bundle?names=pets,care,reminders   (needs the token)
// Several lists in one answer: the pages load faster with one request than with many.

$user  = Auth::require();
$names = array_values(array_filter(array_map('trim', explode(',', (string) ($_GET['names'] ?? '')))));

if (!$names) {
    Response::error('Tell me which data you want, e.g. ?names=pets,care', 400);
}
Resources::bundle($names, $user);
