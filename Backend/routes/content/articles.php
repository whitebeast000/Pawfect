<?php
// GET /articles          - all published articles
// GET /articles/{id}     - one published article (with its full text)
// (needs the token; the admin writes the articles)

Auth::require();
$db = Database::pdo();

if (isset($params['id'])) {
    $stmt = $db->prepare("select id, title, category, summary, content, image_url, published_on
                          from articles where id = :id and status = 'published'");
    $stmt->execute(['id' => (int) $params['id']]);
    $article = $stmt->fetch();
    if (!$article) {
        Response::error('Article not found.', 404);
    }
    Response::json(['item' => $article]);
}

$rows = $db->query("select id, title, category, summary, image_url, published_on
                    from articles where status = 'published' order by published_on desc, id desc")->fetchAll();
Response::json(['items' => $rows]);
