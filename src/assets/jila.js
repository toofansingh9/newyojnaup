// District picker in the notice bar: shows the chosen district's line and remembers it on this phone.
(function () {
  var sel = document.querySelector("[data-jila]");
  var msg = document.querySelector("[data-jila-msg]");
  if (!sel || !msg) return;
  var KEY = "nyu-jila";
  function show(j) {
    msg.textContent = j
      ? j + " ज़िले की महिलाएं भी फॉर्म इसी सरकारी पोर्टल पर भरें। मदद चाहिए तो अपने ब्लॉक दफ़्तर या जन सेवा केंद्र (CSC) जाएं, किसी को फीस न दें।"
      : "";
  }
  var saved = "";
  try { saved = localStorage.getItem(KEY) || ""; } catch (e) { /* storage blocked: picker still works for this page */ }
  if (saved) { sel.value = saved; show(sel.value); }
  sel.addEventListener("change", function () {
    show(sel.value);
    try { localStorage.setItem(KEY, sel.value); } catch (e) { /* storage blocked */ }
  });
})();
