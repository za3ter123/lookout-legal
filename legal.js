/* Lookout legal docs — TOC builder, active-section highlight, back-to-top.
   Vanilla, no dependencies. Progressive enhancement: if JS is off the
   document still reads fine (headings keep their ids; nav still works). */
(function () {
  "use strict";

  var article = document.querySelector(".article");
  if (!article) return;

  /* Collect existing section headings (ids already in the markup).
     We read their text from the DOM — never hardcode titles. */
  var headings = Array.prototype.slice.call(
    article.querySelectorAll("h2[id], h3[id]")
  );
  if (!headings.length) return;

  function headingText(h) {
    return (h.textContent || "").trim();
  }

  /* Build a <ul> of links from the headings. */
  function buildList() {
    var ul = document.createElement("ul");
    ul.className = "toc__list";
    headings.forEach(function (h) {
      var li = document.createElement("li");
      var a = document.createElement("a");
      a.className = "toc__link";
      a.href = "#" + h.id;
      a.textContent = headingText(h);
      a.dataset.target = h.id;
      if (h.tagName.toLowerCase() === "h3") {
        a.style.paddingLeft = "26px";
      }
      li.appendChild(a);
      ul.appendChild(li);
    });
    return ul;
  }

  /* Fill the desktop sticky TOC and the mobile collapsible TOC. */
  var desktopMount = document.querySelector("[data-toc='desktop']");
  var mobileMount = document.querySelector("[data-toc='mobile']");
  var allLinks = [];

  function mountInto(node) {
    if (!node) return;
    var list = buildList();
    node.appendChild(list);
    allLinks = allLinks.concat(
      Array.prototype.slice.call(list.querySelectorAll(".toc__link"))
    );
  }
  mountInto(desktopMount);
  mountInto(mobileMount);

  /* Close the mobile <details> after a link inside it is tapped. */
  if (mobileMount) {
    mobileMount.addEventListener("click", function (e) {
      var link = e.target.closest && e.target.closest(".toc__link");
      if (!link) return;
      var details = mobileMount.closest("details");
      if (details) details.open = false;
    });
  }

  /* Active-section highlight via IntersectionObserver. */
  function setActive(id) {
    allLinks.forEach(function (a) {
      var on = a.dataset.target === id;
      a.classList.toggle("is-active", on);
      if (on) {
        a.setAttribute("aria-current", "true");
      } else {
        a.removeAttribute("aria-current");
      }
    });
  }

  if ("IntersectionObserver" in window) {
    var visible = {};
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            visible[entry.target.id] = entry.intersectionRatio;
          } else {
            delete visible[entry.target.id];
          }
        });
        /* Choose the topmost heading currently in the activation band. */
        var best = null;
        var bestTop = Infinity;
        headings.forEach(function (h) {
          if (visible[h.id] != null) {
            var top = h.getBoundingClientRect().top;
            if (top < bestTop) {
              bestTop = top;
              best = h.id;
            }
          }
        });
        if (best) setActive(best);
      },
      {
        /* Activation band sits just below the sticky header. */
        rootMargin: "-96px 0px -65% 0px",
        threshold: [0, 1]
      }
    );
    headings.forEach(function (h) {
      observer.observe(h);
    });
  }

  /* Highlight whatever section the URL hash points at on load. */
  if (location.hash) {
    var initial = document.getElementById(location.hash.slice(1));
    if (initial && initial.id) setActive(initial.id);
  } else if (headings[0]) {
    setActive(headings[0].id);
  }

  /* Back-to-top button. */
  var toTop = document.querySelector(".to-top");
  if (toTop) {
    var showAfter = 600;
    var ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        toTop.classList.toggle("is-visible", window.scrollY > showAfter);
        ticking = false;
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    toTop.addEventListener("click", function () {
      var reduce = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      window.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
      /* Move focus to the top of the page for keyboard users. */
      var skip = document.querySelector(".skip-link");
      if (skip) skip.focus({ preventScroll: true });
    });
  }
})();
