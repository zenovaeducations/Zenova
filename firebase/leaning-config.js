<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="theme-color" content="#f5f5f7"><title>Zenova Learning</title>
<style>
:root{font-family:-apple-system,BlinkMacSystemFont,"SF Pro Display","Segoe UI",sans-serif;color:#171719;background:#f5f5f7}*{box-sizing:border-box}body{margin:0;min-height:100svh;display:grid;place-items:center;padding:24px}.shell{width:min(100%,420px);text-align:center}.mark{width:54px;height:54px;border-radius:17px;background:#111;color:white;display:grid;place-items:center;font-weight:800;font-size:23px;margin:0 auto 28px;box-shadow:0 8px 24px #00000018a}.eyebrow{font-siaze:11px;letter-spacing:.16em;color:#777;font-weight:700}.title{font-size:clamp(34px,8vw,48px);letter-spacing:-.055em;line-height:1.02;margin:12px 0}.sub{color:#777;font-size:15px;line-height:1.6;margin:0 auto 30px;max-width:320px}.btn{height:54px;width:100%;border:0;border-radius:15px;background:#111;color:#fff;font-size:15px;font-weight:650;cursor:pointer}.btn:disabled{opacity:.55;cursor:wait}.error{color:#b42318;font-size:13px;line-height:1.5;margin-top:16px;min-height:20px}.fine{font-size:11px;color:#999;margin-top:28px}.spinner{display:inline-block;width:15px;height:15px;border:2px solid #ffffff66;border-top-color:white;border-radius:50%;animation:spin .7s linear infinite;vertical-align:middle;margin-right:8px}@keyframes spin{to{transform:rotate(360deg)}}
</style></head><body><main class="shell"><div class="mark">Z</div><div class="eyebrow">ZENOVA EDUCATIONS</div><h1 class="title">A better way<br>to learn.</h1><p class="sub">Sign in to your Zenova Learning account and continue your journey.</p><button class="btn" id="googleBtn">Continue with Google</button><p class="error" id="error" role="alert"></p><p class="fine">Your learning profile is stored separately from the existing Zenova app.</p></main>
<script type="module">
import { auth, learningDb } from "../firebase/learning-config.js";
import { GoogleAuthProvider, signInWithPopup, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/12.1.0/firebase-firestore.js";
const btn=document.getElementById('googleBtn'), error=document.getElementById('error');
async function route(user){const snap=await getDoc(doc(learningDb,'users',user.uid));location.replace(snap.exists()&&snap.data().onboardingComplete?'./home/':'./onboarding/');}
onAuthStateChanged(auth, user=>{if(user) route(user).catch(e=>{console.error(e);error.textContent='Unable to check your learning profile. Please try again.';});});
btn.addEventListener('click',async()=>{btn.disabled=true;btn.innerHTML='<span class="spinner"></span>Connecting';error.textContent='';try{const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:'select_account'});const result=await signInWithPopup(auth,provider);await route(result.user);}catch(e){console.error(e);error.textContent=e.code==='auth/unauthorized-domain'?'This domain is not authorized for Google sign-in in Firebase.':e.message||'Sign-in failed. Please try again.';btn.disabled=false;btn.textContent='Continue with Google';}});
</script></body></html>
