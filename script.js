const TARGET_PERCENT = 75;
const MAX_SUBJECTS = 25;

const subjectCountInput = document.getElementById("subjectCountInput");
const generateRowsBtn = document.getElementById("generateRowsBtn");
const subjectRowsContainer = document.getElementById("subjectRowsContainer");
const calculateCgpaBtn = document.getElementById("calculateCgpaBtn");
const gpaResult = document.getElementById("gpaResult");

const totalClassesInput = document.getElementById("totalClasses");
const attendedClassesInput = document.getElementById("attendedClasses");
const predictBtn = document.getElementById("predictBtn");
const attendanceResult = document.getElementById("attendanceResult");
const clearAllBtn = document.getElementById("clearAllBtn");

let attendanceData = JSON.parse(localStorage.getItem("attendanceData")) || null;
let savedSubjectsConfig = JSON.parse(localStorage.getItem("subjectsRowsData")) || null;

function createCreditsSelect(selectedValue = "3") {
  const select = document.createElement("select");
  select.className = "sub-credits";
  const options = [
    { value: "1", label: "1 Credit" },
    { value: "1.5", label: "1.5 Credits" },
    { value: "2", label: "2 Credits" },
    { value: "3", label: "3 Credits" },
    { value: "4", label: "4 Credits" },
    { value: "5", label: "5 Credits" }
  ];

  options.forEach((opt) => {
    const optionEl = document.createElement("option");
    optionEl.value = opt.value;
    optionEl.textContent = opt.label;
    if (String(opt.value) === String(selectedValue)) {
      optionEl.selected = true;
    }
    select.appendChild(optionEl);
  });

  return select;
}

function createGradeSelect(selectedValue = "10") {
  const select = document.createElement("select");
  select.className = "sub-grade";
  const options = [
    { value: "10", label: "O (10)" },
    { value: "9", label: "A+ (9)" },
    { value: "8", label: "A (8)" },
    { value: "7", label: "B+ (7)" },
    { value: "6", label: "B (6)" },
    { value: "5", label: "C (5)" }
  ];

  options.forEach((opt) => {
    const optionEl = document.createElement("option");
    optionEl.value = opt.value;
    optionEl.textContent = opt.label;
    if (String(opt.value) === String(selectedValue)) {
      optionEl.selected = true;
    }
    select.appendChild(optionEl);
  });

  return select;
}

function renderSubjectRows(count, existingRows = []) {
  if (!subjectRowsContainer) return;

  subjectRowsContainer.innerHTML = "";
  const safeCount = Math.max(1, Math.min(MAX_SUBJECTS, count));

  for (let i = 0; i < safeCount; i += 1) {
    const existing = existingRows[i] || {};
    const row = document.createElement("div");
    row.className = "subject-row";

    const badge = document.createElement("span");
    badge.className = "subject-row-badge";
    badge.textContent = `Sub ${i + 1}`;

    const nameInput = document.createElement("input");
    nameInput.type = "text";
    nameInput.className = "sub-name";
    nameInput.placeholder = `Subject ${i + 1} Name (e.g., DBMS)`;
    nameInput.value = existing.name || "";

    const creditsSelect = createCreditsSelect(
      existing.credits !== undefined ? existing.credits : "3"
    );

    const gradeSelect = createGradeSelect(existing.gradePoint || "10");

    row.appendChild(badge);
    row.appendChild(nameInput);
    row.appendChild(creditsSelect);
    row.appendChild(gradeSelect);
    subjectRowsContainer.appendChild(row);
  }
}

function getCgpaComment(gpa) {
  if (gpa >= 9.0) return "Outstanding! First Class with Distinction track — keep the momentum going.";
  if (gpa >= 8.0) return "Great work! Strong CGPA standing across your subjects.";
  if (gpa >= 7.0) return "Good progress! Aim for O / A+ in high-credit papers to boost your CGPA.";
  if (gpa >= 6.0) return "Decent start. Focus on labs and core credits to lift your average.";
  return "Needs attention. Prioritize regular revision and credit recovery in tough subjects.";
}

function calculateOverallCgpa() {
  if (!subjectRowsContainer || !gpaResult) return;

  const rows = Array.from(subjectRowsContainer.querySelectorAll(".subject-row"));
  if (rows.length === 0) {
    alert("First enter total subjects and click Create Rows.");
    return;
  }

  let totalWeightedPoints = 0;
  let totalCredits = 0;
  const rowsToSave = [];

  for (let i = 0; i < rows.length; i += 1) {
    const row = rows[i];
    const name = row.querySelector(".sub-name").value.trim() || `Subject ${i + 1}`;
    const credits = parseFloat(row.querySelector(".sub-credits").value);
    const gradePoint = parseFloat(row.querySelector(".sub-grade").value);

    if (isNaN(credits) || credits <= 0) {
      alert(`Enter valid credits (> 0) for Subject ${i + 1}.`);
      row.querySelector(".sub-credits").focus();
      return;
    }

    totalWeightedPoints += credits * gradePoint;
    totalCredits += credits;
    rowsToSave.push({ name, credits, gradePoint });
  }

  const cgpa = totalCredits > 0 ? totalWeightedPoints / totalCredits : 0;
  const formattedCgpa = cgpa.toFixed(2);
  const comment = getCgpaComment(cgpa);

  localStorage.setItem("subjectsRowsData", JSON.stringify(rowsToSave));

  gpaResult.innerHTML = `
    Overall CGPA: <strong>${formattedCgpa}</strong> | Subjects: <strong>${rows.length}</strong> | Total Credits: <strong>${totalCredits}</strong>
    <span class="result-comment">${comment}</span>
  `;
}

if (generateRowsBtn && subjectCountInput) {
  generateRowsBtn.addEventListener("click", () => {
    const count = parseInt(subjectCountInput.value, 10);
    if (isNaN(count) || count < 1 || count > MAX_SUBJECTS) {
      alert(`Enter a valid subject count between 1 and ${MAX_SUBJECTS}.`);
      return;
    }
    renderSubjectRows(count);
  });
}

if (calculateCgpaBtn) {
  calculateCgpaBtn.addEventListener("click", calculateOverallCgpa);
}

function calculateAttendancePrediction(total, attended) {
  const currentPct = (attended / total) * 100;

  if (currentPct >= TARGET_PERCENT) {
    const maxTotal = Math.floor(attended / (TARGET_PERCENT / 100));
    const safeBunks = Math.max(0, maxTotal - total);
    return `
      Current Attendance: <strong>${currentPct.toFixed(1)}%</strong> (Safe)<br/>
      You can miss up to <strong>${safeBunks}</strong> more class(es) and stay at or above ${TARGET_PERCENT}%.
    `;
  }

  const needed = Math.ceil(
    ((TARGET_PERCENT / 100) * total - attended) / (1 - TARGET_PERCENT / 100)
  );
  const classesNeeded = Math.max(1, needed);

  return `
    Current Attendance: <strong>${currentPct.toFixed(1)}%</strong> (Below ${TARGET_PERCENT}%)<br/>
    Attend <strong>${classesNeeded}</strong> continuous class(es) without missing to reach ${TARGET_PERCENT}%.
  `;
}

if (predictBtn) {
  predictBtn.addEventListener("click", () => {
    const total = parseInt(totalClassesInput.value, 10);
    const attended = parseInt(attendedClassesInput.value, 10);

    if (isNaN(total) || isNaN(attended) || total <= 0 || attended < 0 || attended > total) {
      alert("Enter valid values: Total > 0 and 0 <= Attended <= Total.");
      return;
    }

    attendanceData = { total, attended };
    localStorage.setItem("attendanceData", JSON.stringify(attendanceData));
    attendanceResult.innerHTML = calculateAttendancePrediction(total, attended);
  });
}

if (clearAllBtn) {
  clearAllBtn.addEventListener("click", () => {
    localStorage.removeItem("subjectsData");
    localStorage.removeItem("subjectsRowsData");
    localStorage.removeItem("attendanceData");
    attendanceData = null;
    savedSubjectsConfig = null;

    if (subjectCountInput) subjectCountInput.value = "3";
    if (totalClassesInput) totalClassesInput.value = "";
    if (attendedClassesInput) attendedClassesInput.value = "";
    if (attendanceResult) {
      attendanceResult.innerHTML = "Enter total and attended classes to see your prediction.";
    }

    renderSubjectRows(3);
    if (gpaResult) {
      gpaResult.innerHTML = "Select total subjects, enter details for each row, and click Calculate CGPA.";
    }
  });
}

// Initial render
if (Array.isArray(savedSubjectsConfig) && savedSubjectsConfig.length > 0) {
  if (subjectCountInput) subjectCountInput.value = String(savedSubjectsConfig.length);
  renderSubjectRows(savedSubjectsConfig.length, savedSubjectsConfig);
  calculateOverallCgpa();
} else {
  if (subjectCountInput) subjectCountInput.value = "3";
  renderSubjectRows(3);
}

if (attendanceData && totalClassesInput && attendedClassesInput && attendanceResult) {
  totalClassesInput.value = attendanceData.total;
  attendedClassesInput.value = attendanceData.attended;
  attendanceResult.innerHTML = calculateAttendancePrediction(
    attendanceData.total,
    attendanceData.attended
  );
}