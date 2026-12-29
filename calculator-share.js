/* Self-service links: static HTML only, never includes a visitor's entered values. */
(function () {
  "use strict";
  const main = document.querySelector("main.calc-page");
  const heading = main?.querySelector("h1");
  const url = document.querySelector('link[rel="canonical"]')?.getAttribute("href") || "";
  if (!heading || !/^https:\/\/calculatics\.com\/[a-z0-9-]+-calculator$/.test(url) ||
      main.querySelector(".calculator-share")) return;
  const name = heading.textContent.trim();
  if (!name) return;
  const escape = value => String(value).replace(/[&<>"']/g, char =>
    ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"})[char]);
  const title = escape(name), link = escape(url);
  const category = main.querySelector(".backlink")?.getAttribute("href")?.replace(/^\//,"").replace(/\.html$/,"");
  const colors = {finance:"#166534",property:"#1d4ed8",cars:"#b91c1c",energy:"#854d0e",business:"#6d28d9",ai:"#be185d",investing:"#0f766e",metals:"#85550b",crypto:"#c2410c",trading:"#4338ca"};
  const accent = colors[category] || "#334155";
  const fields = [];
  for (const label of main.querySelectorAll("label")) {
    const clone = label.cloneNode(true);
    clone.querySelectorAll('input,select,textarea,button,small,.hint,.help,svg,[aria-hidden="true"]').forEach(el => el.remove());
    const text = clone.textContent.trim().replace(/\s+/g," ");
    if (text && text.length <= 45 && !fields.includes(text)) fields.push(text);
    if (fields.length === 2) break;
  }
  while (fields.length < 2) fields.push(fields.length ? "Your results" : "Your inputs");
  const aria = escape("Open " + name + " on Calculatics.com");
  const base = "font-family:system-ui,-apple-system,Segoe UI,sans-serif;line-height:1.4;box-sizing:border-box;text-decoration:none;";
  const top = '<span style="display:block;color:'+accent+';font-size:12px;font-weight:700;">Calculatics.com</span>';
  const cta = '<span style="display:block;background:'+accent+';color:white;text-align:center;border-radius:8px;padding:11px 10px;font-size:14px;font-weight:700;">Open free calculator &rarr;</span>';
  const fieldPreview = fields.map(field => '<span style="display:block;flex:1 1 0;min-width:0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px;color:#475569;font-size:12px;overflow-wrap:anywhere;">'+escape(field)+'<span style="display:block;margin-top:5px;color:#64748b;font-size:17px;" aria-hidden="true">&mdash;</span></span>').join("");
  const formats = {
    text: '<a href="'+link+'">'+title+' &ndash; Calculatics.com</a>',
    button: '<a href="'+link+'" aria-label="'+aria+'" style="'+base+'display:inline-block;max-width:100%;background:'+accent+';color:white;border-radius:10px;padding:12px 16px;font-weight:700;font-size:14px;overflow-wrap:anywhere;">'+title+' &rarr;<span style="display:block;font-size:11px;font-weight:500;margin-top:3px;">Calculatics.com</span></a>',
    card: '<a href="'+link+'" aria-label="'+aria+'" style="'+base+'display:block;max-width:360px;width:100%;padding:16px;border:1px solid #d9e0e9;border-radius:14px;background:#fff;color:#111827;box-shadow:0 3px 12px rgba(15,23,42,.07);overflow-wrap:anywhere;">'+top+'<span style="display:block;font-size:19px;font-weight:750;margin:8px 0 12px;color:#111827;">'+title+'</span><span aria-hidden="true" style="display:flex;gap:8px;margin-bottom:12px;">'+fieldPreview+'</span>'+cta+'</a>'
  };

  const style = document.createElement("link");
  style.rel = "stylesheet"; style.href = "/calculator-share.css?v=20261224";
  document.head.append(style);

  const details = document.createElement("details");
  details.className = "calculator-share";
  details.innerHTML = '<summary>Share or link to this calculator</summary>' +
    '<div class="calculator-share-body"><p>Choose a link for a website, blog or resource page. All formats open the full calculator on Calculatics.com.</p>' +
    '<fieldset class="calculator-share-options"><legend>Link format</legend>' +
    '<label><input type="radio" name="calculatics-share-format" value="text"> Text link</label>' +
    '<label><input type="radio" name="calculatics-share-format" value="button"> Branded button</label>' +
    '<label><input type="radio" name="calculatics-share-format" value="card" checked> Calculator card</label></fieldset>' +
    '<div class="calculator-share-preview" aria-label="Link preview"></div>' +
    '<label class="calculator-share-code-label" for="calculatics-share-code">HTML code</label>' +
    '<textarea id="calculatics-share-code" readonly rows="4" spellcheck="false" aria-label="HTML code to paste into your website"></textarea>' +
    '<div class="calculator-share-actions"><button type="button" data-copy="html">Copy HTML</button><button type="button" data-copy="url">Copy URL</button></div>' +
    '<p class="calculator-share-status" role="status" aria-live="polite"></p></div>';

  const preview = details.querySelector(".calculator-share-preview");
  const output = details.querySelector("textarea");
  const status = details.querySelector(".calculator-share-status");
  function render(format) {
    const html = formats[format] || formats.card;
    preview.innerHTML = html; // All dynamic strings are escaped, and only the canonical URL is accepted.
    output.value = html;
    status.textContent = "";
  }
  details.querySelectorAll('input[type="radio"]').forEach(el => el.addEventListener("change", () => render(el.value)));
  details.querySelectorAll("[data-copy]").forEach(button => button.addEventListener("click", async () => {
    const isUrl = button.dataset.copy === "url";
    const value = isUrl ? url : output.value;
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard unavailable");
      await navigator.clipboard.writeText(value);
      status.textContent = isUrl ? "Link copied." : "HTML copied.";
    } catch (_) {
      if (isUrl) { status.textContent = "Copy this link manually: " + url; }
      else { output.focus(); output.select(); status.textContent = "Select and copy the highlighted HTML code."; }
    }
  }));
  render("card");
  const results = main.querySelector(".outlined-results");
  if (results) {
    // Keep the results and share panel together in the existing responsive layout.
    const stack = document.createElement("div");
    stack.className = "calculator-result-stack";
    results.before(stack);
    stack.append(results, details);
  } else {
    (heading.closest(".container") || main).append(details);
  }
})();
