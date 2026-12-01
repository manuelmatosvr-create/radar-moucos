/* Publicações Facebook adicionadas manualmente ao Radar Mouçós.
   Para adicionar outra publicação, acrescentar um objeto à lista FACEBOOK_POSTS
   com título, fonte, local e URL individual da publicação. */

(() => {
  "use strict";

  const FACEBOOK_POSTS = [
    {
      id: "daqui-moucos-pedra-casa-antiga",
      title: "Um mistério escondido nas pedras de uma casa antiga em Mouçós",
      source: "Daqui Mouçós",
      location: "Lagares — Mouçós",
      url: "https://www.facebook.com/permalink.php?story_fbid=pfbid0WUai7eTG5hr8uM59xWU1MK4XqBaeb7hZ8sQ7MGFiEywEM2iMuXB18i4BubSwJSWGl&id=61555918657201"
    }
  ];

  const feed = document.querySelector("#feed");
  const tabMessage = document.querySelector("#tabMessage");
  const emptyState = document.querySelector("#emptyState");
  const count = document.querySelector("#countFacebook");
  const search = document.querySelector("#searchInput");

  if (!feed || !tabMessage || !count) return;

  function activeTabIsFacebook() {
    return document.querySelector('.section-tab.active')?.dataset.tab === "facebook";
  }

  function makeCard(post) {
    const card = document.createElement("article");
    card.className = "news-card radar-facebook-card";
    card.dataset.facebookPostId = post.id;

    const meta = document.createElement("div");
    meta.className = "card-meta";

    const tag = document.createElement("span");
    tag.className = "tag";
    tag.textContent = "FACEBOOK · PUBLICAÇÃO PÚBLICA";

    const source = document.createElement("span");
    source.textContent = post.source;

    meta.append(tag, source);

    const title = document.createElement("h3");
    title.textContent = post.title;

    const location = document.createElement("p");
    location.textContent = post.location;

    const embed = document.createElement("div");
    embed.className = "radar-facebook-embed";

    const iframe = document.createElement("iframe");
    const pluginUrl = new URL("https://www.facebook.com/plugins/post.php");
    pluginUrl.searchParams.set("href", post.url);
    pluginUrl.searchParams.set("show_text", "true");
    pluginUrl.searchParams.set("width", "500");
    iframe.src = pluginUrl.toString();
    iframe.title = "Publicação Facebook de " + post.source;
    iframe.loading = "lazy";
    iframe.referrerPolicy = "strict-origin-when-cross-origin";
    iframe.allow = "autoplay; clipboard-write; encrypted-media; picture-in-picture; web-share";
    iframe.allowFullscreen = true;
    embed.append(iframe);

    const fallback = document.createElement("p");
    fallback.className = "radar-facebook-fallback";
    fallback.textContent = "Se a publicação não aparecer acima, abre-a diretamente no Facebook.";

    const link = document.createElement("a");
    link.href = post.url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.className = "radar-facebook-link";
    link.textContent = "ABRIR PUBLICAÇÃO ORIGINAL ↗";

    card.append(meta, title, location, embed, fallback, link);
    return card;
  }

  function renderFacebookPost() {
    if (!activeTabIsFacebook()) return;

    const query = (search?.value || "").trim().toLocaleLowerCase("pt-PT");
    const visiblePosts = FACEBOOK_POSTS.filter(post =>
      [post.title, post.source, post.location].join(" ").toLocaleLowerCase("pt-PT").includes(query)
    );

    tabMessage.hidden = true;
    tabMessage.textContent = "";
    if (emptyState) emptyState.hidden = true;

    // Evitar que o MutationObserver volte a redesenhar os cartões que acabou de inserir.
    const expectedIds = visiblePosts.map(post => post.id);
    const currentIds = [...feed.querySelectorAll(".radar-facebook-card")]
      .map(card => card.dataset.facebookPostId);
    const alreadyRendered = expectedIds.length === currentIds.length &&
      expectedIds.every((id, index) => id === currentIds[index]);

    count.textContent = String(FACEBOOK_POSTS.length);
    if (alreadyRendered) return;

    // Retirar apenas cartões desta extensão, sem tocar nos outros elementos do feed.
    feed.querySelectorAll(".radar-facebook-card").forEach(card => card.remove());
    visiblePosts.forEach(post => feed.appendChild(makeCard(post)));

    if (visiblePosts.length === 0) {
      tabMessage.hidden = false;
      tabMessage.textContent = "Não há publicações Facebook que correspondam à pesquisa.";
    }
  }

  const observer = new MutationObserver(() => {
    if (activeTabIsFacebook()) renderFacebookPost();
  });

  observer.observe(feed, { childList: true });
  document.querySelectorAll(".section-tab").forEach(button => {
    button.addEventListener("click", () => {
      if (button.dataset.tab === "facebook") {
        // A renderização da aplicação principal acontece no mesmo evento;
        // o observador trata de inserir os posts depois dessa atualização.
        queueMicrotask(renderFacebookPost);
      }
    });
  });

  search?.addEventListener("input", () => {
    if (activeTabIsFacebook()) renderFacebookPost();
  });

  // Quando o utilizador abre o site já com o estado inicial, não mostrar
  // a publicação até entrar no separador Facebook.
})();
