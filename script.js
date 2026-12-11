// ========================================
// DNHS GRADE VIEWING PORTAL
// Temporary local demonstration
// ========================================

const SUBJECTS = [
    "CSS",
    "21st Century",
    "Media and Information Literacy",
    "Introduction to Philosophy",
    "Practical Research 2"
];

const STORAGE_KEY = "dnhs_grade_records";

// Default administrator credentials
const ADMIN_USERNAME = "admin";
const ADMIN_PASSWORD = "admin123";

let students = JSON.parse(
    localStorage.getItem(STORAGE_KEY) || "[]"
);

let currentStudent = null;

// ========================================
// STORAGE
// ========================================

function saveDatabase() {
    localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify(students)
    );
}

function showPage(pageId) {
    ["loginPage", "adminPage", "studentPage"].forEach(id => {
        document.getElementById(id).classList.add("hidden");
    });

    document.getElementById(pageId).classList.remove("hidden");
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    })[char]);
}

// ========================================
// GENERAL AVERAGE CALCULATION
// ========================================

function averageOf(student) {

    // Get all five subject grades
    const grades = SUBJECTS.map(subject => {

        const value = student.grades?.[subject];

        // Check if grade is missing or invalid
        if (
            value === undefined ||
            value === null ||
            value === "" ||
            !Number.isFinite(Number(value)) ||
            Number(value) < 0 ||
            Number(value) > 100
        ) {
            return null;
        }

        return Number(value);
    });

    // Do not calculate partial averages
    if (grades.some(grade => grade === null)) {
        return null;
    }

    // Calculate total
    const total = grades.reduce(
        (sum, grade) => sum + grade,
        0
    );

    // Calculate General Average
    return total / SUBJECTS.length;
}

// ========================================
// LOGIN
// ========================================

document.getElementById("loginForm").addEventListener(
    "submit",
    function(event) {

        event.preventDefault();

        const username = document
            .getElementById("username").value.trim();

        const password = document
            .getElementById("password").value;

        const error = document.getElementById("loginError");

        error.textContent = "";

        // ADMIN LOGIN
        if (
            username === ADMIN_USERNAME &&
            password === ADMIN_PASSWORD
        ) {

            currentStudent = null;

            showPage("adminPage");

            renderAdmin();

            return;
        }

        // STUDENT LOGIN
        const student = students.find(item =>
            item.username === username &&
            item.password === password
        );

        if (student) {

            currentStudent = student;

            showPage("studentPage");

            renderStudent(student);

        } else {

            error.textContent =
                "Invalid username or password. Please try again.";

        }

    }
);

// ========================================
// LOGOUT
// ========================================

function logout() {

    currentStudent = null;

    document.getElementById("loginForm").reset();

    document.getElementById("loginError").textContent = "";

    showPage("loginPage");

}

// ========================================
// ADMIN DASHBOARD
// ========================================

function renderAdmin() {

    document.getElementById("totalStudents").textContent =
        students.length;

    renderStudentTable();

    renderStudentOptions();

}

// ========================================
// REGISTER STUDENT
// ========================================

document.getElementById("studentForm").addEventListener(
    "submit",
    function(event) {

        event.preventDefault();

        const name = document.getElementById("studentName")
            .value.trim();

        const lrn = document.getElementById("studentLRN")
            .value.trim();

        const username = document.getElementById("studentUsername")
            .value.trim();

        const password = document.getElementById("studentPassword")
            .value;

        const section = document.getElementById("studentSection")
            .value.trim();

        const message = document.getElementById("studentMessage");

        // Validate LRN
        if (!/^\d{12}$/.test(lrn)) {

            message.textContent =
                "LRN must contain exactly 12 digits.";

            message.style.color = "#dc2626";

            return;
        }

        // Check duplicate records
        if (students.some(s =>
            s.lrn === lrn || s.username === username
        )) {

            message.textContent =
                "LRN or username already exists.";

            message.style.color = "#dc2626";

            return;
        }

        // Reserved username
        if (username.toLowerCase() === ADMIN_USERNAME) {

            message.textContent =
                "This username is reserved.";

            message.style.color = "#dc2626";

            return;
        }

        // Password validation
        if (password.length < 6) {

            message.textContent =
                "Password must have at least 6 characters.";

            message.style.color = "#dc2626";

            return;
        }

        // Create student
        const newStudent = {
            name,
            lrn,
            username,
            password,
            section,
            grades: {}
        };

        students.push(newStudent);

        saveDatabase();

        renderAdmin();

        this.reset();

        message.textContent =
            "Student successfully registered!";

        message.style.color = "#15803d";

    }
);

// ========================================
// STUDENT TABLE
// ========================================

function renderStudentTable(search = "") {

    const table = document.getElementById("studentTable");

    const filtered = students.filter(student =>
        student.name.toLowerCase().includes(search.toLowerCase()) ||
        student.lrn.includes(search)
    );

    if (filtered.length === 0) {

        table.innerHTML = `
            <tr>
                <td colspan="6">No student records found.</td>
            </tr>
        `;

        return;
    }

    table.innerHTML = filtered.map(student => {

        const average = averageOf(student);

        return `
            <tr>

                <td>${escapeHTML(student.name)}</td>

                <td>${escapeHTML(student.lrn)}</td>

                <td>${escapeHTML(student.username)}</td>

                <td>${escapeHTML(student.section)}</td>

                <td>
                    ${
                        average === null
                            ? "Incomplete"
                            : average.toFixed(2)
                    }
                </td>

                <td>

                    <button
                        class="table-action"
                        onclick="selectForGrading('${student.lrn}')">

                        Grades

                    </button>

                    <button
                        class="table-action delete-action"
                        onclick="deleteStudent('${student.lrn}')">

                        Delete

                    </button>

                </td>

            </tr>
        `;

    }).join("");

}

// SEARCH STUDENT
document.getElementById("searchStudent").addEventListener(
    "input",
    function() {

        renderStudentTable(this.value);

    }
);

// ========================================
// STUDENT DROPDOWN
// ========================================

function renderStudentOptions() {

    const dropdown = document.getElementById("gradeStudent");

    dropdown.innerHTML =
        '<option value="">Choose a student</option>';

    students.forEach(student => {

        const option = document.createElement("option");

        option.value = student.lrn;

        option.textContent =
            `${student.name} (${student.lrn})`;

        dropdown.appendChild(option);

    });

}

// ========================================
// GRADE ENCODER
// ========================================

document.getElementById("gradeStudent").addEventListener(
    "change",
    function() {

        const lrn = this.value;

        const editor = document.getElementById("gradeEditor");

        const fields = document.getElementById("gradeFields");

        if (!lrn) {

            editor.classList.add("hidden");

            return;
        }

        const student = students.find(s => s.lrn === lrn);

        if (!student) return;

        editor.classList.remove("hidden");

        fields.innerHTML = SUBJECTS.map((subject, index) => `

            <div>

                <label>
                    ${escapeHTML(subject)}
                </label>

                <input
                    type="number"
                    id="grade-${index}"
                    min="0"
                    max="100"
                    step="0.01"
                    placeholder="Enter grade"
                    value="${escapeHTML(student.grades?.[subject] ?? "")}"
                >

            </div>

        `).join("");

    }
);

// ========================================
// SELECT STUDENT FOR GRADING
// ========================================

function selectForGrading(lrn) {

    document.getElementById("gradeStudent").value = lrn;

    document.getElementById("gradeStudent")
        .dispatchEvent(new Event("change"));

    document.getElementById("gradeEditor")
        .scrollIntoView({ behavior: "smooth" });

}

// ========================================
// SAVE GRADES
// ========================================

function saveGrades() {

    const lrn = document.getElementById("gradeStudent").value;

    const student = students.find(s => s.lrn === lrn);

    if (!student) return;

    const grades = {};

    // Read all five subject grades
    for (let i = 0; i < SUBJECTS.length; i++) {

        const value = document.getElementById(`grade-${i}`).value;

        // Allow blank grades
        if (value === "") {
            continue;
        }

        const grade = Number(value);

        // Validate grades
        if (
            !Number.isFinite(grade) ||
            grade < 0 ||
            grade > 100
        ) {

            document.getElementById("gradeMessage").textContent =
                "Grades must be between 0 and 100.";

            return;
        }

        grades[SUBJECTS[i]] = grade;

    }

    // Save grades
    student.grades = grades;

    saveDatabase();

    // Refresh admin dashboard and computed averages
    renderAdmin();

    // Restore selected student
    document.getElementById("gradeStudent").value = lrn;

    document.getElementById("gradeStudent")
        .dispatchEvent(new Event("change"));

    // Display calculated General Average
    const average = averageOf(student);

    document.getElementById("gradeMessage").textContent =
        average === null
            ? "Grades saved! General Average will appear once all five subjects have grades."
            : `Grades successfully saved! General Average: ${average.toFixed(2)}`;

}

// ========================================
// DELETE STUDENT
// ========================================

function deleteStudent(lrn) {

    const student = students.find(s => s.lrn === lrn);

    if (!student) return;

    if (!confirm(
        `Are you sure you want to delete ${student.name}'s record?`
    )) {

        return;
    }

    students = students.filter(s => s.lrn !== lrn);

    saveDatabase();

    renderAdmin();

}

// ========================================
// STUDENT GRADE VIEW
// ========================================

function renderStudent(student) {

    document.getElementById("viewName").textContent =
        student.name;

    document.getElementById("viewLRN").textContent =
        student.lrn;

    document.getElementById("viewSection").textContent =
        student.section;

    const table = document.getElementById("studentGrades");

    // Display individual subject grades
    table.innerHTML = SUBJECTS.map(subject => {

        const value = student.grades?.[subject];

        const valid =
            value !== undefined &&
            value !== null &&
            value !== "" &&
            Number.isFinite(Number(value)) &&
            Number(value) >= 0 &&
            Number(value) <= 100;

        const grade = valid ? Number(value) : null;

        let remarks = "Not yet encoded";

        if (grade !== null) {

            remarks = grade >= 75 ? "Passed" : "Failed";

        }

        return `

            <tr>

                <td>${escapeHTML(subject)}</td>

                <td>
                    ${grade === null ? "—" : grade.toFixed(2)}
                </td>

                <td>${remarks}</td>

            </tr>

        `;

    }).join("");

    // COMPUTE GENERAL AVERAGE
    const average = averageOf(student);

    document.getElementById("generalAverage").textContent =

        average === null
            ? "N/A"
            : average.toFixed(2);

    // GENERAL AVERAGE REMARKS
    document.getElementById("averageRemarks").textContent =

        average === null
            ? "Incomplete grades"
            : average >= 75
                ? "Passed"
                : "Failed";

}

// ========================================
// CSV IMPORT
// Expected headers:
//
// name,lrn,username,password,section,
// CSS,21st Century,Media and Information Literacy,
// Introduction to Philosophy,Practical Research 2
// ========================================

function parseCSV(text) {

    const rows = [];

    let row = [];

    let field = "";

    let quoted = false;

    for (let i = 0; i < text.length; i++) {

        const char = text[i];

        if (char === '"') {

            if (quoted && text[i + 1] === '"') {

                field += '"';

                i++;

            } else {

                quoted = !quoted;

            }

        } else if (char === "," && !quoted) {

            row.push(field.trim());

            field = "";

        } else if (
            (char === "\n" || char === "\r") &&
            !quoted
        ) {

            if (char === "\r" && text[i + 1] === "\n") {
                i++;
            }

            row.push(field.trim());

            if (row.some(cell => cell !== "")) {

                rows.push(row);

            }

            row = [];

            field = "";

        } else {

            field += char;

        }

    }

    row.push(field.trim());

    if (row.some(cell => cell !== "")) {

        rows.push(row);

    }

    return rows;

}

// ========================================
// CSV IMPORT EVENT
// ========================================

document.getElementById("csvFile").addEventListener(
    "change",
    function(event) {

        const file = event.target.files[0];

        if (!file) return;

        const reader = new FileReader();

        reader.onload = function(e) {

            try {

                const rows = parseCSV(e.target.result);

                if (rows.length < 2) {

                    alert("The CSV file has no student records.");

                    return;
                }

                const headers = rows[0].map(h =>
                    h.replace(/^\uFEFF/, "").trim()
                );

                const required = [
                    "name",
                    "lrn",
                    "username",
                    "password",
                    "section",
                    ...SUBJECTS
                ];

                const missing = required.filter(h =>
                    !headers.includes(h)
                );

                if (missing.length) {

                    alert(
                        "Missing CSV columns: " + missing.join(", ")
                    );

                    return;
                }

                const index = name => headers.indexOf(name);

                let imported = 0;

                let skipped = 0;

                const incoming = [];

                rows.slice(1).forEach(row => {

                    const get = name => row[index(name)] ?? "";

                    const lrn = get("lrn");

                    const username = get("username");

                    const password = get("password");

                    const name = get("name");

                    const section = get("section");

                    // Validate student information
                    if (
                        !/^\d{12}$/.test(lrn) ||
                        !username ||
                        !password ||
                        password.length < 6 ||
                        !name ||
                        !section ||
                        username.toLowerCase() === ADMIN_USERNAME
                    ) {

                        skipped++;

                        return;
                    }

                    const grades = {};

                    let valid = true;

                    SUBJECTS.forEach(subject => {

                        const value = get(subject);

                        if (value === "") return;

                        const grade = Number(value);

                        if (
                            !Number.isFinite(grade) ||
                            grade < 0 ||
                            grade > 100
                        ) {

                            valid = false;

                        } else {

                            grades[subject] = grade;

                        }

                    });

                    if (!valid) {

                        skipped++;

                        return;
                    }

                    // Check duplicate entries in CSV
                    if (
                        incoming.some(s =>
                            s.lrn === lrn ||
                            s.username === username
                        )
                    ) {

                        skipped++;

                        return;
                    }

                    incoming.push({

                        name,
                        lrn,
                        username,
                        password,
                        section,
                        grades

                    });

                });

                // Merge by LRN
                // Existing records are updated
                incoming.forEach(record => {

                    const existing = students.findIndex(s =>
                        s.lrn === record.lrn
                    );

                    const usernameTaken = students.some((s, i) =>
                        s.username === record.username &&
                        i !== existing
                    );

                    if (usernameTaken) {

                        skipped++;

                        return;
                    }

                    if (existing >= 0) {

                        students[existing] = record;

                    } else {

                        students.push(record);

                    }

                    imported++;

                });

                saveDatabase();

                renderAdmin();

                alert(
                    `Import complete!\n` +
                    `Imported/updated: ${imported}\n` +
                    `Skipped: ${skipped}`
                );

            } catch (error) {

                console.error(error);

                alert("Unable to read CSV file.");

            }

            event.target.value = "";

        };

        reader.readAsText(file);

    }
);

// ========================================
// CSV EXPORT
// Does not include student passwords.
// Includes computed General Average.
// ========================================

function exportCSV() {

    const headers = [

        "name",
        "lrn",
        "username",
        "section",
        ...SUBJECTS,
        "General Average"

    ];

    function quoteCSV(value) {

        return '"' +
            String(value ?? "").replace(/"/g, '""') +
            '"';

    }

    const rows = students.map(student => {

        const average = averageOf(student);

        return [

            student.name,

            student.lrn,

            student.username,

            student.section,

            ...SUBJECTS.map(subject =>
                student.grades?.[subject] ?? ""
            ),

            average === null
                ? ""
                : average.toFixed(2)

        ];

    });

    const csv = [

        headers,

        ...rows

    ].map(row =>

        row.map(quoteCSV).join(",")

    ).join("\r\n");

    const blob = new Blob(
        ["\uFEFF" + csv],
        {
            type: "text/csv;charset=utf-8;"
        }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement("a");

    link.href = url;

    link.download = "DNHS_Student_Grades.csv";

    link.click();

    URL.revokeObjectURL(url);

}

// ========================================
// INITIALIZATION
// ========================================

renderAdmin();

showPage("loginPage");