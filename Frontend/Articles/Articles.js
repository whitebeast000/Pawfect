// Articles.js - the pet care guide cards, loaded from the backend
// (the admin writes the articles on the Admin > Articles page)

const container = document.getElementById("articles-container");
const template = document.getElementById("article-template");
const tabs = document.querySelector(".Articles-list");
let articles = [];

function renderArticles(category) {
    container.replaceChildren();

    const matchingArticles = category === "All"
        ? articles
        : articles.filter(article => article.category === category);

    if (matchingArticles.length === 0) {
        const empty = document.createElement("p");
        empty.style.cssText = "grid-column: 1 / -1; color: #8f6b64;";
        empty.textContent = category === "All"
            ? "No articles have been published yet."
            : "No articles in this category yet.";
        container.appendChild(empty);
        return;
    }

    matchingArticles.forEach(article => {
        const card = template.content.cloneNode(true);

        card.querySelector(".article-category").textContent = article.category;
        card.querySelector(".article-title").textContent = article.title;
        card.querySelector(".article-description").textContent = article.summary || "";

        const image = card.querySelector(".article-image");
        image.src = article.image_url || "../Images/nav_bottom.jfif";
        image.alt = article.title;

        const link = `Article_details/ArticleDetails.html?id=${article.id}`;
        card.querySelector(".read-more").href = link;

        const articleCard = card.querySelector(".article-card");
        if (articleCard) {
            articleCard.style.cursor = "pointer";
            articleCard.addEventListener("click", event => {
                if (event.target.closest("a, button")) return;
                window.location.href = link;
            });
        }

        container.appendChild(card);
    });
}

tabs.addEventListener("click", event => {
    const tab = event.target.closest("li[id]");
    if (!tab || !tabs.contains(tab)) return;

    tabs.querySelectorAll("li").forEach(item => item.classList.toggle("active", item === tab));
    renderArticles(tab.id === "all" ? "All" : tab.id);
});

PawfectApi.request("/articles", { auth: true }).then(function (data) {
    articles = data.items;
    const activeTab = tabs.querySelector("li.active");
    renderArticles(activeTab && activeTab.id !== "all" ? activeTab.id : "All");
}).catch(function (error) {
    PawfectData.banner("Could not load the articles: " + error.message);
});
