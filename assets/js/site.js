// Liquafilm site script.
//
// 1. Page switching. The photograph and header stay in the document; only the
//    page's <main> is swapped, so the photograph never reloads and the sheet
//    can slide over it with plain CSS transitions. Every page is still a real
//    HTML file: without this script the links simply load the next page.
// 2. The contact form.

(function () {
  var root = document.documentElement;
  var SLIDE_MS = 750; // a little longer than --slide in site.css

  /* ---------- Page switching ---------- */

  function key(url) {
    var u = new URL(url, location.href);
    return u.origin + u.pathname.replace(/index\.html$/, "");
  }

  // Relative URLs stop being valid once the address changes, so pin them down.
  function absolutize(scope, base) {
    scope.querySelectorAll("[href], [src]").forEach(function (el) {
      ["href", "src"].forEach(function (attr) {
        var value = el.getAttribute(attr);
        if (value && !/^(#|mailto:|tel:|data:)/.test(value)) {
          el.setAttribute(attr, new URL(value, base).href);
        }
      });
    });
    scope.querySelectorAll("[srcset]").forEach(function (el) {
      var list = el.getAttribute("srcset").split(",").map(function (entry) {
        var parts = entry.trim().split(/\s+/);
        parts[0] = new URL(parts[0], base).href;
        return parts.join(" ");
      });
      el.setAttribute("srcset", list.join(", "));
    });
  }

  function router() {
    var first = document.querySelector("main.view");
    var navLinks = document.querySelectorAll(".nav a");
    if (!first || !navLinks.length) return;

    absolutize(document.body, location.href);
    var icon = document.querySelector('link[rel="icon"]');
    if (icon) icon.setAttribute("href", icon.href);

    var routes = {};
    navLinks.forEach(function (a) { routes[key(a.href)] = a.href; });

    var pages = {}; // key -> promise of { key, url, title, inner, main }
    var current = {
      key: key(location.href),
      url: location.href,
      title: document.title,
      inner: root.classList.contains("inner"),
      main: first,
    };
    pages[current.key] = Promise.resolve(current);

    var leaving = null;
    var timer = 0;

    function load(url) {
      var k = key(url);
      if (!pages[k]) {
        pages[k] = fetch(url)
          .then(function (response) {
            if (!response.ok) throw new Error("Could not load " + url);
            return response.text().then(function (html) {
              var doc = new DOMParser().parseFromString(html, "text/html");
              var main = document.adoptNode(doc.querySelector("main.view"));
              absolutize(main, response.url);
              return {
                key: k,
                url: url,
                title: doc.title,
                inner: doc.documentElement.classList.contains("inner"),
                main: main,
              };
            });
          })
          .catch(function (error) {
            delete pages[k];
            throw error;
          });
      }
      return pages[k];
    }

    function settle() {
      clearTimeout(timer);
      if (leaving) {
        leaving.remove();
        leaving.removeAttribute("data-state");
        leaving = null;
      }
      root.removeAttribute("data-nav");
    }

    function show(page) {
      settle();
      if (page.main === current.main) return;

      var from = current.main;
      var to = page.main;
      var swap = current.inner && page.inner;

      if (swap) {
        // Same sheet, new content: put the new page underneath and fade the old one off it.
        root.setAttribute("data-nav", "swap");
        from.before(to);
      } else {
        // Start the new page in its hidden position, then let it transition in.
        to.setAttribute("data-state", "out");
        from.after(to);
        void to.offsetWidth;
        to.removeAttribute("data-state");
      }

      root.classList.toggle("inner", page.inner);
      root.classList.toggle("home", !page.inner);
      from.setAttribute("data-state", "out");
      from.removeAttribute("id");
      to.id = "main";
      to.scrollTop = 0;

      document.title = page.title;
      navLinks.forEach(function (a) {
        if (key(a.href) === page.key) a.setAttribute("aria-current", "page");
        else a.removeAttribute("aria-current");
      });

      current = page;
      leaving = from;
      timer = setTimeout(settle, SLIDE_MS);
      to.focus({ preventScroll: true });
    }

    function go(url, push) {
      load(url).then(
        function (page) {
          if (push && page.key !== current.key) history.pushState(null, "", page.url);
          show(page);
        },
        function () { location.href = url; }
      );
    }

    document.addEventListener("click", function (event) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      var link = event.target.closest("a[href]");
      if (!link || link.target || link.hasAttribute("download")) return;
      var url = routes[key(link.href)];
      if (!url) return;
      event.preventDefault();
      go(url, true);
    });

    window.addEventListener("popstate", function () {
      var url = routes[key(location.href)];
      if (url) go(url, false);
      else location.reload();
    });

    // Fetch the other pages ahead of time so a click never waits on the network.
    var warm = function () {
      Object.keys(routes).forEach(function (k) { load(routes[k]).catch(function () {}); });
    };
    if ("requestIdleCallback" in window) requestIdleCallback(warm);
    else setTimeout(warm, 300);
  }

  if (window.fetch && window.DOMParser && window.history && history.pushState && /^https?:$/.test(location.protocol)) {
    router();
  }

  /* ---------- Contact form ----------
     With a data-endpoint the fields are posted to that form backend; without
     one, Send opens the visitor's email app with the message filled in. */

  function viaEmail(form, data) {
    var to = form.dataset.email;
    var lines = [
      data.get("message"),
      "",
      "Name: " + data.get("name"),
      "Email: " + data.get("email"),
    ];
    if (data.get("organization")) lines.push("Organization: " + data.get("organization"));
    lines.push("I am a: " + data.get("role"));

    var url =
      "mailto:" + to +
      "?subject=" + encodeURIComponent("Liquafilm inquiry: " + data.get("role")) +
      "&body=" + encodeURIComponent(lines.join("\n"));

    window.open(url, "_self");
    say(form, "Your email app should now be open with the message ready to send. If nothing opened, write to " + to + ".");
  }

  function say(form, text) {
    var status = form.querySelector("[data-status]");
    status.textContent = text;
    status.hidden = false;
  }

  document.addEventListener("submit", function (event) {
    var form = event.target;
    if (!form.matches || !form.matches("[data-contact-form]")) return;
    event.preventDefault();

    var data = new FormData(form);
    if (data.get("_gotcha")) return;

    var endpoint = form.dataset.endpoint;
    if (!endpoint) {
      viaEmail(form, data);
      return;
    }

    var button = form.querySelector('button[type="submit"]');
    button.disabled = true;
    fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then(function (response) {
        if (!response.ok) throw new Error("Form backend returned " + response.status);
        form.reset();
        say(form, "Thank you. Your message is on its way, and we will reply by email.");
      })
      .catch(function () { viaEmail(form, data); })
      .then(function () { button.disabled = false; });
  });
})();
