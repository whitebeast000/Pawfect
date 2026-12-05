const articlesBody = document.getElementById("articlesBody");
const searchInput = document.getElementById("searchInput");
const statusFilter = document.getElementById("statusFilter");
const modal = document.getElementById("articleModal");
const modalTitle = document.getElementById("modalTitle");
const titleInput = document.getElementById("titleInput");
const categoryInput = document.getElementById("categoryInput");
const summaryInput = document.getElementById("summaryInput");
const contentInput = document.getElementById("contentInput");
const statusInput = document.getElementById("statusInput");
let articles = [];
let editingId = null;

function renderArticles() {
  const term = searchInput.value.trim().toLowerCase();
  const status = statusFilter.value;
  const matchingArticles = articles.filter(article => {
    const text = `${article.title} ${article.author_name}`.toLowerCase();
    return text.includes(term) && (status === "all" || article.status === status);
  });

  articlesBody.replaceChildren();
  if (!matchingArticles.length) {
    const row = document.createElement("tr");
    const empty = createCell("No articles found.", "", "empty");
    empty.colSpan = 6;
    row.appendChild(empty);
    articlesBody.appendChild(row);
    return;
  }

  matchingArticles.forEach(article => {
    const row = document.createElement("tr");
    const titleCell = document.createElement("td");
    titleCell.dataset.label = "Title";
    const title = document.createElement("div");
    title.className = "cell-main";
    title.textContent = article.title;
    const summary = document.createElement("div");
    summary.className = "cell-sub";
    summary.textContent = article.summary || "";
    titleCell.append(title, summary);

    const statusCell = document.createElement("td");
    statusCell.dataset.label = "Status";
    const published = article.status === "published";
    statusCell.appendChild(createBadge(published ? "Published" : "Draft", published ? "green" : "grey"));

    const actionsCell = document.createElement("td");
    actionsCell.dataset.label = "Actions";
    const actions = document.createElement("div");
    actions.className = "row-actions";
    [
      ["edit", "btn btn-outline btn-small", "Edit"],
      ["publish", "btn btn-outline btn-small", published ? "Unpublish" : "Publish"],
      ["delete", "btn btn-danger btn-small", "Delete"]
    ].forEach(([action, className, label]) => {
      const button = document.createElement("button");
      button.className = className;
      button.dataset.action = action;
      button.dataset.id = article.id;
      button.textContent = label;
      actions.appendChild(button);
    });
    actionsCell.appendChild(actions);

    row.append(
      titleCell,
      createCell(article.category, "Category"),
      createCell(article.author_name, "Author"),
      createCell(formatDate(article.published_on), "Published"),
      statusCell,
      actionsCell
    );
    articlesBody.appendChild(row);
  });
}

function openModal(article) {
  editingId = article ? article.id : null;
  modalTitle.textContent = article ? "Edit article" : "New article";
  titleInput.value = article ? article.title : "";
  categoryInput.value = article ? article.category : "All";
  summaryInput.value = article ? article.summary || "" : "";
  contentInput.value = article ? article.content || "" : "";
  statusInput.value = article ? article.status : "draft";
  modal.classList.add("open");
}

function closeModal() {
  modal.classList.remove("open");
}

async function loadArticles() {
  try {
    const data = await adminApi("/admin/articles");
    articles = data.items;
    renderArticles();
  } catch (error) {
    showAdminError(error, "Could not load articles.");
  }
}

async function saveArticle() {
  const title = titleInput.value.trim();
  if (title.length < 3 || title.length > 120) {
    window.alert("The title must be between 3 and 120 characters.");
    return;
  }
  if (summaryInput.value.length > 200) {
    window.alert("The summary must be 200 characters or fewer.");
    return;
  }
  if (contentInput.value.length > 30000) {
    window.alert("The article text must be 30000 characters or fewer.");
    return;
  }

  const body = {
    title,
    category: categoryInput.value,
    summary: summaryInput.value.trim(),
    content: contentInput.value,
    status: statusInput.value
  };
  try {
    await adminApi(editingId === null ? "/admin/articles" : `/admin/articles/${encodeURIComponent(editingId)}`, {
      method: editingId === null ? "POST" : "PUT",
      body
    });
    closeModal();
    await loadArticles();
  } catch (error) {
    showAdminError(error, "Could not save this article.");
  }
}

articlesBody.addEventListener("click", async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const article = articles.find(item => String(item.id) === button.dataset.id);
  if (!article) return;

  if (button.dataset.action === "edit") {
    openModal(article);
    return;
  }

  if (button.dataset.action === "publish") {
    try {
      await adminApi(`/admin/articles/${encodeURIComponent(article.id)}`, {
        method: "PUT",
        body: { status: article.status === "published" ? "draft" : "published" }
      });
      await loadArticles();
    } catch (error) {
      showAdminError(error, "Could not change the article status.");
    }
    return;
  }

  if (button.dataset.action === "delete") {
    if (!confirmAction(`Delete "${article.title}"?`)) return;
    try {
      await adminApi(`/admin/articles/${encodeURIComponent(article.id)}`, { method: "DELETE" });
      await loadArticles();
    } catch (error) {
      showAdminError(error, "Could not delete this article.");
    }
  }
});

document.getElementById("newArticleBtn").addEventListener("click", () => openModal(null));
document.getElementById("saveArticleBtn").addEventListener("click", saveArticle);
document.getElementById("cancelArticleBtn").addEventListener("click", closeModal);
modal.addEventListener("click", event => {
  if (event.target === modal) closeModal();
});
searchInput.addEventListener("input", renderArticles);
statusFilter.addEventListener("change", renderArticles);
loadArticles();
