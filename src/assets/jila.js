// District picker in the notice bar: shows the chosen district's line and remembers it on this phone.
(function () {
  var sel = document.querySelector("[data-jila]");
  var msg = document.querySelector("[data-jila-msg]");
  if (!sel || !msg) return;
  var KEY = "nyu-jila";
  function show(j) {
    msg.textContent = "";
    if (!j) return;
    var opt = sel.options[sel.selectedIndex];
    var site = opt && opt.getAttribute("data-site");
    msg.append(j + " ज़िले की महिलाएं कमल योजना का फॉर्म सिर्फ़ cmkamal.up.gov.in पर भरें। मदद के लिए ब्लॉक दफ़्तर या CSC जाएं। योजना की कोई फीस नहीं है।");
    if (site) {
      var a = document.createElement("a");
      a.href = "https://" + site + ".nic.in/";
      a.rel = "noopener";
      a.textContent = site + ".nic.in";
      msg.append(" ज़िले की सरकारी वेबसाइट: ", a, "। ");
    }
    var more = document.createElement("a");
    more.href = "/cm-kamal-yojana/zila-war-jankari/" + (site ? "#" + site : "");
    more.textContent = "ज़िले में कहां पूछें";
    msg.append(more);
  }
  // on the district page, open the block the link points at
  function openHash() {
    var d = location.hash && document.getElementById(location.hash.slice(1));
    if (d && d.tagName === "DETAILS") d.open = true;
  }
  openHash();
  window.addEventListener("hashchange", openHash);
  var saved = "";
  try { saved = localStorage.getItem(KEY) || ""; } catch (e) { /* storage blocked: picker still works for this page */ }
  if (saved) { sel.value = saved; show(sel.value); }
  sel.addEventListener("change", function () {
    show(sel.value);
    try { localStorage.setItem(KEY, sel.value); } catch (e) { /* storage blocked */ }
  });
})();
