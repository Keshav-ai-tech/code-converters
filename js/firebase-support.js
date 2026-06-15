// Firebase Support Form Handler
import { db } from "./firebase-auth.js";
import { collection, addDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-firestore.js";

document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('contactForm');
  const formContainer = document.getElementById('formContainer');
  const successContainer = document.getElementById('successContainer');
  
  // Inject error container dynamically if not present
  let errorEl = document.getElementById('support-error-message');
  if (!errorEl && form) {
    errorEl = document.createElement('div');
    errorEl.id = 'support-error-message';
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
      
      // Get field values
      const name = document.getElementById('name').value.trim();
      const email = document.getElementById('email').value.trim();
      const category = document.getElementById('category').value;
      const message = document.getElementById('message').value.trim();
      
      // Submit button loading state
      const submitBtn = form.querySelector('button[type="submit"]');
      const originalBtnText = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = `Sending... <i class="ph ph-circle-notch" style="animation: spin 1s linear infinite; display: inline-block; vertical-align: middle;"></i>`;
      
      // Save to Firestore
      addDoc(collection(db, "support_tickets"), {
        name: name,
        email: email,
        category: category,
        message: message,
        timestamp: serverTimestamp()
      })
      .then(() => {
        // Show success screen
        if (formContainer && successContainer) {
          formContainer.style.display = 'none';
          successContainer.style.display = 'flex';
        }
      })
      .catch((error) => {
        console.error("Firestore Save Error:", error);
        showError("Failed to submit message. Please try again later. Make sure Firestore Database is created and rules allow writes.");
      })
      .finally(() => {
        // Reset submit button state
        submitBtn.disabled = false;
        submitBtn.innerHTML = originalBtnText;
      });
    });
  }
});
