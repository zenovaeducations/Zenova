
import {
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-auth.js";

import {
  doc,
  getDoc,
  getDocs,
  collection,
  setDoc,
  serverTimestamp
} from "https://www.gstatic.com/firebasejs/11.6.0/firebase-firestore.js";

import {
  learningAuth,
  learningDb,
  crmDb
} from "../../firebase/learning-config.js";

// =====================================
// ZENOVA ONBOARDING CONFIGURATION
// =====================================

const IMGBB_API_KEY = "4f7dccfee75e17a570a261e6d5d872db";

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
const className = document.getElementById("className");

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

const finishButton = document.getElementById("finish");

// =====================================
// AUTHENTICATION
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

    // Allow signed-in students to review/update their profile.
    // Explore Batches reads className from this same document.
    if (profileSnap.exists()) {
      const profile = profileSnap.data();

      studentName.value = profile.studentName || profile.name || user.displayName || "";
      dob.value = profile.dob || "";
      phone.value = profile.phone || "";
      alternatePhone.value = profile.alternatePhone || "";
      fatherName.value = profile.fatherName || "";
      motherName.value = profile.motherName || "";

      const savedClass = profile.className || profile.standard || "";

      if (["10th Standard", "1st PUC", "2nd PUC"].includes(savedClass)) {
        className.value = savedClass;
      }

      midtermMarks.value = profile.midtermMarks ?? "";
      targetMarks.value = profile.targetMarks ?? "";
    }

    await loadDistricts();

    // Restore district after dropdown options have loaded.
    if (profileSnap.exists()) {
      const savedDistrict = profileSnap.data().district || "";

      if (savedDistrict) {
        district.value = savedDistrict;
      }
    }

  } catch (error) {

    console.error("Profile loading error:", error);

    showError(
      "error1",
      "Unable to load your profile. Please refresh."
    );

  }

});

// =====================================
// LOAD DISTRICTS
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

  if (!className.value) {
    showError("error1", "Please select your current class.");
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

  showError("error3", "");

  try {

    stopCamera();

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: {
        facingMode: "user"
      },
      audio: false
    });

    camera.srcObject = cameraStream;

    await camera.play();

    camera.classList.remove("hidden");
    canvas.classList.add("hidden");

  } catch (error) {

    console.error("Camera error:", error);

    showError(
      "error3",
      "Camera could not open. Check camera permission and try again."
    );

  }

});

// =====================================
// CAPTURE PHOTO
// =====================================

capturePhoto.addEventListener("click", () => {

  if (!cameraStream || !camera.videoWidth) {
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
    0.85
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

  await openCameraAgain();

});

async function openCameraAgain() {

  try {

    cameraStream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: "user" },
      audio: false
    });

    camera.srcObject = cameraStream;

    await camera.play();

    camera.classList.remove("hidden");

  } catch (error) {

    console.error("Retake camera error:", error);

    showError("error3", "Unable to reopen camera.");

  }

}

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
// BACK BUTTON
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
// UPLOAD IMAGE TO IMGBB
// =====================================

async function uploadPhotoToImgBB(base64Image) {

  const formData = new FormData();

  const cleanImage = base64Image.replace(
    /^data:image\/\w+;base64,/,
    ""
  );

  formData.append("image", cleanImage);

  const response = await fetch(
    `https://api.imgbb.com/1/upload?key=${IMGBB_API_KEY}`,
    {
      method: "POST",
      body: formData
    }
  );

  const result = await response.json();

  if (!response.ok || !result.success || !result.data?.url) {
    console.error("ImgBB upload response:", result);

    throw new Error(
      result.error?.message || "ImgBB photograph upload failed."
    );
  }

  return result.data.url;

}

// =====================================
// COMPLETE REGISTRATION
// =====================================

finishButton.addEventListener("click", async () => {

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

  finishButton.disabled = true;
  finishButton.textContent = "Uploading photograph...";

  try {

    // STEP 1: Upload photograph to ImgBB

    saveStatus.textContent = "Uploading photograph to ImgBB...";

    const photoURL = await uploadPhotoToImgBB(capturedPhoto);

    console.log("ImgBB photograph URL:", photoURL);

    // STEP 2: Prepare student profile

    saveStatus.textContent = "Saving student information...";

    const selectedClass = className.value.trim();
    const allowedClasses = ["10th Standard", "1st PUC", "2nd PUC"];

    if (!allowedClasses.includes(selectedClass)) {
      throw new Error("Please select a valid class.");
    }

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

      // These are the class fields read by Explore Batches.
      className: selectedClass,
      standard: selectedClass,

      midtermMarks: Number(midtermMarks.value),

      targetMarks: Number(targetMarks.value),

      difficultSubjects: getDifficultSubjects(),

      profilePhoto: photoURL,

      photoConsent: true,

      onboardingComplete: true,

      accountStatus: "active",

      updatedAt: serverTimestamp()

    };

    // Save to learningUsers/{Google Authentication UID}

    await setDoc(
      doc(
        learningDb,
        "learningUsers",
        currentUser.uid
      ),
      profileData,
      { merge: true }
    );

    // STEP 4: Success

    saveStatus.textContent =
      "Registration completed successfully!";

    stopCamera();

    window.location.replace("../home/");

  } catch (error) {

    console.error("Profile saving error:", error);

    saveStatus.textContent =
      "Registration failed: " + error.message;

    finishButton.disabled = false;
    finishButton.textContent = "Complete registration";

  }

});
