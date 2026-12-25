
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";

import {
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";

import {
  ref,
  uploadString,
  getDownloadURL
} from "https://www.gstatic.com/firebasejs/12.1.0/firebase-storage.js";

import {
  learningAuth,
  learningDb,
  crmDb,
  learningStorage
} from "../../firebase/learning-config.js";

// =====================================
// ZENOVA STUDENT ONBOARDING
// =====================================

let currentUser = null;
let cameraStream = null;
let capturedPhoto = null;

// =====================================
// ELEMENTS
// =====================================

const steps = [
  document.getElementById("step1"),
  document.getElementById("step2"),
  document.getElementById("step3")
];

const progressBar = document.getElementById("progressBar");
const stepText = document.getElementById("stepText");

const studentName = document.getElementById("studentName");
const dob = document.getElementById("dob");
const phone = document.getElementById("phone");
const alternatePhone = document.getElementById("alternatePhone");
const fatherName = document.getElementById("fatherName");
const motherName = document.getElementById("motherName");
const district = document.getElementById("district");

const midtermMarks = document.getElementById("midtermMarks");
const targetMarks = document.getElementById("targetMarks");

const camera = document.getElementById("camera");
const canvas = document.getElementById("canvas");
const avatar = document.getElementById("avatar");

const startCamera = document.getElementById("startCamera");
const capturePhoto = document.getElementById("capturePhoto");
const retakePhoto = document.getElementById("retakePhoto");

const photoConsent = document.getElementById("photoConsent");
const saveStatus = document.getElementById("saveStatus");

// =====================================
// AUTHENTICATION CHECK
// =====================================

onAuthStateChanged(learningAuth, async (user) => {

  if (!user) {
    window.location.replace("../login/");
    return;
  }

  currentUser = user;

  try {
    const profileRef = doc(
      learningDb,
      "learningUsers",
      user.uid
    );

    const profileSnap = await getDoc(profileRef);

    if (
      profileSnap.exists() &&
      profileSnap.data().onboardingComplete === true
    ) {
      window.location.replace("../home/");
      return;
    }

    await loadDistricts();

  } catch (error) {
    console.error("Authentication/profile error:", error);

    district.innerHTML =
      '<option value="">Unable to load districts</option>';
  }

});

// =====================================
// LOAD DISTRICTS FROM EXISTING CRM
// =====================================

async function loadDistricts() {

  district.innerHTML =
    '<option value="">Loading districts...</option>';

  try {

    const snapshot = await getDocs(
      collection(crmDb, "crmDistricts")
    );

    district.innerHTML =
      '<option value="">Select your district</option>';

    snapshot.forEach((districtDoc) => {

      const data = districtDoc.data();

      if (data.crmActive === false) return;

      const districtName =
        data.crmDistrictName ||
        data.districtName ||
        data.name ||
        "";

      if (!districtName) return;

      const option = document.createElement("option");

      option.value = districtName;
      option.textContent = districtName;

      district.appendChild(option);

    });

    if (district.options.length === 1) {
      district.innerHTML =
        '<option value="">No districts found</option>';
    }

  } catch (error) {

    console.error("District loading error:", error);

    district.innerHTML =
      '<option value="">District loading failed</option>';

  }

}

// =====================================
// STEP NAVIGATION
// =====================================

function showStep(stepNumber) {

  steps.forEach((step, index) => {
    step.classList.toggle(
      "hidden",
      index !== stepNumber - 1
    );
  });

  progressBar.style.width =
    `${(stepNumber / 3) * 100}%`;

  stepText.textContent =
    `Step ${stepNumber} of 3`;

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });

}

function showError(id, message) {
  document.getElementById(id).textContent = message;
}

// =====================================
// STEP 1 VALIDATION
// =====================================

document.getElementById("next1").addEventListener("click", () => {

  showError("error1", "");

  if (!studentName.value.trim()) {
    showError("error1", "Please enter the student's name.");
    return;
  }

  if (!dob.value) {
    showError("error1", "Please enter the date of birth.");
    return;
  }

  if (!/^[0-9]{10}$/.test(phone.value.trim())) {
    showError("error1", "Enter a valid 10-digit phone number.");
    return;
  }

  if (
    alternatePhone.value.trim() &&
    !/^[0-9]{10}$/.test(alternatePhone.value.trim())
  ) {
    showError("error1", "Enter a valid alternate phone number.");
    return;
  }

  if (!fatherName.value.trim()) {
    showError("error1", "Please enter the father's name.");
    return;
  }

  if (!motherName.value.trim()) {
    showError("error1", "Please enter the mother's name.");
    return;
  }

  if (!district.value) {
    showError("error1", "Please select your district.");
    return;
  }

  showStep(2);

});

// =====================================
// STEP 2 VALIDATION
// =====================================

document.getElementById("back2").addEventListener("click", () => {
  showStep(1);
});

document.getElementById("next2").addEventListener("click", () => {

  showError("error2", "");

  const midterm = Number(midtermMarks.value);
  const target = Number(targetMarks.value);

  if (
    midtermMarks.value === "" ||
    midterm < 0 ||
    midterm > 625
  ) {
    showError("error2", "Enter valid midterm marks out of 625.");
    return;
  }

  if (
    targetMarks.value === "" ||
    target < 0 ||
    target > 625
  ) {
    showError("error2", "Enter a valid target between 0 and 625.");
    return;
  }

  showStep(3);

});

// =====================================
// CAMERA
// =====================================

startCamera.addEventListener("click", async () => {

  try {

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user"
      },
      audio: false
    });

    camera.srcObject = cameraStream;

    camera.classList.remove("hidden");
    canvas.classList.add("hidden");

  } catch (error) {

    console.error("Camera error:", error);

    showError(
      "error3",
      "Camera access failed. Please allow camera permission."
    );

  }

});

// =====================================
// CAPTURE PHOTO
// =====================================

capturePhoto.addEventListener("click", () => {

  if (!cameraStream) {
    showError("error3", "Please open the camera first.");
    return;
  }

  const context = canvas.getContext("2d");

  canvas.width = camera.videoWidth;
  canvas.height = camera.videoHeight;

  context.drawImage(
    camera,
    0,
    0,
    canvas.width,
    canvas.height
  );

  capturedPhoto = canvas.toDataURL(
    "image/jpeg",
    0.8
  );

  avatar.src = capturedPhoto;

  camera.classList.add("hidden");
  canvas.classList.add("hidden");

  stopCamera();

  retakePhoto.classList.remove("hidden");

  showError("error3", "");

});

// =====================================
// RETAKE PHOTO
// =====================================

retakePhoto.addEventListener("click", async () => {

  capturedPhoto = null;

  avatar.removeAttribute("src");

  retakePhoto.classList.add("hidden");

  startCamera.click();

});

// =====================================
// STOP CAMERA
// =====================================

function stopCamera() {

  if (cameraStream) {

    cameraStream.getTracks().forEach(track => {
      track.stop();
    });

    cameraStream = null;

  }

}

// =====================================
// BACK TO STEP 2
// =====================================

document.getElementById("back3").addEventListener("click", () => {

  stopCamera();
  showStep(2);

});

// =====================================
// GET DIFFICULT SUBJECTS
// =====================================

function getDifficultSubjects() {

  return Array.from(
    document.querySelectorAll(
      '#subjects input[type="checkbox"]:checked'
    )
  ).map(input => input.value);

}

// =====================================
// SAVE STUDENT PROFILE
// =====================================

document.getElementById("finish").addEventListener("click", async () => {

  showError("error3", "");

  if (!currentUser) {
    showError("error3", "Please sign in again.");
    return;
  }

  if (!capturedPhoto) {
    showError("error3", "Please capture your photograph.");
    return;
  }

  if (!photoConsent.checked) {
    showError(
      "error3",
      "Please provide consent for your profile photograph."
    );
    return;
  }

  const finishButton = document.getElementById("finish");

  finishButton.disabled = true;
  finishButton.textContent = "Saving profile...";

  saveStatus.textContent = "Uploading photograph...";

  try {

    // Upload photograph to Firebase Storage

    const photoRef = ref(
      learningStorage,
      `learningProfilePhotos/${currentUser.uid}/profile.jpg`
    );

    await uploadString(
      photoRef,
      capturedPhoto,
      "data_url"
    );

    const photoURL = await getDownloadURL(photoRef);

    saveStatus.textContent = "Saving student information...";

    // Student profile data

    const profileData = {

      uid: currentUser.uid,

      studentName: studentName.value.trim(),

      email: currentUser.email || "",

      dob: dob.value,

      phone: phone.value.trim(),

      alternatePhone: alternatePhone.value.trim(),

      fatherName: fatherName.value.trim(),

      motherName: motherName.value.trim(),

      district: district.value,

      midtermMarks: Number(midtermMarks.value),

      targetMarks: Number(targetMarks.value),

      difficultSubjects: getDifficultSubjects(),

      profilePhoto: photoURL,

      photoConsent: true,

      onboardingComplete: true,

      accountStatus: "active",

      createdAt: serverTimestamp(),

      updatedAt: serverTimestamp()

    };

    // Save under Firebase UID

    await setDoc(
      doc(
        learningDb,
        "learningUsers",
        currentUser.uid
      ),
      profileData,
      { merge: true }
    );

    saveStatus.textContent = "Registration completed successfully!";

    stopCamera();

    window.location.replace("../home/");

  } catch (error) {

    console.error("Profile saving error:", error);

    saveStatus.textContent =
      "Unable to save your profile. Please try again.";

    finishButton.disabled = false;
    finishButton.textContent = "Complete registration";

  }

});
