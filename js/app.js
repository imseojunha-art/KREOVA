(function (window, $) {
  "use strict";

  var RECRUITMENT_CONFIG = {
    isOpen: true,
    periodLabel: "6 Jan - 31 Jan 2026"
  };

  var divisionsCache = [];
  var seedMembersCache = [];

  function findDivisionName(divisionId) {
    for (var i = 0; i < divisionsCache.length; i += 1) {
      if (divisionsCache[i].id === divisionId) {
        return divisionsCache[i].name;
      }
    }
    return divisionId || "-";
  }

  function formatDateId(isoString) {
    if (!isoString) {
      return "-";
    }
    var date = new Date(isoString);
    if (isNaN(date.getTime())) {
      return isoString;
    }
    return date.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function applyRecruitmentState() {
    var $banner = $("#recruitment-banner");
    var $bannerText = $("#recruitment-banner-text");
    var $closedNotice = $("#recruitment-closed-notice");
    var $submitBtn = $("#submit-registration-btn");

    if (RECRUITMENT_CONFIG.isOpen) {
      $banner.attr("data-status", "open");
      $closedNotice.prop("hidden", true);
      $submitBtn.prop("disabled", false);
    } else {
      $banner.attr("data-status", "closed");
      $bannerText.empty().append(
        $("<span>").addClass("announcement-pill").text("Rekrutmen Ditutup"),
        $("<span>").text("Periode pendaftaran KREOVA 2026 telah berakhir.")
      );
      $closedNotice.prop("hidden", false);
      $submitBtn.prop("disabled", true);
    }
  }

  function populateDivisionSelects(divisions) {
    var $primary = $("#primaryDivision");
    var $secondary = $("#secondaryDivision");
    var $memberFilter = $("#member-division-filter");

    $primary.empty().append($("<option>").val("").text("-- Pilih Divisi Utama --"));
    $secondary.empty().append($("<option>").val("").text("-- Tidak memilih divisi kedua --"));
    $memberFilter.empty().append($("<option>").val("").text("Semua Divisi"));

    for (var i = 0; i < divisions.length; i += 1) {
      var div = divisions[i];
      $primary.append($("<option>").val(div.id).text(div.name));
      $secondary.append($("<option>").val(div.id).text(div.name));
      $memberFilter.append($("<option>").val(div.id).text(div.name));
    }
  }

  function renderDivisions(divisions) {
    var $list = $("#division-list");
    $list.empty();

    if (!divisions || divisions.length === 0) {
      var $empty = $("<div>").addClass("empty-state-box").append(
        $("<p>").text("Belum ada data divisi yang tersedia saat ini.")
      );
      $list.append($empty);
      return;
    }

    for (var i = 0; i < divisions.length; i += 1) {
      var div = divisions[i];
      var $card = $("<article>")
        .addClass("division-card")
        .toggleClass("is-featured", i === 0);

      var $top = $("<div>").append(
        $("<span>").addClass("division-code").text(div.id),
        $("<h3>").addClass("division-name").text(div.name),
        $("<p>").addClass("division-desc").text(div.shortDescription)
      );

      var $btn = $("<button>")
        .attr({
          type: "button",
          "data-action": "view-division",
          "data-division-id": div.id
        })
        .addClass("btn btn-outline btn-detail")
        .text("Lihat Detail");

      $card.append($top, $btn);
      $list.append($card);
    }
  }

  function loadDivisions() {
    var $feedback = $("#division-feedback");
    $feedback
      .removeClass("is-error")
      .text("Memuat data divisi...")
      .prop("hidden", false);

    $.getJSON("data/divisions.json")
      .done(function (data) {
        divisionsCache = Array.isArray(data) ? data : [];
        $feedback.prop("hidden", true).text("");
        renderDivisions(divisionsCache);
        populateDivisionSelects(divisionsCache);
        renderMembers();
      })
      .fail(function () {
        divisionsCache = [];
        $feedback
          .addClass("is-error")
          .empty()
          .append(
            $("<span>").text("Gagal memuat data divisi (divisions.json). Pastikan aplikasi dijalankan melalui HTTP server lokal/Live Server. "),
            $("<button>")
              .attr({ type: "button", id: "retry-divisions-btn" })
              .addClass("btn btn-secondary btn-sm")
              .text("Coba Lagi")
          )
          .prop("hidden", false);
      });
  }

  function loadSeedMembers() {
    $.getJSON("data/members.json")
      .done(function (data) {
        seedMembersCache = Array.isArray(data) ? data : [];
        renderMembers();
      })
      .fail(function () {
        seedMembersCache = [];
        renderMembers(true);
      });
  }

  function renderMembers(seedFailed) {
    var $list = $("#member-list");
    var $count = $("#member-count");
    var query = String($("#member-search").val() || "").trim().toLowerCase();
    var selectedDivision = String($("#member-division-filter").val() || "");

    var approved = window.KreovaStorage.getApprovedApplicants();
    var allMembers = window.KreovaStorage.getPublicMembers(seedMembersCache, approved);
    var filtered = [];

    for (var i = 0; i < allMembers.length; i += 1) {
      var m = allMembers[i];
      if (selectedDivision && m.divisionId !== selectedDivision) {
        continue;
      }
      if (query && String(m.name).toLowerCase().indexOf(query) === -1) {
        continue;
      }
      filtered.push(m);
    }

    $list.empty();
    $count.text("Menampilkan " + filtered.length + " anggota");

    if (seedFailed && filtered.length === 0) {
      $list.append(
        $("<div>").addClass("empty-state-box").append(
          $("<p>").text("Gagal memuat data anggota awal dari members.json.")
        )
      );
      return;
    }

    if (filtered.length === 0) {
      var emptyMsg = allMembers.length === 0
        ? "Belum ada anggota yang ditampilkan saat ini."
        : "Tidak ada anggota yang cocok dengan pencarian atau filter divisi.";
      var $emptyBox = $("<div>").addClass("empty-state-box").append(
        $("<p>").text(emptyMsg)
      );
      if (allMembers.length > 0) {
        $emptyBox.append(
          $("<button>")
            .attr({ type: "button", "data-action": "reset-member-filter" })
            .addClass("btn btn-outline btn-sm")
            .text("Reset Filter")
        );
      }
      $list.append($emptyBox);
      return;
    }

    for (var j = 0; j < filtered.length; j += 1) {
      var member = filtered[j];
      var initial = String(member.name || "K").trim().charAt(0).toUpperCase();
      var $card = $("<article>").addClass("member-card").append(
        $("<span>").addClass("member-avatar").attr("aria-hidden", "true").text(initial),
        $("<h3>").addClass("member-name").text(member.name),
        $("<p>").addClass("member-division").text(findDivisionName(member.divisionId)),
        $("<p>").addClass("member-meta").text(
          (member.batch ? "Angkatan " + member.batch + " | " : "") + member.role
        )
      );
      $list.append($card);
    }
  }

  function openDivisionModal(divisionId) {
    var target = null;
    for (var i = 0; i < divisionsCache.length; i += 1) {
      if (divisionsCache[i].id === divisionId) {
        target = divisionsCache[i];
        break;
      }
    }
    if (!target) {
      return;
    }

    $("#division-modal-title").text(target.name);
    var $body = $("#division-detail-content").empty();

    $body.append($("<p>").text(target.description));

    var $respList = $("<ul>").addClass("clean-list");
    for (var r = 0; r < target.responsibilities.length; r += 1) {
      $respList.append($("<li>").text(target.responsibilities[r]));
    }
    $body.append($("<div>").addClass("modal-section").append($("<h3>").text("Tanggung Jawab"), $respList));

    var $skillList = $("<ul>").addClass("clean-list");
    for (var s = 0; s < target.skills.length; s += 1) {
      $skillList.append($("<li>").text(target.skills[s]));
    }
    $body.append($("<div>").addClass("modal-section").append($("<h3>").text("Minat & Kemampuan Relevan"), $skillList));

    var $actions = $("<div>").addClass("modal-footer-actions").append(
      $("<button>")
        .attr({ type: "button", "data-action": "close-division-modal" })
        .addClass("btn btn-secondary")
        .text("Tutup"),
      $("<button>")
        .attr({ type: "button", "data-action": "select-division", "data-division-id": target.id })
        .addClass("btn btn-primary")
        .text("Pilih Divisi Ini")
    );
    $body.append($actions);

    $("#division-detail-modal").prop("hidden", false);
  }

  function closeDivisionModal() {
    $("#division-detail-modal").prop("hidden", true);
  }

  function clearFormErrors() {
    $(".field-error").text("");
    $(".field-input").removeClass("is-invalid");
  }

  function setFieldError(fieldId, message) {
    $("#" + fieldId).addClass("is-invalid");
    $("#error-" + fieldId).text(message);
  }

  function normalizeWhatsapp(raw) {
    return String(raw || "").replace(/[\s\-()]/g, "").trim();
  }

  function isValidWhatsapp(normalized) {
    return /^\+?[0-9]{10,15}$/.test(normalized);
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  }

  function handleRegistrationSubmit(event) {
    event.preventDefault();
    clearFormErrors();

    if (!RECRUITMENT_CONFIG.isOpen) {
      $("#recruitment-closed-notice").prop("hidden", false);
      return;
    }

    var fullName = String($("#fullName").val() || "").trim();
    var nim = String($("#nim").val() || "").trim();
    var studyProgram = String($("#studyProgram").val() || "").trim();
    var semester = String($("#semester").val() || "").trim();
    var email = String($("#email").val() || "").trim();
    var whatsappRaw = String($("#whatsapp").val() || "").trim();
    var whatsapp = normalizeWhatsapp(whatsappRaw);
    var primaryDivisionId = String($("#primaryDivision").val() || "").trim();
    var secondaryDivisionId = String($("#secondaryDivision").val() || "").trim();
    var experience = String($("#experience").val() || "").trim();
    var motivation = String($("#motivation").val() || "").trim();
    var agreement = $("#agreement").is(":checked");

    var availability = [];
    $("input[name='availability']:checked").each(function () {
      availability.push($(this).val());
    });

    var firstInvalidId = null;
    function fail(fieldId, msg) {
      setFieldError(fieldId, msg);
      if (!firstInvalidId) {
        firstInvalidId = fieldId;
      }
    }

    if (!fullName) {
      fail("fullName", "Nama lengkap wajib diisi.");
    }
    if (!nim) {
      fail("nim", "NIM wajib diisi.");
    } else if (!/^[0-9]+$/.test(nim)) {
      fail("nim", "NIM hanya boleh berisi angka.");
    }
    if (!studyProgram) {
      fail("studyProgram", "Pilih program studi terlebih dahulu.");
    }
    if (!semester) {
      fail("semester", "Pilih semester saat ini.");
    }
    if (!email) {
      fail("email", "Email wajib diisi.");
    } else if (!isValidEmail(email)) {
      fail("email", "Format email belum valid.");
    }
    if (!whatsappRaw) {
      fail("whatsapp", "Nomor WhatsApp wajib diisi.");
    } else if (!isValidWhatsapp(whatsapp)) {
      fail("whatsapp", "Nomor WhatsApp belum valid (gunakan 10-15 digit).");
    }
    if (!primaryDivisionId) {
      fail("primaryDivision", "Pilih divisi utama terlebih dahulu.");
    }
    if (secondaryDivisionId && secondaryDivisionId === primaryDivisionId) {
      fail("secondaryDivision", "Pilihan divisi kedua harus berbeda dari pilihan utama.");
    }
    if (!motivation) {
      fail("motivation", "Alasan bergabung wajib diisi.");
    }
    if (availability.length === 0) {
      $("#error-availability").text("Pilih minimal satu waktu ketersediaan.");
      if (!firstInvalidId) {
        firstInvalidId = "availability-group";
      }
    }
    if (!agreement) {
      fail("agreement", "Centang persetujuan sebelum mengirim pendaftaran.");
    }

    if (firstInvalidId) {
      var targetEl = document.getElementById(firstInvalidId);
      if (targetEl && typeof targetEl.focus === "function") {
        targetEl.focus();
      }
      return;
    }

    var dupCheck = window.KreovaStorage.findDuplicateApplicant(nim, email);
    if (dupCheck.nimDuplicate) {
      fail("nim", "NIM ini sudah pernah digunakan untuk mendaftar.");
    }
    if (dupCheck.emailDuplicate) {
      fail("email", "Email ini sudah terdaftar.");
    }
    if (firstInvalidId) {
      document.getElementById(firstInvalidId).focus();
      return;
    }

    var $submitBtn = $("#submit-registration-btn");
    $submitBtn.prop("disabled", true).text("Mengirim...");

    var newApplicant = {
      id: window.KreovaStorage.generateRegistrationId(),
      fullName: fullName,
      nim: nim,
      studyProgram: studyProgram,
      semester: semester,
      email: email.toLowerCase(),
      whatsapp: whatsapp,
      primaryDivisionId: primaryDivisionId,
      secondaryDivisionId: secondaryDivisionId || "",
      experience: experience,
      motivation: motivation,
      availability: availability,
      agreement: true,
      status: "pending",
      submittedAt: new Date().toISOString()
    };

    var saved = window.KreovaStorage.addApplicant(newApplicant);
    $submitBtn.prop("disabled", false).text("Kirim Pendaftaran");

    if (!saved.ok) {
      $("#registration-feedback")
        .removeClass("success-panel")
        .addClass("feedback-box is-error")
        .text(saved.error || "Terjadi kesalahan saat menyimpan pendaftaran.")
        .prop("hidden", false);
      return;
    }

    var formEl = document.getElementById("registration-form");
    if (formEl) {
      formEl.reset();
    }

    var $feedback = $("#registration-feedback")
      .removeClass("feedback-box is-error")
      .addClass("success-panel")
      .empty();

    $feedback.append(
      $("<h3>").addClass("success-title").text("Pendaftaran Berhasil Dikirim!"),
      $("<p>").text("Data Anda telah disimpan di browser ini. Ini adalah konfirmasi pengiriman, bukan keputusan diterima."),
      $("<div>").addClass("reg-id-box").text(newApplicant.id),
      $("<div>").addClass("success-meta").append(
        $("<p>").append($("<strong>").text("Nama: "), document.createTextNode(newApplicant.fullName)),
        $("<p>").append($("<strong>").text("Divisi Utama: "), document.createTextNode(findDivisionName(newApplicant.primaryDivisionId))),
        $("<p>").append($("<strong>").text("Tanggal Kirim: "), document.createTextNode(formatDateId(newApplicant.submittedAt))),
        $("<p>").append(
          $("<strong>").text("Status: "),
          $("<span>").addClass("status-badge status-pending").text("Pending / Menunggu pemeriksaan")
        )
      ),
      $("<div>").addClass("success-actions").append(
        $("<a>").attr("href", "#members").addClass("btn btn-secondary").text("Lihat Direktori Anggota"),
        $("<a>").attr("href", "#home").addClass("btn btn-primary").text("Kembali ke Beranda")
      )
    );

    $feedback.hide().prop("hidden", false).fadeIn(200);
  }

  function bindEvents() {
    var formEl = document.getElementById("registration-form");
    if (formEl) {
      formEl.addEventListener("submit", handleRegistrationSubmit);
    }

    $("#mobile-menu-toggle").on("click", function () {
      var $btn = $(this);
      var $menu = $("#mobile-nav-menu");
      var isOpen = $btn.attr("aria-expanded") === "true";
      $btn.attr("aria-expanded", String(!isOpen));
      $menu.prop("hidden", isOpen);
    });

    $(".mobile-nav-link").on("click", function () {
      $("#mobile-menu-toggle").attr("aria-expanded", "false");
      $("#mobile-nav-menu").prop("hidden", true);
    });

    $(document).on("click", "[data-action='view-division']", function () {
      openDivisionModal($(this).attr("data-division-id"));
    });

    $(document).on("click", "[data-action='close-division-modal']", closeDivisionModal);

    $("#division-detail-modal").on("click", function (e) {
      if (e.target === this) {
        closeDivisionModal();
      }
    });

    $(document).on("click", "[data-action='select-division']", function () {
      var divId = $(this).attr("data-division-id");
      closeDivisionModal();
      $("#primaryDivision").val(divId).trigger("change");
      var regEl = document.getElementById("registration");
      if (regEl) {
        regEl.scrollIntoView({ behavior: "smooth" });
      }
    });

    $(document).on("click", "#retry-divisions-btn", loadDivisions);

    $("[data-action='toggle-faq']").on("click", function () {
      var $btn = $(this);
      var expanded = $btn.attr("aria-expanded") === "true";
      var $panel = $btn.next(".faq-panel");

      $btn.attr("aria-expanded", String(!expanded));
      $btn.find(".faq-indicator").text(expanded ? "+" : "-");
      if (expanded) {
        $panel.slideUp(180, function () {
          $panel.prop("hidden", true);
        });
      } else {
        $panel.prop("hidden", false).hide().slideDown(180);
      }
    });

    $("#member-search").on("keyup input", function () {
      renderMembers(false);
    });

    $("#member-division-filter").on("change", function () {
      renderMembers(false);
    });

    $(document).on("click", "[data-action='reset-member-filter']", function () {
      $("#member-search").val("");
      $("#member-division-filter").val("");
      renderMembers(false);
    });

    $(document).on("keydown", function (e) {
      if (e.key === "Escape") {
        if (!$("#division-detail-modal").prop("hidden")) {
          closeDivisionModal();
        }
        if ($("#mobile-menu-toggle").attr("aria-expanded") === "true") {
          $("#mobile-menu-toggle").attr("aria-expanded", "false");
          $("#mobile-nav-menu").prop("hidden", true);
        }
      }
    });
  }

  function applyUserSessionUI() {
    var session = window.KreovaStorage.getSession();
    if (!session || session.role !== "user") {
      return;
    }

    var displayName = String(session.identifier || "User");
    $("#nav-auth-item").empty().append(
      $("<span>").addClass("user-session-badge").text("Halo, " + displayName),
      $("<button>").attr({ type: "button", "data-action": "logout-user" }).addClass("btn btn-outline btn-sm").text("Keluar")
    );

    $("#mobile-auth-item").empty().append(
      $("<button>").attr({ type: "button", "data-action": "logout-user" }).addClass("mobile-nav-link").text("Keluar (" + displayName + ")")
    );

    if (session.identifier && !$("#fullName").val()) {
      $("#fullName").val(session.identifier);
    }
    if (session.nim && !$("#nim").val()) {
      $("#nim").val(session.nim);
    }
    if (session.email && !$("#email").val()) {
      $("#email").val(session.email);
    }
  }

  $(document).on("click", "[data-action='logout-user']", function () {
    window.KreovaStorage.clearSession();
    window.location.href = "login.html?reason=logged_out";
  });

  $(document).ready(function () {
    applyRecruitmentState();
    applyUserSessionUI();
    bindEvents();
    loadDivisions();
    loadSeedMembers();
  });
})(window, window.jQuery);
