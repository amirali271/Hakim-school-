
/* =====================================
   HAKIM SCHOOL
   Main Application JavaScript
===================================== */

// 1. اتصال به پایگاه داده Supabase
// مقادیر واقعی را بعداً از تنظیمات پروژه وارد می‌کنیم.

const SUPABASE_URL = "YOUR_SUPABASE_URL";
const SUPABASE_ANON_KEY = "YOUR_SUPABASE_ANON_KEY";

let db = null;

if (
  window.supabase &&
  !SUPABASE_URL.startsWith("YOUR_") &&
  !SUPABASE_ANON_KEY.startsWith("YOUR_")
) {
  db = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );
}

// 2. اطلاعات اولیه کلاس‌ها

const CLASS_NAMES = [
  "701", "702", "703", "704",
  "801", "802", "803", "804",
  "901", "902", "903", "904"
];

let currentUser = null;
let currentProfile = null;
let studentsCache = [];

// 3. ابزارهای عمومی

function el(id) {
  return document.getElementById(id);
}

function persianNumber(number) {
  return String(number).replace(/\d/g, d => "۰۱۲۳۴۵۶۷۸۹"[d]);
}

// 4. نمایش کلاس‌ها

function createClassCard(className) {
  return `
    <div class="class-card"
         onclick="openClass('${className}')">

      <div class="class-symbol">🎓</div>

      <h3>${className}</h3>

      <p>مشاهده دانش‌آموزان کلاس</p>

    </div>
  `;
}

function renderClasses() {
  const dashboard = el("dashboardClasses");
  const allClasses = el("allClasses");
  const studentClass = el("studentClass");

  if (dashboard) {
    dashboard.innerHTML = CLASS_NAMES
      .map(createClassCard)
      .join("");
  }

  if (allClasses) {
    allClasses.innerHTML = CLASS_NAMES
      .map(createClassCard)
      .join("");
  }

  if (studentClass) {
    studentClass.innerHTML =
      '<option value="">انتخاب کلاس</option>' +
      CLASS_NAMES.map(name =>
        `<option value="${name}">کلاس ${name}</option>`
      ).join("");
  }
}

// 5. جابه‌جایی بین صفحات

const pageTitles = {
  dashboard: "داشبورد مدیریت",
  classes: "مدیریت کلاس‌ها",
  students: "مدیریت دانش‌آموزان",
  teachers: "مدیریت معلمان",
  attendance: "حضور و غیاب",
  scores: "امتیازهای دانش‌آموزان",
  classDetail: "جزئیات کلاس"
};

function showPage(page) {
  document.querySelectorAll(".content").forEach(section => {
    section.hidden = section.id !== page;
  });

  document.querySelectorAll(".nav").forEach(button => {
    button.classList.toggle(
      "active",
      button.dataset.page === page
    );
  });

  if (el("pageTitle")) {
    el("pageTitle").textContent =
      pageTitles[page] || "مدرسه حکیم";
  }

  el("sidebar")?.classList.remove("open");

  if (page === "classes") {
    renderClasses();
  }

  if (page === "students") {
    loadStudents();
  }
}

// 6. باز کردن کلاس

async function openClass(className) {
  showPage("classDetail");

  el("className").textContent =
    `کلاس ${className}`;

  el("classStudents").innerHTML =
    '<p>در حال دریافت اطلاعات کلاس...</p>';

  if (!db) {
    el("classStudents").innerHTML =
      '<p>اتصال پایگاه داده هنوز تنظیم نشده است.</p>';
    return;
  }

  const { data: classData, error: classError } =
    await db
      .from("classes")
      .select("id")
      .eq("name", className)
      .maybeSingle();

  if (classError || !classData) {
    el("classStudents").textContent =
      "کلاس در پایگاه داده پیدا نشد.";
    return;
  }

  const { data, error } = await db
    .from("students")
    .select("id, full_name")
    .eq("class_id", classData.id)
    .order("full_name");

  if (error) {
    el("classStudents").textContent =
      "دریافت اطلاعات ناموفق بود.";
    return;
  }

  studentsCache = data || [];

  renderStudentRows(studentsCache, "classStudents");
}

// 7. نمایش دانش‌آموزان

function renderStudentRows(students, targetId) {
  const target = el(targetId);

  if (!students || students.length === 0) {
    target.innerHTML =
      "<p>هنوز دانش‌آموزی ثبت نشده است.</p>";
    return;
  }

  target.innerHTML = students.map((student, index) => `
    <div class="student-row">
      <span>${persianNumber(index + 1)}. ${escapeHTML(student.full_name)}</span>
    </div>
  `).join("");
}

function escapeHTML(value) {
  return String(value).replace(/[&<>"']/g, char => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// 8. دریافت دانش‌آموزان یک کلاس

async function loadStudents() {
  const className = el("studentClass")?.value;

  if (!className) {
    el("studentList").textContent =
      "ابتدا یک کلاس انتخاب کنید.";
    return;
  }

  if (!db) {
    el("studentList").textContent =
      "ابتدا اتصال دیتابیس را تنظیم کنید.";
    return;
  }

  el("studentList").textContent =
    "در حال دریافت اطلاعات...";

  const { data: classData } = await db
    .from("classes")
    .select("id")
    .eq("name", className)
    .maybeSingle();

  if (!classData) {
    el("studentList").textContent =
      "کلاس پیدا نشد.";
    return;
  }

  const { data, error } = await db
    .from("students")
    .select("id, full_name")
    .eq("class_id", classData.id)
    .order("full_name");

  if (error) {
    el("studentList").textContent =
      "خطا در دریافت دانش‌آموزان.";
    return;
  }

  renderStudentRows(data, "studentList");
}

// 9. ورود واقعی به سامانه

async function login(event) {
  event.preventDefault();

  const email = el("email").value.trim();
  const password = el("password").value;
  const message = el("loginMessage");

  if (!db) {
    message.textContent =
      "ابتدا اتصال Supabase باید تنظیم شود.";
    return;
  }

  message.textContent = "در حال ورود...";

  const { data, error } = await db.auth.signInWithPassword({
    email,
    password
  });

  if (error) {
    message.textContent =
      "ورود ناموفق بود. اطلاعات حساب را بررسی کنید.";
    return;
  }

  await checkUser(data.user);
}

// 10. بررسی نقش کاربر

async function checkUser(user) {
  if (!db || !user) return;

  const { data: profile, error } = await db
    .from("profiles")
    .select("full_name, role")
    .eq("id", user.id)
    .single();

  if (error || !profile) {
    await db.auth.signOut();
    el("loginMessage").textContent =
      "حساب کاربری معتبر نیست یا نقش آن تعریف نشده است.";
    return;
  }

  if (!["admin", "teacher"].includes(profile.role)) {
    await db.auth.signOut();
    el("loginMessage").textContent =
      "دسترسی به پنل مدیریت مجاز نیست.";
    return;
  }

  currentUser = user;
  currentProfile = profile;

  el("loginPage").hidden = true;
  el("app").hidden = false;

  el("userEmail").textContent =
    profile.full_name || user.email;

  applyRolePermissions(profile.role);
  renderClasses();
  showPage("dashboard");

  loadStatistics();
}

// 11. سطح دسترسی کاربران

function applyRolePermissions(role) {
  document.querySelectorAll(".nav").forEach(button => {
    const page = button.dataset.page;

    button.hidden =
      role === "teacher" &&
      ["teachers"].includes(page);
  });
}

// 12. آمار داشبورد

async function loadStatistics() {
  if (!db) return;

  const { count: studentCount } = await db
    .from("students")
    .select("*", { count: "exact", head: true });

  const { count: teacherCount } = await db
    .from("profiles")
    .select("*", { count: "exact", head: true })
    .eq("role", "teacher");

  if (el("studentCount")) {
    el("studentCount").textContent =
      persianNumber(studentCount || 0);
  }

  if (el("teacherCount")) {
    el("teacherCount").textContent =
      persianNumber(teacherCount || 0);
  }
}

// 13. خروج از حساب

async function logout() {
  if (db) {
    await db.auth.signOut();
  }

  currentUser = null;
  currentProfile = null;

  el("app").hidden = true;
  el("loginPage").hidden = false;

  el("loginForm").reset();
  el("loginMessage").textContent = "";
}

// 14. منوی موبایل

function toggleMenu() {
  el("sidebar")?.classList.toggle("open");
}

// 15. اتصال رویدادها

document.addEventListener("DOMContentLoaded", async () => {
  renderClasses();

  el("loginForm")?.addEventListener("submit", login);

  el("logoutBtn")?.addEventListener("click", logout);

  el("menuBtn")?.addEventListener("click", toggleMenu);

  el("studentClass")?.addEventListener(
    "change",
    loadStudents
  );

  document.querySelectorAll(".nav").forEach(button => {
    button.addEventListener("click", () => {
      showPage(button.dataset.page);
    });
  });

  if (db) {
    const { data } = await db.auth.getSession();

    if (data.session) {
      await checkUser(data.session.user);
    }
  }
});
