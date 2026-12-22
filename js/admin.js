(function (window, $) {
  "use strict";

  var divisionsCache = [];
  var pendingDeleteId = null;
  var toastTimer = null;

  function findDivisionName(divisionId) {
    if (!divisionId) {
      return "-";
    }
    for (var i = 0; i < divisionsCache.length; i += 1) {
      if (divisionsCache[i].id === divisionId) {
        return divisionsCache[i].name;
      }
    }
    return divisionId;
  }

  function getStatusMeta(status) {
    switch (status) {
      case "approved":
        return { label: "Diterima", cls: "status-approved" };
      case "rejected":
        return { label: "Tidak diterima", cls: "status-rejected" };
      default:
        return { label: "Menunggu pemeriksaan", cls: "status-pending" };
    }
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
      year: "numeric"
    });
  }

  function showToast(message) {
    var $toast = $("#admin-toast");
    $("#admin-toast-message").text(message);
    $toast.prop("hidden", false);

    if (toastTimer) {
      window.clearTimeout(toastTimer);
    }
    toastTimer = window.setTimeout(function () {
      $toast.prop("hidden", true);
    }, 4000);
  }

  function loadDivisionsForFilter() {
    $.getJSON("data/divisions.json")
      .done(function (data) {
        divisionsCache = Array.isArray(data) ? data : [];
        var $filter = $("#division-filter");
        $filter.empty().append($("<option>").val("").text("Semua Divisi"));
        for (var i = 0; i < divisionsCache.length; i += 1) {
          $filter.append($("<option>").val(divisionsCache[i].id).text(divisionsCache[i].name));
        }
        renderDashboard();
      })
      .fail(function () {
        divisionsCache = [];
        renderDashboard();
      });
  }

  function updateStats(applicants) {
    var total = applicants.length;
    var pending = 0;
    var approved = 0;
    var rejected = 0;

    for (var i = 0; i < applicants.length; i += 1) {
      var st = applicants[i].status;
      if (st === "approved") {
        approved += 1;
      } else if (st === "rejected") {
        rejected += 1;
      } else {
        pending += 1;
      }
    }

    $("#stat-total").text(total);
    $("#stat-pending").text(pending);
    $("#stat-approved").text(approved);
    $("#stat-rejected").text(rejected);
  }

  function renderDashboard() {
    var state = window.KreovaStorage.readStorageState();
    var $empty = $("#admin-empty-state");
    var $tableWrap = $("#applicant-table-wrap");
    var $tbody = $("#applicant-table-body");
    var $mobileList = $("#applicant-mobile-list");
    var $count = $("#admin-result-count");

    if (state.error) {
      updateStats([]);
      $tableWrap.prop("hidden", true);
      $mobileList.empty();
      $count.text("0 pendaftar");
      $empty
        .addClass("is-error")
        .empty()
        .append($("<p>").text(state.error))
        .prop("hidden", false);
      return;
    }

    var allApplicants = state.data;
    updateStats(allApplicants);

    var query = String($("#applicant-search").val() || "").trim().toLowerCase();
    var statusFilter = String($("#status-filter").val() || "");
    var divisionFilter = String($("#division-filter").val() || "");
    var filtered = [];

    for (var i = 0; i < allApplicants.length; i += 1) {
      var app = allApplicants[i];
      if (statusFilter && app.status !== statusFilter) {
        continue;
      }
      if (divisionFilter && app.primaryDivisionId !== divisionFilter) {
        continue;
      }
      if (query) {
        var hay = (
          String(app.id || "") + " " +
          String(app.fullName || "") + " " +
          String(app.nim || "")
        ).toLowerCase();
        if (hay.indexOf(query) === -1) {
          continue;
        }
      }
      filtered.push(app);
    }

    $count.text("Menampilkan " + filtered.length + " dari " + allApplicants.length + " pendaftar");
    $tbody.empty();
    $mobileList.empty();

    if (filtered.length === 0) {
      $tableWrap.prop("hidden", true);
      $empty.removeClass("is-error").empty();

      if (allApplicants.length === 0) {
        $empty.append(
          $("<p>").text("Belum ada data pendaftar tersimpan di browser ini."),
          $("<a>").attr("href", "index.html#registration").addClass("btn btn-primary btn-sm").text("Isi Formulir Pendaftaran")
        );
      } else {
        $empty.append(
          $("<p>").text("Tidak ada pendaftar yang sesuai dengan pencarian atau filter saat ini."),
          $("<button>").attr({ type: "button", "data-action": "reset-admin-filter" }).addClass("btn btn-outline btn-sm").text("Reset Filter")
        );
      }
      $empty.prop("hidden", false);
      return;
    }

    $empty.prop("hidden", true);
    $tableWrap.prop("hidden", false);

    for (var j = 0; j < filtered.length; j += 1) {
      var item = filtered[j];
      var meta = getStatusMeta(item.status);
      var divName = findDivisionName(item.primaryDivisionId);
      var dateLabel = formatDateId(item.submittedAt);

      var $tr = $("<tr>").append(
        $("<td>").text(item.id),
        $("<td>").append($("<strong>").text(item.fullName)),
        $("<td>").text(item.nim),
        $("<td>").text(divName),
        $("<td>").text(dateLabel),
        $("<td>").append($("<span>").addClass("status-badge " + meta.cls).text(meta.label)),
        $("<td>").append(
          $("<div>").addClass("row-actions").append(
            $("<button>")
              .attr({ type: "button", "data-action": "view-applicant", "data-id": item.id })
              .addClass("btn btn-outline btn-sm")
              .text("Detail"),
            $("<button>")
              .attr({ type: "button", "data-action": "delete-applicant", "data-id": item.id })
              .addClass("btn btn-destructive btn-sm")
              .text("Hapus")
          )
        )
      );
      $tbody.append($tr);

      var $mobileCard = $("<article>").addClass("applicant-mobile-card").append(
        $("<div>").addClass("mobile-card-top").append(
          $("<div>").append(
            $("<span>").addClass("mobile-card-id").text(item.id),
            $("<h3>").addClass("mobile-card-name").text(item.fullName)
          ),
          $("<span>").addClass("status-badge " + meta.cls).text(meta.label)
        ),
        $("<p>").addClass("mobile-card-meta").text("NIM: " + item.nim + " | " + divName),
        $("<p>").addClass("mobile-card-meta").text("Daftar: " + dateLabel),
        $("<div>").addClass("mobile-card-actions").append(
          $("<button>")
            .attr({ type: "button", "data-action": "view-applicant", "data-id": item.id })
            .addClass("btn btn-outline btn-sm")
            .text("Detail"),
          $("<button>")
            .attr({ type: "button", "data-action": "delete-applicant", "data-id": item.id })
            .addClass("btn btn-destructive btn-sm")
            .text("Hapus")
        )
      );
      $mobileList.append($mobileCard);
    }
  }

  function findApplicantById(id) {
    var list = window.KreovaStorage.getApplicants();
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === id) {
        return list[i];
      }
    }
    return null;
  }

  function openDetailModal(id) {
    var app = findApplicantById(id);
    if (!app) {
      showToast("Data pendaftar tidak ditemukan.");
      return;
    }

    var meta = getStatusMeta(app.status);
    var $content = $("#applicant-detail-content").empty();

    var $personalDl = $("<dl>").addClass("detail-dl").append(
      $("<dt>").text("Registration ID"), $("<dd>").text(app.id),
      $("<dt>").text("Nama Lengkap"), $("<dd>").text(app.fullName),
      $("<dt>").text("NIM"), $("<dd>").text(app.nim),
      $("<dt>").text("Program Studi"), $("<dd>").text(app.studyProgram),
      $("<dt>").text("Semester"), $("<dd>").text("Semester " + app.semester),
      $("<dt>").text("Email"), $("<dd>").text(app.email),
      $("<dt>").text("WhatsApp"), $("<dd>").text(app.whatsapp)
    );

    var $interestDl = $("<dl>").addClass("detail-dl").append(
      $("<dt>").text("Divisi Utama"), $("<dd>").text(findDivisionName(app.primaryDivisionId)),
      $("<dt>").text("Divisi Kedua"), $("<dd>").text(app.secondaryDivisionId ? findDivisionName(app.secondaryDivisionId) : "-"),
      $("<dt>").text("Pengalaman"), $("<dd>").text(app.experience || "-"),
      $("<dt>").text("Alasan Bergabung"), $("<dd>").text(app.motivation),
      $("<dt>").text("Ketersediaan"), $("<dd>").text(Array.isArray(app.availability) ? app.availability.join(", ") : "-")
    );

    var $regDl = $("<dl>").addClass("detail-dl").append(
      $("<dt>").text("Tanggal Kirim"), $("<dd>").text(formatDateId(app.submittedAt)),
      $("<dt>").text("Status Saat Ini"), $("<dd>").append($("<span>").addClass("status-badge " + meta.cls).text(meta.label))
    );

    var $statusActions = $("<div>").addClass("status-action-bar").append(
      $("<button>")
        .attr({ type: "button", "data-action": "update-status", "data-id": app.id, "data-status": "pending" })
        .addClass("btn btn-secondary btn-sm")
        .prop("disabled", app.status === "pending")
        .text("Set Pending"),
      $("<button>")
        .attr({ type: "button", "data-action": "update-status", "data-id": app.id, "data-status": "approved" })
        .addClass("btn btn-primary btn-sm")
        .prop("disabled", app.status === "approved")
        .text("Terima (Approved)"),
      $("<button>")
        .attr({ type: "button", "data-action": "update-status", "data-id": app.id, "data-status": "rejected" })
        .addClass("btn btn-destructive btn-sm")
        .prop("disabled", app.status === "rejected")
        .text("Tolak (Rejected)")
    );

    $content.append(
      $("<div>").addClass("detail-group").append($("<h3>").text("Informasi Pribadi"), $personalDl),
      $("<div>").addClass("detail-group").append($("<h3>").text("Minat Organisasi"), $interestDl),
      $("<div>").addClass("detail-group").append($("<h3>").text("Informasi Pendaftaran & Aksi Status"), $regDl, $statusActions)
    );

    $("#applicant-detail-modal").prop("hidden", false);
  }

  function closeDetailModal() {
    $("#applicant-detail-modal").prop("hidden", true);
  }

  function openDeleteModal(id) {
    var app = findApplicantById(id);
    if (!app) {
      return;
    }
    pendingDeleteId = id;
    $("#delete-target-info").text("Anda akan menghapus pendaftar: " + app.fullName + " (" + app.id + ")");
    $("#delete-confirm-modal").prop("hidden", false);
  }

  function closeDeleteModal() {
    pendingDeleteId = null;
    $("#delete-confirm-modal").prop("hidden", true);
  }

  function bindEvents() {
    $("#admin-mobile-toggle").on("click", function () {
      var $btn = $(this);
      var $nav = $("#admin-nav-list");
      var isOpen = $btn.attr("aria-expanded") === "true";
      $btn.attr("aria-expanded", String(!isOpen));
      $nav.toggleClass("is-open", !isOpen);
    });

    $("#applicant-search").on("keyup input", renderDashboard);
    $("#status-filter, #division-filter").on("change", renderDashboard);

    $(document).on("click", "[data-action='reset-admin-filter']", function () {
      $("#applicant-search").val("");
      $("#status-filter").val("");
      $("#division-filter").val("");
      renderDashboard();
    });

    $(document).on("click", "[data-action='view-applicant']", function () {
      openDetailModal($(this).attr("data-id"));
    });

    $(document).on("click", "[data-action='close-detail-modal']", closeDetailModal);

    $("#applicant-detail-modal").on("click", function (e) {
      if (e.target === this) {
        closeDetailModal();
      }
    });

    $(document).on("click", "[data-action='update-status']", function () {
      var id = $(this).attr("data-id");
      var status = $(this).attr("data-status");
      var result = window.KreovaStorage.updateApplicantStatus(id, status);
      if (result.ok) {
        var meta = getStatusMeta(status);
        renderDashboard();
        openDetailModal(id);
        showToast("Status " + id + " diperbarui menjadi " + meta.label + ".");
      } else {
        showToast(result.error || "Gagal memperbarui status.");
      }
    });

    $(document).on("click", "[data-action='delete-applicant']", function () {
      openDeleteModal($(this).attr("data-id"));
    });

    $(document).on("click", "[data-action='cancel-delete']", closeDeleteModal);

    $("#delete-confirm-modal").on("click", function (e) {
      if (e.target === this) {
        closeDeleteModal();
      }
    });

    $(document).on("click", "[data-action='confirm-delete']", function () {
      if (!pendingDeleteId) {
        return;
      }
      var targetId = pendingDeleteId;
      var result = window.KreovaStorage.deleteApplicant(targetId);
      closeDeleteModal();
      if (result.ok) {
        renderDashboard();
        showToast("Data pendaftar " + targetId + " berhasil dihapus.");
      } else {
        showToast(result.error || "Gagal menghapus data.");
      }
    });

    $(document).on("click", "[data-action='close-toast']", function () {
      $("#admin-toast").prop("hidden", true);
    });

    $(document).on("keydown", function (e) {
      if (e.key === "Escape") {
        if (!$("#delete-confirm-modal").prop("hidden")) {
          closeDeleteModal();
        } else if (!$("#applicant-detail-modal").prop("hidden")) {
          closeDetailModal();
        }
      }
    });
  }

  $(document).on("click", "[data-action='logout-admin']", function () {
    window.KreovaStorage.clearSession();
    window.location.href = "login.html?reason=logged_out";
  });

  $(document).ready(function () {
    var session = window.KreovaStorage.getSession();
    if (!session || session.role !== "admin") {
      window.location.replace("login.html?reason=admin_required");
      return;
    }
    bindEvents();
    loadDivisionsForFilter();
  });
})(window, window.jQuery);
