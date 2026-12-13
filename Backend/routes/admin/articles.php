<?php
declare(strict_types=1);

$admin = Auth::requireAdmin();
$db = Database::pdo();
$id = $params['id'] ?? null;

// Automatically select an image based on the article category.
$imageForCategory = [
    'All' => '../Images/All.jpg',
    'Dogs' => '../Images/Dog.jpg',
    'Cats' => '../Images/Cat.jpg',
    'Rabbits' => '../Images/Rabbit.jpg',
    'Birds' => '../Images/Birds.jpg',
];

// Load all articles for the admin panel.
if ($_SERVER['REQUEST_METHOD'] === 'GET' && $id === null) {
    $rows = $db->query(
        'select articles.id, articles.title, articles.category, articles.summary,
                articles.content, articles.image_url, articles.status, articles.published_on,
                articles.created_at, coalesce(profiles.full_name, \'Former admin\') as author_name
         from articles left join profiles on profiles.id = articles.author_id
         order by articles.created_at desc, articles.id desc'
    )->fetchAll();

    Response::json(['items' => $rows]);
}

$body = Request::json();
$allowedCategories = ['All', 'Dogs', 'Cats', 'Rabbits', 'Birds'];
$allowedStatuses = ['draft', 'published'];
$fields = [];

foreach (['title', 'category', 'summary', 'content', 'status'] as $field) {
    if ($_SERVER['REQUEST_METHOD'] === 'POST' || array_key_exists($field, $body)) {
        $value = array_key_exists($field, $body)
            ? $body[$field]
            : match ($field) {
                'category' => 'All',
                'summary', 'content' => '',
                'status' => 'draft',
                default => null,
            };

        if (!is_string($value)) {
            Response::error(ucfirst($field) . ' must be text.');
        }

        $value = trim($value);

        if ($field === 'title' && (textLength($value) < 3 || textLength($value) > 120)) {
            Response::error('The title must be between 3 and 120 characters.');
        }

        if ($field === 'category' && !in_array($value, $allowedCategories, true)) {
            Response::error('Choose a valid article category.');
        }

        if ($field === 'summary' && textLength($value) > 200) {
            Response::error('The summary must be 200 characters or fewer.');
        }

        if ($field === 'content' && textLength($value) > 30000) {
            Response::error('The article text must be 30000 characters or fewer.');
        }

        if ($field === 'status' && !in_array($value, $allowedStatuses, true)) {
            Response::error('Choose draft or published for the article status.');
        }

        $fields[$field] = $value;
    }
}

// Create a new article.
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    foreach (['title', 'category', 'summary', 'content', 'status'] as $field) {
        if (!array_key_exists($field, $fields)) {
            $fields[$field] = match ($field) {
                'category' => 'All',
                'status' => 'draft',
                default => '',
            };
        }
    }

    // Assign the category image automatically.
    $fields['image_url'] = $imageForCategory[$fields['category']];

    $stmt = $db->prepare(
        'insert into articles
            (author_id, title, category, summary, content, image_url, status, published_on)
         values
            (:author_id, :title, :category, :summary, :content, :image_url, :status,
             case when :published_status = \'published\' then current_date else null end)
         returning id, title, category, summary, content, image_url, status, published_on'
    );

    $stmt->execute($fields + [
        'author_id' => $admin['id'],
        'published_status' => $fields['status'],
    ]);

    Response::json(['item' => $stmt->fetch()], 201);
}

if ($id === null) {
    Response::error('Route not found.', 404);
}

$articleId = filter_var($id, FILTER_VALIDATE_INT, ['options' => ['min_range' => 1]]);

if ($articleId === false) {
    Response::error('That article could not be found.', 404);
}

// Update an existing article.
if ($_SERVER['REQUEST_METHOD'] === 'PUT') {
    if (!$fields) {
        Response::error('Provide at least one article field to update.');
    }

    // Change the image automatically if the category changes.
    if (array_key_exists('category', $fields)) {
        $fields['image_url'] = $imageForCategory[$fields['category']];
    }

    $set = [];
    $values = ['id' => $articleId, 'author_id' => $admin['id']];

    foreach ($fields as $field => $value) {
        $set[] = "$field = :$field";
        $values[$field] = $value;
    }

    $set[] = 'author_id = :author_id';

    if (isset($fields['status']) && $fields['status'] === 'published') {
        $set[] = 'published_on = coalesce(published_on, current_date)';
    }

    $stmt = $db->prepare(
        'update articles set ' . implode(', ', $set) . '
         where id = :id
         returning id, title, category, summary, content, image_url, status, published_on'
    );

    $stmt->execute($values);
    $article = $stmt->fetch();

    if (!$article) {
        Response::error('That article could not be found.', 404);
    }

    Response::json(['item' => $article]);
}

// Delete an article.
if ($_SERVER['REQUEST_METHOD'] === 'DELETE') {
    $stmt = $db->prepare('delete from articles where id = :id');
    $stmt->execute(['id' => $articleId]);

    if ($stmt->rowCount() === 0) {
        Response::error('That article could not be found.', 404);
    }

    Response::json(['deleted' => true]);
}

Response::error('Route not found.', 404);
