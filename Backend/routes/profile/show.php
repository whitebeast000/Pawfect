<?php
// GET /profile   (needs the token)
// The logged-in person's details, for the Profile page.

$profile = Auth::require();
Response::json(['user' => Auth::publicUser($profile)]);
