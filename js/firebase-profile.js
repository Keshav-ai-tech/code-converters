// Firebase Profile Handler (Edit Username, Password & Sign Out)
import { auth } from "./firebase-auth.js";
import { 
  onAuthStateChanged, 
  signOut, 
  updateProfile, 
  updatePassword, 
  reauthenticateWithCredential, 
  EmailAuthProvider 
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

document.addEventListener('DOMContentLoaded', () => {
  const banner = document.getElementById('message-banner');
  const avatarEl = document.getElementById('profile-avatar');
  const nameEl = document.getElementById('profile-name');
  const emailEl = document.getElementById('profile-email');
  const createdEl = document.getElementById('profile-created');
  const signoutBtn = document.getElementById('btn-profile-signout');

  const usernameInput = document.getElementById('username');
  const formUsername = document.getElementById('form-username');
  const btnSaveUsername = document.getElementById('btn-save-username');

  const formPassword = document.getElementById('form-password');
  const googleNotice = document.getElementById('google-notice');
  const currentPasswordInput = document.getElementById('current-password');
  const newPasswordInput = document.getElementById('new-password');
  const confirmPasswordInput = document.getElementById('confirm-password');
  const btnSavePassword = document.getElementById('btn-save-password');

  function showMessage(msg, isError = false) {
    if (!banner) return;
    banner.textContent = msg;
    banner.style.cssText = `display: block; padding: 10px 14px; border-radius: 8px; margin-bottom: 16px; font-size: 0.85rem; line-height: 1.4; z-index: 20; position: relative; ${
      isError 
        ? 'color: #ff4d4d; background: rgba(255, 77, 77, 0.1); border: 1px solid rgba(255, 77, 77, 0.2);' 
        : 'color: #10b981; background: rgba(16, 185, 129, 0.1); border: 1px solid rgba(16, 185, 129, 0.2);'
    }`;
    
    setTimeout(() => {
      banner.style.display = 'none';
    }, 5000);
  }

  onAuthStateChanged(auth, (user) => {
    if (user) {
      const displayName = user.displayName || user.email.split('@')[0];
      const initial = displayName.charAt(0).toUpperCase();
      
      if (avatarEl) avatarEl.textContent = initial;
      if (nameEl) nameEl.textContent = displayName;
      if (emailEl) emailEl.textContent = user.email;
      
      if (usernameInput && !usernameInput.value) {
        usernameInput.value = user.displayName || '';
      }

      if (createdEl && user.metadata.creationTime) {
        const date = new Date(user.metadata.creationTime);
        createdEl.textContent = date.toLocaleDateString(undefined, {
          year: 'numeric',
          month: 'long',
          day: 'numeric'
        });
      }

      // Check auth provider to show/hide password fields
      const providers = user.providerData.map(prov => prov.providerId);
      const isGoogle = providers.includes('google.com') || (user.providerData.length === 0 && !user.emailVerified);
      
      if (isGoogle) {
        if (googleNotice) googleNotice.style.display = 'flex';
        if (formPassword) formPassword.style.display = 'none';
      } else {
        if (googleNotice) googleNotice.style.display = 'none';
        if (formPassword) formPassword.style.display = 'block';
      }

    } else {
      // Redirect to login if not authenticated
      const isSubfolder = window.location.pathname.includes('/code-formatter-validator/') || 
                          window.location.pathname.includes('/code-converters/') || 
                          window.location.pathname.includes('/encoding-decoding/') || 
                          window.location.pathname.includes('/cryptography-security/');
      window.location.href = isSubfolder ? '../login.html' : 'login.html';
    }
  });

  if (formUsername) {
    formUsername.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = auth.currentUser;
      if (!user) return;

      const newName = usernameInput.value.trim();
      if (!newName) {
        showMessage("Username cannot be empty.", true);
        return;
      }

      btnSaveUsername.disabled = true;
      btnSaveUsername.textContent = "Saving...";

      updateProfile(user, {
        displayName: newName
      }).then(() => {
        showMessage("Profile updated successfully!");
        if (nameEl) nameEl.textContent = newName;
        if (avatarEl) avatarEl.textContent = newName.charAt(0).toUpperCase();
        
        // Sync Navbar greeting dynamically without reloading
        const pillNames = document.querySelectorAll('.btn-profile-pill span');
        pillNames.forEach(span => {
          span.textContent = newName;
        });
        const pillAvatars = document.querySelectorAll('.btn-profile-pill .avatar-sm');
        const newInitial = newName.charAt(0).toUpperCase();
        pillAvatars.forEach(avatar => {
          avatar.textContent = newInitial;
        });
      }).catch((err) => {
        console.error("Error updating profile: ", err);
        showMessage("Failed to update profile: " + err.message, true);
      }).finally(() => {
        btnSaveUsername.disabled = false;
        btnSaveUsername.textContent = "Save Username";
      });
    });
  }

  if (formPassword) {
    formPassword.addEventListener('submit', (e) => {
      e.preventDefault();
      const user = auth.currentUser;
      if (!user) return;

      const currentPassword = currentPasswordInput.value;
      const newPassword = newPasswordInput.value;
      const confirmPassword = confirmPasswordInput.value;

      if (newPassword.length < 6) {
        showMessage("Password must be at least 6 characters long.", true);
        return;
      }

      if (newPassword !== confirmPassword) {
        showMessage("New passwords do not match.", true);
        return;
      }

      btnSavePassword.disabled = true;
      btnSavePassword.textContent = "Updating Password...";

      // Reauthenticate
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      reauthenticateWithCredential(user, credential)
        .then(() => {
          return updatePassword(user, newPassword);
        })
        .then(() => {
          showMessage("Password changed successfully!");
          currentPasswordInput.value = '';
          newPasswordInput.value = '';
          confirmPasswordInput.value = '';
        })
        .catch((err) => {
          console.error("Error changing password: ", err);
          let errMsg = err.message;
          if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password') {
            errMsg = "Incorrect current password.";
          } else if (err.code === 'auth/weak-password') {
            errMsg = "The new password is too weak.";
          }
          showMessage("Failed to change password: " + errMsg, true);
        })
        .finally(() => {
          btnSavePassword.disabled = false;
          btnSavePassword.textContent = "Change Password";
        });
    });
  }

  if (signoutBtn) {
    signoutBtn.addEventListener('click', (e) => {
      e.preventDefault();
      signOut(auth).then(() => {
        const isSubfolder = window.location.pathname.includes('/code-formatter-validator/') || 
                            window.location.pathname.includes('/code-converters/') || 
                            window.location.pathname.includes('/encoding-decoding/') || 
                            window.location.pathname.includes('/cryptography-security/');
        window.location.href = isSubfolder ? '../login.html' : 'login.html';
      }).catch((error) => {
        console.error("Error signing out: ", error);
      });
    });
  }
});
