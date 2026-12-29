/* خزانة الكتب — الفهرس الشخصي (تطبيق محلي بالكامل) */
(function () {
  "use strict";

  const DATA_KEY = "khizanat.catalog.v1";
  const THEME_KEY = "khizanat.theme.v1";
  const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";
  const DEFAULT_CATEGORIES = ["القانون", "التاريخ", "الأدب", "الفلسفة", "الشريعة", "المعاجم", "أخرى"];

  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
  const arNum = (v) => String(v ?? "").replace(/\d/g, (d) => AR_DIGITS[+d]);
  const toLatinDigits = (v) => String(v ?? "")
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  const escapeHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
  const normalizeSearch = (v) => String(v ?? "").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[ؤ]/g, "و")
    .replace(/[ئ]/g, "ي")
    .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/\s+/g, " ")
    .trim();
  const uid = () => "b_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8);
  const todayStamp = () => {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
  };
  function formatDate(iso, options) {
    const date = iso ? new Date(iso) : new Date();
    if (Number.isNaN(date.getTime())) return "—";
    try { return new Intl.DateTimeFormat("ar-EG", options || { day: "numeric", month: "long", year: "numeric" }).format(date); }
    catch { return date.toLocaleDateString("ar"); }
  }
  function safeGet(key) { try { return localStorage.getItem(key); } catch { return null; } }
  function safeSet(key, value) { try { localStorage.setItem(key, value); return true; } catch { return false; } }

  function normalizeBook(raw) {
    const src = raw && typeof raw === "object" ? raw : {};
    const completeValue = src.complete ?? src.completeness;
    const incompleteValues = [false, "incomplete", "missing", "ناقص", "لا", "no"];
    const complete = !incompleteValues.includes(typeof completeValue === "string" ? completeValue.trim() : completeValue);
    const audioValue = src.hasAudio ?? src.audio ?? src.audiobook;
    const hasAudio = audioValue === true || audioValue === "yes" || audioValue === "نعم، متوفرة" || audioValue === "نعم";
    const vol = parseInt(toLatinDigits(src.volumes ?? src.volumeCount ?? 1), 10);
    return {
      id: clean(src.id) || uid(),
      title: clean(src.title || src.name),
      author: clean(src.author || src.writer),
      mainCategory: clean(src.mainCategory || src.category) || "أخرى",
      subCategory: clean(src.subCategory || src.subcategory || ""),
      publisher: clean(src.publisher || ""),
      edition: clean(src.edition || ""),
      shelf: clean(src.shelf || src.shelfLocation || ""),
      condition: clean(src.condition || src.status) || "جيد",
      volumes: Number.isFinite(vol) && vol > 0 ? vol : 1,
      hasAudio,
      audioNotes: clean(src.audioNotes || ""),
      complete,
      missingParts: complete ? "" : clean(src.missingParts || src.missing || ""),
      cover: typeof src.cover === "string" ? src.cover : (typeof src.coverImage === "string" ? src.coverImage : ""),
      notes: clean(src.notes || ""),
      sample: src.sample === true,
      createdAt: src.createdAt || new Date().toISOString(),
      updatedAt: src.updatedAt || src.createdAt || new Date().toISOString(),
    };
  }

  function seedBooks() {
    const now = new Date().toISOString();
    return [
      {
        id: uid(), title: "البداية والنهاية", author: "الإمام ابن كثير",
        mainCategory: "التاريخ", subCategory: "التاريخ الإسلامي", publisher: "دار الفكر",
        edition: "الطبعة الرابعة، ١٤١٨هـ", shelf: "خزانة التاريخ — رف ١",
        condition: "ممتاز", volumes: 18, hasAudio: false, audioNotes: "",
        complete: true, missingParts: "", cover: "", notes: "", sample: true,
        createdAt: now, updatedAt: now,
      },
      {
        id: uid(), title: "المبسوط في الفقه الشافعي", author: "الإمام السرخسي",
        mainCategory: "الشريعة", subCategory: "أصول الفقه", publisher: "دار المعرفة",
        edition: "", shelf: "خزانة الشريعة — رف ٢",
        condition: "يحتاج صيانة/تجليد", volumes: 30, hasAudio: false, audioNotes: "",
        complete: false, missingParts: "المجلد ٧ والمجلد ١٨، مع ورقة العنوان من الجزء الأول",
        cover: "", notes: "", sample: true, createdAt: now, updatedAt: now,
      },
      {
        id: uid(), title: "مقدمة ابن خلدون", author: "عبد الرحمن بن خلدون",
        mainCategory: "التاريخ", subCategory: "العمران", publisher: "دار الفكر",
        edition: "تحقيق د. عبد الرحمن بدوي", shelf: "خزانة التاريخ — رف ١",
        condition: "جيد جداً", volumes: 1, hasAudio: true,
        audioNotes: "نسخة مسموعة كاملة بصوت الشيخ سعد الغامدي",
        complete: true, missingParts: "", cover: "", notes: "", sample: true,
        createdAt: now, updatedAt: now,
      },
      {
        id: uid(), title: "القانون المدني المصري", author: "مجموعة من الفقهاء",
        mainCategory: "القانون", subCategory: "القانون المدني", publisher: "المكتبة القانونية",
        edition: "طبعة ٢٠١٩", shelf: "خزانة القانون — رف ٣",
        condition: "مستعمل", volumes: 2, hasAudio: false, audioNotes: "",
        complete: true, missingParts: "", cover: "", notes: "", sample: true,
        createdAt: now, updatedAt: now,
      },
      {
        id: uid(), title: "ظلال الأصيل", author: "عباس محمود العقاد",
        mainCategory: "الأدب", subCategory: "مقالات", publisher: "دار الهلال",
        edition: "", shelf: "خزانة الأدب — رف ٢",
        condition: "جيد", volumes: 1, hasAudio: false, audioNotes: "",
        complete: false, missingParts: "الجزء الخامس فقط",
        cover: "", notes: "", sample: true, createdAt: now, updatedAt: now,
      },
      {
        id: uid(), title: "الجمهورية", author: "أفلاطون",
        mainCategory: "الفلسفة", subCategory: "الفلسفة السياسية", publisher: "دار المدى",
        edition: "ترجمة د. فؤاد زكريا", shelf: "خزانة الفلسفة — رف ١",
        condition: "مصوّر/إلكتروني", volumes: 1, hasAudio: true,
        audioNotes: "ملخص صوتي على الجهاز",
        complete: true, missingParts: "", cover: "", notes: "", sample: true,
        createdAt: now, updatedAt: now,
      },
    ].map(normalizeBook);
  }

  function loadBooks() {
    const raw = safeGet(DATA_KEY);
    if (!raw) {
      const seeded = seedBooks();
      safeSet(DATA_KEY, JSON.stringify(seeded));
      return seeded;
    }
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(normalizeBook);
      if (parsed && Array.isArray(parsed.books)) return parsed.books.map(normalizeBook);
    } catch { /* بيانات تالفة: نبدأ بمكتبة نموذجية */ }
    return seedBooks();
  }

  const state = {
    books: [],
    filters: { query: "", mainCategory: "all", shelf: "all", completeness: "all", audio: "all", missingOnly: false },
    view: "cards",
    editingId: null,
    pendingDeleteId: null,
    pendingImport: null,
    theme: "light",
    deferredInstall: null,
  };

  const els = {};
  function cacheEls() {
    [
      "themeBtn", "dataBtn", "printMissingBtn", "missingNavBtn", "addBookBtn",
      "searchInput", "searchClear", "statTitles", "statVolumes", "statComplete", "statMissing", "statAudio",
      "categoryFilter", "shelfFilter", "completenessFilter", "audioFilter",
      "resetFiltersToolbarBtn", "resetFiltersBtn", "missingBanner", "missingBannerCount", "printMissingBannerBtn",
      "libraryTitle", "resultCount", "cardsView", "tableView", "tableBody", "emptyState", "footerYear",
      "bookModal", "bookModalTitle", "bookForm", "bookId", "title", "author", "mainCategory", "subCategory",
      "publisher", "edition", "shelf", "shelfOptions", "condition", "volumes",
      "audioNotesField", "audioNotes", "missingFields", "missingParts", "saveBookBtn",
      "bookCoverInput", "bookCoverPreview", "bookCoverPreviewContainer", "removeBookCoverBtn", "bookCoverField",
      "deleteModal", "deleteBookName", "confirmDeleteBtn",
      "dataModal", "exportJsonBtn", "importJsonBtn", "importFile", "importChoice", "importCount",
      "mergeImportBtn", "replaceImportBtn", "cancelImportBtn", "exportCsvBtn",
      "installBtn", "sampleDataBlock", "clearSampleBtn", "credentialsBlock", "changeCredentialsBtn",
      "printReport", "printDate", "printCount", "printBody", "printEmpty", "printFootDate",
      "toast", "coverLightbox", "closeLightbox", "lightboxImage",
    ].forEach((id) => { els[id] = $(id); });
  }

  let toastTimer = null;
  function toast(msg) {
    const t = els.toast;
    if (!t) return;
    t.textContent = msg;
    t.hidden = false;
    t.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      t.classList.remove("is-visible");
      setTimeout(() => { t.hidden = true; }, 220);
    }, 2600);
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.theme === "dark" ? "#0E1B16" : "#113829");
    if (els.themeBtn) {
      els.themeBtn.setAttribute("aria-label", state.theme === "dark" ? "تبديل المظهر النهاري" : "تبديل المظهر الداكن");
      els.themeBtn.setAttribute("title", state.theme === "dark" ? "المظهر النهاري" : "المظهر الداكن");
    }
    safeSet(THEME_KEY, state.theme);
  }
  function toggleTheme() { applyTheme(state.theme === "dark" ? "light" : "dark"); }

  function computeStats() {
    const books = state.books;
    return {
      titles: books.length,
      volumes: books.reduce((sum, b) => sum + (Number(b.volumes) || 0), 0),
      complete: books.filter((b) => b.complete).length,
      missing: books.filter((b) => !b.complete).length,
      audio: books.filter((b) => b.hasAudio).length,
    };
  }

  function matchesFilters(book) {
    const f = state.filters;
    const q = normalizeSearch(f.query);
    if (q) {
      const hay = [
        book.title, book.author, book.mainCategory, book.subCategory, book.publisher,
        book.edition, book.shelf, book.condition, book.audioNotes, book.missingParts, book.notes,
      ].map(normalizeSearch).join(" ");
      if (!hay.includes(q)) return false;
    }
    if (f.mainCategory !== "all" && book.mainCategory !== f.mainCategory) return false;
    if (f.shelf !== "all" && (book.shelf || "") !== f.shelf) return false;
    if (f.completeness === "complete" && !book.complete) return false;
    if (f.completeness === "missing" && book.complete) return false;
    if (f.audio === "yes" && !book.hasAudio) return false;
    if (f.audio === "no" && book.hasAudio) return false;
    if (f.missingOnly && book.complete) return false;
    return true;
  }

  function getFiltered() {
    return state.books.filter(matchesFilters).sort((a, b) => (a.title || "").localeCompare(b.title || "", "ar"));
  }

  function icon(id, cls = "icon") {
    return `<svg class="${cls}" aria-hidden="true"><use href="#i-${id}"></use></svg>`;
  }

  function statusPill(book) {
    return book.complete
      ? `<span class="status-pill status-complete">${icon("check")} مكتمل</span>`
      : `<span class="status-pill status-missing">${icon("alert")} ناقص</span>`;
  }
  function audioPill(book) {
    return book.hasAudio
      ? `<span class="status-pill status-complete">${icon("headphones")} نسخة مسموعة</span>`
      : `<span class="status-pill status-neutral">${icon("headphones")} لا توجد</span>`;
  }

  function renderStats() {
    const s = computeStats();
    if (els.statTitles) els.statTitles.textContent = arNum(s.titles);
    if (els.statVolumes) els.statVolumes.textContent = arNum(s.volumes);
    if (els.statComplete) els.statComplete.textContent = arNum(s.complete);
    if (els.statMissing) els.statMissing.textContent = arNum(s.missing);
    if (els.statAudio) els.statAudio.textContent = arNum(s.audio);
  }

  function renderCards(list) {
    if (!els.cardsView) return;
    els.cardsView.innerHTML = list.map((book) => {
      const cat = `${escapeHtml(book.mainCategory)}${book.subCategory ? " · " + escapeHtml(book.subCategory) : ""}`;
      const initial = escapeHtml((book.title || "ك").trim().charAt(0));
      const cover = book.cover
        ? `<img class="book-cover-img" src="${escapeHtml(book.cover)}" alt="غلاف ${escapeHtml(book.title)}" data-action="zoom" data-id="${escapeHtml(book.id)}">`
        : `<div class="book-cover-placeholder"><span class="book-cover-letter">${initial}</span><span class="book-cover-title">${escapeHtml(book.title)}</span></div>`;
      const pubEd = [book.publisher, book.edition].filter(Boolean).map(escapeHtml).join(" <span class=\"sep\">·</span> ");
      return `
        <article class="book-card${book.complete ? "" : " is-incomplete"}" data-id="${escapeHtml(book.id)}">
          <div class="book-card-head">
            <span class="category-chip"><span class="dot"></span>${cat}</span>
            <div class="card-actions">
              <button class="icon-btn" type="button" data-action="edit" data-id="${escapeHtml(book.id)}" title="تعديل الكتاب" aria-label="تعديل ${escapeHtml(book.title)}">${icon("pen")}</button>
              <button class="icon-btn danger" type="button" data-action="delete" data-id="${escapeHtml(book.id)}" title="حذف الكتاب" aria-label="حذف ${escapeHtml(book.title)}">${icon("trash")}</button>
            </div>
          </div>
          <div class="book-card-body">
            <div class="book-cover">${cover}</div>
            <div class="book-card-copy">
              <h3 class="book-title">${escapeHtml(book.title || "كتاب بلا عنوان")}</h3>
              <p class="book-author"><span>لـ</span> ${escapeHtml(book.author || "مؤلف غير محدد")}</p>
            </div>
          </div>
          <div class="book-details">
            <div class="detail-row">${icon("library")}<span>الحالة:</span><strong>${escapeHtml(book.condition)}</strong></div>
            ${book.hasAudio && book.audioNotes ? `<div class="detail-row">${icon("headphones")}<span>المسموع:</span><strong>${escapeHtml(book.audioNotes)}</strong></div>` : ""}
          </div>
          <div class="book-tags">
            <span class="tag tag-volume">${icon("layers")} ${arNum(book.volumes)} ${book.volumes === 1 ? "مجلد" : "مجلدات"}</span>
            ${book.hasAudio ? `<span class="tag tag-audio">${icon("headphones")} مسموع</span>` : ""}
            <span class="tag ${book.complete ? "tag-complete" : ""}">${book.complete ? icon("check") + " مكتمل" : icon("alert") + " ناقص"}</span>
            ${book.sample ? `<span class="tag tag-sample">نموذج</span>` : ""}
          </div>
          ${!book.complete && book.missingParts ? `
            <div class="missing-note">
              <span class="missing-note-label">${icon("alert")} بيان النواقص</span>
              <p>${escapeHtml(book.missingParts)}</p>
            </div>` : ""}
          <div class="book-card-foot">
            <span class="shelf">${icon("shelf")} ${book.shelf ? escapeHtml(book.shelf) : "بدون رف"}</span>
            <span>${pubEd}</span>
          </div>
        </article>`;
    }).join("");
  }

  function renderTable(list) {
    if (!els.tableBody) return;
    els.tableBody.innerHTML = list.map((book) => `
      <tr class="${book.complete ? "" : "row-incomplete"}" data-id="${escapeHtml(book.id)}">
        <td>
          <span class="table-title">${escapeHtml(book.title || "كتاب بلا عنوان")}${book.sample ? ' <span class="tag tag-sample">نموذج</span>' : ""}</span>
          <span class="table-author">${escapeHtml(book.author || "مؤلف غير محدد")}</span>
        </td>
        <td>
          <span class="table-cat">${escapeHtml(book.mainCategory)}</span>
          ${book.subCategory ? `<span class="table-sub">${escapeHtml(book.subCategory)}</span>` : ""}
        </td>
        <td>${[book.publisher, book.edition].filter(Boolean).map(escapeHtml).join("<br>") || "—"}</td>
        <td>${book.shelf ? escapeHtml(book.shelf) : "—"}</td>
        <td>${arNum(book.volumes)}</td>
        <td>${escapeHtml(book.condition)}</td>
        <td>${audioPill(book)}${book.hasAudio && book.audioNotes ? `<div class="table-sub">${escapeHtml(book.audioNotes)}</div>` : ""}</td>
        <td>${statusPill(book)}${!book.complete && book.missingParts ? `<div class="table-missing">${escapeHtml(book.missingParts)}</div>` : ""}</td>
        <td>
          <div class="table-actions">
            <button class="icon-btn" type="button" data-action="edit" data-id="${escapeHtml(book.id)}" title="تعديل" aria-label="تعديل ${escapeHtml(book.title)}">${icon("pen")}</button>
            <button class="icon-btn danger" type="button" data-action="delete" data-id="${escapeHtml(book.id)}" title="حذف" aria-label="حذف ${escapeHtml(book.title)}">${icon("trash")}</button>
          </div>
        </td>
      </tr>`).join("");
  }

  function renderFilterOptions() {
    const shelves = Array.from(new Set(state.books.map((b) => clean(b.shelf)).filter(Boolean))).sort((a, b) => a.localeCompare(b, "ar"));
    const sf = els.shelfFilter;
    if (sf) {
      const cur = sf.value || "all";
      sf.innerHTML = '<option value="all">كل الرفوف</option>' + shelves.map((s) => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
      sf.value = shelves.includes(cur) ? cur : "all";
      if (state.filters.shelf !== "all" && !shelves.includes(state.filters.shelf)) state.filters.shelf = "all";
    }
    const categories = new Set(DEFAULT_CATEGORIES);
    state.books.forEach((b) => { if (b.mainCategory) categories.add(b.mainCategory); });
    const cf = els.categoryFilter;
    if (cf) {
      const cur = cf.value || "all";
      cf.innerHTML = '<option value="all">كل التصنيفات</option>' + Array.from(categories).sort((a, b) => a.localeCompare(b, "ar"))
        .map((c) => `<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
      cf.value = categories.has(cur) ? cur : "all";
      if (state.filters.mainCategory !== "all" && !categories.has(state.filters.mainCategory)) state.filters.mainCategory = "all";
    }
    const dl = els.shelfOptions;
    if (dl) dl.innerHTML = shelves.map((s) => `<option value="${escapeHtml(s)}"></option>`).join("");
    if (els.mainCategory) {
      const cur = els.mainCategory.value || DEFAULT_CATEGORIES[0];
      els.mainCategory.innerHTML = Array.from(categories).map((c) => `<option>${escapeHtml(c)}</option>`).join("");
      els.mainCategory.value = categories.has(cur) ? cur : DEFAULT_CATEGORIES[0];
    }
  }

  function syncControls() {
    const f = state.filters;
    if (els.searchInput) els.searchInput.value = f.query;
    if (els.searchClear) els.searchClear.hidden = !f.query;
    if (els.categoryFilter) els.categoryFilter.value = f.mainCategory;
    if (els.shelfFilter) els.shelfFilter.value = f.shelf;
    if (els.completenessFilter) els.completenessFilter.value = f.completeness;
    if (els.audioFilter) els.audioFilter.value = f.audio;

    $$(".view-btn").forEach((btn) => {
      const active = btn.dataset.view === state.view;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const pill = f.missingOnly ? "missing"
      : f.completeness === "complete" ? "complete"
      : f.audio === "yes" ? "audio" : "all";
    $$(".pill").forEach((btn) => btn.classList.toggle("is-active", btn.dataset.pill === pill));
    if (els.missingNavBtn) els.missingNavBtn.classList.toggle("is-active", !!f.missingOnly);

    $$(".stat-card").forEach((card) => {
      const key = card.dataset.stat;
      const active =
        (key === "total" && !f.missingOnly && f.completeness === "all" && f.audio === "all" && f.mainCategory === "all" && !f.query)
        || (key === "volumes" && !f.missingOnly && f.completeness === "all" && f.audio === "all" && f.mainCategory === "all" && !f.query)
        || (key === "complete" && f.completeness === "complete" && !f.missingOnly)
        || (key === "missing" && (f.completeness === "missing" || f.missingOnly))
        || (key === "audio" && f.audio === "yes");
      card.setAttribute("aria-pressed", String(active));
    });
  }

  function render() {
    renderFilterOptions();
    const list = getFiltered();
    renderStats();
    renderCards(list);
    renderTable(list);
    syncControls();

    const missing = state.books.filter((b) => !b.complete);
    const banner = els.missingBanner;
    if (banner) banner.hidden = missing.length === 0 || !state.filters.missingOnly;
    if (els.missingBannerCount) els.missingBannerCount.textContent = arNum(missing.length);

    const empty = list.length === 0;
    if (els.emptyState) els.emptyState.hidden = !empty;
    if (els.cardsView) els.cardsView.hidden = state.view !== "cards" || empty;
    if (els.tableView) els.tableView.hidden = state.view !== "table" || empty;
    if (els.libraryTitle) {
      els.libraryTitle.textContent = state.filters.missingOnly ? "قائمة النواقص" : "كل الكتب";
    }
    if (els.resultCount) {
      els.resultCount.textContent = empty
        ? "لا توجد نتائج"
        : `عرض ${arNum(list.length)} من ${arNum(state.books.length)} عنوان`;
    }
    if (els.sampleDataBlock) els.sampleDataBlock.hidden = !state.books.some((b) => b.sample);
    saveBooks();
  }

  function saveBooks() { safeSet(DATA_KEY, JSON.stringify(state.books)); }

  function resetFilters() {
    state.filters = { query: "", mainCategory: "all", shelf: "all", completeness: "all", audio: "all", missingOnly: false };
    if (els.searchInput) els.searchInput.value = "";
    render();
  }

  function applyFiltersFromUI() {
    state.filters.query = els.searchInput ? els.searchInput.value : "";
    state.filters.mainCategory = els.categoryFilter ? els.categoryFilter.value : "all";
    state.filters.shelf = els.shelfFilter ? els.shelfFilter.value : "all";
    state.filters.completeness = els.completenessFilter ? els.completenessFilter.value : "all";
    state.filters.audio = els.audioFilter ? els.audioFilter.value : "all";
    render();
  }

  function openModal(modal) {
    if (!modal) return;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    const focusable = modal.querySelector("input:not([type=hidden]):not([disabled]), button, select, textarea");
    if (focusable) setTimeout(() => focusable.focus(), 20);
  }
  function closeModal(modal) {
    if (!modal) return;
    modal.hidden = true;
    if (!$$(".modal:not([hidden])").length) document.body.classList.remove("modal-open");
  }

  function setRadio(name, value) {
    $$(`input[name="${name}"]`).forEach((r) => { r.checked = r.value === value; });
  }
  function getRadio(name, fallback) {
    const r = document.querySelector(`input[name="${name}"]:checked`);
    return r ? r.value : fallback;
  }
  function setFieldError(name, msg) {
    const node = document.querySelector(`[data-error-for="${name}"]`);
    if (node) node.textContent = msg || "";
  }
  function clearErrors() {
    $$("[data-error-for]").forEach((n) => { n.textContent = ""; });
  }

  function updateConditionalFields() {
    const incomplete = getRadio("completeness", "complete") === "incomplete";
    const hasAudio = getRadio("audio", "no") === "yes";
    if (els.missingFields) els.missingFields.hidden = !incomplete;
    if (els.audioNotesField) els.audioNotesField.hidden = !hasAudio;
    if (!incomplete) setFieldError("missingParts", "");
  }

  function clearCoverPreview() {
    if (els.bookCoverPreview) { els.bookCoverPreview.src = ""; els.bookCoverPreview.hidden = true; }
    if (els.bookCoverPreviewContainer) {
      els.bookCoverPreviewContainer.hidden = true;
      els.bookCoverPreviewContainer.classList.remove("has-image");
    }
    if (els.removeBookCoverBtn) els.removeBookCoverBtn.hidden = true;
    if (els.bookCoverInput) els.bookCoverInput.value = "";
  }
  function setCoverPreview(src) {
    if (!src) { clearCoverPreview(); return; }
    if (els.bookCoverPreview) { els.bookCoverPreview.src = src; els.bookCoverPreview.hidden = false; }
    if (els.bookCoverPreviewContainer) {
      els.bookCoverPreviewContainer.hidden = false;
      els.bookCoverPreviewContainer.classList.add("has-image");
    }
    if (els.removeBookCoverBtn) els.removeBookCoverBtn.hidden = false;
  }

  function openBookModal(book) {
    state.editingId = book ? book.id : null;
    clearErrors();
    if (els.bookModalTitle) els.bookModalTitle.textContent = book ? "تعديل بيانات الكتاب" : "إضافة كتاب جديد";
    if (els.bookId) els.bookId.value = book ? book.id : "";
    if (els.title) els.title.value = book ? book.title : "";
    if (els.author) els.author.value = book ? book.author : "";
    if (els.mainCategory) els.mainCategory.value = book ? book.mainCategory : DEFAULT_CATEGORIES[0];
    if (els.subCategory) els.subCategory.value = book ? book.subCategory : "";
    if (els.publisher) els.publisher.value = book ? book.publisher : "";
    if (els.edition) els.edition.value = book ? book.edition : "";
    if (els.shelf) els.shelf.value = book ? book.shelf : "";
    if (els.condition) els.condition.value = book ? book.condition : "ممتاز";
    if (els.volumes) els.volumes.value = book ? String(book.volumes || 1) : "1";
    if (els.audioNotes) els.audioNotes.value = book ? book.audioNotes || "" : "";
    if (els.missingParts) els.missingParts.value = book ? book.missingParts || "" : "";
    setRadio("audio", book && book.hasAudio ? "yes" : "no");
    setRadio("completeness", book && !book.complete ? "incomplete" : "complete");
    setCoverPreview(book && book.cover ? book.cover : "");
    updateConditionalFields();
    openModal(els.bookModal);
  }
  function closeBookModal() {
    closeModal(els.bookModal);
    state.editingId = null;
    if (els.bookForm) els.bookForm.reset();
    setRadio("audio", "no");
    setRadio("completeness", "complete");
    clearCoverPreview();
    clearErrors();
    updateConditionalFields();
  }

  function readCoverFile(file) {
    return new Promise((resolve) => {
      if (!file || !file.type.startsWith("image/")) return resolve("");
      const reader = new FileReader();
      reader.onerror = () => resolve("");
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => resolve(typeof reader.result === "string" ? reader.result : "");
        img.onload = () => {
          try {
            const max = 900;
            let w = img.width, h = img.height;
            const scale = Math.min(1, max / Math.max(w, h));
            w = Math.max(1, Math.round(w * scale));
            h = Math.max(1, Math.round(h * scale));
            const canvas = document.createElement("canvas");
            canvas.width = w; canvas.height = h;
            const ctx = canvas.getContext("2d");
            ctx.fillStyle = "#FBF7EE";
            ctx.fillRect(0, 0, w, h);
            ctx.drawImage(img, 0, 0, w, h);
            let data = canvas.toDataURL("image/jpeg", 0.82);
            if (data.length > 350000) data = canvas.toDataURL("image/jpeg", 0.68);
            if (data.length > 500000) data = canvas.toDataURL("image/jpeg", 0.52);
            resolve(data);
          } catch { resolve(typeof reader.result === "string" ? reader.result : ""); }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  async function handleSaveBook(e) {
    e.preventDefault();
    clearErrors();
    const title = clean(els.title ? els.title.value : "");
    const author = clean(els.author ? els.author.value : "");
    const volRaw = toLatinDigits(els.volumes ? els.volumes.value : "1");
    const vol = parseInt(volRaw, 10);
    const incomplete = getRadio("completeness", "complete") === "incomplete";
    const hasAudio = getRadio("audio", "no") === "yes";
    const missingParts = incomplete ? clean(els.missingParts ? els.missingParts.value : "") : "";

    let ok = true;
    if (!title) { setFieldError("title", "يرجى كتابة اسم الكتاب."); ok = false; }
    if (!author) { setFieldError("author", "يرجى كتابة اسم المؤلف."); ok = false; }
    if (!Number.isFinite(vol) || vol < 1 || vol > 999) { setFieldError("volumes", "أدخل عددًا صحيحًا بين ١ و٩٩٩."); ok = false; }
    if (incomplete && !missingParts) { setFieldError("missingParts", "بيان الأجزاء الناقصة مطلوب عند اختيار «ناقص»."); ok = false; }
    if (!ok) {
      const first = document.querySelector('[data-error-for]:not(:empty)');
      if (first) {
        const field = closestField(first);
        const input = field && field.querySelector("input, select, textarea");
        if (input) input.focus();
      }
      return;
    }

    const existing = state.editingId ? state.books.find((b) => b.id === state.editingId) : null;
    let cover = existing ? existing.cover || "" : "";
    if (els.bookCoverInput && els.bookCoverInput.files && els.bookCoverInput.files[0]) {
      cover = await readCoverFile(els.bookCoverInput.files[0]);
    } else if (els.bookCoverPreview && els.bookCoverPreview.hidden) {
      cover = "";
    } else if (els.bookCoverPreview && els.bookCoverPreview.src) {
      cover = els.bookCoverPreview.src;
    }

    const book = normalizeBook({
      id: existing ? existing.id : uid(),
      title,
      author,
      mainCategory: clean(els.mainCategory ? els.mainCategory.value : "") || "أخرى",
      subCategory: clean(els.subCategory ? els.subCategory.value : ""),
      publisher: clean(els.publisher ? els.publisher.value : ""),
      edition: clean(els.edition ? els.edition.value : ""),
      shelf: clean(els.shelf ? els.shelf.value : ""),
      condition: clean(els.condition ? els.condition.value : "") || "جيد",
      volumes: vol,
      hasAudio,
      audioNotes: hasAudio ? clean(els.audioNotes ? els.audioNotes.value : "") : "",
      complete: !incomplete,
      missingParts,
      cover,
      sample: existing ? existing.sample : false,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    if (existing) {
      state.books = state.books.map((b) => (b.id === existing.id ? book : b));
      toast("تم حفظ تعديلات الكتاب بنجاح.");
    } else {
      state.books.unshift(book);
      toast("تمت إضافة الكتاب إلى فهرسك.");
    }
    closeBookModal();
    render();
  }

  function closestField(node) {
    while (node && node !== document.body) {
      if (node.classList && node.classList.contains("field")) return node;
      node = node.parentElement;
    }
    return null;
  }

  function openDeleteModal(book) {
    state.pendingDeleteId = book.id;
    if (els.deleteBookName) els.deleteBookName.textContent = `«${book.title || "هذا الكتاب"}»`;
    openModal(els.deleteModal);
  }
  function closeDeleteModal() { state.pendingDeleteId = null; closeModal(els.deleteModal); }
  function confirmDelete() {
    if (!state.pendingDeleteId) return;
    const before = state.books.length;
    state.books = state.books.filter((b) => b.id !== state.pendingDeleteId);
    if (state.books.length < before) toast("تم حذف الكتاب من الفهرس.");
    closeDeleteModal();
    render();
  }

  function downloadBlob(filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportJson() {
    const payload = { schema: "khizanat-library-backup", version: 2, exportedAt: new Date().toISOString(), books: state.books };
    downloadBlob(`khizanat-library-${todayStamp()}.json`, new Blob([JSON.stringify(payload, null, 2)], { type: "application/json;charset=utf-8" }));
    toast("تم تصدير نسخة احتياطية بصيغة JSON.");
  }

  function csvEscape(v) {
    const s = String(v ?? "");
    return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }
  const CSV_HEADER = ["اسم الكتاب", "اسم المؤلف", "التصنيف الرئيسي", "التصنيف الفرعي", "دار النشر", "الطبعة", "الرف", "الحالة", "عدد المجلدات", "هل له نسخة مسموعة", "ملاحظات النسخة المسموعة", "الاكتمال", "بيان الأجزاء الناقصة"];
  function exportCsv() {
    const rows = state.books.map((b) => [
      b.title, b.author, b.mainCategory, b.subCategory, b.publisher, b.edition, b.shelf,
      b.condition, b.volumes, b.hasAudio ? "نعم" : "لا", b.audioNotes, b.complete ? "مكتمل" : "ناقص", b.missingParts,
    ].map(csvEscape).join(","));
    const csv = "\uFEFF" + CSV_HEADER.map(csvEscape).join(",") + "\n" + rows.join("\n");
    downloadBlob(`khizanat-library-${todayStamp()}.csv`, new Blob([csv], { type: "text/csv;charset=utf-8" }));
    toast("تم تصدير جدول المكتبة بصيغة CSV.");
  }

  function parseCsv(text) {
    const rows = [];
    let row = [], field = "", inQ = false;
    const src = text.replace(/^\uFEFF/, "");
    for (let i = 0; i < src.length; i++) {
      const c = src[i];
      if (inQ) {
        if (c === '"' && src[i + 1] === '"') { field += '"'; i++; }
        else if (c === '"') inQ = false;
        else field += c;
      } else if (c === '"') inQ = true;
      else if (c === ",") { row.push(field); field = ""; }
      else if (c === "\n") { row.push(field); rows.push(row); row = []; field = ""; }
      else if (c !== "\r") field += c;
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows.filter((r) => r.some((c) => clean(c) !== ""));
  }

  function importFromCsv(text) {
    const rows = parseCsv(text);
    if (!rows.length) return [];
    const header = rows[0].map(normalizeSearch);
    const hasHeader = header.some((h) => h.includes("اسم الكتاب") || h.includes("title"));
    const dataRows = hasHeader ? rows.slice(1) : rows;
    const idx = (names) => header.findIndex((h) => names.some((n) => h.includes(normalizeSearch(n))));
    const get = (cols, i, names) => {
      const k = idx(names);
      return k >= 0 ? cols[k] : (cols[i] ?? "");
    };
    return dataRows.map((cols) => normalizeBook({
      title: get(cols, 0, ["اسم الكتاب", "title"]),
      author: get(cols, 1, ["اسم المؤلف", "author"]),
      mainCategory: get(cols, 2, ["التصنيف الرئيسي", "main"]),
      subCategory: get(cols, 3, ["التصنيف الفرعي", "sub"]),
      publisher: get(cols, 4, ["دار النشر", "publisher"]),
      edition: get(cols, 5, ["الطبعة", "edition"]),
      shelf: get(cols, 6, ["الرف", "shelf"]),
      condition: get(cols, 7, ["الحالة", "condition"]),
      volumes: get(cols, 8, ["عدد المجلدات", "volumes"]),
      hasAudio: /نعم|yes|true|^1$/i.test(clean(get(cols, 9, ["مسموعة", "audio"]))),
      audioNotes: get(cols, 10, ["ملاحظات النسخة", "audio notes"]),
      complete: !/ناقص|incomplete|^لا$|no|false|^0$/i.test(clean(get(cols, 11, ["الاكتمال", "complete"]))),
      missingParts: get(cols, 12, ["الناقصة", "missing"]),
    })).filter((b) => b.title);
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => toast("تعذّرت قراءة الملف.");
    reader.onload = () => {
      try {
        const text = String(reader.result || "");
        let books = [];
        if (file.name.toLowerCase().endsWith(".csv")) {
          books = importFromCsv(text);
        } else {
          const parsed = JSON.parse(text.replace(/^\uFEFF/, ""));
          const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.books) ? parsed.books : []);
          books = arr.map(normalizeBook).filter((b) => b.title);
        }
        if (!books.length) { toast("لم يُعثر على كتب صالحة في الملف."); return; }
        state.pendingImport = books;
        if (els.importCount) els.importCount.textContent = arNum(books.length);
        if (els.importChoice) els.importChoice.hidden = false;
      } catch {
        toast("تعذّر قراءة الملف؛ تأكد أنه JSON أو CSV صالح.");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function mergeBooks(imported) {
    const map = new Map();
    state.books.forEach((b) => map.set(normalizeSearch(b.title) + "||" + normalizeSearch(b.author), b));
    let added = 0, updated = 0;
    imported.forEach((b) => {
      const key = normalizeSearch(b.title) + "||" + normalizeSearch(b.author);
      if (map.has(key)) {
        const ex = map.get(key);
        map.set(key, normalizeBook({ ...ex, ...b, id: ex.id, createdAt: ex.createdAt, updatedAt: new Date().toISOString(), cover: b.cover || ex.cover }));
        updated++;
      } else {
        map.set(key, normalizeBook({ ...b, id: uid(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }));
        added++;
      }
    });
    state.books = Array.from(map.values());
    return { added, updated };
  }

  function applyImport(mode) {
    if (!state.pendingImport || !state.pendingImport.length) return;
    if (mode === "replace") {
      state.books = state.pendingImport.map((b) => normalizeBook({ ...b, id: uid(), sample: false }));
      toast("تم استبدال المكتبة ببيانات الملف.");
    } else {
      const r = mergeBooks(state.pendingImport);
      toast(`تمت المزامنة: أُضيف ${arNum(r.added)} وخُدّث ${arNum(r.updated)}.`);
    }
    state.pendingImport = null;
    if (els.importChoice) els.importChoice.hidden = true;
    if (els.importFile) els.importFile.value = "";
    render();
  }

  function openDataModal() {
    if (els.importChoice) els.importChoice.hidden = true;
    openModal(els.dataModal);
  }
  function closeDataModal() {
    closeModal(els.dataModal);
    state.pendingImport = null;
    if (els.importChoice) els.importChoice.hidden = true;
    if (els.importFile) els.importFile.value = "";
  }

  function renderPrintReport() {
    const missing = state.books.filter((b) => !b.complete)
      .sort((a, b) => (a.title || "").localeCompare(b.title || "", "ar"));
    if (els.printDate) els.printDate.textContent = formatDate(new Date().toISOString());
    if (els.printFootDate) els.printFootDate.textContent = formatDate(new Date().toISOString());
    if (els.printCount) els.printCount.textContent = arNum(missing.length);
    if (els.printEmpty) els.printEmpty.hidden = missing.length > 0;
    if (els.printBody) {
      els.printBody.innerHTML = missing.map((b, i) => `
        <tr>
          <td class="col-num">${arNum(i + 1)}</td>
          <td><span class="book-name">${escapeHtml(b.title || "—")}</span><span class="book-sub">${escapeHtml(b.mainCategory)}${b.subCategory ? " · " + escapeHtml(b.subCategory) : ""}</span></td>
          <td>${escapeHtml(b.author || "—")}</td>
          <td>${[b.publisher, b.edition].filter(Boolean).map(escapeHtml).join(" — ") || "—"}</td>
          <td class="col-vol">${arNum(b.volumes)}</td>
          <td class="col-missing">${escapeHtml(b.missingParts || "لم يُبيّن بيان النواقص")}</td>
        </tr>`).join("");
    }
  }
  function printMissing() { renderPrintReport(); window.print(); }

  function openLightbox(src) {
    if (!src || !els.coverLightbox) return;
    if (els.lightboxImage) els.lightboxImage.src = src;
    els.coverLightbox.style.display = "flex";
  }
  function closeLightbox() {
    if (!els.coverLightbox) return;
    els.coverLightbox.style.display = "none";
    if (els.lightboxImage) els.lightboxImage.src = "";
  }

  function bindEvents() {
    if (els.themeBtn) els.themeBtn.addEventListener("click", toggleTheme);
    if (els.dataBtn) els.dataBtn.addEventListener("click", openDataModal);
    if (els.addBookBtn) els.addBookBtn.addEventListener("click", () => openBookModal(null));
    if (els.printMissingBtn) els.printMissingBtn.addEventListener("click", printMissing);
    if (els.printMissingBannerBtn) els.printMissingBannerBtn.addEventListener("click", printMissing);
    if (els.missingNavBtn) {
      els.missingNavBtn.addEventListener("click", () => {
        const next = !state.filters.missingOnly;
        resetFilters();
        if (next) {
          state.filters.missingOnly = true;
          render();
          const target = $("missingBanner") || $("libraryTitle");
          if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      });
    }

    if (els.searchInput) {
      els.searchInput.addEventListener("input", () => {
        state.filters.query = els.searchInput.value;
        if (els.searchClear) els.searchClear.hidden = !state.filters.query;
        render();
      });
    }
    if (els.searchClear) {
      els.searchClear.addEventListener("click", () => {
        state.filters.query = "";
        if (els.searchInput) { els.searchInput.value = ""; els.searchInput.focus(); }
        render();
      });
    }

    [els.categoryFilter, els.shelfFilter, els.completenessFilter, els.audioFilter].forEach((node) => {
      if (node) node.addEventListener("change", applyFiltersFromUI);
    });
    [els.resetFiltersBtn, els.resetFiltersToolbarBtn].forEach((node) => {
      if (node) node.addEventListener("click", resetFilters);
    });

    $$(".stat-card").forEach((card) => card.addEventListener("click", () => {
      const key = card.dataset.stat;
      resetFilters();
      if (key === "complete") state.filters.completeness = "complete";
      else if (key === "missing") { state.filters.completeness = "missing"; state.filters.missingOnly = true; }
      else if (key === "audio") state.filters.audio = "yes";
      else if (key === "volumes") toast(`إجمالي المجلدات في مكتبتك: ${arNum(computeStats().volumes)} مجلدًا.`);
      render();
    }));

    $$(".pill").forEach((btn) => btn.addEventListener("click", () => {
      const key = btn.dataset.pill;
      resetFilters();
      if (key === "missing") { state.filters.completeness = "missing"; state.filters.missingOnly = true; }
      else if (key === "complete") state.filters.completeness = "complete";
      else if (key === "audio") state.filters.audio = "yes";
      render();
    }));

    $$(".view-btn").forEach((btn) => btn.addEventListener("click", () => {
      state.view = btn.dataset.view === "table" ? "table" : "cards";
      render();
    }));

    // فتح/تعديل/حذف من البطاقات أو الجدول
    document.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("[data-action]");
      if (actionBtn) {
        const id = actionBtn.dataset.id;
        const book = state.books.find((b) => b.id === id);
        if (!book) return;
        const action = actionBtn.dataset.action;
        if (action === "edit") openBookModal(book);
        else if (action === "delete") openDeleteModal(book);
        else if (action === "zoom") openLightbox(book.cover);
        return;
      }
      const closer = e.target.closest("[data-close]");
      if (closer) {
        const id = closer.dataset.close;
        if (id === "bookModal") closeBookModal();
        else if (id === "deleteModal") closeDeleteModal();
        else if (id === "dataModal") closeDataModal();
      }
    });

    if (els.bookForm) els.bookForm.addEventListener("submit", handleSaveBook);
    $$('input[name="audio"], input[name="completeness"]').forEach((r) => r.addEventListener("change", updateConditionalFields));
    if (els.bookCoverInput) {
      els.bookCoverInput.addEventListener("change", async () => {
        const file = els.bookCoverInput.files && els.bookCoverInput.files[0];
        if (!file) return;
        const data = await readCoverFile(file);
        setCoverPreview(data);
      });
    }
    if (els.removeBookCoverBtn) els.removeBookCoverBtn.addEventListener("click", clearCoverPreview);
    if (els.confirmDeleteBtn) els.confirmDeleteBtn.addEventListener("click", confirmDelete);

    if (els.exportJsonBtn) els.exportJsonBtn.addEventListener("click", exportJson);
    if (els.exportCsvBtn) els.exportCsvBtn.addEventListener("click", exportCsv);
    if (els.importJsonBtn) els.importJsonBtn.addEventListener("click", () => els.importFile && els.importFile.click());
    if (els.importFile) els.importFile.addEventListener("change", () => handleImportFile(els.importFile.files && els.importFile.files[0]));
    if (els.mergeImportBtn) els.mergeImportBtn.addEventListener("click", () => applyImport("merge"));
    if (els.replaceImportBtn) els.replaceImportBtn.addEventListener("click", () => applyImport("replace"));
    if (els.cancelImportBtn) els.cancelImportBtn.addEventListener("click", () => {
      state.pendingImport = null;
      if (els.importChoice) els.importChoice.hidden = true;
      if (els.importFile) els.importFile.value = "";
    });
    if (els.clearSampleBtn) {
      els.clearSampleBtn.addEventListener("click", () => {
        const before = state.books.length;
        state.books = state.books.filter((b) => !b.sample);
        toast(before > state.books.length
          ? `تم حذف ${arNum(before - state.books.length)} كتابًا تجريبيًا.`
          : "لا توجد كتب تجريبية لحذفها.");
        render();
      });
    }
    if (els.installBtn) {
      els.installBtn.addEventListener("click", async () => {
        if (!state.deferredInstall) return;
        state.deferredInstall.prompt();
        const choice = await state.deferredInstall.userChoice;
        if (choice && choice.outcome === "accepted") toast("تم تثبيت التطبيق على جهازك.");
        state.deferredInstall = null;
        els.installBtn.hidden = true;
      });
    }
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      state.deferredInstall = e;
      if (els.installBtn) els.installBtn.hidden = false;
    });

    if (els.closeLightbox) els.closeLightbox.addEventListener("click", closeLightbox);
    if (els.coverLightbox) {
      els.coverLightbox.addEventListener("click", (e) => { if (e.target === els.coverLightbox) closeLightbox(); });
    }
    document.addEventListener("keydown", (e) => {
      if (e.key !== "Escape") return;
      if (els.coverLightbox && els.coverLightbox.style.display === "flex") { closeLightbox(); return; }
      const open = $$(".modal:not([hidden])").pop();
      if (!open) return;
      if (open === els.bookModal) closeBookModal();
      else if (open === els.deleteModal) closeDeleteModal();
      else if (open === els.dataModal) closeDataModal();
    });

    if ("serviceWorker" in navigator) {
      window.addEventListener("load", () => {
        navigator.serviceWorker.register("./sw.js").catch(() => {});
      });
    }
  }

  function init() {
    cacheEls();
    const savedTheme = safeGet(THEME_KEY);
    applyTheme(savedTheme === "dark" || savedTheme === "light"
      ? savedTheme
      : (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"));
    if (els.footerYear) els.footerYear.textContent = String(new Date().getFullYear());
    // هذا الإصدار بلا شاشة قفل؛ إخفاء قسم بيانات الدخول غير المستخدم.
    if (els.credentialsBlock) els.credentialsBlock.hidden = true;
    state.books = loadBooks();
    updateConditionalFields();
    bindEvents();
    render();

    const params = new URLSearchParams(window.location.search);
    if (params.get("add") === "1") openBookModal(null);
    else if (params.get("missing") === "1") {
      state.filters.missingOnly = true;
      render();
    }
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();

  // وصول اختباري محدود للتحقق من حالة التطبيق
  window.__khizanat = { state, getFiltered, computeStats, render, exportJson, exportCsv };
})();
