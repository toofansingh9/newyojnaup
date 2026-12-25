// CM Kamal eligibility checker: one question at a time, mirrors the portal's self-declaration.
(function () {
  "use strict";

  var PORTAL = "https://cmkamal.up.gov.in/";
  // stop: the answer that rules the applicant out; warn: the answer that only needs care
  var QUESTIONS = [
    { q: "क्या आप उत्तर प्रदेश की रहने वाली हैं और आपका नाम यूपी की वोटर लिस्ट में है?",
      hint: "वोटर कार्ड अभी नहीं बना है पर Form-6 भर चुकी हैं, तो भी हां चुनें।",
      stop: "no", why: "फॉर्म की पहली घोषणा यही है कि आप यूपी की निवासी हैं और यूपी की वोटर लिस्ट में आपका नाम है।" },
    { q: "क्या आपकी उम्र 18 से 60 साल के बीच है?",
      hint: "अब तक यही बताया गया है कि उम्र 1 जनवरी 2027 के हिसाब से गिनी जाएगी।",
      stop: "no", why: "घोषित नियमों में 18 से 60 साल की महिलाएं ही शामिल हैं।" },
    { q: "क्या आप या आपके पति की कमाई पर इनकम टैक्स कटता या जमा होता है?",
      hint: "सिर्फ़ PAN कार्ड होना, या शून्य टैक्स का रिटर्न भरना, टैक्स देना नहीं है, ऐसे में 'नहीं' चुनें। शून्य रिटर्न भरा हो तो ब्लॉक में एक बार पूछ भी लें।",
      stop: "yes", why: "फॉर्म में घोषणा करनी होती है कि न आप इनकम टैक्स भरती हैं, न आपके पति।" },
    { q: "क्या आप या आपके परिवार का कोई सदस्य सरकारी नौकरी में है?",
      hint: "केंद्र सरकार, राज्य सरकार, सरकारी उपक्रम या स्थानीय निकाय, कोई भी।",
      stop: "yes", why: "परिवार में किसी की सरकारी नौकरी है तो आप यह फॉर्म नहीं भर सकतीं।" },
    { q: "क्या आप किसी सरकारी विभाग में संविदा, आउटसोर्सिंग या मानदेय पर काम करती हैं?",
      hint: "यह सवाल सिर्फ़ आपके अपने काम का है, परिवार का नहीं।",
      stop: "yes", why: "फॉर्म की घोषणा में संविदा, आउटसोर्सिंग और मानदेय वाला सरकारी काम भी बाहर रखा गया है।" },
    { q: "क्या आप या आपके पति प्रधान, बीडीसी, ज़िला पंचायत सदस्य, पार्षद, विधायक या सांसद जैसे किसी चुने हुए पद पर हैं?",
      hint: "सिर्फ़ ग्राम पंचायत सदस्य (वार्ड मेंबर) हैं, तो 'नहीं' चुनें।",
      stop: "yes", why: "आप या आपके पति ग्राम पंचायत सदस्य के अलावा किसी चुने हुए पद पर हैं, तो आप यह फॉर्म नहीं भर सकतीं।" },
    { q: "क्या आपके परिवार की कोई और महिला इस योजना में फॉर्म भर चुकी है?",
      hint: "परिवार वही गिना जाएगा जो आपकी फैमिली आईडी में दर्ज है। उसी में दर्ज किसी महिला ने फॉर्म भरा हो, तो हां चुनें।",
      stop: "yes", why: "एक परिवार से एक ही महिला आवेदन कर सकती है।" },
    { q: "क्या आपके आधार और वोटर कार्ड में नाम एक जैसा लिखा है?",
      hint: "स्पेलिंग में ज़रा भी फ़र्क हो, तो 'नहीं' चुनें।",
      warn: "no", note: "नाम अलग है तो भी फॉर्म भर सकती हैं। फॉर्म में घोषणा करनी होगी कि दोनों नाम आपके ही हैं, और आधार वाला नाम सही माना जाएगा।" }
  ];

  function el(tag, cls, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text) n.textContent = text;
    return n;
  }

  function mount(root) {
    var answers = [];
    var stage = root.querySelector("[data-stage]");

    function show(i) {
      stage.replaceChildren();
      if (i >= QUESTIONS.length) return result();
      var item = QUESTIONS[i];
      var count = el("p", "checker__count", "सवाल " + (i + 1) + " / " + QUESTIONS.length);
      var bar = el("div", "checker__bar");
      var fill = el("span");
      fill.style.setProperty("--p", String(i / QUESTIONS.length));
      bar.appendChild(fill);
      var q = el("p", "checker__q", item.q);
      q.id = root.id + "-q";
      q.tabIndex = -1;
      var hint = el("p", "checker__hint", item.hint);
      var row = el("div", "checker__answers");
      row.setAttribute("role", "group");
      row.setAttribute("aria-labelledby", q.id);
      [["yes", "हां"], ["no", "नहीं"]].forEach(function (pair) {
        var b = el("button", "choice", pair[1]);
        b.type = "button";
        b.addEventListener("click", function () { answers[i] = pair[0]; show(i + 1); });
        row.appendChild(b);
      });
      stage.append(count, bar, q, hint, row);
      if (i > 0) {
        var back = el("button", "checker__back", "पिछला सवाल");
        back.type = "button";
        back.addEventListener("click", function () { show(i - 1); });
        stage.appendChild(back);
      }
      if (i > 0) q.focus();
    }

    function result() {
      var blocked = QUESTIONS.filter(function (item, i) { return item.stop && answers[i] === item.stop; });
      var notes = QUESTIONS.filter(function (item, i) { return item.warn && answers[i] === item.warn; });
      var box = el("div", "checker__result" + (blocked.length ? " checker__result--no" : ""));
      box.setAttribute("role", "status");
      if (blocked.length) {
        box.appendChild(el("h3", null, "आपके जवाबों के हिसाब से आप इस योजना के लिए पात्र नहीं लगतीं"));
        blocked.forEach(function (item) { box.appendChild(el("p", null, item.why)); });
        box.appendChild(el("p", null, "गलत घोषणा करने पर आवेदन रद्द हो सकता है। अगर लगता है कि आपका मामला अलग है, तो अपने ब्लॉक कार्यालय से पूछ लें।"));
      } else {
        box.appendChild(el("h3", null, "आपके जवाबों के हिसाब से आप फॉर्म भर सकती हैं"));
        box.appendChild(el("p", null, "फॉर्म भरने से पहले पास रखें: आधार, आधार से जुड़ा अपना मोबाइल, वोटर कार्ड या Form-6 का नंबर, और उस बैंक खाते की पासबुक जो आधार से जुड़ा है। पैसा उसी खाते में आता है।"));
        notes.forEach(function (item) { box.appendChild(el("p", null, item.note)); });
        var acts = el("div", "actions");
        var go = el("a", "btn", "सरकारी पोर्टल खोलें");
        go.href = PORTAL;
        go.rel = "noopener";
        var guide = el("a", "btn btn--secondary", "फॉर्म भरने का तरीका");
        guide.href = "/cm-kamal-yojana/#form-kaise-bharen";
        acts.append(go, guide);
        box.appendChild(acts);
      }
      var again = el("button", "checker__back", "दोबारा जांचें");
      again.type = "button";
      again.addEventListener("click", function () { answers = []; show(0); });
      box.appendChild(again);
      stage.appendChild(box);
      box.tabIndex = -1;
      box.focus();
    }

    root.querySelectorAll("[data-static]").forEach(function (n) { n.hidden = true; });
    show(0);
  }

  document.querySelectorAll("[data-checker]").forEach(mount);
})();
