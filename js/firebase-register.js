// Firebase Register Handler (Email/Password & Google)
import { auth } from "./firebase-auth.js";
import { createUserWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, updateProfile } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

document.addEventListener('DOMContentLoaded', () => {
  const form = document.querySelector('.auth-form');
  const googleBtn = document.querySelector('.btn-google');
  
  // Inject error container dynamically if not present in the HTML
  let errorEl = document.getElementById('error-message');
  if (!errorEl && form) {
    errorEl = document.createElement('div');
    errorEl.id = 'error-message';
    errorEl.style.cssText = 'color: #ff4d4d; background: rgba(255, 77, 77, 0.1); border: 1px solid rgba(255, 77, 77, 0.2); padding: 12px; border-radius: 8px; margin-bottom: 16px; display: none; font-size: 0.9rem; line-height: 1.4;';
    form.insertBefore(errorEl, form.firstChild);
  }

  function showError(msg) {
    if (errorEl) {
      errorEl.textContent = msg;
      errorEl.style.display = 'block';
    } else {
      alert(msg);
    }
  }

  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      
      if (errorEl) errorEl.style.display = 'none';
      
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const password = document.getElementById('password').value;
      const confirmPassword = document.getElementById('confirm-password').value;
      
      if (password !== confirmPassword) {
        showError("Passwords do not match.");
        return;
      }
      
      if (password.length < 6) {
        showError("Password must be at least 6 characters long.");
        return;
      }
      
      createUserWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
          const user = userCredential.user;
          // Update profile display name
          updateProfile(user, {
            displayName: name
          }).then(() => {
            window.location.href = 'index.html';
          }).catch((err) => {
            console.error("Error updating profile name:", err);
            // Still redirect since user account is created
            window.location.href = 'index.html';
          });
        })
        .catch((error) => {
          console.error("Sign Up Error:", error);
          let customMsg = error.message;
          if (error.code === 'auth/email-already-in-use') {
            customMsg = "This email address is already in use.";
          } else if (error.code === 'auth/invalid-email') {
            customMsg = "Please enter a valid email address.";
          } else if (error.code === 'auth/weak-password') {
            customMsg = "Password must be at least 6 characters.";
          } else if (error.code === 'auth/operation-not-allowed') {
            customMsg = "Email/Password authentication is disabled in your Firebase Console. Please go to Authentication -> Sign-in method and enable it.";
          }
          showError(customMsg);
        });
    });
  }

  if (googleBtn) {
    googleBtn.addEventListener('click', (e) => {
      e.preventDefault();
      
      if (errorEl) errorEl.style.display = 'none';
      
      const provider = new GoogleAuthProvider();
      signInWithPopup(auth, provider)
        .then(() => {
          window.location.href = 'index.html';
        })
        .catch((error) => {
          console.error("Google Sign Up Error:", error);
          if (error.code !== 'auth/popup-closed-by-user') {
            showError("Failed to sign up with Google: " + error.message);
          }
        });
    });
  }
});
