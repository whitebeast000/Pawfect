<?php
declare(strict_types=1);

$admin = Auth::requireAdmin();
$db = Database::pdo();

$pets = $db->query(
    'select species as label, count(*)::int as count
     from pets group by species order by species'
)->fetchAll();

$appointments = $db->query(
    'select status as label, count(*)::int as count
     from appointments group by status order by status'
)->fetchAll();

$vaccinations = $db->query(
    "select case
        when next_due < current_date then 'Overdue'
        when next_due <= current_date + interval '30 days' then 'Due soon'
        else 'Up to date'
     end as label, count(*)::int as count
     from health_records where type = 'vaccination'
     group by label order by label"
)->fetchAll();

$articles = $db->query(
    'select category as label, count(*)::int as count
     from articles group by category order by category'
)->fetchAll();

$signups = $db->query(
    "select to_char(months.month_start, 'YYYY-MM') as month, count(profiles.id)::int as count
     from generate_series(
         date_trunc('month', current_date) - interval '5 months',
         date_trunc('month', current_date),
         interval '1 month'
     ) as months(month_start)
     left join profiles
       on profiles.created_at >= months.month_start
      and profiles.created_at < months.month_start + interval '1 month'
     group by months.month_start order by months.month_start"
)->fetchAll();

Response::json([
    'pets_by_species' => $pets,
    'appointments_by_status' => $appointments,
    'vaccination_status' => $vaccinations,
    'articles_by_category' => $articles,
    'signups_per_month' => $signups,
]);
