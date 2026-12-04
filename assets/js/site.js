// Contact form. With a data-endpoint it posts the fields to that form backend;
// without one it opens the visitor's email app with the message filled in.
(function () {
  var form = document.querySelector("[data-contact-form]");
  if (!form) return;

  var status = form.querySelector("[data-status]");
  var button = form.querySelector('button[type="submit"]');
  var to = form.dataset.email;
  var endpoint = form.dataset.endpoint;

  function say(text) {
    status.textContent = text;
    status.hidden = false;
  }

  function viaEmail(data) {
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
    say("Your email app should now be open with the message ready to send. If nothing opened, write to " + to + ".");
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    var data = new FormData(form);
    if (data.get("_gotcha")) return;

    if (!endpoint) {
      viaEmail(data);
      return;
    }

    button.disabled = true;
    fetch(endpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
      .then(function (response) {
        if (!response.ok) throw new Error("Form backend returned " + response.status);
        form.reset();
        say("Thank you. Your message is on its way, and we will reply by email.");
      })
      .catch(function () {
        viaEmail(data);
      })
      .then(function () {
        button.disabled = false;
      });
  });
})();
