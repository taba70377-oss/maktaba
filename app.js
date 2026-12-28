/* ==========================================================================
   خزانة الكتب — الفهرس الشخصي
   تطبيق ويب كامل: بيانات محلية، بحث وتصفية، عرض بطاقات/جدول، تصدير واستيراد،
   وطباعة قائمة النواقص فقط. لا شيء يُرسل إلى الإنترنت.
   ========================================================================== */
(function () {
  "use strict";

  const DATA_KEY = "khizanat.catalog.v1";
  const THEME_KEY = "khizanat.theme.v1";
  const MASTER_KEY = "app_master_hash";
  const MASTER_USER_KEY = "app_owner_username";
  const LEGACY_MASTER_KEY = "library_master_hash_v1";
  const LEGACY_MASTER_USER_KEY = "library_master_username_v1";
  const UNLOCKED_KEY = "app_unlocked";
  const AR_DIGITS = "٠١٢٣٤٥٦٧٨٩";

  /* ---------- كلمة المرور الرئيسية وحالة الفتح ---------- */
  // Plain-JavaScript SHA-256 for contexts where Web Crypto is unavailable.
  function sha256Fallback(bytes) {
    const K = new Uint32Array([
      0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
      0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
      0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
      0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
      0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
      0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
      0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
      0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
    ]);
    const H = new Uint32Array([
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19,
    ]);
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const msg = new Uint8Array(paddedLen);
    msg.set(bytes);
    msg[bytes.length] = 0x80;
    const view = new DataView(msg.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);
    const w = new Uint32Array(64);
    const rotr = (x, n) => (x >>> n) | (x << (32 - n));
    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }
    return Array.from(H).map((x) => x.toString(16).padStart(8, "0")).join("");
  }

  async function hashPassword(password) {
    const enc = new TextEncoder().encode(String(password));
    if (globalThis.crypto && crypto.subtle && crypto.subtle.digest) {
      const buf = await crypto.subtle.digest("SHA-256", enc);
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
    }
    return sha256Fallback(enc);
  }

  function getMasterHash() {
    try {
      return localStorage.getItem(MASTER_KEY) || localStorage.getItem(LEGACY_MASTER_KEY) || "";
    } catch (e) { return ""; }
  }
  function setMasterHash(hash) {
    try { localStorage.setItem(MASTER_KEY, hash); } catch (e) {}
  }
  function getMasterUsername() {
    try {
      return localStorage.getItem(MASTER_USER_KEY) || localStorage.getItem(LEGACY_MASTER_USER_KEY) || "";
    } catch (e) { return ""; }
  }
  function setMasterUsername(name) {
    try {
      const value = clean(name);
      if (value) localStorage.setItem(MASTER_USER_KEY, value);
    } catch (e) {}
  }
  function sameUsername(a, b) {
    return clean(a).toLowerCase() === clean(b).toLowerCase();
  }
  function isUnlocked() {
    try {
      return sessionStorage.getItem(UNLOCKED_KEY) === "true";
    } catch (e) { return false; }
  }
  function markUnlocked(on) {
    try {
      if (on) sessionStorage.setItem(UNLOCKED_KEY, "true");
      else sessionStorage.removeItem(UNLOCKED_KEY);
    } catch (e) {}
    // Session unlock belongs to the current browser tab only.
    try { localStorage.removeItem(UNLOCKED_KEY); } catch (e) {}
  }

  let isAppUnlocked = false;
  let authGeneration = 0;

  const $ = (id) => document.getElementById(id);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- أدوات مساعدة ---------- */
  const arNum = (value) => String(value).replace(/\d/g, (d) => AR_DIGITS[+d]);

  function toLatinDigits(value) {
    return String(value ?? "").replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d))).replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)));
  }

  function clean(value) {
    return String(value ?? "").replace(/\s+/g, " ").trim();
  }

  function escapeHtml(value) {
    return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    }[ch]));
  }

  function normalizeSearch(value) {
    return String(value ?? "")
      .toLowerCase()
      .replace(/[\u064B-\u065F\u0670\u0640]/g, "")
      .replace(/[أإآٱ]/g, "ا")
      .replace(/ى/g, "ي")
      .replace(/ة/g, "ه")
      .replace(/[٠-٩]/g, (d) => String(AR_DIGITS.indexOf(d)))
      .replace(/\s+/g, " ")
      .trim();
  }

  const uid = () => "b_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);

  function formatDate(iso, options) {
    const date = iso ? new Date(iso) : new Date();
    if (Number.isNaN(date.getTime())) return "—";
    try {
      return new Intl.DateTimeFormat("ar-EG", options || { day: "numeric", month: "long", year: "numeric" }).format(date);
    } catch (error) {
      return date.toLocaleDateString();
    }
  }

  function todayFileStamp() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  }

  function arabicCount(n, forms) {
    if (n === 1) return forms.one;
    if (n === 2) return forms.two;
    if (n >= 3 && n <= 10) return arNum(n) + " " + forms.few;
    return arNum(n) + " " + forms.many;
  }

  function missingSentence(n) {
    if (n === 1) return "يوجد كتاب واحد يحتاج إلى استكمال";
    if (n === 2) return "يوجد كتابان يحتاجان إلى استكمال";
    if (n >= 3 && n <= 10) return "يوجد " + arNum(n) + " كتب تحتاج إلى استكمال";
    return "يوجد " + arNum(n) + " كتابًا يحتاج إلى استكمال";
  }

  function safeGet(key) {
    try {
      return localStorage.getItem(key);
    } catch (error) {
      return null;
    }
  }

  function safeSet(key, value) {
    try {
      localStorage.setItem(key, value);
      return true;
    } catch (error) {
      return false;
    }
  }

  /* ---------- البيانات ---------- */
  const CATEGORY_FALLBACK = "أخرى";
  const CONDITION_FALLBACK = "جيد";

  function normalizeBook(raw) {
    const source = raw && typeof raw === "object" ? raw : {};
    const completeValue = source.complete ?? source.completeness;
    const incompleteValues = [false, "incomplete", "ناقص", "لا", "no"];
    const complete = !incompleteValues.includes(
      typeof completeValue === "string" ? completeValue.trim() : completeValue
    );

    const audioValue = source.hasAudio ?? source.audio ?? source.audiobook;
    const hasAudio =
      audioValue === true ||
      audioValue === "yes" ||
      audioValue === "نعم، متوفرة" ||
      audioValue === "نعم";

    return {
      id: clean(source.id) || uid(),
      title: clean(source.title || source.name),
      author: clean(source.author || source.writer),
      mainCategory: clean(source.mainCategory || source.main_category || source.category) || CATEGORY_FALLBACK,
      subCategory: clean(source.subCategory || source.subcategory || source.sub_category),
      condition: clean(source.condition) || CONDITION_FALLBACK,
      volumes: Math.max(1, Math.min(999, parseInt(toLatinDigits(source.volumes), 10) || 1)),
      hasAudio: hasAudio,
      audioNotes: clean(source.audioNotes || source.audio_notes),
      complete: complete,
      missingParts: complete ? "" : clean(source.missingParts || source.missing_parts || source.missing),
      publisher: clean(source.publisher),
      edition: clean(source.edition || source.printEdition),
      shelf: clean(source.shelf || source.location || source.place),
      // Covers are kept as a compact image data URL so JSON export and
      // localStorage stay a single, self-contained record.
      coverImage:
        typeof (source.coverImage || source.cover) === "string" &&
        (source.coverImage || source.cover).startsWith("data:image/")
          ? source.coverImage || source.cover
          : "",
      sample: source.sample === true,
      createdAt: source.createdAt || source.created_at || new Date().toISOString(),
      updatedAt: source.updatedAt || source.updated_at || new Date().toISOString(),
    };
  }

  function seedBooks() {
    const day = (n) => new Date(Date.now() - n * 86400000).toISOString();
    return [
      {
        id: "sample_beginning",
        title: "البداية والنهاية",
        author: "ابن كثير",
        mainCategory: "التاريخ",
        subCategory: "التاريخ الإسلامي",
        condition: "جيد جداً",
        volumes: 8,
        hasAudio: false,
        audioNotes: "",
        complete: true,
        missingParts: "",
        publisher: "دار هجر",
        edition: "٢٠١٥ — الطبعة الثالثة",
        shelf: "خزانة التاريخ — رف ١",
        sample: true,
        createdAt: day(42),
        updatedAt: day(42),
      },
      {
        id: "sample_tabari",
        title: "جامع البيان — تفسير الطبري",
        author: "الإمام الطبري",
        mainCategory: "الشريعة",
        subCategory: "التفسير",
        condition: "جيد",
        volumes: 12,
        hasAudio: true,
        audioNotes: "نسخة صوتية كاملة على تطبيق audible",
        complete: false,
        missingParts: "المجلد ٤ والمجلد ٩",
        publisher: "دار المعارف",
        edition: "٢٠١٣ — الطبعة الثانية",
        shelf: "خزانة الشريعة — رف ٢",
        sample: true,
        createdAt: day(31),
        updatedAt: day(4),
      },
      {
        id: "sample_sanhouri",
        title: "الوسيط في شرح القانون المدني",
        author: "عبد الرزاق السنهوري",
        mainCategory: "القانون",
        subCategory: "القانون المدني",
        condition: "مستعمل",
        volumes: 3,
        hasAudio: false,
        audioNotes: "",
        complete: false,
        missingParts: "المجلد الثاني — ينقصه أيضًا الغلاف الخلفي",
        publisher: "دار النهضة العربية",
        edition: "٢٠٠٨ — الطبعة الخامسة",
        shelf: "خزانة القانون — رف ١",
        sample: true,
        createdAt: day(26),
        updatedAt: day(2),
      },
      {
        id: "sample_ayyam",
        title: "الأيام",
        author: "طه حسين",
        mainCategory: "الأدب",
        subCategory: "السيرة الذاتية",
        condition: "ممتاز",
        volumes: 1,
        hasAudio: true,
        audioNotes: "متاحة على تطبيق كتاب صوتي",
        complete: true,
        missingParts: "",
        publisher: "دار المعارف",
        edition: "٢٠١٠ — الطبعة العاشرة",
        shelf: "خزانة الأدب — رف ٣",
        sample: true,
        createdAt: day(17),
        updatedAt: day(17),
      },
      {
        id: "sample_republic",
        title: "جمهورية أفلاطون",
        author: "أفلاطون",
        mainCategory: "الفلسفة",
        subCategory: "الفلسفة السياسية",
        condition: "جيد",
        volumes: 1,
        hasAudio: false,
        audioNotes: "",
        complete: true,
        missingParts: "",
        publisher: "دار الهلال",
        edition: "٢٠١٧ — الطبعة الأولى",
        shelf: "خزانة الفلسفة — رف ١",
        sample: true,
        createdAt: day(11),
        updatedAt: day(11),
      },
      {
        id: "sample_lisan",
        title: "لسان العرب",
        author: "ابن منظور",
        mainCategory: "المعاجم",
        subCategory: "اللغة العربية",
        condition: "مستعمل",
        volumes: 15,
        hasAudio: false,
        audioNotes: "",
        complete: false,
        missingParts: "المجلدات ٧، ٨، و١١",
        publisher: "دار صادر",
        edition: "٢٠٠٣ — الطبعة الثالثة",
        shelf: "خزانة المعاجم — رف ٢",
        sample: true,
        createdAt: day(7),
        updatedAt: day(1),
      },
    ].map(normalizeBook);
  }

  function loadState() {
    const state = {
      books: [],
      filters: { q: "", category: "all", shelf: "all", completeness: "all", audio: "all", multi: false },
      view: "grid",
      firstRun: false,
    };

    let stored = safeGet(DATA_KEY);
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        const books = Array.isArray(parsed) ? parsed : parsed && Array.isArray(parsed.books) ? parsed.books : [];
        state.books = books.map(normalizeBook).filter((book) => book.title || book.author);
        if (parsed && parsed.view === "table") state.view = "table";
      } catch (error) {
        state.books = [];
      }
    } else {
      state.books = seedBooks();
      state.firstRun = true;
      persist(state);
    }

    return state;
  }

  function persist(state) {
    if (!isAppUnlocked) return false;
    return safeSet(
      DATA_KEY,
      JSON.stringify({
        app: "خزانة الكتب — الفهرس الشخصي",
        version: 1,
        savedAt: new Date().toISOString(),
        view: state.view,
        books: state.books,
      })
    );
  }

  let state = {
    books: [],
    filters: { q: "", category: "all", shelf: "all", completeness: "all", audio: "all", multi: false },
    view: "grid",
    firstRun: false,
  };

  /* ---------- عناصر الواجهة ---------- */
    const elements = {
    html: document.documentElement,
    body: document.body,
    lockScreen: $("lockScreen"),
    lockSub: $("lockSub"),
    lockEyebrow: $("lockEyebrow"),
    setupSection: $("setupSection"),
    setupView: $("setupView"),
    setupUsername: $("setupUsername"),
    setupPassword: $("setupPassword"),
    setupConfirmPassword: $("setupConfirmPassword"),
    setupPasswordConfirm: $("setupPasswordConfirm"), // معرّف قديم للتوافق
    setupError: $("setupError"),
    saveSetupBtn: $("saveSetupBtn"),
    cancelSetupBtn: $("cancelSetupBtn"),
    setupBtn: $("setupBtn"), // معرّف قديم للتوافق
    unlockSection: $("unlockSection"),
    unlockView: $("unlockView"),
    lockUsername: $("lockUsername"),
    lockPassword: $("lockPassword"),
    lockError: $("lockError"),
    unlockBtn: $("unlockBtn"),
    resetCredentialsBtn: $("resetCredentialsBtn"),
    changeCredentialsBtn: $("changeCredentialsBtn"),
    lockAppBtn: $("lockAppBtn"),
    logoutBtn: $("lockAppBtn") || $("logoutBtn"),
    headerUsernameDisplay: $("headerUsernameDisplay"),
    themeBtn: $("themeBtn"),
    themeMeta: document.querySelector('meta[name="theme-color"]'),
    searchInput: $("searchInput"),
    searchClear: $("searchClear"),
    statTitles: $("statTitles"),
    statVolumes: $("statVolumes"),
    statComplete: $("statComplete"),
    statMissing: $("statMissing"),
    statAudio: $("statAudio"),
    categoryFilter: $("categoryFilter"),
    shelfFilter: $("shelfFilter"),
    completenessFilter: $("completenessFilter"),
    audioFilter: $("audioFilter"),
    resetFiltersToolbarBtn: $("resetFiltersToolbarBtn"),
    resetFiltersBtn: $("resetFiltersBtn"),
    cardsView: $("cardsView"),
    tableView: $("tableView"),
    tableBody: $("tableBody"),
    emptyState: $("emptyState"),
    libraryTitle: $("libraryTitle"),
    resultCount: $("resultCount"),
    missingBanner: $("missingBanner"),
    missingBannerCount: $("missingBannerCount"),
    bookModal: $("bookModal"),
    bookModalTitle: $("bookModalTitle"),
    bookForm: $("bookForm"),
    bookId: $("bookId"),
    coverInput: $("bookCoverInput"),
    coverPreviewContainer: $("bookCoverPreviewContainer"),
    coverPreview: $("bookCoverPreview"),
    removeCoverBtn: $("removeBookCoverBtn"),
    title: $("title"),
    author: $("author"),
    mainCategory: $("mainCategory"),
    subCategory: $("subCategory"),
    publisher: $("publisher"),
    edition: $("edition"),
    shelf: $("shelf"),
    shelfOptions: $("shelfOptions"),
    condition: $("condition"),
    volumes: $("volumes"),
    audioNotes: $("audioNotes"),
    audioNotesField: $("audioNotesField"),
    missingFields: $("missingFields"),
    missingParts: $("missingParts"),
    saveBookBtn: $("saveBookBtn"),
    deleteModal: $("deleteModal"),
    deleteBookName: $("deleteBookName"),
    confirmDeleteBtn: $("confirmDeleteBtn"),
    dataModal: $("dataModal"),
    importFile: $("importFile"),
    importChoice: $("importChoice"),
    importCount: $("importCount"),
    mergeImportBtn: $("mergeImportBtn"),
    replaceImportBtn: $("replaceImportBtn"),
    cancelImportBtn: $("cancelImportBtn"),
    sampleDataBlock: $("sampleDataBlock"),
    clearSampleBtn: $("clearSampleBtn"),
    installBtn: $("installBtn"),
    printBody: $("printBody"),
    printEmpty: $("printEmpty"),
    printCount: $("printCount"),
    printDate: $("printDate"),
    printFootDate: $("printFootDate"),
    printReport: $("printReport"),
    toast: $("toast"),
    footerYear: $("footerYear"),
  };

  function clearPasswordInputs() {
    ["lockPassword", "setupPassword", "setupConfirmPassword", "setupPasswordConfirm"].forEach((id) => {
      const input = $(id);
      if (input) input.value = "";
    });
    if (elements.lockScreen) {
      $$('input[type="password"]', elements.lockScreen).forEach((input) => {
        input.value = "";
      });
    }
  }

  function clearCredentialInputs() {
    clearPasswordInputs();
    ["lockUsername", "setupUsername"].forEach((id) => {
      const input = $(id);
      if (input) input.value = "";
    });
  }

  function updateHeaderUsername() {
    const badge = elements.headerUsernameDisplay;
    if (!badge) return;
    const username = clean(getMasterUsername());
    if (isAppUnlocked && username) {
      badge.textContent = username;
      badge.style.display = "inline-flex";
      badge.hidden = false;
    } else {
      badge.textContent = "";
      badge.style.display = "none";
      badge.hidden = true;
    }
  }
  window.updateHeaderUsername = updateHeaderUsername;

  // Hide the entire app immediately, before any load check or interaction.
  function enforceLockedNow() {
    isAppUnlocked = false;
    if (elements.body) elements.body.classList.add("is-locked");
    if (elements.lockScreen) elements.lockScreen.hidden = false;
    clearCredentialInputs();
    updateHeaderUsername();
  }
  enforceLockedNow();

  /* ---------- المظهر ---------- */

  /* ---------- تسجيل الدخول والجلسة ---------- */
  function setLockError(message) {
    if (elements.lockError) elements.lockError.textContent = message || "";
  }
  function setSetupError(message) {
    if (elements.setupError) elements.setupError.textContent = message || "";
  }

  function isMasterUnlockActive() {
    return isUnlocked() && !!getMasterHash();
  }

  // `setup` يفرض شاشة الإعداد الأولي / إعادة تعيين بيانات الدخول حتى لو وُجدت بيانات قديمة.
  function toggleAuthScreens(showSetup) {
    const setup = !!showSetup;
    if (elements.setupSection) elements.setupSection.hidden = !setup;
    if (elements.setupView) elements.setupView.hidden = !setup;
    if (elements.unlockSection) elements.unlockSection.hidden = setup;
    if (elements.unlockView) elements.unlockView.hidden = setup;
    if (elements.cancelSetupBtn) {
      // Show cancel only when existing credentials can be returned to.
      elements.cancelSetupBtn.hidden = !(setup && !!getMasterHash());
    }
  }
  window.toggleAuthScreens = toggleAuthScreens;

  function showLockScreen(options) {
    const forceSetup = !!(options && options.setup);
    authGeneration += 1;
    enforceLockedNow();
    const hasMaster = !!getMasterHash();
    const hasUser = !!clean(getMasterUsername());
    const showSetup = forceSetup || (!hasMaster && !hasUser);
    toggleAuthScreens(showSetup);
    if (elements.lockEyebrow) {
      elements.lockEyebrow.textContent = showSetup
        ? "الإعداد الأولي · خصوصية تامة"
        : "خصوصية تامة · بياناتك على جهازك";
    }
    if (elements.lockSub) {
      elements.lockSub.textContent = showSetup
        ? (forceSetup
          ? "عيّن اسم مستخدم وكلمة مرور رئيسية جديدة لحماية بيانات مكتبتك على هذا الجهاز."
          : "أنشئ اسم مستخدم وكلمة مرور رئيسية لحماية بيانات مكتبتك على هذا الجهاز.")
        : "أدخل اسم المستخدم وكلمة المرور الرئيسية لفتح فهرس كتبك.";
    }
    // تعبئة اسم المالك المحفوظ مسبقًا مع إبقاء حقل كلمة المرور فارغًا ورسائل الخطأ صامتة عند العرض.
    if (elements.lockUsername) elements.lockUsername.value = clean(getMasterUsername());
    if (elements.lockPassword) elements.lockPassword.value = "";
    setLockError("");
    setSetupError("");
    if (elements.body) elements.body.classList.add("lock-open");
    const target = showSetup ? elements.setupUsername : (elements.lockUsername && !elements.lockUsername.value ? elements.lockUsername : elements.lockPassword);
    try { if (target) target.focus(); } catch (e) {}
    window.setTimeout(() => {
      try { if (target) target.focus(); } catch (e) {}
    }, 0);
  }

  function showSetupMode() {
    showLockScreen({ setup: true });
  }

  function hideLockScreen() {
    if (elements.lockScreen) elements.lockScreen.hidden = true;
    if (elements.body) elements.body.classList.remove("lock-open", "is-locked");
    setLockError("");
    setSetupError("");
    clearCredentialInputs();
    updateHeaderUsername();
  }

  function mountApp() {
    updateHeaderUsername();
    state = loadState();
    const storedTheme = safeGet(THEME_KEY);
    if (storedTheme === "dark" || storedTheme === "light") {
      themeIsStored = true;
      applyTheme(storedTheme);
    } else {
      applyTheme(elements.html.dataset.theme || "light");
    }
    if (elements.searchInput) elements.searchInput.value = "";
    if (elements.lockAppBtn) {
      elements.lockAppBtn.hidden = false;
      const label = elements.lockAppBtn.querySelector(".btn-label");
      if (label) label.textContent = "قفل التطبيق";
      elements.lockAppBtn.setAttribute("aria-label", "قفل التطبيق");
      elements.lockAppBtn.title = "قفل التطبيق وإخفاء البيانات";
    }
    render({ shelves: true });
    if (state.firstRun) {
      window.setTimeout(() => {
        if (isAppUnlocked) {
          toast("مرحبًا بك في خزانة الكتب. أضف كتبك أو ابدأ بالبيانات التجريبية لاكتشاف التطبيق.");
        }
      }, 700);
    }
  }

  async function handleSetupMaster() {
    setSetupError("");
    const user = elements.setupUsername ? clean(elements.setupUsername.value) : "";
    const p1 = elements.setupPassword ? String(elements.setupPassword.value) : "";
    const p2 = (elements.setupConfirmPassword && elements.setupConfirmPassword.value)
      ? String(elements.setupConfirmPassword.value)
      : (elements.setupPasswordConfirm ? String(elements.setupPasswordConfirm.value) : "");
    // Clear every password field immediately after the attempt.
    clearPasswordInputs();
    if (!user) {
      setSetupError("يرجى إدخال اسم المستخدم.");
      if (elements.setupUsername) elements.setupUsername.focus();
      return;
    }
    if (!p1 || !p2) {
      setSetupError("يرجى إدخال كلمة المرور الرئيسية وتأكيدها.");
      if (elements.setupPassword) elements.setupPassword.focus();
      return;
    }
    if (p1 !== p2) {
      setSetupError("كلمتا المرور غير متطابقتين.");
      if (elements.setupPassword) elements.setupPassword.focus();
      return;
    }
    const generation = authGeneration;
    const hash = await hashPassword(p1);
    if (generation !== authGeneration) return;
    setMasterUsername(user);
    setMasterHash(hash);
    markUnlocked(true);
    isAppUnlocked = true;
    hideLockScreen();
    mountApp();
    updateHeaderUsername();
    toast("تم حفظ بيانات الدخول وفتح الخزانة.");
  }

  function handleResetCredentials() {
    authGeneration += 1;
    markUnlocked(false);
    isAppUnlocked = false;
    pendingImport = null;
    pendingDeleteId = null;
    replaceArmed = false;
    clearSampleArmed = false;
    try {
      [MASTER_KEY, MASTER_USER_KEY, LEGACY_MASTER_KEY, LEGACY_MASTER_USER_KEY, UNLOCKED_KEY].forEach((key) => {
        localStorage.removeItem(key);
        sessionStorage.removeItem(key);
      });
    } catch (e) {}
    [elements.bookModal, elements.deleteModal, elements.dataModal].forEach((modal) => {
      if (modal) modal.hidden = true;
    });
    if (elements.body) elements.body.classList.remove("modal-open", "lock-open");
    if (elements.cardsView) elements.cardsView.innerHTML = "";
    if (elements.tableBody) elements.tableBody.innerHTML = "";
    if (elements.resultCount) elements.resultCount.textContent = "";
    setLockError("");
    setSetupError("");
    showSetupMode();
  }

  function handleCancelSetup() {
    setSetupError("");
    setLockError("");
    clearCredentialInputs();
    toggleAuthScreens(false);
    if (elements.lockUsername) {
      if (!elements.lockUsername.value) elements.lockUsername.value = clean(getMasterUsername());
      try { elements.lockUsername.focus(); } catch (e) {}
    }
  }

  async function handleUnlock() {
    setLockError("");
    const user = elements.lockUsername ? clean(elements.lockUsername.value) : "";
    const pw = elements.lockPassword ? String(elements.lockPassword.value) : "";
    // Clear every password field immediately after the attempt.
    clearPasswordInputs();
    if (!pw) {
      setLockError("يرجى إدخال كلمة المرور الرئيسية.");
      if (elements.lockPassword) elements.lockPassword.focus();
      return;
    }
    if (!user) {
      setLockError("يرجى إدخال اسم المستخدم.");
      if (elements.lockUsername) elements.lockUsername.focus();
      return;
    }
    const stored = getMasterHash();
    if (!stored) {
      showSetupMode();
      return;
    }
    const storedUser = clean(getMasterUsername());
    const generation = authGeneration;
    const hash = await hashPassword(pw);
    if (generation !== authGeneration) return;
    if (!storedUser) {
      // Older single-password installs: adopt the username used to unlock.
      if (hash !== stored) {
        setLockError("كلمة المرور غير صحيحة.");
        if (elements.lockPassword) elements.lockPassword.focus();
        return;
      }
      setMasterUsername(user);
    } else if (!sameUsername(storedUser, user)) {
      setLockError("اسم المستخدم غير صحيح.");
      if (elements.lockUsername) elements.lockUsername.focus();
      return;
    } else if (hash !== stored) {
      setLockError("كلمة المرور غير صحيحة.");
      if (elements.lockPassword) elements.lockPassword.focus();
      return;
    }
    markUnlocked(true);
    isAppUnlocked = true;
    hideLockScreen();
    mountApp();
    updateHeaderUsername();
    toast("تم فتح التطبيق بنجاح.");
  }

  function handleLock() {
    authGeneration += 1;
    // Clear credential fields immediately on every locking attempt.
    clearCredentialInputs();
    if (elements.lockPassword) elements.lockPassword.value = "";
    markUnlocked(false);
    isAppUnlocked = false;
    updateHeaderUsername();
    pendingImport = null;
    pendingDeleteId = null;
    replaceArmed = false;
    clearSampleArmed = false;
    [elements.bookModal, elements.deleteModal, elements.dataModal].forEach((modal) => {
      if (modal) modal.hidden = true;
    });
    if (elements.body) elements.body.classList.remove("modal-open", "lock-open");
    // Clear visible data in memory; the saved catalogue stays in localStorage.
    if (elements.cardsView) elements.cardsView.innerHTML = "";
    if (elements.tableBody) elements.tableBody.innerHTML = "";
    if (elements.tableHead) elements.tableHead.innerHTML = "";
    if (elements.resultCount) elements.resultCount.textContent = "";
    showLockScreen();
  }

  function bindAuthEvents() {
    if (elements.unlockBtn) elements.unlockBtn.addEventListener("click", handleUnlock);
    if (elements.saveSetupBtn) elements.saveSetupBtn.addEventListener("click", handleSetupMaster);
    if (elements.setupBtn) elements.setupBtn.addEventListener("click", handleSetupMaster);
    const resetBtn = elements.resetCredentialsBtn || document.getElementById("resetCredentialsBtn");
    if (resetBtn) resetBtn.addEventListener("click", handleResetCredentials);
    const cancelSetupBtn = elements.cancelSetupBtn || document.getElementById("cancelSetupBtn");
    if (cancelSetupBtn) cancelSetupBtn.addEventListener("click", handleCancelSetup);
    if (elements.changeCredentialsBtn) elements.changeCredentialsBtn.addEventListener("click", handleResetCredentials);
    const lockBtn = elements.lockAppBtn || elements.logoutBtn;
    if (lockBtn) lockBtn.addEventListener("click", handleLock);

    // إبقاء حقل المعرّف القديم متزامنًا مع حقل التأكيد الجديد للتوافق الكامل.
    const syncConfirm = (from, to) => {
      if (!from || !to) return;
      from.addEventListener("input", () => {
        if (to.value !== from.value) to.value = from.value;
        setSetupError("");
      });
    };
    syncConfirm(elements.setupConfirmPassword, elements.setupPasswordConfirm);
    syncConfirm(elements.setupPasswordConfirm, elements.setupConfirmPassword);

    if (elements.lockUsername) {
      elements.lockUsername.addEventListener("input", () => setLockError(""));
      elements.lockUsername.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (elements.lockPassword) elements.lockPassword.focus();
        }
      });
    }
    if (elements.lockPassword) {
      elements.lockPassword.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); handleUnlock(); }
      });
      elements.lockPassword.addEventListener("input", () => setLockError(""));
    }
    if (elements.setupUsername) {
      elements.setupUsername.addEventListener("input", () => setSetupError(""));
      elements.setupUsername.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (elements.setupPassword) elements.setupPassword.focus();
        }
      });
    }
    if (elements.setupPassword) {
      elements.setupPassword.addEventListener("input", () => setSetupError(""));
      elements.setupPassword.addEventListener("keydown", (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          if (elements.setupConfirmPassword) elements.setupConfirmPassword.focus();
        }
      });
    }
    if (elements.setupConfirmPassword) {
      elements.setupConfirmPassword.addEventListener("input", () => setSetupError(""));
      elements.setupConfirmPassword.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); handleSetupMaster(); }
      });
    }
    if (elements.setupPasswordConfirm) {
      elements.setupPasswordConfirm.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); handleSetupMaster(); }
      });
    }
  }

  // On load: show setup when no owner credentials exist; otherwise restore session unlock or show lock screen.
  async function initAuthSystem() {
    bindAuthEvents();
    try { localStorage.removeItem(UNLOCKED_KEY); } catch (e) {}
    const hasMaster = !!getMasterHash();
    const hasUser = !!clean(getMasterUsername());
    const unlocked = isUnlocked();

    if (!hasMaster || !hasUser) {
      markUnlocked(false);
      isAppUnlocked = false;
      if (elements.body) elements.body.classList.add("is-locked");
      if (elements.lockScreen) elements.lockScreen.hidden = false;
      toggleAuthScreens(true);
      return;
    }

    if (unlocked) {
      isAppUnlocked = true;
      if (elements.body) elements.body.classList.remove("is-locked");
      if (elements.lockScreen) elements.lockScreen.hidden = true;
      mountApp();
      updateHeaderUsername();
      return;
    }

    markUnlocked(false);
    isAppUnlocked = false;
    showLockScreen(); // credentials exist but app is locked
  }
  window.initAuthSystem = initAuthSystem;

  // Block all interactions outside the lock gate while locked.
  function guardWhileLocked(event) {
    if (isAppUnlocked) return;
    const target = event.target;
    if (target && elements.lockScreen && elements.lockScreen.contains(target)) return;
    if (event.type === "keydown" && event.key === "Tab") return;
    event.preventDefault();
    event.stopImmediatePropagation();
    event.stopPropagation();
  }
  ["click", "mousedown", "mouseup", "keydown", "keyup", "input", "change", "submit", "touchstart"].forEach((type) => {
    document.addEventListener(type, guardWhileLocked, true);
  });

  let themeIsStored = !!safeGet(THEME_KEY);
  let toastTimer = 0;

  function applyTheme(theme) {
    const dark = theme === "dark";
    elements.html.dataset.theme = dark ? "dark" : "light";
    if (elements.themeMeta) elements.themeMeta.setAttribute("content", dark ? "#0A2118" : "#113829");
    elements.themeBtn.setAttribute("aria-label", dark ? "التبديل إلى المظهر الفاتح" : "التبديل إلى المظهر الداكن");
    elements.themeBtn.title = dark ? "المظهر الفاتح" : "المظهر الداكن";
  }

  function currentTheme() {
    return elements.html.dataset.theme === "dark" ? "dark" : "light";
  }

  function toggleTheme() {
    const next = currentTheme() === "dark" ? "light" : "dark";
    themeIsStored = true;
    safeSet(THEME_KEY, next);
    applyTheme(next);
  }

  applyTheme(elements.html.dataset.theme || "light");
  elements.themeBtn.addEventListener("click", toggleTheme);

  const prefersDark = window.matchMedia ? window.matchMedia("(prefers-color-scheme: dark)") : null;
  if (prefersDark && prefersDark.addEventListener) {
    prefersDark.addEventListener("change", (event) => {
      if (!themeIsStored) applyTheme(event.matches ? "dark" : "light");
    });
  }

  /* ---------- الإشعارات ---------- */
  function toast(message) {
    elements.toast.textContent = message;
    elements.toast.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 3200);
  }

  /* ---------- النوافذ ---------- */
  let lastFocused = null;
  let pendingDeleteId = null;
  let pendingImport = null;
  let replaceArmed = false;
  let clearSampleArmed = false;

  function openModal(modal, focusSelector) {
    lastFocused = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("modal-open");
    const target = focusSelector ? modal.querySelector(focusSelector) : modal.querySelector("input, select, textarea, button");
    window.setTimeout(() => {
      if (target && typeof target.focus === "function") target.focus();
    }, 40);
  }

  function closeModal(modal) {
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    const stillOpen = $$(".modal").some((item) => !item.hidden);
    if (!stillOpen) document.body.classList.remove("modal-open");
    if (modal === elements.dataModal) {
      elements.importChoice.hidden = true;
      pendingImport = null;
      resetReplaceButton();
      resetClearSampleButton();
    }
    if (lastFocused && typeof lastFocused.focus === "function") {
      lastFocused.focus();
      lastFocused = null;
    }
  }

  $$("[data-close]").forEach((button) => {
    button.addEventListener("click", () => {
      const modal = $(button.getAttribute("data-close"));
      if (modal) closeModal(modal);
    });
  });

  $$(".modal").forEach((modal) => {
    modal.addEventListener("mousedown", (event) => {
      if (event.target === modal) closeModal(modal);
    });
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      const openModals = $$(".modal").filter((modal) => !modal.hidden);
      if (openModals.length) {
        event.preventDefault();
        closeModal(openModals[openModals.length - 1]);
        return;
      }
      if (document.activeElement === elements.searchInput) {
        elements.searchInput.blur();
      }
    }

    if (event.key === "Tab") {
      const openModalEl = $$(".modal").filter((modal) => !modal.hidden).pop();
      if (!openModalEl) return;
      const focusable = $$(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
        openModalEl
      ).filter((el) => el.offsetParent !== null || el === document.activeElement);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      }
    }

    const target = event.target;
    const typing = target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.tagName === "SELECT" || target.isContentEditable);

    if (!typing && event.key === "/" && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      elements.searchInput.focus();
    }

    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
      event.preventDefault();
      elements.searchInput.focus();
      elements.searchInput.select();
    }
  });

  /* ---------- تصفية وعرض ---------- */
  function activeFilterCount() {
    let count = 0;
    if (state.filters.q) count += 1;
    if (state.filters.category !== "all") count += 1;
    if (state.filters.shelf !== "all") count += 1;
    if (state.filters.completeness !== "all") count += 1;
    if (state.filters.audio !== "all") count += 1;
    if (state.filters.multi) count += 1;
    return count;
  }

  function resetFilters() {
    state.filters = { q: "", category: "all", shelf: "all", completeness: "all", audio: "all", multi: false };
    elements.searchInput.value = "";
    syncSearchClear();
  }

  function filteredBooks() {
    const query = normalizeSearch(state.filters.q);
    const terms = query ? query.split(" ").filter(Boolean) : [];

    let list = state.books.filter((book) => {
      if (state.filters.category !== "all" && book.mainCategory !== state.filters.category) return false;
      if (state.filters.shelf !== "all" && book.shelf !== state.filters.shelf) return false;
      if (state.filters.completeness === "complete" && !book.complete) return false;
      if (state.filters.completeness === "missing" && book.complete) return false;
      if (state.filters.audio === "yes" && !book.hasAudio) return false;
      if (state.filters.audio === "no" && book.hasAudio) return false;
      if (state.filters.multi && book.volumes < 2) return false;

      if (terms.length) {
        const haystack = normalizeSearch(
          [
            book.title,
            book.author,
            book.mainCategory,
            book.subCategory,
            book.publisher,
            book.edition,
            book.shelf,
            book.condition,
            book.missingParts,
            book.audioNotes,
          ].join(" ")
        );
        if (!terms.every((term) => haystack.includes(term))) return false;
      }

      return true;
    });

    list.sort((a, b) => {
      if (state.filters.multi) {
        if (b.volumes !== a.volumes) return b.volumes - a.volumes;
      }
      return a.title.localeCompare(b.title, "ar");
    });

    return list;
  }

  function stats() {
    return state.books.reduce(
      (acc, book) => {
        acc.titles += 1;
        acc.volumes += book.volumes;
        if (book.complete) acc.complete += 1;
        else acc.missing += 1;
        if (book.hasAudio) acc.audio += 1;
        return acc;
      },
      { titles: 0, volumes: 0, complete: 0, missing: 0, audio: 0 }
    );
  }

  function icon(name, cls) {
    return '<svg class="icon' + (cls ? " " + cls : "") + '" aria-hidden="true"><use href="#i-' + name + '"></use></svg>';
  }

  function detailsRow(iconName, text, label) {
    if (!text) return "";
    return (
      '<div class="detail-row">' +
      icon(iconName) +
      (label ? "<span>" + escapeHtml(label) + "</span>" : "") +
      "<strong>" + escapeHtml(text) + "</strong>" +
      "</div>"
    );
  }

  function coverMarkup(book) {
    const title = escapeHtml(book.title || "كتاب");
    if (book.coverImage) {
      return (
        '<div class="book-cover">' +
        '<img class="book-cover-img" src="' + escapeHtml(book.coverImage) + '" alt="غلاف ' + title + '" loading="lazy">' +
        "</div>"
      );
    }
    const initial = escapeHtml((book.title || "م").trim().charAt(0) || "م");
    return (
      '<div class="book-cover book-cover-placeholder" role="img" aria-label="غلاف ' + title + '">' +
      '<span class="book-cover-letter">' + initial + "</span>" +
      '<span class="book-cover-title">' + title + "</span>" +
      "</div>"
    );
  }

  function bookCard(book) {
    const incomplete = !book.complete;
    const publisherLine = [book.publisher, book.edition].filter(Boolean).join(" — ");

    const tags = [];
    tags.push('<span class="tag tag-volume">' + icon("layers") + arNum(book.volumes) + (book.volumes === 1 ? " مجلد" : " مجلدات") + "</span>");
    if (book.hasAudio) tags.push('<span class="tag tag-audio">' + icon("headphones") + "نسخة مسموعة</span>");
    tags.push(
      incomplete
        ? '<span class="tag tag-volume">' + icon("alert") + "ناقص</span>"
        : '<span class="tag tag-complete">' + icon("check") + "مكتمل</span>"
    );
    tags.push('<span class="tag">' + icon("gem") + escapeHtml(book.condition) + "</span>");
    if (book.sample) tags.push('<span class="tag tag-sample">' + icon("sparkle") + "تجريبي</span>");

    return (
      '<article class="book-card' + (incomplete ? " is-incomplete" : "") + '" data-id="' + escapeHtml(book.id) + '">' +
        '<div class="book-card-head">' +
          '<span class="category-chip"><span class="dot"></span>' + escapeHtml(book.mainCategory) + "</span>" +
          '<div class="card-actions">' +
            '<button class="icon-btn" type="button" data-action="edit" data-id="' + escapeHtml(book.id) + '" aria-label="تعديل ' + escapeHtml(book.title) + '" title="تعديل">' + icon("edit") + "</button>" +
            '<button class="icon-btn danger" type="button" data-action="delete" data-id="' + escapeHtml(book.id) + '" aria-label="حذف ' + escapeHtml(book.title) + '" title="حذف">' + icon("trash") + "</button>" +
          "</div>" +
        "</div>" +
        '<div class="book-card-body">' +
          coverMarkup(book) +
          '<div class="book-card-copy">' +
            '<h3 class="book-title">' + escapeHtml(book.title) + "</h3>" +
            '<p class="book-author"><span>المؤلف:</span> ' + escapeHtml(book.author || "غير مدوّن") + "</p>" +
            '<div class="book-details">' +
              (publisherLine ? detailsRow("building", publisherLine) : "") +
              (book.shelf ? detailsRow("shelf", book.shelf) : "") +
              (book.subCategory ? detailsRow("book", book.subCategory, "التصنيف الفرعي:") : "") +
            "</div>" +
          "</div>" +
        "</div>" +
        '<div class="book-tags">' + tags.join("") + "</div>" +
        (incomplete && book.missingParts
          ? '<div class="missing-note"><span class="missing-note-label">' + icon("alert") + "بيان النواقص</span><p>" + escapeHtml(book.missingParts) + "</p></div>"
          : "") +
        '<div class="book-card-foot">' +
          '<span class="shelf">' + icon("shelf") + escapeHtml(book.shelf || "بدون رف محدد") + "</span>" +
          '<span>' + escapeHtml(formatDate(book.updatedAt, { day: "numeric", month: "short" })) + "</span>" +
        "</div>" +
      "</article>"
    );
  }

  function statusPill(complete) {
    return complete
      ? '<span class="status-pill status-complete">' + icon("check") + "مكتمل</span>"
      : '<span class="status-pill status-missing">' + icon("alert") + "ناقص</span>";
  }

  function bookRow(book) {
    const publisherLine = [book.publisher, book.edition].filter(Boolean).join(" — ");
    return (
      "<tr" + (!book.complete ? ' class="row-incomplete"' : "") + ' data-id="' + escapeHtml(book.id) + '">' +
        '<td><span class="table-title">' + escapeHtml(book.title) + '</span><span class="table-author">' + escapeHtml(book.author || "غير مدوّن") + "</span></td>" +
        '<td><span class="table-cat">' + escapeHtml(book.mainCategory) + '</span><span class="table-sub">' + escapeHtml(book.subCategory || "—") + "</span></td>" +
        "<td>" + (publisherLine ? escapeHtml(publisherLine) : "—") + "</td>" +
        "<td>" + escapeHtml(book.shelf || "—") + "</td>" +
        '<td style="white-space:nowrap">' + arNum(book.volumes) + "</td>" +
        "<td>" + statusPill(book.complete) + "</td>" +
        "<td>" + (book.hasAudio ? '<span class="status-pill status-complete">' + icon("headphones") + "نعم</span>" : '<span class="status-pill status-neutral">لا</span>') + "</td>" +
        '<td class="table-missing">' + (!book.complete ? escapeHtml(book.missingParts || "غير محدد") : "—") + "</td>" +
        '<td><div class="table-actions">' +
          '<button class="icon-btn" type="button" data-action="edit" data-id="' + escapeHtml(book.id) + '" aria-label="تعديل ' + escapeHtml(book.title) + '" title="تعديل">' + icon("edit") + "</button>" +
          '<button class="icon-btn" type="button" data-action="delete" data-id="' + escapeHtml(book.id) + '" aria-label="حذف ' + escapeHtml(book.title) + '" title="حذف">' + icon("trash") + "</button>" +
        "</div></td>" +
      "</tr>"
    );
  }

  function syncSearchClear() {
    elements.searchClear.hidden = !elements.searchInput.value;
  }

  function syncControls() {
    $$("[data-pill]").forEach((pill) => {
      const value = pill.getAttribute("data-pill");
      let active = false;
      if (value === "all") {
        active = state.filters.completeness === "all" && state.filters.audio === "all" && !state.filters.multi;
      } else if (value === "missing") {
        active = state.filters.completeness === "missing";
      } else if (value === "complete") {
        active = state.filters.completeness === "complete";
      } else if (value === "audio") {
        active = state.filters.audio === "yes";
      }
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", active ? "true" : "false");
    });

    elements.categoryFilter.value = state.filters.category;
    elements.shelfFilter.value = state.filters.shelf;
    elements.completenessFilter.value = state.filters.completeness;
    elements.audioFilter.value = state.filters.audio;

    $$("[data-view]").forEach((button) => {
      const active = button.getAttribute("data-view") === state.view;
      button.classList.toggle("is-active", active);
      button.setAttribute("aria-pressed", active ? "true" : "false");
    });

    const s = stats();
    const hasAnyFilters = activeFilterCount() > 0;
    const multiOnly = state.filters.multi;
    const completeOnly = state.filters.completeness === "complete" && state.filters.audio === "all" && !multiOnly;
    const missingOnly = state.filters.completeness === "missing" && state.filters.audio === "all" && !multiOnly;
    const audioOnly = state.filters.audio === "yes" && state.filters.completeness === "all" && !multiOnly;

    const activeStat = !hasAnyFilters
      ? "total"
      : multiOnly && activeFilterCount() === 1
      ? "volumes"
      : completeOnly && activeFilterCount() === 1
      ? "complete"
      : missingOnly && activeFilterCount() === 1
      ? "missing"
      : audioOnly && activeFilterCount() === 1
      ? "audio"
      : null;

    $$("[data-stat]").forEach((card) => {
      const active = card.getAttribute("data-stat") === activeStat;
      card.setAttribute("aria-pressed", active ? "true" : "false");
    });

    elements.statTitles.textContent = arNum(s.titles);
    elements.statVolumes.textContent = arNum(s.volumes);
    elements.statComplete.textContent = arNum(s.complete);
    elements.statMissing.textContent = arNum(s.missing);
    elements.statAudio.textContent = arNum(s.audio);

    elements.missingBanner.hidden = s.missing === 0;
    elements.missingBannerCount.textContent = arNum(s.missing);

    let heading = "كل الكتب";
    if (state.filters.q) heading = "نتائج البحث";
    else if (state.filters.completeness === "missing") heading = "الكتب الناقصة";
    else if (state.filters.completeness === "complete") heading = "الكتب المكتملة";
    else if (state.filters.audio === "yes") heading = "النسخ المسموعة";
    else if (state.filters.multi) heading = "الكتب متعددة المجلدات";
    else if (activeFilterCount() > 0) heading = "نتائج التصفية";
    elements.libraryTitle.textContent = heading;

    elements.resultCount.textContent = arabicCount(filteredBooks().length, {
      one: "عنوان واحد",
      two: "عنوانان",
      few: "عناوين",
      many: "عنوانًا",
    });
  }

  const BASE_CATEGORIES = ["القانون", "التاريخ", "الأدب", "الفلسفة", "الشريعة", "المعاجم", "أخرى"];

  function syncCategoryOptions() {
    const categories = Array.from(
      new Set(BASE_CATEGORIES.concat(state.books.map((book) => book.mainCategory).filter(Boolean)))
    );
    const signature = categories.join("\u0001");
    if (elements.categoryFilter.dataset.signature === signature) return;

    elements.categoryFilter.dataset.signature = signature;
    elements.categoryFilter.innerHTML =
      '<option value="all">كل التصنيفات</option>' +
      categories.map((category) => '<option value="' + escapeHtml(category) + '">' + escapeHtml(category) + "</option>").join("");

    if (categories.includes(state.filters.category)) {
      elements.categoryFilter.value = state.filters.category;
    } else {
      elements.categoryFilter.value = "all";
      state.filters.category = "all";
    }
  }

  function syncShelfOptions() {
    const shelves = Array.from(new Set(state.books.map((book) => book.shelf).filter(Boolean))).sort((a, b) => a.localeCompare(b, "ar"));
    const current = elements.shelfFilter.value || "all";
    const signature = shelves.join("\u0001");
    if (elements.shelfFilter.dataset.signature === signature) return;

    elements.shelfFilter.dataset.signature = signature;
    elements.shelfFilter.innerHTML =
      '<option value="all">كل الرفوف</option>' +
      shelves.map((shelf) => '<option value="' + escapeHtml(shelf) + '">' + escapeHtml(shelf) + "</option>").join("");

    if (shelves.includes(current)) {
      elements.shelfFilter.value = current;
    } else {
      elements.shelfFilter.value = "all";
      if (state.filters.shelf !== "all") state.filters.shelf = "all";
    }

    elements.shelfOptions.innerHTML = shelves.map((shelf) => '<option value="' + escapeHtml(shelf) + '"></option>').join("");
  }

  function renderList() {
    const list = filteredBooks();
    elements.cardsView.innerHTML = list.map(bookCard).join("");
    elements.tableBody.innerHTML = list.map(bookRow).join("");

    const showCards = state.view === "grid";
    elements.cardsView.hidden = !showCards;
    elements.tableView.hidden = showCards;

    const empty = list.length === 0;
    elements.emptyState.hidden = !empty;
    if (empty) {
      elements.cardsView.hidden = true;
      elements.tableView.hidden = true;

      const noBooks = state.books.length === 0;
      elements.emptyState.querySelector("h2").textContent = noBooks ? "ابدأ ببناء فهرسك" : "لا توجد كتب تطابق هذا الاختيار";
      elements.emptyState.querySelector("p").textContent = noBooks
        ? "أضف أول كتاب إلى خزانتك، وسيظهر هنا مع تفاصيله ومجلداته وما ينقصه."
        : "جرّب كلمة بحث أخرى، أو أعد ضبط عوامل التصفية لعرض المكتبة كاملة.";
      elements.resetFiltersBtn.textContent = noBooks ? "إضافة أول كتاب" : "إظهار كل الكتب";
      elements.resetFiltersBtn.dataset.mode = noBooks ? "add" : "reset";
    }

    syncSearchClear();
  }

  function render(options) {
    if (!isAppUnlocked) return;
    const opts = options || {};
    if (opts.shelves) {
      syncCategoryOptions();
      syncShelfOptions();
    }
    renderList();
    syncControls();
    if (options && options.keepScroll !== true) {
      // لا نقفز إلى أعلى الصفحة أثناء البحث أو التصفية.
    }
  }

  /* ---------- أحداث البحث والتصفية ---------- */
  elements.searchInput.addEventListener("input", () => {
    state.filters.q = elements.searchInput.value;
    syncSearchClear();
    renderList();
    syncControls();
  });

  elements.searchClear.addEventListener("click", () => {
    elements.searchInput.value = "";
    state.filters.q = "";
    syncSearchClear();
    elements.searchInput.focus();
    renderList();
    syncControls();
  });

  $$("[data-pill]").forEach((pill) => {
    pill.addEventListener("click", () => {
      const value = pill.getAttribute("data-pill");
      state.filters.multi = false;
      if (value === "all") {
        state.filters.completeness = "all";
        state.filters.audio = "all";
      } else if (value === "missing" || value === "complete") {
        state.filters.completeness = value;
        if (state.filters.audio === "no") state.filters.audio = "all";
      } else if (value === "audio") {
        state.filters.audio = "yes";
        if (state.filters.completeness === "complete") state.filters.completeness = "all";
      }
      render();
    });
  });

  $$("[data-stat]").forEach((card) => {
    card.addEventListener("click", () => {
      const stat = card.getAttribute("data-stat");
      resetFilters();
      if (stat === "volumes") state.filters.multi = true;
      if (stat === "complete") state.filters.completeness = "complete";
      if (stat === "missing") state.filters.completeness = "missing";
      if (stat === "audio") state.filters.audio = "yes";
      render();
      if (window.matchMedia && window.matchMedia("(max-width: 760px)").matches) {
        elements.cardsView.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
  });

  elements.categoryFilter.addEventListener("change", () => {
    state.filters.category = elements.categoryFilter.value;
    state.filters.multi = false;
    render();
  });

  elements.shelfFilter.addEventListener("change", () => {
    state.filters.shelf = elements.shelfFilter.value;
    state.filters.multi = false;
    render();
  });

  elements.completenessFilter.addEventListener("change", () => {
    state.filters.completeness = elements.completenessFilter.value;
    state.filters.multi = false;
    render();
  });

  elements.audioFilter.addEventListener("change", () => {
    state.filters.audio = elements.audioFilter.value;
    state.filters.multi = false;
    render();
  });

  elements.resetFiltersToolbarBtn.addEventListener("click", () => {
    resetFilters();
    render();
  });

  $$("[data-view]").forEach((button) => {
    button.addEventListener("click", () => {
      state.view = button.getAttribute("data-view") === "table" ? "table" : "grid";
      persist(state);
      render();
    });
  });

  elements.resetFiltersBtn.addEventListener("click", () => {
    if (elements.resetFiltersBtn.dataset.mode === "add") {
      openBookModal();
      return;
    }
    resetFilters();
    render();
  });

  $("missingNavBtn").addEventListener("click", () => {
    resetFilters();
    state.filters.completeness = "missing";
    render();
    const target = state.books.some((book) => !book.complete) ? elements.missingBanner : elements.cardsView;
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  });

  /* ---------- الإضافة والتعديل ---------- */
  function findBook(id) {
    return state.books.find((book) => book.id === id);
  }

  function clearErrors() {
    $$(".field-error").forEach((el) => (el.textContent = ""));
    $$("#bookForm [aria-invalid]").forEach((el) => el.removeAttribute("aria-invalid"));
  }

  function setError(field, message) {
    const error = document.querySelector('[data-error-for="' + field.id + '"]');
    if (error) error.textContent = message;
    field.setAttribute("aria-invalid", "true");
  }

  function updateConditionalFields() {
    const audioYes = document.querySelector('input[name="audio"]:checked')?.value === "yes";
    const incomplete = document.querySelector('input[name="completeness"]:checked')?.value === "incomplete";
    elements.audioNotesField.hidden = !audioYes;
    elements.missingFields.hidden = !incomplete;
    elements.missingParts.required = incomplete;
    elements.missingParts.setAttribute("aria-required", incomplete ? "true" : "false");
  }

  $$('input[name="audio"]').forEach((radio) => radio.addEventListener("change", updateConditionalFields));
  $$('input[name="completeness"]').forEach((radio) => radio.addEventListener("change", updateConditionalFields));

  elements.bookForm.addEventListener("input", (event) => {
    if (event.target && event.target.getAttribute("aria-invalid") === "true") {
      event.target.removeAttribute("aria-invalid");
      const error = document.querySelector('[data-error-for="' + event.target.id + '"]');
      if (error) error.textContent = "";
    }
  });

  function ensureCategoryOption(value) {
    if (!value) return;
    const exists = Array.from(elements.mainCategory.options).some((option) => option.value === value);
    if (!exists) elements.mainCategory.add(new Option(value, value));
  }

  let pendingCover = "";

  function showCoverPreview(src) {
    pendingCover = src || "";
    const hasImage = !!pendingCover;
    elements.coverPreviewContainer.hidden = !hasImage;
    elements.coverPreview.hidden = !hasImage;
    elements.removeCoverBtn.hidden = !hasImage;
    if (hasImage) elements.coverPreview.src = pendingCover;
    else elements.coverPreview.removeAttribute("src");
  }

  // Keep the stored cover near 450 px wide and under ~150 KB, matching the
  // desktop app, so the browser library file stays quick to load and export.
  function prepareCover(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("read"));
      reader.onload = () => {
        const image = new Image();
        image.onerror = () => reject(new Error("image"));
        image.onload = () => {
          const scale = Math.min(1, 450 / image.width, 650 / image.height);
          const canvas = document.createElement("canvas");
          canvas.width = Math.max(1, Math.round(image.width * scale));
          canvas.height = Math.max(1, Math.round(image.height * scale));
          const context = canvas.getContext("2d");
          context.fillStyle = "#f6f1e6";
          context.fillRect(0, 0, canvas.width, canvas.height);
          context.drawImage(image, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.75));
        };
        image.src = String(reader.result);
      };
      reader.readAsDataURL(file);
    });
  }

  if (elements.coverInput) {
    elements.coverInput.addEventListener("change", () => {
      const file = elements.coverInput.files && elements.coverInput.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) {
        toast("اختر ملف صورة بصيغة PNG أو JPG أو WebP.");
        elements.coverInput.value = "";
        return;
      }
      prepareCover(file)
        .then(showCoverPreview)
        .catch(() => {
          toast("تعذّرت قراءة هذه الصورة، جرّب صورة أخرى.");
          elements.coverInput.value = "";
        });
    });
  }

  if (elements.removeCoverBtn) {
    elements.removeCoverBtn.addEventListener("click", () => {
      elements.coverInput.value = "";
      showCoverPreview("");
    });
  }

  function openBookModal(book) {
    if (!isAppUnlocked) return;
    const editing = !!book;
    elements.bookForm.reset();
    clearErrors();
    elements.bookId.value = editing ? book.id : "";
    elements.bookModalTitle.textContent = editing ? "تعديل بيانات الكتاب" : "إضافة كتاب جديد";
    elements.saveBookBtn.textContent = editing ? "حفظ التعديلات" : "حفظ الكتاب";

    if (editing) {
      elements.title.value = book.title;
      elements.author.value = book.author;
      ensureCategoryOption(book.mainCategory);
      elements.mainCategory.value = book.mainCategory;
      elements.subCategory.value = book.subCategory;
      elements.publisher.value = book.publisher;
      elements.edition.value = book.edition;
      elements.shelf.value = book.shelf;
      elements.condition.value = book.condition;
      elements.volumes.value = book.volumes;
      elements.audioNotes.value = book.audioNotes;
      const audio = document.querySelector('input[name="audio"][value="' + (book.hasAudio ? "yes" : "no") + '"]');
      if (audio) audio.checked = true;
      const completeness = document.querySelector('input[name="completeness"][value="' + (book.complete ? "complete" : "incomplete") + '"]');
      if (completeness) completeness.checked = true;
      elements.missingParts.value = book.missingParts;
      showCoverPreview(book.coverImage || "");
    } else {
      elements.mainCategory.value = "التاريخ";
      elements.condition.value = "جيد جداً";
      elements.volumes.value = "1";
      const noAudio = document.querySelector('input[name="audio"][value="no"]');
      if (noAudio) noAudio.checked = true;
      const complete = document.querySelector('input[name="completeness"][value="complete"]');
      if (complete) complete.checked = true;
      showCoverPreview("");
    }

    updateConditionalFields();
    openModal(elements.bookModal, "#title");
  }

  elements.bookForm.addEventListener("submit", (event) => {
    event.preventDefault();
    clearErrors();

    const title = clean(elements.title.value);
    const author = clean(elements.author.value);
    const volumesRaw = parseInt(toLatinDigits(elements.volumes.value), 10);
    const complete = document.querySelector('input[name="completeness"]:checked')?.value !== "incomplete";
    const missingParts = clean(elements.missingParts.value);
    const hasAudio = document.querySelector('input[name="audio"]:checked')?.value === "yes";

    let valid = true;
    if (!title) {
      setError(elements.title, "اكتب اسم الكتاب أولًا.");
      valid = false;
    }
    if (!author) {
      setError(elements.author, "اكتب اسم المؤلف.");
      valid = false;
    }
    if (!Number.isFinite(volumesRaw) || volumesRaw < 1 || volumesRaw > 999) {
      setError(elements.volumes, "عدد المجلدات رقم بين ١ و٩٩٩.");
      valid = false;
    }
    if (!complete && !missingParts) {
      setError(elements.missingParts, "اذكر الجزء أو المجلد الناقص ليظهر في قائمة النواقص.");
      valid = false;
    }

    if (!valid) {
      const firstInvalid = elements.bookForm.querySelector('[aria-invalid="true"]');
      if (firstInvalid) firstInvalid.focus();
      return;
    }

    const id = clean(elements.bookId.value);
    const existingIndex = id ? state.books.findIndex((book) => book.id === id) : -1;
    const existing = existingIndex >= 0 ? state.books[existingIndex] : null;
    const now = new Date().toISOString();

    const book = normalizeBook({
      id: existing ? existing.id : uid(),
      title,
      author,
      mainCategory: elements.mainCategory.value,
      subCategory: elements.subCategory.value,
      condition: elements.condition.value,
      volumes: volumesRaw,
      hasAudio,
      audioNotes: hasAudio ? elements.audioNotes.value : "",
      complete,
      missingParts: complete ? "" : missingParts,
      publisher: elements.publisher.value,
      edition: elements.edition.value,
      shelf: elements.shelf.value,
      coverImage: pendingCover,
      sample: existing ? false : false,
      createdAt: existing ? existing.createdAt : now,
      updatedAt: now,
    });

    if (existingIndex >= 0) state.books[existingIndex] = book;
    else state.books.unshift(book);

    const saved = persist(state);
    render({ shelves: true });
    closeModal(elements.bookModal);
    toast(
      (existingIndex >= 0 ? "تم حفظ التعديلات على " : "أُضيف إلى الفهرس: ") +
        title +
        (saved ? "" : " — تعذّر الحفظ الدائم في هذا المتصفح")
    );
  });

  $("addBookBtn").addEventListener("click", () => openBookModal());

  /* ---------- الحذف ---------- */
  function openDeleteModal(book) {
    if (!isAppUnlocked) return;
    pendingDeleteId = book.id;
    elements.deleteBookName.textContent = "«" + book.title + "»";
    openModal(elements.deleteModal, "#confirmDeleteBtn");
  }

  elements.confirmDeleteBtn.addEventListener("click", () => {
    const book = findBook(pendingDeleteId);
    if (!book) {
      closeModal(elements.deleteModal);
      return;
    }
    state.books = state.books.filter((item) => item.id !== book.id);
    persist(state);
    render({ shelves: true });
    closeModal(elements.deleteModal);
    pendingDeleteId = null;
    toast("حُذف من الفهرس: " + book.title);
  });

  document.addEventListener("click", (event) => {
    const cover = event.target.closest(".book-cover-img");
    if (cover) {
      const lightbox = $("coverLightbox");
      const lightboxImage = $("lightboxImage");
      if (lightbox && lightboxImage) {
        lightboxImage.src = cover.getAttribute("src") || "";
        lightbox.style.display = "flex";
      }
      return;
    }

    const button = event.target.closest("[data-action]");
    if (!button) return;
    const book = findBook(button.getAttribute("data-id"));
    if (!book) return;
    if (button.getAttribute("data-action") === "edit") openBookModal(book);
    if (button.getAttribute("data-action") === "delete") openDeleteModal(book);
  });

  function closeCoverLightbox() {
    const lightbox = $("coverLightbox");
    const lightboxImage = $("lightboxImage");
    if (lightbox) lightbox.style.display = "none";
    if (lightboxImage) lightboxImage.removeAttribute("src");
  }

  const lightbox = $("coverLightbox");
  const closeLightbox = $("closeLightbox");
  if (closeLightbox) closeLightbox.addEventListener("click", closeCoverLightbox);
  if (lightbox) {
    lightbox.addEventListener("click", (event) => {
      if (event.target === lightbox) closeCoverLightbox();
    });
  }
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeCoverLightbox();
  });

  /* ---------- المزامنة والتصدير ---------- */
  $("dataBtn").addEventListener("click", () => {
    elements.importChoice.hidden = true;
    pendingImport = null;
    resetReplaceButton();
    resetClearSampleButton();
    elements.sampleDataBlock.hidden = !state.books.some((book) => book.sample);
    openModal(elements.dataModal);
  });

  function downloadFile(filename, content, mime) {
    if (!isAppUnlocked) return;
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  function buildExportPayload() {
    // Bundle all saved app data (all localStorage keys used by this app) in one versioned object.
    const now = new Date().toISOString();
    return {
      schema: "khizanat-library-backup",
      app: "خزانة الكتب - الفهرس الشخصي",
      version: 2,
      exportedAt: now,
      count: state.books.length,
      data: {
        [DATA_KEY]: {
          app: "خزانة الكتب - الفهرس الشخصي",
          version: 1,
          savedAt: now,
          view: state.view,
          books: state.books,
        },
        [THEME_KEY]: currentTheme(),
      },
      // Backward-compatible top-level fields for older importers.
      books: state.books,
      view: state.view,
    };
  }

  $("exportJsonBtn").addEventListener("click", () => {
    try {
      const payload = buildExportPayload();
      downloadFile("library-backup-" + todayFileStamp() + ".json", JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
      toast("تم تصدير النسخة الاحتياطية بنجاح (" + arNum(payload.count) + " كتاب). يمكنك حفظ الملف ومشاركته للمزامنة.");
    } catch (error) {
      toast("تعذر تصدير البيانات. حاول مرة أخرى.");
    }
  });

  const CSV_HEADERS = [
    "اسم الكتاب",
    "اسم المؤلف",
    "التصنيف الرئيسي",
    "التصنيف الفرعي",
    "دار النشر",
    "سنة الطباعة / رقم الطبعة",
    "مكان الرف / الخزانة",
    "حالة الكتاب",
    "عدد المجلدات",
    "نسخة مسموعة",
    "ملاحظات النسخة المسموعة",
    "مكتمل؟",
    "بيان الأجزاء الناقصة",
  ];

  function csvCell(value) {
    return '"' + String(value ?? "").replace(/"/g, '""') + '"';
  }

  $("exportCsvBtn").addEventListener("click", () => {
    const rows = [CSV_HEADERS.map(csvCell).join(",")];
    state.books.forEach((book) => {
      rows.push(
        [
          book.title,
          book.author,
          book.mainCategory,
          book.subCategory,
          book.publisher,
          book.edition,
          book.shelf,
          book.condition,
          book.volumes,
          book.hasAudio ? "نعم" : "لا",
          book.audioNotes,
          book.complete ? "مكتمل" : "ناقص",
          book.missingParts,
        ].map(csvCell).join(",")
      );
    });
    downloadFile("khizanat-books-" + todayFileStamp() + ".csv", "\ufeff" + rows.join("\r\n"), "text/csv;charset=utf-8");
    toast("تم تصدير جدول الفهرس (CSV)");
  });

  function validateImportPayload(parsed) {
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed) === false && !parsed) {
      // handled below
    }
    if (!parsed || typeof parsed !== "object") return { ok: false, reason: "not-object" };

    // Accept: bundled backup (v2+ with data), legacy app export {books}, or a raw books array.
    let rawBooks = null;
    let importedView = null;
    let importedTheme = null;

    if (Array.isArray(parsed)) {
      rawBooks = parsed;
    } else if (parsed.data && typeof parsed.data === "object") {
      // نسخة احتياطية قديمة: ملف تصدير يحتوي على كائن بيانات في الحقل data.
      const bundle = parsed.data[DATA_KEY] || Object.values(parsed.data).find((v) => v && typeof v === "object" && Array.isArray(v.books));
      rawBooks = Array.isArray(bundle) ? bundle : (bundle && Array.isArray(bundle.books) ? bundle.books : null);
      if (bundle && (bundle.view === "grid" || bundle.view === "table")) importedView = bundle.view;
      if (parsed.data[THEME_KEY] === "dark" || parsed.data[THEME_KEY] === "light") importedTheme = parsed.data[THEME_KEY];
    } else if (Array.isArray(parsed.books)) {
      rawBooks = parsed.books;
      if (parsed.view === "grid" || parsed.view === "table") importedView = parsed.view;
    } else {
      return { ok: false, reason: "no-books" };
    }

    if (!Array.isArray(rawBooks)) return { ok: false, reason: "no-books" };

    // Structural validation: entries must be objects (not arrays/primitives).
    const validEntries = rawBooks.filter((item) => item && typeof item === "object" && !Array.isArray(item));
    if (rawBooks.length > 0 && validEntries.length === 0) return { ok: false, reason: "bad-entries" };

    const books = validEntries.map(normalizeBook).filter((book) => book.title || book.author);
    // If file declared books but none are valid, reject.
    if (books.length === 0 && rawBooks.length > 0) return { ok: false, reason: "empty" };

    return { ok: true, books, importedView, importedTheme, rawCount: rawBooks.length };
  }

  $("importJsonBtn").addEventListener("click", () => elements.importFile.click());

  elements.importFile.addEventListener("change", async () => {
    const file = elements.importFile.files && elements.importFile.files[0];
    elements.importFile.value = "";
    if (!file) return;

    try {
      const text = await file.text();
      let parsed;
      try {
        parsed = JSON.parse(text);
      } catch (parseError) {
        pendingImport = null;
        elements.importChoice.hidden = true;
        toast("تعذر قراءة الملف. تأكد أنه ملف JSON صالح وغير تالف.");
        return;
      }

      const result = validateImportPayload(parsed);
      if (!result.ok) {
        pendingImport = null;
        elements.importChoice.hidden = true;
        const msg = result.reason === "no-books"
          ? "هذا الملف لا يحتوي على بيانات مكتبة يمكن استيرادها."
          : result.reason === "bad-entries"
          ? "بنية الملف غير متوافقة مع بيانات المكتبة."
          : "لم يتم العثور على كتب صالحة داخل الملف.";
        toast(msg);
        return;
      }

      pendingImport = { books: result.books, view: result.importedView, theme: result.importedTheme };
      elements.importCount.textContent = arNum(result.books.length);
      elements.importChoice.hidden = false;
      resetReplaceButton();
      toast("تمت قراءة الملف: " + arabicCount(result.books.length, { one: "كتاب واحد", two: "كتابان", few: "كتب", many: "كتابًا" }) + " جاهزة للاستيراد. اختر الدمج أو الاستبدال.");
    } catch (error) {
      pendingImport = null;
      elements.importChoice.hidden = true;
      toast("حدث خطأ أثناء قراءة الملف. حاول مرة أخرى.");
    }
  });

  function applyImportedMeta() {
    if (!pendingImport) return;
    if (pendingImport.view === "grid" || pendingImport.view === "table") {
      state.view = pendingImport.view;
    }
    if (pendingImport.theme === "dark" || pendingImport.theme === "light") {
      themeIsStored = true;
      safeSet(THEME_KEY, pendingImport.theme);
      applyTheme(pendingImport.theme);
    }
  }

  function mergeImport() {
    if (!isAppUnlocked || !pendingImport || !Array.isArray(pendingImport.books)) return;
    const merged = state.books.slice();
    let added = 0;
    let updated = 0;

    pendingImport.books.forEach((incoming) => {
      const index = merged.findIndex((book) => book.id === incoming.id);
      if (index >= 0) {
        merged[index] = Object.assign({}, incoming, { sample: false, id: merged[index].id });
        updated += 1;
      } else {
        merged.push(Object.assign({}, incoming, { sample: false }));
        added += 1;
      }
    });

    state.books = merged;
    applyImportedMeta();
    const saved = persist(state);
    render({ shelves: true });
    closeModal(elements.dataModal);
    toast(saved
      ? ("تم دمج البيانات بنجاح: " + arNum(added) + " مضاف و" + arNum(updated) + " محدَّث.")
      : "تم الدمج لكن تعذر حفظ البيانات في هذا المتصفح.");
    pendingImport = null;
  }

  function replaceImport() {
    if (!isAppUnlocked || !pendingImport || !Array.isArray(pendingImport.books)) return;
    // Confirmation is handled by the two-step armed button in the UI.
    state.books = pendingImport.books.map((book) => Object.assign({}, book, { sample: false }));
    applyImportedMeta();
    const saved = persist(state);
    render({ shelves: true });
    closeModal(elements.dataModal);
    toast(saved
      ? ("تم استيراد البيانات واستبدال المكتبة بنجاح (" + arabicCount(state.books.length, { one: "كتاب واحد", two: "كتابان", few: "كتب", many: "كتابًا" }) + ").")
      : "تم الاستيراد لكن تعذر حفظ البيانات في هذا المتصفح.");
    pendingImport = null;
  }

  function resetReplaceButton() {
    replaceArmed = false;
    elements.replaceImportBtn.textContent = "استبدال المكتبة بالكامل";
    elements.replaceImportBtn.classList.add("btn-outline");
    elements.replaceImportBtn.classList.remove("btn-danger", "danger-text");
  }

  elements.mergeImportBtn.addEventListener("click", mergeImport);
  elements.cancelImportBtn.addEventListener("click", () => {
    pendingImport = null;
    elements.importChoice.hidden = true;
    resetReplaceButton();
  });

  elements.replaceImportBtn.addEventListener("click", () => {
    if (!pendingImport) return;
    if (!replaceArmed) {
      replaceArmed = true;
      elements.replaceImportBtn.textContent = "تأكيد الاستبدال (سيتم حذف البيانات الحالية)";
      elements.replaceImportBtn.classList.remove("btn-outline");
      elements.replaceImportBtn.classList.add("btn-danger");
      toast("تنبيه: الاستبدال سيحذف بيانات المكتبة الحالية. اضغط التأكيد مرة أخرى للمتابعة، أو اختر الدمج.");
      return;
    }
    replaceImport();
  });

  function resetClearSampleButton() {
    clearSampleArmed = false;
    elements.clearSampleBtn.textContent = "حذف الكتب التجريبية";
    elements.clearSampleBtn.classList.remove("danger-text");
  }

  elements.clearSampleBtn.addEventListener("click", () => {
    if (!clearSampleArmed) {
      clearSampleArmed = true;
      elements.clearSampleBtn.textContent = "تأكيد حذف الكتب التجريبية";
      elements.clearSampleBtn.classList.add("danger-text");
      return;
    }
    const removed = state.books.filter((book) => book.sample).length;
    state.books = state.books.filter((book) => !book.sample);
    persist(state);
    render({ shelves: true });
    resetClearSampleButton();
    elements.sampleDataBlock.hidden = true;
    toast("حُذفت " + arNum(removed) + " من الكتب التجريبية");
  });

  /* ---------- الطباعة ---------- */
  function buildPrintReport() {
    const missing = state.books.filter((book) => !book.complete).sort((a, b) => a.title.localeCompare(b.title, "ar"));
    const dateText = formatDate(new Date().toISOString());

    elements.printBody.innerHTML = missing
      .map((book, index) => {
        const publisher = [book.publisher, book.edition].filter(Boolean).join(" — ") || "—";
        const sub = [book.mainCategory, book.subCategory].filter(Boolean).join(" — ");
        return (
          "<tr>" +
          '<td class="col-num">' + arNum(index + 1) + "</td>" +
          "<td><span class=\"book-name\">" + escapeHtml(book.title) + "</span>" +
          (sub ? '<span class="book-sub">' + escapeHtml(sub) + "</span>" : "") +
          "</td>" +
          "<td>" + escapeHtml(book.author || "—") + "</td>" +
          "<td>" + escapeHtml(publisher) + "</td>" +
          '<td class="col-vol">' + arNum(book.volumes) + "</td>" +
          '<td class="col-missing">' + escapeHtml(book.missingParts || "غير محدد") + "</td>" +
          "</tr>"
        );
      })
      .join("");

    elements.printCount.textContent = arNum(missing.length);
    elements.printDate.textContent = dateText;
    elements.printFootDate.textContent = "طُبعت في " + dateText;
    elements.printEmpty.hidden = missing.length > 0;
    elements.printReport.setAttribute("aria-hidden", "false");
  }

  function printMissing() {
    if (!isAppUnlocked) return;
    const missingCount = state.books.filter((book) => !book.complete).length;
    if (missingCount === 0) {
      toast("لا توجد كتب ناقصة الآن — مكتبتك مكتملة.");
      return;
    }
    buildPrintReport();
    const start = () => window.print();
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => window.setTimeout(start, 80)).catch(start);
    } else {
      window.setTimeout(start, 120);
    }
  }

  ["printMissingBtn", "printMissingBannerBtn"].forEach((id) => {
    const button = $(id);
    if (button) button.addEventListener("click", printMissing);
  });

  window.addEventListener("beforeprint", buildPrintReport);
  window.addEventListener("afterprint", () => {
    elements.printReport.setAttribute("aria-hidden", "true");
  });

  /* ---------- التثبيت (PWA) ---------- */
  let deferredInstallPrompt = null;
  const isStandalone =
    window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  const isIOS = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

  function updateInstallButton() {
    if (isStandalone) {
      elements.installBtn.hidden = true;
      return;
    }
    if (deferredInstallPrompt || isIOS) {
      elements.installBtn.hidden = false;
      elements.installBtn.innerHTML =
        '<svg class="icon" aria-hidden="true"><use href="#i-download"></use></svg> ' +
        (deferredInstallPrompt ? "تثبيت التطبيق على هذا الجهاز" : "إضافة إلى الشاشة الرئيسية");
    }
  }

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    updateInstallButton();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    elements.installBtn.hidden = true;
    toast("تم تثبيت خزانة الكتب على جهازك");
  });

  elements.installBtn.addEventListener("click", async () => {
    if (deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      try {
        await deferredInstallPrompt.userChoice;
      } catch (error) {
        /* المتصفح قد يرفض العرض دون إزعاج المستخدم */
      }
      deferredInstallPrompt = null;
      updateInstallButton();
      return;
    }
    if (isIOS) {
      toast("من سفاري: زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية».");
    }
  });

  updateInstallButton();

  /* ---------- عناوين مختصرة (Shortcuts) ---------- */
  try {
    const params = new URLSearchParams(window.location.search);
    if (params.get("add") === "1") {
      window.setTimeout(() => openBookModal(), 250);
    } else if (params.get("missing") === "1") {
      resetFilters();
      state.filters.completeness = "missing";
      render();
    }
    if (params.has("add") || params.has("missing")) {
      window.history.replaceState({}, "", window.location.pathname + window.location.hash);
    }
  } catch (error) {
    /* تجاهل عناوين غير صالحة */
  }

  /* ---------- المزامنة بين تبويبات المتصفح ---------- */
  

  /* ---------- بدء التشغيل والتحقق من الجلسة ---------- */
  function applyUrlShortcuts() {
    try {
      const params = new URLSearchParams(window.location.search);
      if (params.get("add") === "1") {
        window.setTimeout(() => { if (isAppUnlocked) openBookModal(); }, 250);
      } else if (params.get("missing") === "1") {
        if (isAppUnlocked) {
          resetFilters();
          state.filters.completeness = "missing";
          render();
        }
      }
      if (params.has("add") || params.has("missing")) {
        window.history.replaceState({}, "", window.location.pathname + window.location.hash);
      }
    } catch (error) {
      /* تجاهل معاملات العنوان غير الصالحة */
    }
  }

  function bindGlobalEvents() {
    window.addEventListener("storage", (event) => {
      if (!isAppUnlocked) return;
      if (event.key !== DATA_KEY || !event.newValue) return;
      try {
        const parsed = JSON.parse(event.newValue);
        state.books = (Array.isArray(parsed) ? parsed : parsed.books || []).map(normalizeBook).filter((book) => book.title || book.author);
        if (parsed.view === "grid" || parsed.view === "table") state.view = parsed.view;
        render({ shelves: true });
        toast("تحدَّثت القائمة من نافذة أخرى.");
      } catch (error) {
        /* تجاهل التحديثات غير الصالحة */
      }
    });
  }

  function initApp() {
    if (elements.footerYear) elements.footerYear.textContent = "© " + arNum(new Date().getFullYear());

    // On DOMContentLoaded, always hide the app and clear all password fields first.
    enforceLockedNow();

    bindGlobalEvents();
    updateInstallButton();

    // Always check whether the master unlock status is active; otherwise stay locked.
    initAuthSystem().then(() => {
      if (isAppUnlocked) applyUrlShortcuts();
    }).catch(() => {
      showLockScreen();
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initApp);
  } else {
    initApp();
  }

  if ("serviceWorker" in navigator && (location.protocol === "http:" || location.protocol === "https:")) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(() => {
        /* يعمل التطبيق حتى بدون عامل الخدمة */
      });
    });
  }
})();