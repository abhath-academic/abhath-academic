/* ==========================================================================
   مكتب أبحاث للخدمات الأكاديمية — Interactive Researcher Tools & Consultation
   ========================================================================== */

(function () {
  "use strict";

  const WA_NUMBER = "9647717603358";

  // 1. Mobile Navigation Toggle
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
      if (primaryNav.classList.contains("open") && !primaryNav.contains(e.target) && !menuBtn.contains(e.target)) {
        closeMobileMenu();
      }
    });
  }

  // 2. Service Cards -> Pre-select Consultation Form
  const consultServiceSelect = document.getElementById("consult-service");
  document.querySelectorAll("[data-service]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetService = btn.getAttribute("data-service");
      if (consultServiceSelect && targetService) {
        consultServiceSelect.value = targetService;
      }
      const section = document.getElementById("consultation");
      if (section) section.scrollIntoView({ behavior: "smooth" });
    });
  });

  // 3. Researcher Lab Tabs
  const labTabs = document.querySelectorAll(".lab-tab");
  const panels = {
    stat: document.getElementById("tab-panel-stat"),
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

  // 4. Tool 1: Statistical Test Selection Advisor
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
          "السلام عليكم مكتب أبحاث، أرغب باستشارة لتنفيذ التحليل الإحصائي وتفسير النتائج (" + rec.test + " - " + rec.software + ")."
        )}" target="_blank" rel="noopener" class="btn btn-whatsapp btn-sm">اطلب تنفيذ هذا التحليل عبر واتساب</a>
      </div>
    `;

    const copyBtn = document.getElementById("btn-copy-stat-just");
    if (copyBtn) {
      copyBtn.addEventListener("click", () => {
        navigator.clipboard.writeText(rec.justification).then(() => {
          copyBtn.textContent = "تم نسخ التبرير بنجاح ✓";
          setTimeout(() => {
            copyBtn.textContent = "نسخ نص التبرير المنهجي";
          }, 2200);
        });
      });
    }
  }

  [goalEl, distEl, sampleEl].forEach((el) => {
    if (el) el.addEventListener("change", updateStatAdvisor);
  });
  updateStatAdvisor();

  // 5. Tool 2: 10-Point Scopus Readiness Checker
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

  // 6. Tool 3: Academic Milestone Timeline Planner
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
        const span = idx === phases.length - 1 ? Math.max(1, totalWeeks - cursor + 1) : Math.max(1, Math.round(totalWeeks * ph.pct));
        const endWeek = Math.min(totalWeeks, cursor + span - 1);
        const label = cursor === endWeek ? `الأسبوع ${cursor}` : `من الأسبوع ${cursor} إلى ${endWeek}`;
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

  // 7. Consultation Form -> Direct WhatsApp Composer
  const consultForm = document.getElementById("consultation-form");
  if (consultForm) {
    consultForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = (document.getElementById("consult-name")?.value || "").trim() || "باحث أكاديمي";
      const stage = document.getElementById("consult-stage")?.value || "";
      const service = document.getElementById("consult-service")?.value || "";
      const field = (document.getElementById("consult-field")?.value || "").trim() || "غير محدد";
      const notes = (document.getElementById("consult-notes")?.value || "").trim();

      let message =
        `السلام عليكم «مكتب أبحاث للخدمات الأكاديمية» 🎓\n` +
        `أرغب بطلب استشارة عبر البوابة الرسمية:\n` +
        `• الاسم: ${name}\n` +
        `• المرحلة/الغرض: ${stage}\n` +
        `• التخصص الدقيق: ${field}\n` +
        `• الخدمة المطلوبة: ${service}`;
      if (notes) {
        message += `\n• تفاصيل إضافية: ${notes}`;
      }
      window.open(`https://wa.me/${WA_NUMBER}?text=${encodeURIComponent(message)}`, "_blank");
    });
  }
})();
