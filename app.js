
/* Khizanat Al-Kutub - personal library catalog (no lock). */
(function () {
  "use strict";

  const DATA_KEY = "khizanat.catalog.v1";
  const THEME_KEY = "khizanat.theme.v1";
  const AR_DIGITS = "??????????";
  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  const arNum = (v) => String(v).replace(/\d/g, (d) => AR_DIGITS[+d]);
  const toLatinDigits = (v) => String(v ?? "").replace(/[?-?]/g, (d) => String("??????????".indexOf(d))).replace(/[?-?]/g, (d) => String("??????????".indexOf(d)));
  const clean = (v) => String(v ?? "").replace(/\s+/g, " ").trim();
  const escapeHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (ch) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[ch]));
  const normalizeSearch = (v) => String(v ?? "").toLowerCase()
    .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
    .replace(/[????]/g, "?").replace(/?/g, "?").replace(/?/g, "?")
    .replace(/[?-?]/g, (d) => String(AR_DIGITS.indexOf(d)))
    .replace(/\s+/g, " ").trim();
  const uid = () => "b_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
  const todayFileStamp = () => { const d=new Date(); const p=(n)=>String(n).padStart(2,"0"); return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate()); };
  function formatDate(iso, options) {
    const date = iso ? new Date(iso) : new Date();
    if (Number.isNaN(date.getTime())) return "?";
    try { return new Intl.DateTimeFormat("ar-EG", options || { day:"numeric", month:"long", year:"numeric" }).format(date); }
    catch { return date.toLocaleDateString(); }
  }
  function arabicCount(n, forms) {
    if (n === 1) return forms.one;
    if (n === 2) return forms.two;
    if (n >= 3 && n <= 10) return arNum(n) + " " + forms.few;
    return arNum(n) + " " + forms.many;
  }
  function missingSentence(n) {
    if (n === 1) return "???? ???? ???? ????? ??? ???????";
    if (n === 2) return "???? ?????? ??????? ??? ???????";
    if (n >= 3 && n <= 10) return "???? " + arNum(n) + " ??? ????? ??? ???????";
    return "???? " + arNum(n) + " ?????? ????? ??? ???????";
  }
  function safeGet(key){ try { return localStorage.getItem(key); } catch { return null; } }
  function safeSet(key, value){ try { localStorage.setItem(key, value); return true; } catch { return false; } }

  const CATEGORY_FALLBACK = "????";
  const CONDITION_FALLBACK = "???";
  function normalizeBook(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const completeValue = source.complete ?? source.completeness;
    const incompleteValues = [false, "incomplete", "????", "??", "no"];
    const complete = !incompleteValues.includes(typeof completeValue === "string" ? completeValue.trim() : completeValue);
    const audioValue = source.hasAudio ?? source.audio ?? source.audiobook;
    const hasAudio = audioValue === true || audioValue === "yes" || audioValue === "???? ??????" || audioValue === "???";
    const vol = parseInt(toLatinDigits(source.volumes ?? source.volumeCount ?? 1), 10);
    return {
      id: clean(source.id) || uid(),
      title: clean(source.title || source.name),
      author: clean(source.author || source.writer),
      mainCategory: clean(source.mainCategory || source.category) || CATEGORY_FALLBACK,
      subCategory: clean(source.subCategory || source.subcategory || ""),
      publisher: clean(source.publisher || ""),
      edition: clean(source.edition || ""),
      shelf: clean(source.shelf || source.shelfLocation || ""),
      condition: clean(source.condition || source.status) || CONDITION_FALLBACK,
      volumes: Number.isFinite(vol) && vol > 0 ? vol : 1,
      hasAudio,
      audioNotes: clean(source.audioNotes || ""),
      complete,
      missingParts: complete ? "" : clean(source.missingParts || source.missing || ""),
      cover: typeof source.cover === "string" ? source.cover : (typeof source.coverImage === "string" ? source.coverImage : ""),
      notes: clean(source.notes || ""),
      createdAt: source.createdAt || new Date().toISOString(),
      updatedAt: source.updatedAt || source.createdAt || new Date().toISOString(),
    };
  }

  function seedBooks() {
    const now = new Date().toISOString();
    return [
      { id: uid(), title:"????? ??? ?????", author:"??? ?????", mainCategory:"???????", subCategory:"??????", publisher:"??? ?????", edition:"??????", shelf:"?-1", condition:"???", volumes:1, hasAudio:false, audioNotes:"", complete:true, missingParts:"", cover:"", notes:"", createdAt:now, updatedAt:now },
      { id: uid(), title:"???????", author:"??? ????? ?????????", mainCategory:"?????", subCategory:"????", publisher:"??? ????", edition:"", shelf:"?-2", condition:"??????", volumes:25, hasAudio:false, audioNotes:"", complete:false, missingParts:"???????? 7 ? 18", cover:"", notes:"", createdAt:now, updatedAt:now },
      { id: uid(), title:"????? ???????? ??????", author:"???? ???????", mainCategory:"???????", subCategory:"???", publisher:"??? ?????", edition:"???????", shelf:"?-1", condition:"?????", volumes:10, hasAudio:true, audioNotes:"???? ??? ?????", complete:true, missingParts:"", cover:"", notes:"", createdAt:now, updatedAt:now },
      { id: uid(), title:"?????? ??? ????? ???????", author:"??? ?????? ????????", mainCategory:"???????", subCategory:"????", publisher:"", edition:"", shelf:"?-3", condition:"????? ?????", volumes:1, hasAudio:false, audioNotes:"", complete:true, missingParts:"", cover:"", notes:"", createdAt:now, updatedAt:now },
      { id: uid(), title:"????? ??????", author:"??????", mainCategory:"???????", subCategory:"????? ???", publisher:"??? ???????", edition:"", shelf:"?-2", condition:"???", volumes:11, hasAudio:false, audioNotes:"", complete:false, missingParts:"?????? 5", cover:"", notes:"", createdAt:now, updatedAt:now },
      { id: uid(), title:"??????? ???????", author:"???????", mainCategory:"???????", subCategory:"?????", publisher:"", edition:"", shelf:"??-1", condition:"????????/?????", volumes:1, hasAudio:true, audioNotes:"????? ????", complete:true, missingParts:"", cover:"", notes:"", createdAt:now, updatedAt:now },
    ].map(normalizeBook);
  }

  function loadBooks() {
    const raw = safeGet(DATA_KEY);
    if (!raw) { const seeded = seedBooks(); safeSet(DATA_KEY, JSON.stringify(seeded)); return seeded; }
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed.map(normalizeBook);
      if (parsed && Array.isArray(parsed.books)) return parsed.books.map(normalizeBook);
    } catch {}
    return seedBooks();
  }
  function saveBooks() { safeSet(DATA_KEY, JSON.stringify(state.books)); }

  const state = {
    books: [],
    filters: { query:"", mainCategory:"all", shelf:"all", completeness:"all", audio:"all", missingOnly:false },
    view: "cards",
    sort: "title-asc",
    editingId: null,
    pendingDeleteId: null,
    pendingImport: null,
    theme: "light",
  };

  const els = {};
  function cacheEls() {
    [
      "themeBtn","dataBtn","printMissingBtn","missingNavBtn","addBookBtn",
      "searchInput","searchClear","mainCategory","categoryFilter","subCategory","shelfFilter",
      "completenessFilter","audioFilter","resetFiltersBtn","resetFiltersToolbarBtn",
      "resultCount","cardsView","tableView","tableBody","emptyState",
      "statTitles","statVolumes","statComplete","statMissing","statAudio",
      "missingBanner","missingBannerCount","printMissingBannerBtn",
      "bookModal","bookForm","bookModalTitle","bookId","closeModalBtn","cancelModalBtn","saveBookBtn",
      "title","author","publisher","edition","shelf","shelfOptions","condition","volumes",
      "audioNotes","audioNotesField","missingFields","missingParts",
      "bookCoverInput","bookCoverPreview","bookCoverPreviewContainer","removeBookCoverBtn","bookCoverField",
      "deleteModal","deleteBookName","confirmDeleteBtn","closeDeleteBtn","cancelDeleteBtn",
      "dataModal","closeDataBtn","dataDoneBtn","exportJsonBtn","exportCsvBtn","importJsonBtn","importFile",
      "importChoice","importCount","mergeImportBtn","replaceImportBtn","cancelImportBtn",
      "sampleDataBlock","clearSampleBtn",
      "printBody","printEmpty","printCount","printDate","printFootDate","printReport",
      "toast","footerYear","siteHeader","libraryTitle"
    ].forEach(id => { els[id] = $(id); });
    // also query for radios
  }

  function toast(msg) {
    const t = els.toast; if (!t) return;
    t.textContent = msg; t.hidden = false; t.classList.add("show");
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => { t.classList.remove("show"); t.hidden = true; }, 2200);
  }

  function applyTheme(theme) {
    state.theme = theme === "dark" ? "dark" : "light";
    document.documentElement.dataset.theme = state.theme;
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute("content", state.theme === "dark" ? "#0E1B16" : "#113829");
    safeSet(THEME_KEY, state.theme);
  }
  function toggleTheme(){ applyTheme(state.theme === "dark" ? "light" : "dark"); }

  function matchesFilters(book) {
    const q = normalizeSearch(state.filters.query);
    if (q) {
      const hay = [book.title, book.author, book.mainCategory, book.subCategory, book.publisher, book.shelf, book.missingParts, book.notes].map(normalizeSearch).join(" ");
      if (!hay.includes(q)) return false;
    }
    if (state.filters.mainCategory !== "all" && book.mainCategory !== state.filters.mainCategory) return false;
    if (state.filters.shelf !== "all" && (book.shelf || "") !== state.filters.shelf) return false;
    if (state.filters.completeness === "complete" && !book.complete) return false;
    if (state.filters.completeness === "incomplete" && book.complete) return false;
    if (state.filters.audio === "yes" && !book.hasAudio) return false;
    if (state.filters.audio === "no" && book.hasAudio) return false;
    if (state.filters.missingOnly && book.complete) return false;
    return true;
  }

  function sortBooks(list) {
    const dir = state.sort.endsWith("desc") ? -1 : 1;
    const key = state.sort.startsWith("author") ? "author" : state.sort.startsWith("created") ? "createdAt" : "title";
    return list.slice().sort((a,b) => {
      const av = (a[key] || "").toString();
      const bv = (b[key] || "").toString();
      return av.localeCompare(bv, "ar") * dir;
    });
  }

  function getFiltered() { return sortBooks(state.books.filter(matchesFilters)); }

  function computeStats() {
    const books = state.books;
    const titles = books.length;
    const volumes = books.reduce((s,b)=> s + (Number(b.volumes)||0), 0);
    const complete = books.filter(b=>b.complete).length;
    const missing = books.filter(b=>!b.complete).length;
    const audio = books.filter(b=>b.hasAudio).length;
    return { titles, volumes, complete, missing, audio };
  }

  function renderStats() {
    const s = computeStats();
    if (els.statTitles) els.statTitles.textContent = arNum(s.titles);
    if (els.statVolumes) els.statVolumes.textContent = arNum(s.volumes);
    if (els.statComplete) els.statComplete.textContent = arNum(s.complete);
    if (els.statMissing) els.statMissing.textContent = arNum(s.missing);
    if (els.statAudio) els.statAudio.textContent = arNum(s.audio);
    // summary subtitle counts
    const titlesN = $("statTitlesNote"); if (titlesN) titlesN.textContent = "?????";
    const volN = $("statVolumesNote"); if (volN) volN.textContent = "????";
    const compN = $("statCompleteNote"); if (compN) compN.textContent = "?????";
    const missN = $("statMissingNote"); if (missN) missN.textContent = "????";
    const audN = $("statAudioNote"); if (audN) audN.textContent = "?????";
  }

  function statusBadge(book) {
    if (book.complete) return '<span class="badge badge-ok">?????</span>';
    return '<span class="badge badge-warn">????</span>';
  }
  function audioBadge(book) {
    return book.hasAudio ? '<span class="badge badge-audio">???</span>' : '<span class="badge badge-muted">??</span>';
  }

  function coverHtml(book, cls) {
    if (book.cover) {
      return `<div class="${cls} has-cover"><img src="${book.cover}" alt="???? ${escapeHtml(book.title)}" loading="lazy"></div>`;
    }
    const initial = escapeHtml((book.title || "?").trim().charAt(0) || "?");
    return `<div class="${cls} no-cover"><span class="cover-initial">${initial}</span></div>`;
  }

  function renderCards(list) {
    const wrap = els.cardsView; if (!wrap) return;
    if (!list.length) { wrap.innerHTML = ""; return; }
    wrap.innerHTML = list.map(book => `
      <article class="book-card" data-id="${escapeHtml(book.id)}">
        ${coverHtml(book, "book-cover")}
        <div class="book-card-body">
          <div class="book-card-top">
            <p class="book-cat">${escapeHtml(book.mainCategory)}${book.subCategory ? " ? " + escapeHtml(book.subCategory) : ""}</p>
            <h3 class="book-title">${escapeHtml(book.title || "???? ?????")}</h3>
            <p class="book-author">${escapeHtml(book.author || "???? ??? ????")}</p>
          </div>
          <div class="book-meta">
            <span class="meta-chip">${escapeHtml(book.condition || "?")}</span>
            <span class="meta-chip">${arNum(book.volumes || 1)} ????</span>
            ${book.shelf ? `<span class="meta-chip">??????: ${escapeHtml(book.shelf)}</span>` : ""}
          </div>
          <div class="book-badges">
            ${statusBadge(book)}
            ${audioBadge(book)}
          </div>
          ${(!book.complete && book.missingParts) ? `<p class="missing-inline">??????: ${escapeHtml(book.missingParts)}</p>` : ""}
          <div class="book-actions">
            <button class="btn btn-ghost btn-sm" data-action="edit" data-id="${escapeHtml(book.id)}">?????</button>
            <button class="btn btn-ghost btn-sm danger" data-action="delete" data-id="${escapeHtml(book.id)}">???</button>
          </div>
        </div>
      </article>`).join("");
  }

  function renderTable(list) {
    const body = els.tableBody; if (!body) return;
    if (!list.length) { body.innerHTML = ""; return; }
    body.innerHTML = list.map(book => `
      <tr data-id="${escapeHtml(book.id)}">
        <td class="td-cover">${book.cover ? `<img class="table-cover" src="${book.cover}" alt="">` : `<span class="table-cover empty"></span>`}</td>
        <td><div class="td-title">${escapeHtml(book.title || "?")}</div>${book.subCategory ? `<div class="td-sub">${escapeHtml(book.subCategory)}</div>` : ""}</td>
        <td>${escapeHtml(book.author || "?")}</td>
        <td>${escapeHtml(book.mainCategory || "?")}</td>
        <td>${escapeHtml(book.condition || "?")}</td>
        <td class="td-num">${arNum(book.volumes || 1)}</td>
        <td>${audioBadge(book)}</td>
        <td>${statusBadge(book)}${(!book.complete && book.missingParts) ? `<div class="td-missing">${escapeHtml(book.missingParts)}</div>`:""}</td>
        <td class="td-actions">
          <button class="btn btn-ghost btn-sm" data-action="edit" data-id="${escapeHtml(book.id)}">?????</button>
          <button class="btn btn-ghost btn-sm danger" data-action="delete" data-id="${escapeHtml(book.id)}">???</button>
        </td>
      </tr>`).join("");
  }

  function renderMissingBanner() {
    const banner = els.missingBanner; if (!banner) return;
    const missing = state.books.filter(b => !b.complete);
    banner.hidden = missing.length === 0 || !state.filters.missingOnly;
    if (els.missingBannerCount) els.missingBannerCount.textContent = missingSentence(missing.length);
  }

  function render() {
    const list = getFiltered();
    renderStats();
    renderCards(list);
    renderTable(list);
    renderMissingBanner();
    const empty = list.length === 0;
    if (els.emptyState) els.emptyState.hidden = !empty;
    if (els.cardsView) els.cardsView.hidden = state.view !== "cards" || empty;
    if (els.tableView) els.tableView.hidden = state.view !== "table" || empty;
    const total = state.books.length;
    if (els.resultCount) {
      els.resultCount.textContent = empty ? "?? ???? ?????" : `??? ${arNum(list.length)} ?? ${arNum(total)}`;
    }
    // toggle active buttons
    $$(".view-btn").forEach(btn => btn.classList.toggle("is-active", btn.dataset.view === state.view));
    // missing nav active
    if (els.missingNavBtn) els.missingNavBtn.classList.toggle("is-active", !!state.filters.missingOnly);
    // stat active
    $$(".stat-card").forEach(card => {
      const f = card.dataset.filter;
      let active = false;
      if (f === "all") active = !state.filters.missingOnly && state.filters.completeness === "all" && state.filters.audio === "all";
      if (f === "complete") active = state.filters.completeness === "complete";
      if (f === "incomplete" || f === "missing") active = state.filters.completeness === "incomplete" || state.filters.missingOnly;
      if (f === "audio") active = state.filters.audio === "yes";
      card.classList.toggle("is-active", active);
    });
    // shelf options
    renderShelfOptions();
    saveBooks();
  }

  function renderShelfOptions() {
    const dl = els.shelfOptions; if (!dl) return;
    const shelves = Array.from(new Set(state.books.map(b => clean(b.shelf)).filter(Boolean))).sort((a,b)=>a.localeCompare(b,"ar"));
    dl.innerHTML = shelves.map(s => `<option value="${escapeHtml(s)}"></option>`).join("");
    // also shelf filter
    const sf = els.shelfFilter; if (sf) {
      const cur = sf.value || "all";
      sf.innerHTML = '<option value="all">?? ???????</option>' + shelves.map(s=>`<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join("");
      sf.value = shelves.includes(cur) ? cur : "all";
      if (state.filters.shelf !== "all" && !shelves.includes(state.filters.shelf)) state.filters.shelf = "all";
    }
  }

  function syncCategorySelect() {
    const sel = els.mainCategory || els.categoryFilter;
    // populate category filter based on books + defaults
    const cf = els.categoryFilter;
    if (cf) {
      const defaults = ["???????","???????","?????","???????","???????","????"];
      const set = new Set(defaults);
      state.books.forEach(b => { if (b.mainCategory) set.add(b.mainCategory); });
      const cur = cf.value || "all";
      cf.innerHTML = '<option value="all">?? ?????????</option>' + Array.from(set).map(c=>`<option value="${escapeHtml(c)}">${escapeHtml(c)}</option>`).join("");
      cf.value = set.has(cur) ? cur : (cur === "all" ? "all" : "all");
    }
  }

  // ---- Filters ----
  function resetFilters() {
    state.filters = { query:"", mainCategory:"all", shelf:"all", completeness:"all", audio:"all", missingOnly:false };
    if (els.searchInput) els.searchInput.value = "";
    if (els.categoryFilter) els.categoryFilter.value = "all";
    if (els.shelfFilter) els.shelfFilter.value = "all";
    if (els.completenessFilter) els.completenessFilter.value = "all";
    if (els.audioFilter) els.audioFilter.value = "all";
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

  // ---- Modal / form ----
  function openModal(modal) { if (!modal) return; modal.hidden = false; modal.style.display = "flex"; document.body.classList.add("modal-open"); }
  function closeModal(modal) { if (!modal) return; modal.hidden = true; modal.style.display = "none"; if (!$$(".modal:not([hidden])").length) document.body.classList.remove("modal-open"); }

  function setRadio(name, value) {
    const radios = document.querySelectorAll(`input[name="${name}"]`);
    let matched = false;
    radios.forEach(r => { r.checked = (r.value === value); if (r.checked) matched = true; });
    if (!matched && radios.length) { radios[0].checked = true; }
  }
  function getRadio(name, fallback) {
    const r = document.querySelector(`input[name="${name}"]:checked`);
    return r ? r.value : fallback;
  }

  function updateConditionalFields() {
    const complete = getRadio("completeness", "complete") === "complete";
    if (els.missingFields) els.missingFields.hidden = complete;
    const hasAudio = getRadio("hasAudio", "no") === "yes";
    if (els.audioNotesField) els.audioNotesField.hidden = !hasAudio;
  }

  function clearCoverPreview() {
    if (els.bookCoverPreview) { els.bookCoverPreview.src = ""; els.bookCoverPreview.hidden = true; }
    if (els.bookCoverPreviewContainer) els.bookCoverPreviewContainer.classList.remove("has-image");
    if (els.removeBookCoverBtn) els.removeBookCoverBtn.hidden = true;
    if (els.bookCoverInput) els.bookCoverInput.value = "";
  }
  function setCoverPreview(src) {
    if (!src) { clearCoverPreview(); return; }
    if (els.bookCoverPreview) { els.bookCoverPreview.src = src; els.bookCoverPreview.hidden = false; }
    if (els.bookCoverPreviewContainer) els.bookCoverPreviewContainer.classList.add("has-image");
    if (els.removeBookCoverBtn) els.removeBookCoverBtn.hidden = false;
  }

  function openBookModal(book) {
    state.editingId = book ? book.id : null;
    if (els.bookModalTitle) els.bookModalTitle.textContent = book ? "????? ??????" : "????? ????";
    if (els.bookId) els.bookId.value = book ? book.id : "";
    if (els.title) els.title.value = book ? book.title : "";
    if (els.author) els.author.value = book ? book.author : "";
    if (els.mainCategory) els.mainCategory.value = book ? book.mainCategory : "???????";
    if (els.subCategory) els.subCategory.value = book ? book.subCategory : "";
    if (els.publisher) els.publisher.value = book ? book.publisher : "";
    if (els.edition) els.edition.value = book ? book.edition : "";
    if (els.shelf) els.shelf.value = book ? book.shelf : "";
    if (els.condition) els.condition.value = book ? book.condition : "?????";
    if (els.volumes) els.volumes.value = book ? String(book.volumes || 1) : "1";
    if (els.audioNotes) els.audioNotes.value = book ? (book.audioNotes || "") : "";
    if (els.missingParts) els.missingParts.value = book ? (book.missingParts || "") : "";
    setRadio("hasAudio", book && book.hasAudio ? "yes" : "no");
    setRadio("completeness", book && !book.complete ? "incomplete" : "complete");
    setCoverPreview(book && book.cover ? book.cover : "");
    updateConditionalFields();
    openModal(els.bookModal);
    if (els.title) els.title.focus();
  }

  function closeBookModal() { closeModal(els.bookModal); state.editingId = null; if (els.bookForm) els.bookForm.reset(); clearCoverPreview(); }

  function readCoverFile(file) {
    return new Promise((resolve) => {
      if (!file) return resolve("");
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
            ctx.fillRect(0,0,w,h);
            ctx.drawImage(img, 0, 0, w, h);
            let data = canvas.toDataURL("image/jpeg", 0.82);
            // if still large, reduce quality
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
    const title = clean(els.title ? els.title.value : "");
    if (!title) { toast("???? ??? ?????? ?????"); if (els.title) els.title.focus(); return; }
    const complete = getRadio("completeness", "complete") === "complete";
    const hasAudio = getRadio("hasAudio", "no") === "yes";
    const vol = parseInt(toLatinDigits(els.volumes ? els.volumes.value : "1"), 10);
    const existing = state.editingId ? state.books.find(b => b.id === state.editingId) : null;

    let cover = existing ? existing.cover || "" : "";
    if (els.bookCoverInput && els.bookCoverInput.files && els.bookCoverInput.files[0]) {
      cover = await readCoverFile(els.bookCoverInput.files[0]);
    } else if (els.bookCoverPreview && !els.bookCoverPreview.hidden && els.bookCoverPreview.src) {
      cover = els.bookCoverPreview.src;
    } else if (els.bookCoverPreview && els.bookCoverPreview.hidden) {
      cover = "";
    }

    const book = normalizeBook({
      id: existing ? existing.id : uid(),
      title,
      author: clean(els.author ? els.author.value : ""),
      mainCategory: clean(els.mainCategory ? els.mainCategory.value : "") || CATEGORY_FALLBACK,
      subCategory: clean(els.subCategory ? els.subCategory.value : ""),
      publisher: clean(els.publisher ? els.publisher.value : ""),
      edition: clean(els.edition ? els.edition.value : ""),
      shelf: clean(els.shelf ? els.shelf.value : ""),
      condition: clean(els.condition ? els.condition.value : "") || CONDITION_FALLBACK,
      volumes: Number.isFinite(vol) && vol > 0 ? vol : 1,
      hasAudio,
      audioNotes: hasAudio ? clean(els.audioNotes ? els.audioNotes.value : "") : "",
      complete,
      missingParts: complete ? "" : clean(els.missingParts ? els.missingParts.value : ""),
      cover,
      createdAt: existing ? existing.createdAt : new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    if (existing) {
      state.books = state.books.map(b => b.id === existing.id ? book : b);
      toast("?? ??? ?????????");
    } else {
      state.books.unshift(book);
      toast("??? ????? ??????");
    }
    closeBookModal();
    syncCategorySelect();
    render();
  }

  // ---- Delete ----
  function openDeleteModal(book) {
    state.pendingDeleteId = book.id;
    if (els.deleteBookName) els.deleteBookName.textContent = "?" + (book.title || "??? ??????") + "?";
    openModal(els.deleteModal);
  }
  function closeDeleteModal() { state.pendingDeleteId = null; closeModal(els.deleteModal); }
  function confirmDelete() {
    if (!state.pendingDeleteId) return;
    const before = state.books.length;
    state.books = state.books.filter(b => b.id !== state.pendingDeleteId);
    if (state.books.length < before) toast("?? ??? ??????");
    closeDeleteModal();
    syncCategorySelect();
    render();
  }

  // ---- Data modal / export / import ----
  function openDataModal() { openModal(els.dataModal); renderSampleBlock(); }
  function closeDataModal() { closeModal(els.dataModal); state.pendingImport = null; if (els.importChoice) els.importChoice.hidden = true; if (els.importFile) els.importFile.value = ""; }

  function downloadBlob(filename, blob) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 800);
  }

  function exportJson() {
    const payload = { schema:"khizanat-library-backup", version:2, exportedAt:new Date().toISOString(), books: state.books };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type:"application/json;charset=utf-8" });
    downloadBlob(`khizanat-library-${todayFileStamp()}.json`, blob);
    toast("?? ????? ???? JSON");
  }

  function csvEscape(v) {
    const s = String(v ?? "");
    if (/[",\n\r]/.test(s)) return '"' + s.replace(/"/g, '""') + '"';
    return s;
  }
  function exportCsv() {
    const header = ["???????","??????","??????? ???????","??????? ??????","??????","??????","???? ????","???? ??????","??? ????????","???? ??????","??????? ?????? ????????","?????","??????? ???????"];
    const rows = state.books.map(b => [
      b.title, b.author, b.mainCategory, b.subCategory, b.publisher, b.edition, b.shelf,
      b.condition, b.volumes, b.hasAudio ? "???" : "??", b.audioNotes, b.complete ? "?????" : "????", b.missingParts
    ].map(csvEscape).join(","));
    const csv = "\uFEFF" + header.map(csvEscape).join(",") + "\n" + rows.join("\n");
    downloadBlob(`khizanat-library-${todayFileStamp()}.csv`, new Blob([csv], { type:"text/csv;charset=utf-8" }));
    toast("?? ????? ??? CSV");
  }

  function parseCsv(text) {
    // simple CSV parser (handles quotes)
    const rows = [];
    let row = []; let field = ""; let inQ = false;
    for (let i=0; i<text.length; i++) {
      const c = text[i];
      if (inQ) {
        if (c === '"' && text[i+1] === '"') { field += '"'; i++; }
        else if (c === '"') { inQ = false; }
        else { field += c; }
      } else {
        if (c === '"') inQ = true;
        else if (c === ',') { row.push(field); field = ""; }
        else if (c === '\n') { row.push(field); rows.push(row); row=[]; field=""; }
        else if (c === '\r') { }
        else { field += c; }
      }
    }
    if (field.length || row.length) { row.push(field); rows.push(row); }
    return rows.filter(r => r.some(c => clean(c) !== ""));
  }

  function importFromRows(rows) {
    if (!rows.length) return [];
    const header = rows[0].map(h => normalizeSearch(h));
    const hasHeader = header.some(h => h.includes("?????") || h.includes("title"));
    const dataRows = hasHeader ? rows.slice(1) : rows;
    const idx = (names) => header.findIndex(h => names.some(n => h.includes(normalizeSearch(n))));
    const get = (cols, i, names) => { const k = idx(names); return k >= 0 ? cols[k] : (cols[i] ?? ""); };
    return dataRows.map(cols => normalizeBook({
      title: get(cols,0,["?????","title"]),
      author: get(cols,1,["????","author"]),
      mainCategory: get(cols,2,["??????? ???????","main","category"]),
      subCategory: get(cols,3,["??????? ??????","sub"]),
      publisher: get(cols,4,["??????","publisher"]),
      edition: get(cols,5,["??????","edition"]),
      shelf: get(cols,6,["????","shelf","??"]),
      condition: get(cols,7,["????","condition"]),
      volumes: get(cols,8,["????","volume"]),
      hasAudio: /???|yes|true|1/i.test(get(cols,9,["?????","audio"])),
      audioNotes: get(cols,10,["??????? ??????","audio notes"]),
      complete: !/????|incomplete|no|false|0/i.test(get(cols,11,["?????","complete"])),
      missingParts: get(cols,12,["????","missing"]),
    })).filter(b => b.title);
  }

  function handleImportFile(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onerror = () => toast("???? ????? ?????");
    reader.onload = () => {
      try {
        const text = String(reader.result || "");
        let books = [];
        if (file.name.toLowerCase().endsWith(".csv")) {
          books = importFromRows(parseCsv(text));
        } else {
          const parsed = JSON.parse(text);
          const arr = Array.isArray(parsed) ? parsed : (parsed && Array.isArray(parsed.books) ? parsed.books : []);
          books = arr.map(normalizeBook).filter(b => b.title);
        }
        if (!books.length) { toast("?? ??? ?????? ??? ??? ?? ?????"); return; }
        state.pendingImport = books;
        if (els.importCount) els.importCount.textContent = arNum(books.length);
        if (els.importChoice) els.importChoice.hidden = false;
      } catch (err) {
        console.error(err);
        toast("??? ??? ????");
      }
    };
    reader.readAsText(file, "utf-8");
  }

  function mergeBooks(imported) {
    const map = new Map();
    state.books.forEach(b => { map.set(normalizeSearch(b.title) + "||" + normalizeSearch(b.author), b); });
    let added = 0, updated = 0;
    imported.forEach(b => {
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
      state.books = state.pendingImport.map(b => normalizeBook({ ...b, id: uid() }));
      toast("?? ??????? ??????? ??????? ?????????");
    } else {
      const r = mergeBooks(state.pendingImport);
      toast(`?? ?????: ${arNum(r.added)} ????? ${arNum(r.updated)} ?????`);
    }
    state.pendingImport = null;
    if (els.importChoice) els.importChoice.hidden = true;
    if (els.importFile) els.importFile.value = "";
    syncCategorySelect();
    render();
  }
