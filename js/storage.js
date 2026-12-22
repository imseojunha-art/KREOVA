(function (window) {
  "use strict";

  // Single versioned localStorage key so public and admin pages share one source of truth.
  var STORAGE_KEY = "kreova_applicants_v1";
  var SESSION_KEY = "kreova_session_v1";
  var USERS_KEY = "kreova_users_v1";

  function getUsers() {
    try {
      var raw = window.localStorage.getItem(USERS_KEY);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }

  function registerUser(userObj) {
    var users = getUsers();
    var targetEmail = String(userObj.email || "").trim().toLowerCase();
    var targetNim = String(userObj.nim || "").trim();

    for (var i = 0; i < users.length; i += 1) {
      if (String(users[i].email || "").toLowerCase() === targetEmail) {
        return { ok: false, error: "Email ini sudah terdaftar. Silakan login." };
      }
      if (targetNim && String(users[i].nim || "") === targetNim) {
        return { ok: false, error: "NIM ini sudah terdaftar. Silakan login." };
      }
    }

    users.push({
      id: "USR-" + Date.now(),
      fullName: String(userObj.fullName || "").trim(),
      nim: targetNim,
      email: targetEmail,
      password: String(userObj.password || ""),
      createdAt: new Date().toISOString()
    });

    try {
      window.localStorage.setItem(USERS_KEY, JSON.stringify(users));
      return { ok: true };
    } catch (err) {
      return { ok: false, error: "Gagal menyimpan akun ke localStorage." };
    }
  }

  function authenticateUser(identifier, password) {
    var users = getUsers();
    var key = String(identifier || "").trim().toLowerCase();
    for (var i = 0; i < users.length; i += 1) {
      var u = users[i];
      if ((String(u.email || "").toLowerCase() === key || String(u.nim || "").toLowerCase() === key) && u.password === password) {
        return { ok: true, user: u };
      }
    }
    return { ok: false, error: "Email/NIM atau password tidak sesuai." };
  }

  function getSession() {
    try {
      var raw = window.sessionStorage.getItem(SESSION_KEY) || window.localStorage.getItem(SESSION_KEY);
      return raw ? JSON.parse(raw) : null;
    } catch (err) {
      return null;
    }
  }

  function setSession(sessionObj) {
    try {
      var serialized = JSON.stringify(sessionObj);
      window.sessionStorage.setItem(SESSION_KEY, serialized);
      window.localStorage.setItem(SESSION_KEY, serialized);
      return true;
    } catch (err) {
      return false;
    }
  }

  function clearSession() {
    try {
      window.sessionStorage.removeItem(SESSION_KEY);
      window.localStorage.removeItem(SESSION_KEY);
    } catch (err) {
      // Ignore storage errors on logout.
    }
  }

  function readStorageState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return { data: [], error: null };
      }
      var parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return {
          data: [],
          error: "Format data pendaftaran di localStorage tidak valid."
        };
      }
      return { data: parsed, error: null };
    } catch (err) {
      return {
        data: [],
        error: "Gagal membaca data dari localStorage browser."
      };
    }
  }

  function getApplicants() {
    return readStorageState().data;
  }

  function saveApplicants(applicants) {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(applicants));
      return true;
    } catch (err) {
      return false;
    }
  }

  function normalizeNim(nim) {
    return String(nim || "").replace(/\s+/g, "").trim();
  }

  function normalizeEmail(email) {
    return String(email || "").trim().toLowerCase();
  }

  function findDuplicateApplicant(nim, email) {
    var applicants = getApplicants();
    var targetNim = normalizeNim(nim);
    var targetEmail = normalizeEmail(email);
    var result = { nimDuplicate: false, emailDuplicate: false };

    for (var i = 0; i < applicants.length; i += 1) {
      var item = applicants[i];
      if (normalizeNim(item.nim) === targetNim) {
        result.nimDuplicate = true;
      }
      if (normalizeEmail(item.email) === targetEmail) {
        result.emailDuplicate = true;
      }
      if (result.nimDuplicate && result.emailDuplicate) {
        break;
      }
    }

    return result;
  }

  function generateRegistrationId(existingApplicants) {
    var list = Array.isArray(existingApplicants) ? existingApplicants : getApplicants();
    var now = new Date();
    var year = String(now.getFullYear());
    var month = String(now.getMonth() + 1).padStart(2, "0");
    var day = String(now.getDate()).padStart(2, "0");
    var prefix = "KRV-" + year + month + day + "-";

    var candidate = "";
    var isUnique = false;
    var attempts = 0;

    while (!isUnique && attempts < 100) {
      var randomNum = String(Math.floor(1000 + Math.random() * 9000));
      candidate = prefix + randomNum;
      isUnique = true;

      for (var i = 0; i < list.length; i += 1) {
        if (list[i].id === candidate) {
          isUnique = false;
          break;
        }
      }
      attempts += 1;
    }

    if (!isUnique) {
      candidate = prefix + String(Date.now()).slice(-4);
    }
    return candidate;
  }

  function addApplicant(applicant) {
    var state = readStorageState();
    if (state.error) {
      return { ok: false, error: state.error };
    }
    var applicants = state.data;
    applicants.unshift(applicant);
    var saved = saveApplicants(applicants);
    if (!saved) {
      return { ok: false, error: "Gagal menyimpan data ke localStorage." };
    }
    return { ok: true, data: applicant };
  }

  function updateApplicantStatus(id, newStatus) {
    var validStatuses = ["pending", "approved", "rejected"];
    if (validStatuses.indexOf(newStatus) === -1) {
      return { ok: false, error: "Status tidak valid." };
    }

    var state = readStorageState();
    if (state.error) {
      return { ok: false, error: state.error };
    }

    var applicants = state.data;
    var updatedItem = null;

    for (var i = 0; i < applicants.length; i += 1) {
      if (applicants[i].id === id) {
        applicants[i].status = newStatus;
        updatedItem = applicants[i];
        break;
      }
    }

    if (!updatedItem) {
      return { ok: false, error: "Data pendaftar tidak ditemukan." };
    }

    if (!saveApplicants(applicants)) {
      return { ok: false, error: "Gagal menyimpan perubahan status." };
    }
    return { ok: true, data: updatedItem };
  }

  function deleteApplicant(id) {
    var state = readStorageState();
    if (state.error) {
      return { ok: false, error: state.error };
    }

    var applicants = state.data;
    var nextList = [];
    var removed = false;

    for (var i = 0; i < applicants.length; i += 1) {
      if (applicants[i].id === id) {
        removed = true;
        continue;
      }
      nextList.push(applicants[i]);
    }

    if (!removed) {
      return { ok: false, error: "Data pendaftar tidak ditemukan." };
    }

    if (!saveApplicants(nextList)) {
      return { ok: false, error: "Gagal menghapus data dari localStorage." };
    }
    return { ok: true };
  }

  function getApprovedApplicants() {
    var applicants = getApplicants();
    var approved = [];
    for (var i = 0; i < applicants.length; i += 1) {
      if (applicants[i].status === "approved") {
        approved.push(applicants[i]);
      }
    }
    return approved;
  }

  // Expose only non-sensitive public fields for the Member Directory.
  function getPublicMembers(seedMembers, approvedApplicants) {
    var combined = [];
    var seeds = Array.isArray(seedMembers) ? seedMembers : [];
    var approved = Array.isArray(approvedApplicants) ? approvedApplicants : [];

    for (var i = 0; i < approved.length; i += 1) {
      var app = approved[i];
      var year = app.submittedAt ? String(app.submittedAt).slice(0, 4) : "2026";
      combined.push({
        id: app.id,
        name: app.fullName,
        divisionId: app.primaryDivisionId,
        batch: year,
        role: "Anggota Baru (Disetujui)"
      });
    }

    for (var j = 0; j < seeds.length; j += 1) {
      var seed = seeds[j];
      combined.push({
        id: seed.id,
        name: seed.name,
        divisionId: seed.divisionId,
        batch: seed.batch || "",
        role: seed.role || "Anggota"
      });
    }

    return combined;
  }

  window.KreovaStorage = {
    STORAGE_KEY: STORAGE_KEY,
    SESSION_KEY: SESSION_KEY,
    USERS_KEY: USERS_KEY,
    getUsers: getUsers,
    registerUser: registerUser,
    authenticateUser: authenticateUser,
    getSession: getSession,
    setSession: setSession,
    clearSession: clearSession,
    readStorageState: readStorageState,
    getApplicants: getApplicants,
    saveApplicants: saveApplicants,
    addApplicant: addApplicant,
    findDuplicateApplicant: findDuplicateApplicant,
    generateRegistrationId: generateRegistrationId,
    updateApplicantStatus: updateApplicantStatus,
    deleteApplicant: deleteApplicant,
    getApprovedApplicants: getApprovedApplicants,
    getPublicMembers: getPublicMembers
  };
})(window);
