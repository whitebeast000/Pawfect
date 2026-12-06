<?php
// public/index.php - every request to the API starts here.
// It finds the right file in /routes and runs it.

require __DIR__ . '/../src/bootstrap.php';

$method = $_SERVER['REQUEST_METHOD'];
if ($method === 'HEAD') {
    $method = 'GET';
}
$path   = '/' . trim((string) parse_url($_SERVER['REQUEST_URI'], PHP_URL_PATH), '/');

// Browsers send an OPTIONS "preflight" request before POST/PUT; just say OK.
if ($method === 'OPTIONS') {
    http_response_code(204);
    exit;
}

// "METHOD /url" => file inside /routes
$routes = [
    'GET /health'                     => 'health.php',

    'POST /auth/register'             => 'auth/register.php',
    'POST /auth/verify-otp'           => 'auth/verify-otp.php',
    'POST /auth/resend-otp'           => 'auth/resend-otp.php',
    'POST /auth/login'                => 'auth/login.php',
    'GET /auth/me'                    => 'auth/me.php',

    'POST /auth/forgot-password'      => 'auth/forgot-password.php',
    'POST /auth/verify-reset-otp'     => 'auth/verify-reset-otp.php',
    'POST /auth/reset-password'       => 'auth/reset-password.php',

    'GET /profile'                    => 'profile/show.php',
    'PUT /profile'                    => 'profile/update.php',
    'POST /profile/password'          => 'profile/password.php',

    'GET /vets'                       => 'content/vets.php',
    'GET /bundle'                     => 'content/bundle.php',
    'GET /articles'                   => 'content/articles.php',
    'GET /articles/{id}'              => 'content/articles.php',

    'GET /admin/stats'                => 'admin/stats.php',
    'GET /admin/reports'              => 'admin/reports.php',
    'GET /admin/users'                => 'admin/users.php',
    'PUT /admin/users/{id}'           => 'admin/users.php',
    'DELETE /admin/users/{id}'        => 'admin/users.php',
    'GET /admin/pets'                 => 'admin/pets.php',
    'DELETE /admin/pets/{id}'         => 'admin/pets.php',
    'GET /admin/appointments'         => 'admin/appointments.php',
    'PUT /admin/appointments/{id}'    => 'admin/appointments.php',
    'DELETE /admin/appointments/{id}' => 'admin/appointments.php',
    'GET /admin/vaccinations'         => 'admin/vaccinations.php',
    'DELETE /admin/vaccinations/{id}' => 'admin/vaccinations.php',
    'GET /admin/articles'             => 'admin/articles.php',
    'POST /admin/articles'            => 'admin/articles.php',
    'PUT /admin/articles/{id}'        => 'admin/articles.php',
    'DELETE /admin/articles/{id}'     => 'admin/articles.php',
    'GET /admin/vets'                 => 'admin/vets.php',
    'POST /admin/vets'                => 'admin/vets.php',
    'PUT /admin/vets/{id}'            => 'admin/vets.php',
    'DELETE /admin/vets/{id}'         => 'admin/vets.php',
];

// pets, health, weights, appointments, care, reminders, diary: one engine (src/Resources.php)
$names = implode('|', Resources::names());
if (preg_match("#^/($names)(?:/(\d+))?$#", $path, $match)) {
    Resources::handle($match[1], $method, isset($match[2]) ? (int) $match[2] : null);
}

// the other routes; {id} in a path becomes $params['id']
foreach ($routes as $pattern => $file) {
    [$routeMethod, $routePath] = explode(' ', $pattern, 2);
    $regex = '#^' . preg_replace('#\{(\w+)\}#', '(?P<$1>[^/]+)', $routePath) . '$#';
    if ($routeMethod === $method && preg_match($regex, $path, $match)) {
        $params = array_filter($match, 'is_string', ARRAY_FILTER_USE_KEY);
        require __DIR__ . '/../routes/' . $file;
        exit;
    }
}

Response::error('Route not found', 404);
