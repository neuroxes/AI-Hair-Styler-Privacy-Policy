/* ============================
   AI Hair Styler — Delete Account
   Handles Firebase Auth (Email/Password + Google) verification,
   then deletes the user's RTDB data and Auth account.
   ============================ */

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.13.2/firebase-app.js";
import {
    getAuth,
    signInWithEmailAndPassword,
    GoogleAuthProvider,
    signInWithPopup,
    deleteUser,
    signOut
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-auth.js";
import {
    getDatabase,
    ref,
    remove
} from "https://www.gstatic.com/firebasejs/10.13.2/firebase-database.js";

const firebaseConfig = {
    apiKey: "AIzaSyDxU-sC8x0UCiGv06AemtgMjrpBowVAh1U",
    authDomain: "flutter-hair-styler.firebaseapp.com",
    databaseURL: "https://flutter-hair-styler-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "flutter-hair-styler",
    storageBucket: "flutter-hair-styler.firebasestorage.app",
    messagingSenderId: "505492968767",
    appId: "1:505492968767:web:11650d9d828b133bd12f8a"
};

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getDatabase(app);

document.addEventListener('DOMContentLoaded', function () {

    const steps = document.querySelectorAll('.da-step');
    const panels = document.querySelectorAll('.da-panel');
    const tabs = document.querySelectorAll('.da-tab');
    const methodPanels = document.querySelectorAll('[data-method-panel]');

    const emailForm = document.getElementById('daEmailForm');
    const emailInput = document.getElementById('daEmail');
    const passwordInput = document.getElementById('daPassword');
    const emailSubmit = document.getElementById('daEmailSubmit');
    const googleSubmit = document.getElementById('daGoogleSubmit');
    const authStatus = document.getElementById('daAuthStatus');

    const accountAvatar = document.getElementById('daAccountAvatar');
    const accountEmail = document.getElementById('daAccountEmail');
    const ackCheckbox = document.getElementById('daAckCheckbox');
    const confirmText = document.getElementById('daConfirmText');
    const deleteBtn = document.getElementById('daDeleteBtn');
    const cancelBtn = document.getElementById('daCancelBtn');

    const progressList = document.getElementById('daProgressList');
    const progressEl = document.getElementById('daProgress');
    const successResult = document.getElementById('daSuccessResult');
    const errorResult = document.getElementById('daErrorResult');
    const errorMessage = document.getElementById('daErrorMessage');
    const retryBtn = document.getElementById('daRetryBtn');

    let currentUser = null;
    let isDeleting = false;

    /* ---------- Step navigation ---------- */
    function goToStep(stepNum) {
        panels.forEach(function (panel) {
            panel.hidden = panel.getAttribute('data-panel') !== String(stepNum);
        });
        steps.forEach(function (step) {
            const n = Number(step.getAttribute('data-step'));
            step.classList.remove('active', 'done');
            if (n < stepNum) step.classList.add('done');
            if (n === stepNum) step.classList.add('active');
        });
    }

    /* ---------- Method tabs ---------- */
    tabs.forEach(function (tab) {
        tab.addEventListener('click', function () {
            const method = tab.getAttribute('data-method');
            tabs.forEach(function (t) {
                t.classList.remove('active');
                t.setAttribute('aria-selected', 'false');
            });
            tab.classList.add('active');
            tab.setAttribute('aria-selected', 'true');

            methodPanels.forEach(function (panel) {
                panel.hidden = panel.getAttribute('data-method-panel') !== method;
            });
            hideAuthStatus();
        });
    });

    function showAuthStatus(message) {
        authStatus.textContent = message;
        authStatus.hidden = false;
    }

    function hideAuthStatus() {
        authStatus.hidden = true;
        authStatus.textContent = '';
    }

    function friendlyAuthError(error) {
        const code = error && error.code ? error.code : '';
        switch (code) {
            case 'auth/invalid-email':
                return 'That email address looks invalid. Please check and try again.';
            case 'auth/user-not-found':
            case 'auth/invalid-credential':
            case 'auth/wrong-password':
                return "We couldn't verify those details. Check your email and password and try again.";
            case 'auth/too-many-requests':
                return 'Too many attempts. Please wait a moment and try again.';
            case 'auth/network-request-failed':
                return 'Network error. Check your connection and try again.';
            case 'auth/popup-closed-by-user':
            case 'auth/cancelled-popup-request':
                return 'Google sign-in was cancelled. Click the button to try again.';
            case 'auth/popup-blocked':
                return 'Your browser blocked the sign-in popup. Please allow popups for this site and try again.';
            default:
                return (error && error.message) ? error.message : 'Something went wrong. Please try again.';
        }
    }

    function setButtonLoading(btn, isLoading) {
        btn.classList.toggle('is-loading', isLoading);
        btn.disabled = isLoading;
    }

    function onAuthenticated(user) {
        currentUser = user;
        const label = user.email || user.displayName || user.uid;
        accountEmail.textContent = label;
        accountAvatar.textContent = (label || '?').charAt(0);
        ackCheckbox.checked = false;
        confirmText.value = '';
        deleteBtn.disabled = true;
        goToStep(2);
    }

    /* ---------- Email/password sign-in ---------- */
    emailForm.addEventListener('submit', function (e) {
        e.preventDefault();
        hideAuthStatus();

        const email = emailInput.value.trim();
        const password = passwordInput.value;
        if (!email || !password) return;

        setButtonLoading(emailSubmit, true);
        signInWithEmailAndPassword(auth, email, password)
            .then(function (result) {
                setButtonLoading(emailSubmit, false);
                onAuthenticated(result.user);
            })
            .catch(function (error) {
                setButtonLoading(emailSubmit, false);
                showAuthStatus(friendlyAuthError(error));
            });
    });

    /* ---------- Google sign-in ---------- */
    googleSubmit.addEventListener('click', function () {
        hideAuthStatus();
        setButtonLoading(googleSubmit, true);

        const provider = new GoogleAuthProvider();
        signInWithPopup(auth, provider)
            .then(function (result) {
                setButtonLoading(googleSubmit, false);
                onAuthenticated(result.user);
            })
            .catch(function (error) {
                setButtonLoading(googleSubmit, false);
                showAuthStatus(friendlyAuthError(error));
            });
    });

    /* ---------- Step 2: confirm ---------- */
    function updateDeleteButtonState() {
        const textOk = confirmText.value.trim().toUpperCase() === 'DELETE';
        deleteBtn.disabled = !(ackCheckbox.checked && textOk);
    }
    ackCheckbox.addEventListener('change', updateDeleteButtonState);
    confirmText.addEventListener('input', updateDeleteButtonState);

    cancelBtn.addEventListener('click', function () {
        signOut(auth).finally(function () {
            currentUser = null;
            emailForm.reset();
            hideAuthStatus();
            goToStep(1);
        });
    });

    /* ---------- Step 3: deletion sequence ---------- */
    function setTaskState(taskKey, state) {
        const li = progressList.querySelector('[data-task="' + taskKey + '"]');
        if (!li) return;
        li.classList.remove('active', 'done');
        if (state) li.classList.add(state);
    }

    function resetProgressUI() {
        progressEl.hidden = false;
        successResult.hidden = true;
        errorResult.hidden = true;
        progressList.querySelectorAll('li').forEach(function (li) {
            li.classList.remove('active', 'done');
        });
    }

    function showSuccess() {
        progressEl.hidden = true;
        errorResult.hidden = true;
        successResult.hidden = false;
    }

    function showError(message) {
        progressEl.hidden = true;
        successResult.hidden = true;
        errorResult.hidden = false;
        errorMessage.textContent = message;
    }

    function runDeletion() {
        if (!currentUser || isDeleting) return;
        isDeleting = true;
        goToStep(3);
        resetProgressUI();

        const uid = currentUser.uid;

        setTaskState('data', 'active');
        remove(ref(db, 'users/' + uid))
            .then(function () {
                setTaskState('data', 'done');
                setTaskState('subs', 'active');
                return Promise.all([
                    remove(ref(db, 'subscription_renewals/' + uid)).catch(function () {}),
                    remove(ref(db, 'subscription_cancellations/' + uid)).catch(function () {})
                ]);
            })
            .then(function () {
                setTaskState('subs', 'done');
                setTaskState('auth', 'active');
                return deleteUser(currentUser);
            })
            .then(function () {
                setTaskState('auth', 'done');
                showSuccess();
                currentUser = null;
            })
            .catch(function (error) {
                if (error && error.code === 'auth/requires-recent-login') {
                    showError('Your sign-in has expired for security reasons. Please sign in again to continue.');
                } else if (error && error.code === 'permission-denied') {
                    showError("We couldn't delete some of your data due to a permissions issue. Please contact support@neuroxes.com so we can complete this manually.");
                } else {
                    showError(friendlyAuthError(error));
                }
            })
            .finally(function () {
                isDeleting = false;
            });
    }

    deleteBtn.addEventListener('click', function () {
        if (deleteBtn.disabled || isDeleting) return;
        runDeletion();
    });

    retryBtn.addEventListener('click', function () {
        if (isDeleting) return;
        if (currentUser) {
            goToStep(2);
        } else {
            emailForm.reset();
            hideAuthStatus();
            goToStep(1);
        }
    });
});
