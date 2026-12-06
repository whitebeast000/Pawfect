<?php
declare(strict_types=1);

// bin/seed-if-empty.php - runs ONCE each time the server starts (see Dockerfile).
// If there are no vets or no articles yet, it loads the starter data from
// Database/seed-common-data.sql (2 vets + 5 articles). That file skips anything
// that already exists, so running it again is harmless.
// It never stops the server from starting: any problem is only written to the log.

try {
    require __DIR__ . '/../src/bootstrap.php';

    $db       = Database::pdo();
    $vets     = (int) $db->query('select count(*) from vets')->fetchColumn();
    $articles = (int) $db->query('select count(*) from articles')->fetchColumn();

    if ($vets === 0 || $articles === 0) {
        $db->exec((string) file_get_contents(__DIR__ . '/../Database/seed-common-data.sql'));
        echo "Starter data loaded (vets and articles).\n";
    } else {
        echo "Starter data already there, nothing to do.\n";
    }
} catch (Throwable $e) {
    echo 'Starter data skipped: ' . $e->getMessage() . "\n";
}
