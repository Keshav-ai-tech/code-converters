// Firebase Core & Auth Initialization & Navbar Sync
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth, signOut, onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

export { auth, db };

// Global navbar sync based on Authentication State
onAuthStateChanged(auth, (user) => {
  const authContainers = document.querySelectorAll('.auth-buttons');
  
  // Need to detect if we are inside a subfolder or root
  const isSubfolder = window.location.pathname.includes('/code-formatter-validator/') || 
                      window.location.pathname.includes('/code-converters/') || 
                      window.location.pathname.includes('/encoding-decoding/') || 
                      window.location.pathname.includes('/cryptography-security/');
  
  const profilePath = isSubfolder ? "../profile.html" : "profile.html";
  const loginPath = isSubfolder ? "../login.html" : "login.html";
  const registerPath = isSubfolder ? "../register.html" : "register.html";
  const indexPath = isSubfolder ? "../index.html" : "index.html";

  authContainers.forEach(container => {
    if (!container) return;

    if (user) {
      // User is signed in
      const displayName = user.displayName || user.email.split('@')[0];
      const initial = displayName.charAt(0).toUpperCase();
      container.innerHTML = `
        <a href="${profilePath}" class="btn-profile-pill" title="View Profile">
          <div class="avatar-sm">${initial}</div>
          <span>${displayName}</span>
        </a>
      `;
    } else {
      // User is signed out, restore default buttons
      container.innerHTML = `
        <a href="${loginPath}" class="btn-signin">Sign In</a>
        <a href="${registerPath}" class="btn-signup">Sign Up</a>
      `;
    }
  });

  // If logged-in user visits login or register pages, redirect them to dashboard
  const isAuthPage = window.location.pathname.endsWith('login.html') || window.location.pathname.endsWith('register.html');
  if (user && isAuthPage) {
    window.location.href = indexPath;
  }

  // Redirect unauthenticated users visiting profile.html to login
  const isProfilePage = window.location.pathname.endsWith('profile.html');
  if (!user && isProfilePage) {
    window.location.href = loginPath;
  }
});
