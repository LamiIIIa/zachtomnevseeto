import { initMutualPromotion } from "../components/mutual-promotion.js";
import { initScrollablePostTables } from "../components/post-components/tables-in-posts.js";
import { initQuoteSelection } from "../components/post-components/quote-selection.js";
import { initCaatzReactions } from "../components/post-components/caatz-reactions.js";
import { MOBILE_LAYOUT_QUERY } from "../config/layout.js";

export function initTopicView({ main, topicId }) {
  main?.classList.add("forum-design-topic");
  if (topicId !== null) main?.setAttribute("data-topic-id", String(topicId));

  main?.querySelectorAll('.post[id^="p"]').forEach((post, index) => {
    post.dataset.postIndex = String(index);
  });

  initTopicTools(main);
  initMobileTopicUserLinks(main);
  initEditorPreviewControls(main);
  initMutualPromotion(main);
  initScrollablePostTables(main ?? document);
  initQuoteSelection(main);
  initCaatzReactions(main, topicId);
}

function initMobileTopicUserLinks(main) {
  if (!main || main.dataset.mobileTopicUserLinksReady === "true") return;

  const mobileLayout = window.matchMedia(MOBILE_LAYOUT_QUERY);
  const originalParents = new WeakMap();

  const updatePlacement = (root = main) => {
    const topicUserLinks = [];

    if (root.matches?.(".post-author #tuser")) topicUserLinks.push(root);
    topicUserLinks.push(
      ...(root.querySelectorAll?.(".post-author #tuser") ?? []),
    );

    topicUserLinks.forEach((topicUserLink) => {
      const currentAuthor = topicUserLink.closest(".pa-author");

      if (currentAuthor) originalParents.set(topicUserLink, currentAuthor);

      const author = originalParents.get(topicUserLink);
      const authorList = author?.parentElement;

      if (!author || !authorList?.matches("ul")) return;

      const target = mobileLayout.matches ? authorList : author;

      if (topicUserLink.parentElement !== target) target.append(topicUserLink);
    });
  };

  updatePlacement();

  const observer = new MutationObserver((mutations) => {
    mutations.forEach(({ addedNodes }) => {
      addedNodes.forEach((node) => {
        if (node instanceof Element) updatePlacement(node);
      });
    });
  });

  observer.observe(main, { childList: true, subtree: true });
  mobileLayout.addEventListener?.("change", () => updatePlacement());
  main.dataset.mobileTopicUserLinksReady = "true";
}

function initTopicTools(main) {
  if (!main || main.dataset.topicToolsReady === "true") return;

  const moderation = main.querySelector("#topic-modmenu");
  const search = main.querySelector("#s-block");

  if (!moderation || !search) return;

  const searchButton = search.querySelector("#isk");

  if (searchButton) searchButton.value = "\ue095";

  const toolbar = document.createElement("div");

  toolbar.className = "topic-tools-row";
  toolbar.setAttribute("aria-label", "Инструменты темы");
  moderation.before(toolbar);
  toolbar.append(moderation, search);
  main.dataset.topicToolsReady = "true";
}

function initEditorPreviewControls(main) {
  if (!main || main.dataset.previewControlsReady === "true") return;

  const toggle = main.querySelector("#post #togglePreview");
  const counter = main.querySelector(
    "#post #plng, #post .editor-character-count"
  );
  const fieldset = toggle?.closest("fieldset");
  const legend = fieldset?.querySelector(":scope > legend");

  if (!toggle || !counter || !fieldset || !legend) return;

  const controls = document.createElement("div");

  controls.className = "editor-preview-controls";
  legend.after(controls);
  controls.append(toggle, counter);
  main.dataset.previewControlsReady = "true";
}
