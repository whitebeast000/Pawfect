// ArticleDetails.js - one article, loaded from the backend

// Get the article ID from the URL
const params = new URLSearchParams(window.location.search);
const articleId = Number(params.get("id"));

// Get the article container from HTML
const container = document.getElementById("article-content");

// stops a title from being read as HTML
function escapeHtml(text) {
    const div = document.createElement("div");
    div.textContent = text;
    return div.innerHTML;
}

function showNotFound() {
    container.innerHTML = `
    <h2>Article Not Found</h2>
    <p>The article you are looking for does not exist.</p>
    <a href="../Articles.html">Back to Articles</a>
`;
}

if (!articleId) {
    showNotFound();
} else {
    PawfectApi.request("/articles/" + articleId, { auth: true }).then(function (data) {
        const article = data.item;

        // the article text itself is written by the admin, so it may contain formatting (HTML)
        container.innerHTML = `
    <img
        class="article-image"
        src="${article.image_url || "../../Images/nav_bottom.jfif"}"
        alt="${escapeHtml(article.title)}"
    >

    <span class="article-category">${escapeHtml(article.category)}</span>

    <h1 class="article-title">${escapeHtml(article.title)}</h1>

    <p class="article-description">${escapeHtml(article.summary || "")}</p>

    <div class="article-body">
        ${article.content || ""}
    </div>
`;
    }).catch(function (error) {
        if (error.status === 404) {
            showNotFound();
        } else {
            PawfectData.banner("Could not load the article: " + error.message);
        }
    });
}
