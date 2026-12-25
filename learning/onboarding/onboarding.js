import {
  auth,
  crmDb,
  learningDb,
  storage
} from "../../firebase/learning-config.js";

import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

import {
  collection,
  getDocs,
  doc,
  getDoc,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

import {
  ref,
  uploadBytes
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-storage.js";

const $ = id => document.getElementById(id);

const screens = [
  $("step1"),
  $("step2"),
  $("step3")
];

let step = 0;
let user = null;
let districts = [];
let selectedSubject = "";

let answers = {
  tuition: "",
  otherOnlineClasses: ""
};

let stream = null;
let photoBlob = null;

const today = new Date();

$("dob").max = new Date(
  today.getFullYear(),
  today.getMonth(),
  today.getDate()
).toISOString().slice(0, 10);

function showStep(n) {
  step = n;

  screens.forEach((s, i) => {
    s.classList.toggle("active", i === n);
  });

  $("stepText").textContent = `0${n + 1} / 03`;

  $("progressBar").style.width =
    `${((n + 1) / 3) * 100}%`;

  clearErrors();

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

function error(message) {
  const el = $(`error${step + 1}`);

  el.textContent = message;
  el.classList.add("show");
}

function clearErrors() {
  document.querySelectorAll(".error").forEach(e => {
    e.textContent = "";
    e.classList.remove("show");
  });
}

function digits(id) {
  return $(id).value
    .replace(/\D/g, "")
    .slice(0, 10);
}

async function loadDistricts() {
  const snap = await getDocs(
    collection(crmDb, "crmDistricts")
  );

  districts = snap.docs
    .map(d => ({
      id: d.id,
      ...d.data()
    }))
    .filter(d => d.crmActive !== false)
    .sort((a, b) =>
      String(a.crmDistrictName || "")
        .localeCompare(String(b.crmDistrictName || ""))
    );

  const select = $("district");

  select.innerHTML =
    '<option value="">Choose your district</option>';

  districts.forEach(d => {
    const o = document.createElement("option");

    o.value = d.id;
    o.textContent = d.crmDistrictName || "District";

    select.appendChild(o);
  });

  if (!districts.length) {
    throw new Error(
      "No active districts were found in the existing CRM."
    );
  }
}

// GOOGLE AUTHENTICATION
onAuthStateChanged(auth, async u => {
  if (!u) {
    location.replace("../");
    return;
  }

  user = u;

  try {
    const existing = await getDoc(
      doc(learningDb, "users", u.uid)
    );

    if (
      existing.exists() &&
      existing.data().onboardingComplete
    ) {
      location.replace("../home/");
      return;
    }

    if (u.displayName && !$("studentName").value) {
      $("studentName").value = u.displayName;
    }

    await loadDistricts();

  } catch (e) {
    console.error(e);

    error(
      "Unable to load district list or profile. Please refresh."
    );
  }
});

// STEP 1 VALIDATION
$("next1").addEventListener("click", () => {
  clearErrors();

  const name = $("studentName").value.trim();
  const dob = $("dob").value;

  const p = digits("phone");
  const ap = digits("alternatePhone");

  if (name.length < 2) {
    return error("Enter the student's full name.");
  }

  if (!dob) {
    return error("Select the date of birth.");
  }

  if (!p || p.length !== 10) {
    return error("Enter a valid 10-digit phone number.");
  }

  if (ap && ap.length !== 10) {
    return error("Enter a valid 10-digit alternate number.");
  }

  if (ap && ap === p) {
    return error(
      "Alternate number must be different from the primary number."
    );
  }

  if ($("fatherName").value.trim().length < 2) {
    return error("Enter the father's name.");
  }

  if ($("motherName").value.trim().length < 2) {
    return error("Enter the mother's name.");
  }

  if (!$("district").value) {
    return error("Select your district.");
  }

  showStep(1);
});

// STEP 2 VALIDATION
$("next2").addEventListener("click", () => {
  clearErrors();

  const m = Number($("midtermMarks").value);
  const t = Number($("targetMarks").value);

  if (
    $("midtermMarks").value === "" ||
    !Number.isInteger(m) ||
    m < 0 ||
    m > 625
  ) {
    return error(
      "Enter mid-term marks between 0 and 625."
    );
  }

  if (
    $("targetMarks").value === "" ||
    !Number.isInteger(t) ||
    t < 0 ||
    t > 625
  ) {
    return error(
      "Enter a final-exam target between 0 and 625."
    );
  }

  if (!selectedSubject) {
    return error(
      "Select the subject you find toughest."
    );
  }

  if (!answers.tuition || !answers.otherOnlineClasses) {
    return error("Please answer both questions.");
  }

  showStep(2);
});

// TOUGHEST SUBJECT
$("subjects").addEventListener("click", e => {
  const b = e.target.closest("button[data-value]");

  if (!b) return;

  selectedSubject = b.dataset.value;

  document.querySelectorAll(".subject").forEach(x => {
    x.classList.toggle("selected", x === b);
  });
});

// YES / NO QUESTIONS
document.querySelectorAll(".choice").forEach(group => {
  group.addEventListener("click", e => {
    const b = e.target.closest("button[data-value]");

    if (!b) return;

    const key = group.dataset.choice;

    answers[key] = b.dataset.value;

    group.querySelectorAll("button").forEach(x => {
      x.classList.toggle("selected", x === b);
    });
  });
});

// BACK BUTTONS
$("back2").onclick = () => showStep(0);
$("back3").onclick = () => showStep(1);

// CAMERA
$("startCamera").addEventListener("click", async () => {
  clearErrors();

  try {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Camera access is not supported. Use HTTPS and a modern browser."
      );
    }

    stopCamera();

    stream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user",
        width: { ideal: 1280 },
        height: { ideal: 1280 }
      },
      audio: false
    });

    $("camera").srcObject = stream;

    $("camera").classList.add("show");

    $("capturePhoto").disabled = false;

    $("startCamera").textContent = "Camera ready";

  } catch (e) {
    console.error(e);

    error(
      e.message ||
      "Unable to open camera. Please allow camera permission."
    );
  }
});

function stopCamera() {
  if (stream) {
    stream.getTracks().forEach(t => t.stop());
    stream = null;
  }
}

// CAPTURE SELFIE
$("capturePhoto").addEventListener("click", () => {
  const v = $("camera");

  if (!stream || !v.videoWidth) {
    return error(
      "Wait for the camera preview, then capture."
    );
  }

  const c = $("canvas");

  const size = Math.min(
    v.videoWidth,
    v.videoHeight
  );

  const sx = (v.videoWidth - size) / 2;
  const sy = (v.videoHeight - size) / 2;

  c.width = 640;
  c.height = 640;

  const ctx = c.getContext("2d");

  ctx.drawImage(
    v,
    sx,
    sy,
    size,
    size,
    0,
    0,
    640,
    640
  );

  c.toBlob(blob => {
    if (!blob) {
      return error(
        "Could not capture the selfie. Please try again."
      );
    }

    photoBlob = blob;

    $("avatar").innerHTML = "";

    const img = document.createElement("img");

    img.src = URL.createObjectURL(blob);

    $("avatar").appendChild(img);

    $("camera").classList.remove("show");

    stopCamera();

    $("capturePhoto").disabled = true;

    $("retakePhoto").hidden = false;

    $("startCamera").textContent = "Open camera again";

  }, "image/jpeg", 0.88);
});

// RETAKE PHOTO
$("retakePhoto").onclick = () => {
  photoBlob = null;

  $("avatar").innerHTML = "<span>Photo</span>";

  $("retakePhoto").hidden = true;

  $("capturePhoto").disabled = true;

  $("startCamera").click();
};

// SAVE PROFILE
$("finish").addEventListener("click", async () => {
  clearErrors();

  if (!user) {
    return error(
      "Your sign-in session expired. Please sign in again."
    );
  }

  if (!photoBlob) {
    return error(
      "Please open the camera and capture the student's selfie."
    );
  }

  if (!$("photoConsent").checked) {
    return error("Please confirm the photo consent.");
  }

  const district = districts.find(
    d => d.id === $("district").value
  );

  if (!district) {
    return error("Please select a valid district.");
  }

  const btn = $("finish");

  btn.disabled = true;
  btn.textContent = "Saving…";

  $("saveStatus").textContent =
    "Uploading your profile photo securely…";

  try {
    const photoPath =
      `learning-profile-images/${user.uid}/profile-${Date.now()}.jpg`;

    await uploadBytes(
      ref(storage, photoPath),
      photoBlob,
      {
        contentType: "image/jpeg",
        customMetadata: {
          ownerUid: user.uid,
          purpose: "student-profile-selfie"
        }
      }
    );

    const userRef = doc(
      learningDb,
      "users",
      user.uid
    );

    const old = await getDoc(userRef);

    const data = {
      uid: user.uid,

      email: user.email || "",
      googleDisplayName: user.displayName || "",

      name: $("studentName").value.trim(),

      phone: digits("phone"),
      alternatePhone: digits("alternatePhone"),

      fatherName: $("fatherName").value.trim(),
      motherName: $("motherName").value.trim(),

      dateOfBirth: $("dob").value,

      districtId: district.id,
      districtName: district.crmDistrictName || "",

      midtermMarks: Number($("midtermMarks").value),
      midtermTotal: 625,
      targetMarks: Number($("targetMarks").value),

      toughestSubject: selectedSubject,

      attendingTuition: answers.tuition === "yes",
      otherOnlineClasses:
        answers.otherOnlineClasses === "yes",

      profilePhotoPath: photoPath,
      photoVerificationStatus: "pending_review",
      photoConsent: true,

      preferredLanguage: "en",

      role: "student",
      accountStatus: "active",
      onboardingComplete: true,

      onboardingCompletedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    };

    if (!old.exists()) {
      data.createdAt = serverTimestamp();
    }

    await setDoc(userRef, data, {
      merge: true
    });

    $("saveStatus").textContent =
      "Profile complete. Taking you to Zenova Learning…";

    stopCamera();

    location.replace("../home/");

  } catch (e) {
    console.error("Onboarding save failed:", e);

    error(
      e.code === "permission-denied"
        ? "Permission denied. Check the new zenova-learning Firestore rules and Storage rules."
        : e.message || "Unable to save your profile. Please try again."
    );

    $("saveStatus").textContent = "";

    btn.disabled = false;
    btn.textContent = "Complete profile →";
  }
});

// STOP CAMERA WHEN LEAVING
window.addEventListener("pagehide", stopCamera);
