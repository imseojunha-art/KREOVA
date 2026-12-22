(function (window, $) {
  "use strict";

  // Demo credentials for client-side UAS simulation only.
  var ADMIN_DEMO_USER = "admin";
  var ADMIN_DEMO_PASS = "kreova2026";

  function switchRoleTab(role) {
    $(".role-tab").each(function () {
      var isActive = $(this).attr("data-role") === role;
      $(this)
        .toggleClass("is-active", isActive)
        .attr("aria-selected", String(isActive));
    });

    $("#login-form-user").prop("hidden", role !== "user");
    $("#login-form-register").prop("hidden", role !== "register");
    $("#login-form-admin").prop("hidden", role !== "admin");
    $(".field-error").text("");
    $(".field-input").removeClass("is-invalid");
  }

  function showQueryNotice() {
    var params = new URLSearchParams(window.location.search);
    var reason = params.get("reason");
    var $notice = $("#login-notice");

    if (reason === "admin_required") {
      switchRoleTab("admin");
      $notice.text("Akses halaman admin hanya untuk panitia. Silakan login sebagai Admin.").prop("hidden", false);
    } else if (reason === "logged_out") {
      $notice.text("Anda telah keluar dari sesi akun.").prop("hidden", false);
    }
  }

  function handleUserSubmit(e) {
    e.preventDefault();
    var $idInput = $("#user-identifier");
    var $passInput = $("#user-password");
    var identifier = String($idInput.val() || "").trim();
    var password = String($passInput.val() || "");

    $(".field-error").text("");
    $(".field-input").removeClass("is-invalid");

    if (!identifier) {
      $idInput.addClass("is-invalid").focus();
      $("#error-user-identifier").text("Email atau NIM wajib diisi.");
      return;
    }
    if (!password) {
      $passInput.addClass("is-invalid").focus();
      $("#error-user-password").text("Password wajib diisi.");
      return;
    }

    var auth = window.KreovaStorage.authenticateUser(identifier, password);
    if (!auth.ok) {
      $passInput.addClass("is-invalid").val("").focus();
      $("#error-user-general").text(auth.error);
      return;
    }

    window.KreovaStorage.setSession({
      role: "user",
      identifier: auth.user.fullName,
      nim: auth.user.nim,
      email: auth.user.email,
      loggedInAt: new Date().toISOString()
    });

    window.location.href = "index.html";
  }

  function handleRegisterSubmit(e) {
    e.preventDefault();
    var $name = $("#reg-fullname");
    var $nim = $("#reg-nim");
    var $email = $("#reg-email");
    var $pass = $("#reg-password");

    var fullName = String($name.val() || "").trim();
    var nim = String($nim.val() || "").trim();
    var email = String($email.val() || "").trim();
    var password = String($pass.val() || "");

    $(".field-error").text("");
    $(".field-input").removeClass("is-invalid");

    if (!fullName) {
      $name.addClass("is-invalid").focus();
      $("#error-reg-fullname").text("Nama lengkap wajib diisi.");
      return;
    }
    if (!nim || !/^[0-9]+$/.test(nim)) {
      $nim.addClass("is-invalid").focus();
      $("#error-reg-nim").text("NIM wajib diisi dengan angka.");
      return;
    }
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      $email.addClass("is-invalid").focus();
      $("#error-reg-email").text("Format email belum valid.");
      return;
    }
    if (password.length < 6) {
      $pass.addClass("is-invalid").focus();
      $("#error-reg-password").text("Password minimal 6 karakter.");
      return;
    }

    var reg = window.KreovaStorage.registerUser({
      fullName: fullName,
      nim: nim,
      email: email,
      password: password
    });

    if (!reg.ok) {
      $("#error-reg-general").text(reg.error);
      return;
    }

    window.KreovaStorage.setSession({
      role: "user",
      identifier: fullName,
      nim: nim,
      email: email.toLowerCase(),
      loggedInAt: new Date().toISOString()
    });

    window.location.href = "index.html";
  }

  function handleAdminSubmit(e) {
    e.preventDefault();
    var $user = $("#admin-username");
    var $pass = $("#admin-password");
    var username = String($user.val() || "").trim();
    var password = String($pass.val() || "");

    $(".field-error").text("");
    $(".field-input").removeClass("is-invalid");

    if (!username) {
      $user.addClass("is-invalid").focus();
      $("#error-admin-username").text("Username admin wajib diisi.");
      return;
    }
    if (!password) {
      $pass.addClass("is-invalid").focus();
      $("#error-admin-password").text("Password admin wajib diisi.");
      return;
    }

    if (username !== ADMIN_DEMO_USER || password !== ADMIN_DEMO_PASS) {
      $pass.addClass("is-invalid").val("").focus();
      $("#error-admin-general").text("Username atau password admin tidak sesuai.");
      return;
    }

    window.KreovaStorage.setSession({
      role: "admin",
      identifier: username,
      loggedInAt: new Date().toISOString()
    });

    window.location.href = "admin.html";
  }

  $(document).ready(function () {
    showQueryNotice();

    $(".role-tab").on("click", function () {
      switchRoleTab($(this).attr("data-role"));
    });

    var userForm = document.getElementById("login-form-user");
    if (userForm) {
      userForm.addEventListener("submit", handleUserSubmit);
    }

    var regForm = document.getElementById("login-form-register");
    if (regForm) {
      regForm.addEventListener("submit", handleRegisterSubmit);
    }

    var adminForm = document.getElementById("login-form-admin");
    if (adminForm) {
      adminForm.addEventListener("submit", handleAdminSubmit);
    }
  });
})(window, window.jQuery);
