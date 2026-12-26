/* ==========================================================================
   مكتب أبحاث للخدمات الأكاديمية — المنظومة التفاعلية للبوابة v3.0
   +15 عاماً من الخبرة | المدونة العلمية | مراصد الباحثين | عضوية نادي الباحثين
   ========================================================================== */

(function () {
  "use strict";

  const WA_NUMBER = "9647717603358";
  const OFFICIAL_EMAIL = "info@abhath-office.com";
  const LEAD_ENDPOINT = "https://formsubmit.co/ajax/info@abhath-office.com";
  const STORAGE_MEMBER_KEY = "abhath_member_v1";
  const STORAGE_SAVED_KEY = "abhath_saved_bag_v1";
  const SESSION_GATE_DISMISSED = "abhath_gate_dismissed_v1";
  const DATA = window.ABHATH_PORTAL_DATA || {};

  // --------------------------------------------------------------------------
  // Toast Helper
  // --------------------------------------------------------------------------
  const toastEl = document.getElementById("portal-toast");
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.hidden = true;
    }, 3400);
  }

  // --------------------------------------------------------------------------
  // State: Member Account & Saved Academic Bag (Articles + Researcher Links)
  // --------------------------------------------------------------------------
  function getMember() {
    try {
      const raw = localStorage.getItem(STORAGE_MEMBER_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (_) {
      return null;
    }
  }

  function saveMember(memberObj) {
    try {
      localStorage.setItem(STORAGE_MEMBER_KEY, JSON.stringify(memberObj));
    } catch (_) {}
  }

  function clearMember() {
    try {
      localStorage.removeItem(STORAGE_MEMBER_KEY);
    } catch (_) {}
  }

  function getSavedBag() {
    try {
      const raw = localStorage.getItem(STORAGE_SAVED_KEY);
      const parsed = raw ? JSON.parse(raw) : { posts: [], links: [] };
      return {
        posts: Array.isArray(parsed.posts) ? parsed.posts : [],
        links: Array.isArray(parsed.links) ? parsed.links : [],
      };
    } catch (_) {
      return { posts: [], links: [] };
    }
  }

  function setSavedBag(bag) {
    try {
      localStorage.setItem(STORAGE_SAVED_KEY, JSON.stringify(bag));
    } catch (_) {}
    syncMemberUI();
  }

  function toggleSavedItem(type, id) {
    const bag = getSavedBag();
    const arr = type === "post" ? bag.posts : bag.links;
    const idx = arr.indexOf(id);
    let added = false;
    if (idx === -1) {
      arr.push(id);
      added = true;
      showToast("تم الحفظ في حقيبتك الأكاديمية ✓");
    } else {
      arr.splice(idx, 1);
      showToast("تمت الإزالة من حقيبتك الأكاديمية");
    }
    setSavedBag(bag);
    renderBlogSection();
    renderLinksDirectory();
    return added;
  }

  // --------------------------------------------------------------------------
  // 1. Mobile Navigation Toggle
  // --------------------------------------------------------------------------
  const menuBtn = document.getElementById("mobile-menu-toggle");
  const primaryNav = document.getElementById("primary-nav");
  function closeMobileMenu() {
    if (!menuBtn || !primaryNav) return;
    primaryNav.classList.remove("open");
    menuBtn.classList.remove("is-open");
    menuBtn.setAttribute("aria-expanded", "false");
  }
  if (menuBtn && primaryNav) {
    menuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = primaryNav.classList.toggle("open");
      menuBtn.classList.toggle("is-open", isOpen);
      menuBtn.setAttribute("aria-expanded", String(isOpen));
    });
    primaryNav.querySelectorAll("a").forEach((link) => {
      link.addEventListener("click", closeMobileMenu);
    });
    document.addEventListener("click", (e) => {
      if (
        primaryNav.classList.contains("open") &&
        !primaryNav.contains(e.target) &&
        !menuBtn.contains(e.target)
      ) {
        closeMobileMenu();
      }
    });
  }

  // --------------------------------------------------------------------------
  // 2. Render 15-Year Heritage Milestones, Disciplines, Testimonials & FAQ
  // --------------------------------------------------------------------------
  const milestonesBox = document.getElementById("heritage-milestones-list");
  if (milestonesBox && Array.isArray(DATA.heritageMilestones)) {
    milestonesBox.innerHTML = DATA.heritageMilestones
      .map(
        (m) => `
        <div class="milestone-item">
          <span class="milestone-year" dir="ltr">${m.year}</span>
          <div>
            <div class="milestone-title">${m.title}</div>
            <div class="milestone-desc">${m.desc}</div>
          </div>
        </div>
      `
      )
      .join("");
  }

  const disciplinesBox = document.getElementById("disciplines-grid-container");
  if (disciplinesBox && Array.isArray(DATA.disciplines)) {
    disciplinesBox.innerHTML = DATA.disciplines
      .map(
        (d) => `
        <article class="discipline-card">
          <div class="discipline-top">
            <span class="discipline-code">قطاع ${d.code}</span>
            <span class="discipline-tags">${d.tags}</span>
          </div>
          <h4 class="discipline-name">${d.name}</h4>
          <p class="discipline-detail">${d.detail}</p>
        </article>
      `
      )
      .join("");
  }

  const testimonialsBox = document.getElementById("testimonials-container");
  if (testimonialsBox && Array.isArray(DATA.testimonials)) {
    testimonialsBox.innerHTML = DATA.testimonials
      .map(
        (t) => `
        <article class="testimonial-card">
          <p class="testimonial-quote">«${t.quote}»</p>
          <div>
            <div class="testimonial-author">${t.author}</div>
            <div class="testimonial-affil">${t.affiliation}</div>
          </div>
        </article>
      `
      )
      .join("");
  }

  const faqBox = document.getElementById("faq-accordion-container");
  if (faqBox && Array.isArray(DATA.faqs)) {
    faqBox.innerHTML = DATA.faqs
      .map(
        (f, i) => `
        <details class="faq-item" id="faq-item-${i}" ${i === 0 ? "open" : ""}>
          <summary class="faq-question">
            <span>${f.q}</span>
            <span class="faq-chevron" aria-hidden="true">▾</span>
          </summary>
          <div class="faq-answer">${f.a}</div>
        </details>
      `
      )
      .join("");
  }

  // --------------------------------------------------------------------------
  // 3. Service Cards -> Pre-select Consultation Form
  // --------------------------------------------------------------------------
  const consultServiceSelect = document.getElementById("consult-service");
  function jumpToConsultation(serviceName) {
    if (consultServiceSelect && serviceName) {
      const exists = Array.from(consultServiceSelect.options).some(
        (opt) => opt.value === serviceName || opt.text === serviceName
      );
      if (!exists) {
        const opt = document.createElement("option");
        opt.value = serviceName;
        opt.textContent = serviceName;
        consultServiceSelect.appendChild(opt);
      }
      consultServiceSelect.value = serviceName;
    }
    const section = document.getElementById("consultation");
    if (section) section.scrollIntoView({ behavior: "smooth" });
  }

  document.querySelectorAll("[data-service]").forEach((btn) => {
    btn.addEventListener("click", () => {
      jumpToConsultation(btn.getAttribute("data-service"));
    });
  });

  // --------------------------------------------------------------------------
  // 4. Interactive Researcher Lab (4 Tools)
  // --------------------------------------------------------------------------
  const labTabs = document.querySelectorAll(".lab-tab");
  const panels = {
    stat: document.getElementById("tab-panel-stat"),
    sample: document.getElementById("tab-panel-sample"),
    scopus: document.getElementById("tab-panel-scopus"),
    timeline: document.getElementById("tab-panel-timeline"),
  };

  labTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      const key = tab.getAttribute("data-tab");
      labTabs.forEach((t) => {
        const active = t === tab;
        t.classList.toggle("active", active);
        t.setAttribute("aria-selected", String(active));
      });
      Object.entries(panels).forEach(([k, panel]) => {
        if (panel) panel.hidden = k !== key;
      });
    });
  });

  // Tool 1: Statistical Test Selection Advisor
  const goalEl = document.getElementById("stat-goal-select");
  const distEl = document.getElementById("stat-dist-select");
  const sampleEl = document.getElementById("stat-sample-select");
  const statOut = document.getElementById("stat-advisor-output");

  function updateStatAdvisor() {
    if (!goalEl || !distEl || !sampleEl || !statOut) return;
    const goal = goalEl.value;
    const dist = distEl.value;
    const sample = sampleEl.value;

    let rec = {
      test: "",
      software: "SPSS / R",
      effect: "Cohen's d",
      justification: "",
    };

    if (goal === "diff2_ind") {
      rec =
        dist === "normal"
          ? {
              test: "اختبار (Independent Samples T-Test)",
              software: "SPSS / R",
              effect: "Cohen's d",
              justification:
                "تم اعتماد اختبار (Independent Samples T-Test) المعلمي لمقارنة متوسطي مجموعتين مستقلتين بعد التحقق من اعتدالية التوزيع الطبيعي للبيانات وفحص تجانس التباين عبر اختبار (Levene's Test).",
            }
          : {
              test: "اختبار مان-ويتني (Mann-Whitney U Test)",
              software: "SPSS / R",
              effect: "Rank-Biserial r",
              justification:
                "تم اعتماد اختبار (Mann-Whitney U) اللامعلمي لمقارنة متوسطات الرتب بين مجموعتين مستقلتين نظراً لطبيعة توزيع البيانات غير المعلمية أو المقياس الرتبي.",
            };
    } else if (goal === "diff2_paired") {
      rec =
        dist === "normal"
          ? {
              test: "اختبار العينات المترابطة (Paired Samples T-Test)",
              software: "SPSS / R",
              effect: "Cohen's dz",
              justification:
                "تم استخدام اختبار (Paired Samples T-Test) لقياس دلالة الفروق بين القياسين القبلي والبعدي لنفس مفردات العينة بعد التحقق من اعتدالية توزيع فروق الدرجات.",
            }
          : {
              test: "اختبار ويلكوكسون للرتب الموقّعة (Wilcoxon Signed-Rank Test)",
              software: "SPSS / R",
              effect: "Matched-Pairs r",
              justification:
                "تم استخدام اختبار (Wilcoxon Signed-Rank) اللامعلمي لمقارنة القياسين القبلي والبعدي لنفس المجموعة لعدم تحقق شرط الاعتدالية المعلمية.",
            };
    } else if (goal === "diff3") {
      rec =
        dist === "normal"
          ? {
              test: "تحليل التباين الأحادي (One-Way ANOVA) مع مقارنات (Tukey / Games-Howell)",
              software: "SPSS / R",
              effect: "Eta Squared (η²)",
              justification:
                "تم اعتماد تحليل التباين الأحادي (One-Way ANOVA) لاختبار دلالة الفروق بين ثلاث مجموعات مستقلة فأكثر، متبوعاً بالمقارنات البعدية لتحديد اتجاه الفروق المعنوية.",
            }
          : {
              test: "اختبار كروسكال-واليس (Kruskal-Wallis H Test)",
              software: "SPSS / R",
              effect: "Epsilon Squared (ε²)",
              justification:
                "تم اعتماد اختبار (Kruskal-Wallis H) اللامعلمي لمقارنة متوسطات الرتب عبر ثلاث مجموعات مستقلة فأكثر لعدم استيفاء شروط التوزيع الطبيعي.",
            };
    } else if (goal === "corr") {
      rec =
        dist === "normal"
          ? {
              test: "معامل ارتباط بيرسون (Pearson Correlation r)",
              software: "SPSS / R",
              effect: "معامل الارتباط r و R²",
              justification:
                "تم استخدام معامل ارتباط بيرسون (Pearson r) لقياس قوة واتجاه العلاقة الخطية بين المتغيرين الكمّيين اللذين يتبعان التوزيع الطبيعي.",
            }
          : {
              test: "معامل ارتباط سبيرمان للرتب (Spearman's rho)",
              software: "SPSS / R",
              effect: "معامل الارتباط ρ",
              justification:
                "تم استخدام معامل ارتباط سبيرمان للرتب (Spearman's rho) لملاءمته للبيانات الرتبية وعدم حساسيته للقيم المتطرفة أو انحراف التوزيع.",
            };
    } else if (goal === "reg") {
      rec =
        dist === "binary"
          ? {
              test: "الانحدار اللوجستي الثنائي (Binary Logistic Regression)",
              software: "SPSS / R",
              effect: "نسب الأرجحية Odds Ratio Exp(B)",
              justification:
                "تم اعتماد نموذج الانحدار اللوجستي الثنائي نظراً لكون المتغير التابع ثنائي الاستجابة، وتقدير الأثر عبر نسب الأرجحية ومؤشر Nagelkerke R².",
            }
          : {
              test: "الانحدار الخطي المتعدد (Multiple Linear Regression) مع فحص VIF",
              software: "SPSS / R",
              effect: "R² المعدّل وحجم الأثر f²",
              justification:
                "تم استخدام الانحدار الخطي المتعدد لاختبار الأثر التنبؤي للمتغيرات المستقلة في المتغير التابع بعد التحقق من غياب التعدد الخطي (VIF < 5) واعتدالية البواقي.",
            };
    } else if (goal === "sem") {
      rec =
        sample === "small" || dist !== "normal"
          ? {
              test: "نمذجة المعادلات البنائية بالمربعات الصغرى الجزئية (PLS-SEM)",
              software: "SmartPLS 4",
              effect: "f² و R² و Q² التنبؤية",
              justification:
                "تم اعتماد منهجية (PLS-SEM) عبر برنامج SmartPLS 4 لكفاءتها العالية في تقدير النماذج المركبة والعلاقات الوسيطة مع أحجام العينات الصغيرة والمتوسطة دون اشتراط الاعتدالية المتعددة الصارمة.",
            }
          : {
              test: "نمذجة المعادلات البنائية القائمة على التغاير (CB-SEM) أو (PLS-SEM)",
              software: "AMOS / SmartPLS 4",
              effect: "مؤشرات المطابقة CFI, TLI, RMSEA",
              justification:
                "مع توفر عينة كبيرة واعتدالية البيانات، يُعتمد (CB-SEM / AMOS) لتأكيد مطابقة النموذج النظري للبيانات، أو (SmartPLS 4) إذا كان الهدف الأساسي تعظيم القدرة التنبؤية للنموذج.",
            };
    } else {
      rec = {
        test: "اختبار مربع كاي للاستقلالية (Chi-Square) أو (Fisher's Exact)",
        software: "SPSS / R",
        effect: "معامل Cramer's V",
        justification:
          "تم استخدام اختبار مربع كاي للاستقلالية لفحص دلالة العلاقة بين المتغيرات الفئوية، مع الاستعانة باختبار Fisher's Exact عند انخفاض التكرارات المتوقعة عن 5.",
      };
    }

    statOut.innerHTML = `
      <div style="font-size:0.82rem;font-weight:700;color:var(--ink-muted);">الاختبار الإحصائي المعتمد أكاديمياً:</div>
      <div class="result-heading">${rec.test}</div>
      <div class="result-meta">
        <span class="meta-chip">البرنامج: ${rec.software}</span>
        <span class="meta-chip">مؤشر حجم الأثر المطلوب في Scopus: ${rec.effect}</span>
      </div>
      <p style="font-size:0.92rem;color:var(--ink-secondary);margin-bottom:1rem;">
        <strong style="color:var(--ink-primary);">نص التبرير المنهجي الجاهز لرسالتك أو يوم المناقشة:</strong><br/>
        «${rec.justification}»
      </p>
      <div class="action-row">
        <button type="button" class="btn btn-primary btn-sm" id="btn-copy-stat-just">نسخ نص التبرير المنهجي</button>
        <a href="https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(
          "السلام عليكم مكتب أبحاث، أرغب باستشارة لتنفيذ التحليل الإحصائي وتفسير النتائج (" +
            rec.test +
            " - " +
            rec.software +
            ")."
        )}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">اطلب تنفيذ هذا التحليل عبر واتساب</a>
      </div>
    `;

    const copyBtn = document.getElementById("btn-copy-stat-just");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(rec.justification).then(() => {
          showToast("تم نسخ نص التبرير المنهجي ✓");
        });
      });
    }
  }

  [goalEl, distEl, sampleEl].forEach((el) => {
    if (el) el.addEventListener("change", updateStatAdvisor);
  });
  updateStatAdvisor();

  // Tool 2: Sample Size Calculator (Stephen Thompson & Cochran)
  const popInput = document.getElementById("sample-pop-input");
  const confSelect = document.getElementById("sample-conf-select");
  const errSelect = document.getElementById("sample-err-select");
  const sampleOut = document.getElementById("sample-size-output");

  function computeSampleSize() {
    if (!popInput || !confSelect || !errSelect || !sampleOut) return;
    const N = Math.max(0, parseInt(popInput.value, 10) || 0);
    const conf = parseFloat(confSelect.value) || 0.95;
    const d = parseFloat(errSelect.value) || 0.05;
    const p = 0.5;
    const zMap = { "0.95": 1.96, "0.99": 2.576, "0.90": 1.645 };
    const z = zMap[confSelect.value] || 1.96;
    const confPct = Math.round(conf * 100);
    const errPct = Math.round(d * 100);

    let n = 0;
    let formulaName = "";
    let paragraph = "";

    if (N > 0) {
      const numerator = N * p * (1 - p);
      const denominator = (N - 1) * ((d * d) / (z * z)) + p * (1 - p);
      n = Math.ceil(numerator / denominator);
      formulaName = "معادلة ستيفن ثامبسون (Stephen Thompson, 2012) للمجتمعات المعلومة";
      paragraph = `تم تحديد الحد الأدنى لحجم العينة الممثلة لمجتمع الدراسة البالغ (${N.toLocaleString("en-US")}) مفردة بالاعتماد على معادلة ستيفن ثامبسون (Thompson, 2012) عند مستوى ثقة (${confPct}%) ودرجة معيارية (Z = ${z}) وهامش خطأ مسموح به (${errPct}%) ونسبة توفر الخاصية (p = 0.50)، ليبلغ حجم العينة المطلوب إحصائياً (${n.toLocaleString("en-US")}) مفردة على الأقل.`;
    } else {
      n = Math.ceil((z * z * p * (1 - p)) / (d * d));
      formulaName = "معادلة كوكران (Cochran, 1977) للمجتمعات الكبيرة أو غير المحددة";
      paragraph = `نظراً لكون حجم مجتمع الدراسة الأصلي كبيراً وغير محدد بدقة، تم احتساب الحد الأدنى لحجم العينة الممثلة وفق معادلة كوكران (Cochran, 1977) عند مستوى ثقة (${confPct}%) ودرجة معيارية (Z = ${z}) وهامش خطأ (${errPct}%)، ليبلغ حجم العينة المطلوب إحصائياً (${n.toLocaleString("en-US")}) مفردة.`;
    }

    const recommendedDist = Math.ceil(n * 1.15);

    sampleOut.innerHTML = `
      <div style="font-size:0.82rem;font-weight:700;color:var(--ink-muted);">الحد الأدنى الإحصائي المعتمد لحجم العينة (n):</div>
      <div class="sample-kpi-row">
        <div class="sample-kpi-number" dir="ltr">${n.toLocaleString("en-US")} مفردة</div>
        <div>
          <div style="font-weight:800;font-size:0.95rem;color:var(--ink-primary);">${formulaName}</div>
          <div style="font-size:0.84rem;color:var(--ink-secondary);">نصيحة ميدانية: يُفضّل توزيع <strong>${recommendedDist.toLocaleString("en-US")}</strong> استبانة (+15% احتياطي) لتعويض الاستبانات غير المكتملة.</div>
        </div>
      </div>
      <p style="font-size:0.92rem;color:var(--ink-secondary);margin-bottom:1rem;">
        <strong style="color:var(--ink-primary);">فقرة التوثيق الجاهزة للفصل الثالث (مجتمع وعينة الدراسة):</strong><br/>
        «${paragraph}»
      </p>
      <div class="action-row">
        <button type="button" class="btn btn-primary btn-sm" id="btn-copy-sample-text">نسخ فقرة توثيق العينة</button>
        <button type="button" class="btn btn-secondary btn-sm" id="btn-consult-sample">طلب تحكيم الأداة والتحليل الإحصائي</button>
      </div>
    `;

    document.getElementById("btn-copy-sample-text")?.addEventListener("click", () => {
      navigator.clipboard.writeText(paragraph).then(() => {
        showToast("تم نسخ فقرة توثيق حجم العينة بنجاح ✓");
      });
    });

    document.getElementById("btn-consult-sample")?.addEventListener("click", () => {
      jumpToConsultation("التحليل الإحصائي وتفسير النتائج (SPSS / SmartPLS / AMOS)");
    });
  }

  [popInput, confSelect, errSelect].forEach((el) => {
    if (el) {
      el.addEventListener("input", computeSampleSize);
      el.addEventListener("change", computeSampleSize);
    }
  });
  computeSampleSize();

  // Tool 3: 10-Point Scopus Readiness Checker
  const SCOPUS_CRITERIA = [
    "التحقق من استمرار فهرسة المجلة برقم ISSN داخل موقع Scopus أو Master Journal List الرسمي.",
    "التأكد من الدخول للرابط الرسمي للمجلة من داخل المستوعب لتجنب المواقع المختطفة (Hijacked).",
    "صياغة الفجوة البحثية (Research Gap) ومساهمة الدراسة بوضوح في ختام المقدمة.",
    "هيكلة الملخص (Abstract) ليشمل الهدف، المنهجية، أبرز النتائج الرقمية، والأهمية ضمن الحد المسموح.",
    "حداثة المراجع المعتمدة (أكثر من 60% من مراجع آخر 5 سنوات من مجلات عالمية محكّمة).",
    "ضبط التوثيق والمراجع والجداول وفق دليل المؤلفين (Guide for Authors) الخاص بالمجلة حرفياً.",
    "تبرير حجم العينة وأداة القياس والإبلاغ عن معاملات الصدق والثبات وحجم الأثر الإحصائي.",
    "مراجعة النص لغوياً وأسلوبياً (Native Academic Editing) وخلوّه من الترجمة الآلية الحرفية.",
    "التحقق من الأصالة العلمية وانخفاض التشابه النصي دون الاعتماد على برامج إعادة الصياغة الآلية.",
    "إعداد رسالة تغطية (Cover Letter) مخصصة لرئيس التحرير تبرز الإضافة العلمية للبحث.",
  ];

  const checklistBox = document.getElementById("scopus-checklist-container");
  const scoreLabel = document.getElementById("scopus-score-label");
  const statusText = document.getElementById("scopus-status-text");
  const progressFill = document.getElementById("scopus-progress-fill");
  const sendScopusWaBtn = document.getElementById("btn-send-scopus-wa");

  function computeScopusScore() {
    let done = 0;
    SCOPUS_CRITERIA.forEach((_, idx) => {
      const cb = document.getElementById(`scopus-cb-${idx}`);
      if (cb && cb.checked) done++;
    });
    const pct = Math.round((done / SCOPUS_CRITERIA.length) * 100);
    if (scoreLabel) {
      scoreLabel.textContent = `درجة جاهزية المخطوطة: ${pct}% (${done} من ${SCOPUS_CRITERIA.length} معايير)`;
    }
    if (progressFill) progressFill.style.width = `${pct}%`;
    if (statusText) {
      if (pct >= 80) {
        statusText.textContent =
          "جاهزية عالية جداً! مخطوطتك قريبة من معايير التقديم لمجلات Q1/Q2 بعد المراجعة النهائية.";
      } else if (pct >= 50) {
        statusText.textContent =
          "جاهزية متوسطة: يُنصح بمعالجة البنود غير المكتملة لتفادي الرفض المباشر من المحرر (Desk Rejection).";
      } else {
        statusText.textContent =
          "تحتاج المخطوطة إلى تدقيق منهجي ولغوي وفحص للمجلة المستهدفة قبل الإرسال.";
      }
    }
    return { done, pct };
  }

  if (checklistBox) {
    checklistBox.innerHTML = SCOPUS_CRITERIA.map(
      (item, idx) => `
      <label class="check-item" for="scopus-cb-${idx}">
        <input type="checkbox" id="scopus-cb-${idx}" />
        <span>${item}</span>
      </label>
    `
    ).join("");
    checklistBox.querySelectorAll("input[type='checkbox']").forEach((cb) => {
      cb.addEventListener("change", computeScopusScore);
    });
  }

  if (sendScopusWaBtn) {
    sendScopusWaBtn.addEventListener("click", () => {
      const { done, pct } = computeScopusScore();
      const msg = `السلام عليكم مكتب أبحاث، أجريت فحص جاهزية البحث للنشر في Scopus عبر موقعكم الرسمي وحصلت على (${pct}% — ${done}/10). أرغب باستشارة لاستكمال جاهزية بحثي للنشر الرصين.`;
      window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(msg)}`, "_blank");
    });
  }

  // Tool 4: Academic Milestone Timeline Planner
  const tlTypeEl = document.getElementById("tl-project-type");
  const tlWeeksEl = document.getElementById("tl-weeks-input");
  const tlOutput = document.getElementById("timeline-output");

  function renderTimeline() {
    if (!tlTypeEl || !tlWeeksEl || !tlOutput) return;
    const totalWeeks = Math.max(3, Math.min(52, parseInt(tlWeeksEl.value, 10) || 12));
    const isPaper = tlTypeEl.value === "paper";

    const phases = isPaper
      ? [
          { pct: 0.2, title: "1. مراجعة الفجوة وهيكلة المخطوطة", desc: "تحديث مراجع السنوات الخمس الأخيرة وضبط تقنية القمع في المقدمة." },
          { pct: 0.25, title: "2. التحليل الإحصائي وتفسير النتائج", desc: "فحص البيانات واستخراج الجداول والأشكال وفق APA وكتابة المناقشة." },
          { pct: 0.25, title: "3. التدقيق اللغوي ومراجعة الأصالة", desc: "تحرير لغوي أكاديمي Native ومراجعة التوثيق وتقليل التشابه النصي." },
          { pct: 0.3, title: "4. فحص المجلة وإعداد Cover Letter والإرسال", desc: "التحقق من فهرسة ISSN وتنسيق قالب المجلة وإدارة التقديم الرسمي." },
        ]
      : [
          { pct: 0.25, title: "1. استكمال الإطار النظري والدراسات السابقة", desc: "الربط النقدي بين الدراسات الحديثة وإبراز الفجوة المعرفية للدراسة." },
          { pct: 0.3, title: "2. الجانب العملي والتحليل الإحصائي", desc: "تحكيم الأداة وفحص الصدق والثبات واستخراج الجداول وتفسير الفرضيات." },
          { pct: 0.25, title: "3. صياغة الاستنتاجات والتدقيق اللغوي الشامل", desc: "ربط النتائج بالدراسات السابقة ومراجعة الرسالة لغوياً وأسلوبياً." },
          { pct: 0.2, title: "4. التنسيق الجامعي وتصميم عرض المناقشة (Viva)", desc: "ضبط الفهارس والمراجع وتجهيز شرائح العرض التقديمي ليوم المناقشة." },
        ];

    let cursor = 1;
    tlOutput.innerHTML = phases
      .map((ph, idx) => {
        const span =
          idx === phases.length - 1
            ? Math.max(1, totalWeeks - cursor + 1)
            : Math.max(1, Math.round(totalWeeks * ph.pct));
        const endWeek = Math.min(totalWeeks, cursor + span - 1);
        const label =
          cursor === endWeek ? `الأسبوع ${cursor}` : `من الأسبوع ${cursor} إلى ${endWeek}`;
        cursor = endWeek + 1;
        return `
        <div class="timeline-step">
          <span class="timeline-date">${label}</span>
          <div style="font-weight:800;font-size:0.96rem;margin-bottom:0.25rem;">${ph.title}</div>
          <div style="font-size:0.86rem;color:var(--ink-secondary);">${ph.desc}</div>
        </div>
      `;
      })
      .join("");
  }

  if (tlTypeEl) tlTypeEl.addEventListener("change", renderTimeline);
  if (tlWeeksEl) tlWeeksEl.addEventListener("input", renderTimeline);
  renderTimeline();

  // --------------------------------------------------------------------------
  // 5. Academic Blog Section + Full Article Reader Modal
  // --------------------------------------------------------------------------
  let activeBlogCat = "all";
  let blogQuery = "";

  const blogCatPillsBox = document.getElementById("blog-category-pills");
  const blogSearchInput = document.getElementById("blog-search-input");
  const blogFeaturedSlot = document.getElementById("blog-featured-slot");
  const blogCardsGrid = document.getElementById("blog-cards-grid");

  function renderBlogPills() {
    if (!blogCatPillsBox || !Array.isArray(DATA.blogCategories)) return;
    blogCatPillsBox.innerHTML = DATA.blogCategories
      .map(
        (c) => `
        <button type="button" class="filter-pill ${c.id === activeBlogCat ? "active" : ""}" id="blog-pill-${c.id}" data-blog-cat="${c.id}">
          ${c.label}
        </button>
      `
      )
      .join("");
    blogCatPillsBox.querySelectorAll("[data-blog-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeBlogCat = btn.getAttribute("data-blog-cat") || "all";
        renderBlogPills();
        renderBlogSection();
      });
    });
  }

  function renderBlogSection() {
    if (!blogCardsGrid || !Array.isArray(DATA.blogPosts)) return;
    const bag = getSavedBag();
    const q = blogQuery.trim().toLowerCase();
    const cardLimit = parseInt(blogCardsGrid.getAttribute("data-limit") || "0", 10);

    const filtered = DATA.blogPosts.filter((p) => {
      const catOk = activeBlogCat === "all" || p.category === activeBlogCat;
      if (!catOk) return false;
      if (!q) return true;
      const hay = `${p.title} ${p.excerpt} ${p.categoryLabel}`.toLowerCase();
      return hay.includes(q);
    });

    // Only use separate featured slot if #blog-featured-slot exists on the page
    const showFeatured = Boolean(blogFeaturedSlot) && activeBlogCat === "all" && !q && filtered.length > 0;
    const featuredPost = showFeatured ? filtered.find((p) => p.featured) || filtered[0] : null;
    let gridPosts = featuredPost
      ? filtered.filter((p) => p.id !== featuredPost.id)
      : filtered;

    if (cardLimit > 0) {
      gridPosts = gridPosts.slice(0, cardLimit);
    }

    if (blogFeaturedSlot) {
      if (featuredPost) {
        const isSaved = bag.posts.includes(featuredPost.id);
        blogFeaturedSlot.innerHTML = `
          <article class="blog-featured-card">
            <div class="blog-featured-media">
              <img src="assets/journal-illustration.jpg" alt="${featuredPost.title}" />
            </div>
            <div class="blog-featured-content">
              <div>
                <div class="blog-meta-row">
                  <span class="blog-cat-badge">مقال مرجعي مميز • ${featuredPost.categoryLabel}</span>
                  <span class="blog-read-meta">${featuredPost.readTime} • ${featuredPost.date}</span>
                </div>
                <h3 class="blog-featured-title">${featuredPost.title}</h3>
                <p class="blog-card-excerpt" style="margin-bottom:0.9rem;">${featuredPost.excerpt}</p>
                <div style="font-size:0.83rem;color:var(--ink-muted);">إعداد: ${featuredPost.author}</div>
              </div>
              <div class="action-row" style="justify-content:space-between;padding-top:0.85rem;border-top:1px solid var(--line-hairline);">
                <button type="button" class="btn btn-primary btn-sm" data-open-post="${featuredPost.id}" id="btn-read-featured-post">
                  قراءة المقال المرجعي كاملاً ←
                </button>
                <button type="button" class="bookmark-btn ${isSaved ? "is-saved" : ""}" data-save-post="${featuredPost.id}">
                  ${isSaved ? "★ محفوظ في حقيبتي" : "☆ حفظ في حقيبتي"}
                </button>
              </div>
            </div>
          </article>
        `;
      } else {
        blogFeaturedSlot.innerHTML = "";
      }
    }

    if (gridPosts.length === 0 && !featuredPost) {
      blogCardsGrid.innerHTML = `
        <div class="empty-filter-state">
          لا توجد مقالات مطابقة لعبارة البحث الحالية.
        </div>
      `;
    } else {
      blogCardsGrid.innerHTML = gridPosts
        .map((post) => {
          const isSaved = bag.posts.includes(post.id);
          return `
            <article class="blog-card">
              <div>
                <div class="blog-meta-row">
                  <span class="blog-cat-badge">${post.categoryLabel}</span>
                  <span class="blog-read-meta">${post.readTime}</span>
                </div>
                <h3 class="blog-card-title"><a href="articles/${post.id}.html" data-open-post="${post.id}">${post.title}</a></h3>
                <p class="blog-card-excerpt">${post.excerpt}</p>
              </div>
              <div class="blog-card-footer">
                <a href="articles/${post.id}.html" class="service-link" data-open-post="${post.id}" id="open-post-${post.id}">
                  اقرأ المقال ←
                </a>
                <button type="button" class="bookmark-btn ${isSaved ? "is-saved" : ""}" data-save-post="${post.id}">
                  ${isSaved ? "★ محفوظ" : "☆ حفظ"}
                </button>
              </div>
            </article>
          `;
        })
        .join("");
    }

    // Bind open & bookmark handlers
    document.querySelectorAll("[data-open-post]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        e.preventDefault();
        openArticleReader(btn.getAttribute("data-open-post"));
      });
    });
    document.querySelectorAll("[data-save-post]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleSavedItem("post", btn.getAttribute("data-save-post"));
      });
    });
  }

  if (blogSearchInput) {
    blogSearchInput.addEventListener("input", () => {
      blogQuery = blogSearchInput.value || "";
      renderBlogSection();
    });
  }

  // Full Article Reader Modal Logic
  const readerModal = document.getElementById("article-reader-modal");
  const closeReaderBtn = document.getElementById("close-article-reader");
  const readerBookmarkBtn = document.getElementById("reader-bookmark-btn");
  const readerShareWaBtn = document.getElementById("reader-share-wa-btn");
  const readerConsultBtn = document.getElementById("reader-consult-cta-btn");
  let currentOpenPost = null;

  function openArticleReader(postId) {
    if (!readerModal || !Array.isArray(DATA.blogPosts)) return;
    const post = DATA.blogPosts.find((p) => p.id === postId);
    if (!post) return;
    currentOpenPost = post;

    document.getElementById("reader-article-cat").textContent = post.categoryLabel;
    document.getElementById("reader-article-readtime").textContent = `${post.readTime} • ${post.date}`;
    document.getElementById("reader-article-title").textContent = post.title;
    document.getElementById("reader-article-byline").textContent = `إعداد: ${post.author} — مكتب أبحاث للخدمات الأكاديمية (بغداد)`;

    const takeawaysEl = document.getElementById("reader-article-takeaways");
    if (takeawaysEl) {
      takeawaysEl.innerHTML = (post.keyTakeaways || [])
        .map((item) => `<li>${item}</li>`)
        .join("");
    }

    const sectionsEl = document.getElementById("reader-article-sections");
    if (sectionsEl) {
      sectionsEl.innerHTML = (post.sections || [])
        .map((sec) => {
          let content = "";
          if (sec.body) content += `<p>${sec.body}</p>`;
          if (Array.isArray(sec.bullets)) {
            content += `<ul>${sec.bullets.map((b) => `<li>${b}</li>`).join("")}</ul>`;
          }
          return `
            <div class="article-section-block">
              <h3>${sec.heading}</h3>
              ${content}
            </div>
          `;
        })
        .join("");
    }

    syncReaderBookmarkBtn();
    readerModal.hidden = false;
    document.body.classList.add("modal-open");
    readerModal.querySelector(".article-modal-card")?.scrollTo(0, 0);

    try {
      history.replaceState(null, "", `#post-${post.id}`);
    } catch (_) {}
  }

  function syncReaderBookmarkBtn() {
    if (!readerBookmarkBtn || !currentOpenPost) return;
    const isSaved = getSavedBag().posts.includes(currentOpenPost.id);
    readerBookmarkBtn.classList.toggle("is-saved", isSaved);
    readerBookmarkBtn.textContent = isSaved ? "★ محفوظ" : "☆ حفظ";
  }

  function closeArticleReader() {
    if (!readerModal) return;
    readerModal.hidden = true;
    document.body.classList.remove("modal-open");
    if (window.location.hash.startsWith("#post-")) {
      try {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch (_) {}
    }
  }

  closeReaderBtn?.addEventListener("click", closeArticleReader);
  readerModal?.addEventListener("click", (e) => {
    if (e.target === readerModal) closeArticleReader();
  });

  readerBookmarkBtn?.addEventListener("click", () => {
    if (!currentOpenPost) return;
    toggleSavedItem("post", currentOpenPost.id);
    syncReaderBookmarkBtn();
  });

  readerShareWaBtn?.addEventListener("click", () => {
    if (!currentOpenPost) return;
    const shareUrl = `${window.location.origin}${window.location.pathname}#post-${currentOpenPost.id}`;
    const text = `مقال علمي مرجعي مفيد من مدونة «مكتب أبحاث للخدمات الأكاديمية»:\n«${currentOpenPost.title}»\n${shareUrl}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank");
  });

  readerConsultBtn?.addEventListener("click", () => {
    const topic = currentOpenPost?.consultTopic;
    closeArticleReader();
    jumpToConsultation(topic);
  });

  // --------------------------------------------------------------------------
  // 6. Important Links for Researchers Hub (#researcher-links)
  // --------------------------------------------------------------------------
  let activeLinkCat = "all";
  let linkQuery = "";
  let showAllLinks = false;

  const linksCatPillsBox = document.getElementById("links-category-pills");
  const linksSearchInput = document.getElementById("links-search-input");
  const linksGridBox = document.getElementById("links-directory-container");
  const toggleAllLinksBtn = document.getElementById("btn-toggle-all-links");

  function renderLinksPills() {
    if (!linksCatPillsBox || !Array.isArray(DATA.linkCategories)) return;
    linksCatPillsBox.innerHTML = DATA.linkCategories
      .map(
        (c) => `
        <button type="button" class="filter-pill ${c.id === activeLinkCat ? "active" : ""}" id="link-pill-${c.id}" data-link-cat="${c.id}">
          ${c.label}
        </button>
      `
      )
      .join("");
    linksCatPillsBox.querySelectorAll("[data-link-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeLinkCat = btn.getAttribute("data-link-cat") || "all";
        renderLinksPills();
        renderLinksDirectory();
      });
    });
  }

  function renderLinksDirectory() {
    if (!linksGridBox || !Array.isArray(DATA.importantLinks)) return;
    const bag = getSavedBag();
    const q = linkQuery.trim().toLowerCase();
    const initialLimit = parseInt(linksGridBox.getAttribute("data-initial-limit") || "0", 10);

    const filtered = DATA.importantLinks.filter((item) => {
      const catOk = activeLinkCat === "all" || item.category === activeLinkCat;
      if (!catOk) return false;
      if (!q) return true;
      const hay = `${item.name} ${item.domain} ${item.desc} ${item.badge} ${item.categoryLabel}`.toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      linksGridBox.innerHTML = `
        <div class="empty-filter-state">
          لم يتم العثور على رابط مطابق للبحث الحالي.
        </div>
      `;
      return;
    }

    const visibleLinks =
      initialLimit > 0 && !showAllLinks && !q && activeLinkCat === "all"
        ? filtered.slice(0, initialLimit)
        : filtered;

    if (toggleAllLinksBtn) {
      toggleAllLinksBtn.textContent = showAllLinks
        ? "عرض أهم 6 منصات فقط"
        : `عرض جميع الروابط المعتمدة (${filtered.length} منصة)`;
    }

    linksGridBox.innerHTML = visibleLinks
      .map((item) => {
        const isSaved = bag.links.includes(item.id);
        return `
          <article class="resource-link-card">
            <div>
              <div class="resource-top-row">
                <span class="resource-badge">${item.badge}</span>
                <button type="button" class="bookmark-btn ${isSaved ? "is-saved" : ""}" data-save-link="${item.id}">
                  ${isSaved ? "★ محفوظ" : "☆ حفظ"}
                </button>
              </div>
              <h3 class="resource-title">${item.name}</h3>
              <span class="resource-domain" dir="ltr">${item.domain}</span>
              <p class="resource-desc">${item.desc}</p>
            </div>
            <div class="resource-footer">
              <span style="font-size:0.76rem;color:var(--ink-muted);">${item.categoryLabel}</span>
              <a href="${item.url}" target="_blank" rel="noopener noreferrer" class="resource-open-link" id="visit-${item.id}">
                <span>زيارة المنصة</span>
                <span aria-hidden="true">↗</span>
              </a>
            </div>
          </article>
        `;
      })
      .join("");

    linksGridBox.querySelectorAll("[data-save-link]").forEach((btn) => {
      btn.addEventListener("click", () => {
        toggleSavedItem("link", btn.getAttribute("data-save-link"));
      });
    });
  }

  toggleAllLinksBtn?.addEventListener("click", () => {
    showAllLinks = !showAllLinks;
    renderLinksDirectory();
  });

  if (linksSearchInput) {
    linksSearchInput.addEventListener("input", () => {
      linkQuery = linksSearchInput.value || "";
      renderLinksDirectory();
    });
  }

  renderBlogPills();
  renderBlogSection();
  renderLinksPills();
  renderLinksDirectory();

  // --------------------------------------------------------------------------
  // 7. Effortless 1-Step Registration (Google / Facebook / Single-Field Email)
  // --------------------------------------------------------------------------
  const membershipModal = document.getElementById("membership-modal");
  const closeMembershipBtn = document.getElementById("close-membership-modal");
  const skipAuthBtn = document.getElementById("btn-skip-auth");
  const registerView = document.getElementById("auth-register-view");
  const profileView = document.getElementById("auth-profile-view");
  const modalTitleEl = document.getElementById("membership-modal-title");
  const modalSubtitleEl = document.getElementById("membership-modal-subtitle");
  const authErrorBox = document.getElementById("auth-error-box");

  const googleQuickBtn = document.getElementById("btn-google-quick-auth");
  const facebookQuickBtn = document.getElementById("btn-facebook-quick-auth");
  const instantEmailForm = document.getElementById("instant-email-auth-form");
  const instantEmailInput = document.getElementById("instant-email-input");

  function deriveDisplayName(contactOrName) {
    const clean = (contactOrName || "").trim();
    if (!clean) return "باحث أكاديمي";
    if (clean.includes("@")) {
      const localPart = clean.split("@")[0].replace(/[._-]+/g, " ").trim();
      return localPart || "باحث أكاديمي";
    }
    return clean;
  }

  function showAuthError(msg) {
    if (!authErrorBox) return;
    authErrorBox.textContent = msg;
    authErrorBox.hidden = false;
  }

  function hideAuthError() {
    if (authErrorBox) authErrorBox.hidden = true;
  }

  function decodeJwtPayload(jwt) {
    try {
      const base64Url = jwt.split(".")[1];
      const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
      const jsonPayload = decodeURIComponent(
        atob(base64)
          .split("")
          .map((c) => "%" + ("00" + c.charCodeAt(0).toString(16)).slice(-2))
          .join("")
      );
      return JSON.parse(jsonPayload);
    } catch (_) {
      return null;
    }
  }

  function completeInstantRegistration({ methodLabel, contactValue, explicitName, avatarUrl }) {
    hideAuthError();
    const displayName = (explicitName || "").trim() || deriveDisplayName(contactValue);
    const randNum = Math.floor(1000 + Math.random() * 9000);
    const memberObj = {
      memberId: `ABH-2027-${randNum}`,
      name: displayName,
      rank: "عضو نادي الباحثين",
      specialty: "",
      method: methodLabel,
      contactDisplay: contactValue,
      avatarUrl: avatarUrl || "",
      discountCode: "ABHATH15",
      joinedAt: new Date().toISOString().slice(0, 10),
    };

    saveMember(memberObj);
    if (instantEmailInput) instantEmailInput.value = "";
    syncMemberUI();
    showToast(`مرحباً ${displayName}! تم تسجيل دخولك عبر ${methodLabel} وتفعيل خصم ABHATH15 (15%) ✓`);

    // Non-blocking background lead dispatch to office official email
    try {
      fetch(LEAD_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify({
          _subject: `عضو جديد في نادي الباحثين (${memberObj.memberId}) عبر ${methodLabel}`,
          رقم_العضوية: memberObj.memberId,
          الاسم_المعروض: displayName,
          طريقة_التسجيل: methodLabel,
          الحساب_أو_البريد: contactValue,
          كود_الخصم: "ABHATH15 (15%)",
        }),
      }).catch(() => {});
    } catch (_) {}
  }

  // --------------------------------------------------------------------------
  // Synchronous Real OAuth 2.0 Engine (Firebase Google Auth + Meta Facebook OAuth)
  // --------------------------------------------------------------------------
  const oauthCfg = window.ABHATH_OAUTH_CONFIG || {};
  let googleTokenClient = null;
  let fbSdkReady = false;
  let firebaseAuth = null;

  // 1) Synchronous Firebase App + Auth + Analytics initialization (zero popup-blocker delay)
  if (window.firebase && oauthCfg.firebaseConfig && oauthCfg.firebaseConfig.apiKey) {
    try {
      const fbApp = window.firebase.apps?.length
        ? window.firebase.app()
        : window.firebase.initializeApp(oauthCfg.firebaseConfig);
      if (typeof window.firebase.analytics === "function") {
        try {
          window.firebase.analytics(fbApp);
        } catch (_) {}
      }
      firebaseAuth = window.firebase.auth(fbApp);
      firebaseAuth.languageCode = "ar";

      // Handle returning mobile in-app browser redirect sign-in seamlessly
      firebaseAuth
        .getRedirectResult()
        .then((res) => {
          if (res && res.user) {
            const u = res.user;
            const provId = res.credential?.providerId || u.providerData?.[0]?.providerId || "";
            completeInstantRegistration({
              methodLabel: provId.includes("facebook") ? "حساب فيسبوك" : "حساب Google",
              contactValue: u.email || u.displayName || "حساب Google موثّق",
              explicitName: u.displayName || "",
              avatarUrl: u.photoURL || "",
            });
          }
        })
        .catch(() => {});
    } catch (_) {}
  }

  // 2) Backup Direct Google Identity Services (accounts.google.com) initializer
  function ensureGoogleSdkInitialized() {
    if (!oauthCfg.googleClientId || !window.google?.accounts) return false;
    if (!googleTokenClient && window.google.accounts.oauth2) {
      googleTokenClient = window.google.accounts.oauth2.initTokenClient({
        client_id: oauthCfg.googleClientId,
        scope: "openid email profile",
        callback: async (tokenResponse) => {
          if (!tokenResponse || tokenResponse.error || !tokenResponse.access_token) return;
          try {
            const r = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
              headers: { Authorization: `Bearer ${tokenResponse.access_token}` },
            });
            const info = await r.json();
            completeInstantRegistration({
              methodLabel: "حساب Google",
              contactValue: info.email || "Google Verified Account",
              explicitName: info.name || "",
              avatarUrl: info.picture || "",
            });
          } catch (_) {
            showAuthError("تعذّر قراءة بيانات ملف Google، يرجى المحاولة مرة أخرى.");
          }
        },
      });
    }
    return Boolean(googleTokenClient);
  }

  // 3) Official Facebook Login JS SDK preload (only when enableFacebookLogin is true)
  const fbEnabled = Boolean(oauthCfg.enableFacebookLogin && oauthCfg.facebookAppId);
  if (facebookQuickBtn) facebookQuickBtn.hidden = !fbEnabled;
  const initInlineFbBtn = document.getElementById("inline-btn-facebook");
  if (initInlineFbBtn) initInlineFbBtn.hidden = !fbEnabled;

  if (fbEnabled && !document.getElementById("facebook-jssdk")) {
    window.fbAsyncInit = function () {
      window.FB.init({
        appId: oauthCfg.facebookAppId,
        cookie: true,
        xfbml: false,
        version: "v21.0",
      });
      fbSdkReady = true;
    };
    const fjs = document.createElement("script");
    fjs.id = "facebook-jssdk";
    fjs.async = true;
    fjs.defer = true;
    fjs.crossOrigin = "anonymous";
    fjs.src = "https://connect.facebook.net/ar_AR/sdk.js";
    document.head.appendChild(fjs);
  }

  // Handle direct Facebook OAuth hash callback if opened inside popup or redirect
  if (window.location.hash && window.location.hash.includes("access_token=")) {
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const fbAccessToken = hashParams.get("access_token");
    if (fbAccessToken && hashParams.get("state") === "abhath_fb_oauth") {
      try {
        history.replaceState(null, "", window.location.pathname + window.location.search);
      } catch (_) {}
      fetch(
        `https://graph.facebook.com/v21.0/me?fields=id,name,picture.type(large)&access_token=${encodeURIComponent(fbAccessToken)}`
      )
        .then((r) => r.json())
        .then((profile) => {
          if (profile && profile.name) {
            if (window.opener && window.opener !== window) {
              window.opener.postMessage({ type: "ABHATH_FB_PROFILE", profile }, window.location.origin);
              window.close();
              return;
            }
            completeInstantRegistration({
              methodLabel: "حساب فيسبوك",
              contactValue: `فيسبوك • ${profile.name}`,
              explicitName: profile.name,
              avatarUrl: profile?.picture?.data?.url || "",
            });
          }
        })
        .catch(() => {});
    }
  }

  window.addEventListener("message", (ev) => {
    if (ev.origin === window.location.origin && ev.data?.type === "ABHATH_FB_PROFILE") {
      const profile = ev.data.profile;
      completeInstantRegistration({
        methodLabel: "حساب فيسبوك",
        contactValue: `فيسبوك • ${profile.name}`,
        explicitName: profile.name,
        avatarUrl: profile?.picture?.data?.url || "",
      });
    }
  });

  function launchRealOAuth(provider) {
    hideAuthError();

    // Path A: Synchronous Firebase Google OAuth Popup (with mobile redirect fallback)
    if (provider === "google") {
      if (firebaseAuth && window.firebase?.auth?.GoogleAuthProvider) {
        const googleProvider = new window.firebase.auth.GoogleAuthProvider();
        googleProvider.setCustomParameters({ prompt: "select_account" });
        firebaseAuth
          .signInWithPopup(googleProvider)
          .then((result) => {
            const u = result.user;
            completeInstantRegistration({
              methodLabel: "حساب Google",
              contactValue: u.email || u.displayName || "حساب Google موثّق",
              explicitName: u.displayName || "",
              avatarUrl: u.photoURL || "",
            });
          })
          .catch((err) => {
            const code = err?.code || "";
            if (code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
              return;
            }
            if (
              code === "auth/popup-blocked" ||
              code === "auth/operation-not-supported-in-this-environment"
            ) {
              firebaseAuth.signInWithRedirect(googleProvider);
              return;
            }
            openMembershipModal();
            showAuthError("تعذّر إكمال تسجيل الدخول عبر Google؛ يرجى المحاولة مجدداً أو التسجيل بالبريد.");
          });
        return;
      }

      if (ensureGoogleSdkInitialized() && googleTokenClient) {
        googleTokenClient.requestAccessToken({ prompt: "select_account" });
        return;
      }
      return;
    }

    // Path B: Official Facebook OAuth Popup (Meta JS SDK + direct OAuth window fallback)
    if (provider === "facebook") {
      if (oauthCfg.facebookAppId && window.FB && fbSdkReady) {
        window.FB.login(
          (resp) => {
            if (resp && resp.authResponse) {
              window.FB.api(
                "/me",
                { fields: "id,name,picture.type(large)" },
                (profile) => {
                  completeInstantRegistration({
                    methodLabel: "حساب فيسبوك",
                    contactValue: profile?.name ? `فيسبوك • ${profile.name}` : "حساب فيسبوك موثّق",
                    explicitName: profile?.name || "باحث أكاديمي",
                    avatarUrl: profile?.picture?.data?.url || "",
                  });
                }
              );
            }
          },
          { scope: "public_profile" }
        );
        return;
      }

      if (oauthCfg.facebookAppId) {
        const redirectUri = `${window.location.origin}${window.location.pathname}`;
        const fbOAuthUrl =
          `https://www.facebook.com/v21.0/dialog/oauth?client_id=${encodeURIComponent(oauthCfg.facebookAppId)}` +
          `&redirect_uri=${encodeURIComponent(redirectUri)}` +
          `&response_type=token&scope=public_profile&state=abhath_fb_oauth&display=popup`;
        const w = 540;
        const h = 640;
        const left = Math.max(0, Math.round(window.screenX + (window.outerWidth - w) / 2));
        const top = Math.max(0, Math.round(window.screenY + (window.outerHeight - h) / 2));
        const pop = window.open(
          fbOAuthUrl,
          "abhath_facebook_login",
          `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
        );
        if (!pop) {
          window.location.href = fbOAuthUrl;
        }
      }
    }
  }

  googleQuickBtn?.addEventListener("click", () => launchRealOAuth("google"));
  facebookQuickBtn?.addEventListener("click", () => launchRealOAuth("facebook"));

  instantEmailForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const mail = (instantEmailInput?.value || "").trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(mail)) {
      showAuthError("يرجى إدخال عنوان بريد إلكتروني صحيح للتسجيل الفوري.");
      instantEmailInput?.focus();
      return;
    }
    completeInstantRegistration({
      methodLabel: "البريد الإلكتروني",
      contactValue: mail,
    });
  });

  function openMembershipModal(preferredMode) {
    if (!membershipModal) return;
    hideAuthError();
    syncMemberUI();
    membershipModal.hidden = false;
    document.body.classList.add("modal-open");

    if (!getMember() && preferredMode === "email") {
      setTimeout(() => instantEmailInput?.focus(), 50);
    }
  }

  function dismissMembershipModal() {
    if (!membershipModal) return;
    membershipModal.hidden = true;
    document.body.classList.remove("modal-open");
    try {
      sessionStorage.setItem(SESSION_GATE_DISMISSED, "1");
    } catch (_) {}
  }

  closeMembershipBtn?.addEventListener("click", dismissMembershipModal);
  skipAuthBtn?.addEventListener("click", () => {
    dismissMembershipModal();
    showToast("يمكنك تصفح كامل الموقع بحرية، والتسجيل متاح في أي وقت من أعلى الصفحة.");
  });
  membershipModal?.addEventListener("click", (e) => {
    if (e.target === membershipModal) dismissMembershipModal();
  });

  function bindInlineClubButtons() {
    document.getElementById("inline-btn-google")?.addEventListener("click", () =>
      launchRealOAuth("google")
    );
    document.getElementById("inline-btn-facebook")?.addEventListener("click", () =>
      launchRealOAuth("facebook")
    );
    document.getElementById("inline-open-auth-btn")?.addEventListener("click", () =>
      openMembershipModal("email")
    );
  }

  // Trigger buttons across page
  [
    "header-member-btn",
    "topbar-join-club-btn",
    "hero-join-club-btn",
    "heritage-join-btn",
    "consult-open-auth-btn",
  ].forEach((id) => {
    document.getElementById(id)?.addEventListener("click", () => openMembershipModal());
  });
  bindInlineClubButtons();

  const INLINE_LOGGED_OUT_HTML = `
    <div class="inline-social-mini-stack">
      <button type="button" class="google-auth-btn" id="inline-btn-google">
        <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
          <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>
          <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>
          <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>
          <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>
        </svg>
        <span>التسجيل عبر حساب Google</span>
      </button>
      <button type="button" class="facebook-auth-btn" id="inline-btn-facebook" ${fbEnabled ? "" : "hidden"}>
        <span>المتابعة عبر فيسبوك</span>
      </button>
      <button type="button" class="btn btn-primary btn-sm" id="inline-open-auth-btn" style="width:100%;">
        التسجيل السريع عبر البريد الإلكتروني
      </button>
    </div>
  `;

  function syncMemberUI() {
    const member = getMember();
    const bag = getSavedBag();
    const totalSaved = bag.posts.length + bag.links.length;

    const headerBtn = document.getElementById("header-member-btn");
    const headerAvatar = document.getElementById("header-member-avatar");
    const headerLabel = document.getElementById("header-member-label");
    const headerCount = document.getElementById("header-saved-count");
    const consultBannerText = document.getElementById("consult-member-banner-text");
    const consultOpenBtn = document.getElementById("consult-open-auth-btn");
    const inlineCtaBox = document.getElementById("inline-club-cta-box");
    const providerBadge = document.getElementById("profile-provider-badge");
    const profilePhotoEl = document.getElementById("profile-member-photo");

    if (headerCount) {
      headerCount.hidden = totalSaved === 0;
      headerCount.textContent = String(totalSaved);
    }

    if (member) {
      headerBtn?.classList.add("is-logged-in");
      const firstChar = (member.name || "ب").trim().charAt(0).toUpperCase();
      if (headerAvatar) {
        if (member.avatarUrl) {
          headerAvatar.innerHTML = `<img src="${member.avatarUrl.replace(/"/g, "&quot;")}" alt="" referrerpolicy="no-referrer" />`;
        } else {
          headerAvatar.textContent = firstChar;
        }
      }
      if (profilePhotoEl) {
        if (member.avatarUrl) {
          profilePhotoEl.src = member.avatarUrl;
          profilePhotoEl.hidden = false;
        } else {
          profilePhotoEl.hidden = true;
        }
      }
      const shortName = (member.name || "عضو الباحثين").split(" ").slice(0, 2).join(" ");
      if (headerLabel) headerLabel.textContent = shortName;

      if (registerView) registerView.hidden = true;
      if (profileView) profileView.hidden = false;
      if (modalTitleEl) modalTitleEl.textContent = `مرحباً بك، ${member.name}`;
      if (modalSubtitleEl) {
        modalSubtitleEl.textContent =
          "عضويتك في نادي الباحثين مفعّلة؛ كود الخصم (15%) يُرفق تلقائياً بطلباتك.";
      }

      if (providerBadge) {
        providerBadge.textContent = `✓ عضوية فعّالة (${member.method || "نادي الباحثين"})`;
      }
      document.getElementById("profile-member-name").textContent = member.name;
      document.getElementById("profile-member-meta").textContent = member.contactDisplay || "";
      document.getElementById("profile-member-id").textContent = member.memberId;

      const consultNameEl = document.getElementById("consult-name");
      if (consultNameEl && !consultNameEl.value && !member.name.includes("@")) {
        consultNameEl.value = member.name;
      }

      if (consultBannerText) {
        consultBannerText.textContent = `✓ عضويتك مفعّلة (كود خصم 15%: ABHATH15)`;
      }
      if (consultOpenBtn) consultOpenBtn.textContent = "حقيبتي";

      if (inlineCtaBox) {
        inlineCtaBox.innerHTML = `
          <div style="text-align:center;">
            <div style="font-size:0.8rem;color:var(--brand-primary);font-weight:700;margin-bottom:0.2rem;">✓ عضويتك مفعّلة (${member.method || "نادي الباحثين"})</div>
            <div style="font-family:var(--font-heading);font-size:1.35rem;font-weight:900;color:var(--ink-primary);margin-bottom:0.25rem;" dir="ltr">ABHATH15 (-15%)</div>
            <div style="font-size:0.8rem;color:var(--ink-muted);margin-bottom:0.9rem;">رقم العضوية: <span dir="ltr">${member.memberId}</span></div>
            <button type="button" class="btn btn-primary btn-sm" id="inline-view-bag-btn" style="width:100%;">فتح حقيبتي الأكاديمية (${totalSaved})</button>
          </div>
        `;
        document.getElementById("inline-view-bag-btn")?.addEventListener("click", () =>
          openMembershipModal()
        );
      }

      renderProfileSavedList(bag);
    } else {
      headerBtn?.classList.remove("is-logged-in");
      if (headerAvatar) headerAvatar.textContent = "ع";
      if (profilePhotoEl) profilePhotoEl.hidden = true;
      if (headerLabel) {
        headerLabel.textContent = "دخول الباحث";
      }
      if (registerView) registerView.hidden = false;
      if (profileView) profileView.hidden = true;
      if (modalTitleEl) {
        modalTitleEl.textContent = "سجّل حسابك الأكاديمي مجاناً وبكل سهولة";
      }
      if (modalSubtitleEl) {
        modalSubtitleEl.textContent =
          "التسجيل اختياري وغير إلزامي للتصفح، ويتم بضغطة واحدة لتفعيل كود خصم الأعضاء (15%).";
      }
      if (consultBannerText) {
        consultBannerText.textContent = "خصم 15% لأعضاء نادي الباحثين";
      }
      if (consultOpenBtn) consultOpenBtn.textContent = "تفعيل العضوية";

      if (inlineCtaBox && !document.getElementById("inline-btn-google")) {
        inlineCtaBox.innerHTML = INLINE_LOGGED_OUT_HTML;
        bindInlineClubButtons();
      }
    }
  }

  // Optional 1-line academic name customization inside Profile Card
  const toggleEditNameBtn = document.getElementById("btn-toggle-edit-name");
  const editNameForm = document.getElementById("profile-edit-name-form");
  const editNameInput = document.getElementById("profile-edit-name-input");

  toggleEditNameBtn?.addEventListener("click", () => {
    if (!editNameForm) return;
    const willOpen = editNameForm.hidden;
    editNameForm.hidden = !willOpen;
    if (willOpen && editNameInput) {
      editNameInput.value = getMember()?.name || "";
      editNameInput.focus();
    }
  });

  editNameForm?.addEventListener("submit", (e) => {
    e.preventDefault();
    const m = getMember();
    const newName = (editNameInput?.value || "").trim();
    if (!m || newName.length < 2) return;
    m.name = newName;
    saveMember(m);
    editNameForm.hidden = true;
    syncMemberUI();
    showToast("تم تحديث الاسم واللقب العلمي على بطاقتك ✓");
  });

  function renderProfileSavedList(bag) {
    const listEl = document.getElementById("profile-saved-list");
    if (!listEl) return;

    const rows = [];
    (bag.posts || []).forEach((pid) => {
      const p = (DATA.blogPosts || []).find((x) => x.id === pid);
      if (p) {
        rows.push(`
          <div class="saved-item-row">
            <span style="font-weight:700;">مقال: ${p.title}</span>
            <button type="button" class="service-link" data-bag-open-post="${p.id}" style="flex-shrink:0;">قراءة ←</button>
          </div>
        `);
      }
    });
    (bag.links || []).forEach((lid) => {
      const l = (DATA.importantLinks || []).find((x) => x.id === lid);
      if (l) {
        rows.push(`
          <div class="saved-item-row">
            <span style="font-weight:700;">مرصد: ${l.name}</span>
            <a href="${l.url}" target="_blank" rel="noopener" class="service-link" style="flex-shrink:0;">فتح ↗</a>
          </div>
        `);
      }
    });

    if (rows.length === 0) {
      listEl.innerHTML = `
        <div style="font-size:0.84rem;color:var(--ink-muted);padding:0.85rem;background:var(--bg-subtle);border-radius:8px;">
          لم تحفظ أي مقال أو رابط بعد؛ اضغط «☆ حفظ» على أي مقال أو رابط ليظهر هنا دائماً.
        </div>
      `;
    } else {
      listEl.innerHTML = rows.join("");
      listEl.querySelectorAll("[data-bag-open-post]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const pid = btn.getAttribute("data-bag-open-post");
          dismissMembershipModal();
          openArticleReader(pid);
        });
      });
    }
  }

  document.getElementById("btn-copy-vip-code")?.addEventListener("click", () => {
    navigator.clipboard.writeText("ABHATH15").then(() => {
      showToast("تم نسخ كود خصم الأعضاء (ABHATH15) ✓");
    });
  });

  document.getElementById("btn-vip-whatsapp-consult")?.addEventListener("click", () => {
    dismissMembershipModal();
  });

  document.getElementById("btn-logout-member")?.addEventListener("click", () => {
    if (firebaseAuth) {
      try {
        firebaseAuth.signOut();
      } catch (_) {}
    }
    clearMember();
    syncMemberUI();
    showToast("تم تسجيل الخروج من حساب الباحث");
  });

  // Global ESC key closes open modal
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      if (readerModal && !readerModal.hidden) closeArticleReader();
      else if (membershipModal && !membershipModal.hidden) dismissMembershipModal();
    }
  });

  // --------------------------------------------------------------------------
  // 8. Consultation Form -> Direct WhatsApp & Official Email Composers
  // --------------------------------------------------------------------------
  function buildConsultationDetails() {
    const member = getMember();
    const name =
      (document.getElementById("consult-name")?.value || "").trim() ||
      member?.name ||
      "باحث أكاديمي";
    const stage = document.getElementById("consult-stage")?.value || "";
    const service = document.getElementById("consult-service")?.value || "";
    const field =
      (document.getElementById("consult-field")?.value || "").trim() ||
      member?.specialty ||
      "غير محدد";
    const notes = (document.getElementById("consult-notes")?.value || "").trim();

    let message =
      `السلام عليكم «مكتب أبحاث للخدمات الأكاديمية»\n` +
      `أرغب بطلب استشارة عبر البوابة الرسمية:\n` +
      `• الاسم: ${name}\n` +
      `• المرحلة/الغرض: ${stage}\n` +
      `• التخصص الدقيق: ${field}\n` +
      `• الخدمة المطلوبة: ${service}`;

    if (member) {
      message += `\n• عضوية نادي الباحثين: ${member.memberId} (كود الخصم الفعّال: ABHATH15 — 15%)`;
    }
    if (notes) {
      message += `\n• تفاصيل إضافية: ${notes}`;
    }

    return { name, service, message };
  }

  const consultForm = document.getElementById("consultation-form");
  if (consultForm) {
    consultForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const { message } = buildConsultationDetails();
      window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`, "_blank");
    });
  }

  const consultEmailBtn = document.getElementById("btn-submit-consultation-email");
  if (consultEmailBtn) {
    consultEmailBtn.addEventListener("click", () => {
      const { name, service, message } = buildConsultationDetails();
      const subject = `طلب استشارة أكاديمية (${service}) — ${name}`;
      window.location.href = `mailto:${OFFICIAL_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(message)}`;
    });
  }

  // --------------------------------------------------------------------------
  // 9. Enago-Inspired Header Dropdown, Promo Bar, Hero Carousel & Scroll-Top
  // --------------------------------------------------------------------------
  const promoBar = document.getElementById("enago-promo-bar");
  const closePromoBtn = document.getElementById("close-promo-bar");
  if (promoBar && closePromoBtn) {
    closePromoBtn.addEventListener("click", () => {
      promoBar.hidden = true;
    });
  }

  const contactWrap = document.getElementById("header-contact-dropdown");
  const contactBtn = document.getElementById("contact-pill-btn");
  if (contactWrap && contactBtn) {
    contactBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const open = contactWrap.classList.toggle("is-open");
      contactBtn.setAttribute("aria-expanded", String(open));
    });
    document.addEventListener("click", (e) => {
      if (!contactWrap.contains(e.target)) {
        contactWrap.classList.remove("is-open");
        contactBtn.setAttribute("aria-expanded", "false");
      }
    });
  }

  const heroCarousel = document.getElementById("enago-hero-carousel");
  if (heroCarousel) {
    const slides = Array.from(heroCarousel.querySelectorAll(".enago-hero-slide"));
    const dots = Array.from(heroCarousel.querySelectorAll("[data-hero-dot]"));
    const prevBtn = document.getElementById("hero-slide-prev");
    const nextBtn = document.getElementById("hero-slide-next");
    let activeSlide = 0;
    let slideTimer = null;

    function showHeroSlide(idx) {
      if (!slides.length) return;
      activeSlide = (idx + slides.length) % slides.length;
      slides.forEach((s, i) => s.classList.toggle("is-active", i === activeSlide));
      dots.forEach((d, i) => {
        d.classList.toggle("is-active", i === activeSlide);
        d.setAttribute("aria-selected", String(i === activeSlide));
      });
    }

    function startSlideTimer() {
      stopSlideTimer();
      slideTimer = setInterval(() => showHeroSlide(activeSlide + 1), 6500);
    }

    function stopSlideTimer() {
      if (slideTimer) {
        clearInterval(slideTimer);
        slideTimer = null;
      }
    }

    prevBtn?.addEventListener("click", () => {
      showHeroSlide(activeSlide - 1);
      startSlideTimer();
    });
    nextBtn?.addEventListener("click", () => {
      showHeroSlide(activeSlide + 1);
      startSlideTimer();
    });
    dots.forEach((dot) => {
      dot.addEventListener("click", () => {
        showHeroSlide(parseInt(dot.getAttribute("data-hero-dot") || "0", 10));
        startSlideTimer();
      });
    });
    heroCarousel.addEventListener("mouseenter", stopSlideTimer);
    heroCarousel.addEventListener("mouseleave", startSlideTimer);
    startSlideTimer();
  }

  const scrollTopBtn = document.getElementById("btn-scroll-top");
  if (scrollTopBtn) {
    scrollTopBtn.addEventListener("click", () => {
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }

  // --------------------------------------------------------------------------
  // 10. Initialization: Deep-link Article Hash (Zero Intrusive Auto-Popups!)
  // --------------------------------------------------------------------------
  syncMemberUI();

  const initialHash = window.location.hash || "";
  if (initialHash.startsWith("#post-")) {
    const postId = initialHash.replace("#post-", "");
    setTimeout(() => openArticleReader(postId), 150);
  }
})();
