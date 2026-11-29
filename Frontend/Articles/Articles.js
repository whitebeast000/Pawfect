// Articles.js - the pet care guide cards, loaded from the backend
// (the admin writes the articles on the Admin > Articles page)

const container = document.getElementById("articles-container");
const template = document.getElementById("article-template");

PawfectApi.request("/articles", { auth: true }).then(function (data) {
    if (data.items.length === 0) {
        const empty = document.createElement("p");
        empty.style.cssText = "grid-column: 1 / -1; color: #8f6b64;";
        empty.textContent = "No articles have been published yet.";
        container.appendChild(empty);
        return;
    }

    data.items.forEach(article => {
        const card = template.content.cloneNode(true);

        card.querySelector(".article-category").textContent = article.category;
        card.querySelector(".article-title").textContent = article.title;
        card.querySelector(".article-description").textContent = article.summary || "";

        const image = card.querySelector(".article-image");
        image.src = article.image_url || "../Images/nav_bottom.jfif";
        image.alt = article.title;

        const link = `Article_details/ArticleDetails.html?id=${article.id}`;
        card.querySelector(".read-more").href = link;

        // Make the entire article card clickable
        const articleCard = card.querySelector(".article-card");

        if (articleCard) {
            articleCard.style.cursor = "pointer";

            articleCard.addEventListener("click", (event) => {

                // Avoid interfering with links and buttons
                if (event.target.closest("a, button")) {
                    return;
                }

                window.location.href = link;
            });
        }

        container.appendChild(card);
    });
}).catch(function (error) {
    PawfectData.banner("Could not load the articles: " + error.message);
});
