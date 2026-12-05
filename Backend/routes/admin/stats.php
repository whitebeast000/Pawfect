<?php
declare(strict_types=1);

$admin = Auth::requireAdmin();
$db = Database::pdo();

$counts = $db->query(
    'select
        (select count(*) from profiles) as users,
        (select count(*) from pets) as pets,
        (select count(*) from appointments) as appointments,
        (select count(*) from articles) as articles,
        (select count(*) from health_records where type = \'vaccination\') as vaccinations'
)->fetch();

$activity = $db->query(
    "select kind, title, at from (
        select 'user' as kind, 'New account: ' || full_name as title, created_at as at from profiles
        union all
        select 'pet', 'New pet: ' || name, created_at from pets
        union all
        select 'appointment', 'Appointment booked for ' || pets.name, appointments.created_at
        from appointments join pets on pets.id = appointments.pet_id
        union all
        select 'article', 'Article published: ' || title, coalesce(published_on::timestamptz, created_at)
        from articles where status = 'published'
        union all
        select 'vaccination', 'Vaccination recorded: ' || title, created_at
        from health_records where type = 'vaccination'
    ) events order by at desc limit 8"
)->fetchAll();

$latestUsers = $db->query(
    'select p.id, p.full_name, p.email, p.role, p.created_at as joined_at,
            count(pets.id)::int as pet_count
     from profiles p left join pets on pets.owner_id = p.id
     group by p.id order by p.created_at desc limit 4'
)->fetchAll();

foreach (['users', 'pets', 'appointments', 'articles', 'vaccinations'] as $key) {
    $counts[$key] = (int) $counts[$key];
}

Response::json([
    'counts' => $counts,
    'activity' => $activity,
    'latest_users' => $latestUsers,
]);
