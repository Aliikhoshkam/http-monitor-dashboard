
"use strict";

/**
 * Monitorly - Authentication Module
 *
 * Features:
 * - User Registration
 * - User Login
 * - Session Management
 * - Logout
 * - Authentication Error Handling
 */

(function () {

    // =====================================
    // 1. DEPENDENCIES
    // =====================================

    const API = window.API;
    const CONFIG = window.APP_CONFIG;

    if (!API || !CONFIG) {
        console.error("Authentication dependencies missing.");
        return;
    }


    // =====================================
    // 2. DOM ELEMENTS
    // =====================================

    const authView = document.getElementById("auth-view");
    const dashboardView = document.getElementById("dashboard-view");

    const loginForm = document.getElementById("login-form");
    const registerForm = document.getElementById("register-form");

    const authMessage = document.getElementById("auth-message");

    const showRegisterButton =
        document.getElementById("show-register");

    const showLoginButton =
        document.getElementById("show-login");

    const logoutButton =
        document.getElementById("logout-button");

    const loginUsername =
        document.getElementById("login-username");

    const loginPassword =
        document.getElementById("login-password");

    const registerUsername =
        document.getElementById("register-username");

    const registerPassword =
        document.getElementById("register-password");

    const currentUsername =
        document.getElementById("current-username");

    const userAvatar =
        document.querySelector(".user-avatar");

    const authSwitch =
        document.querySelector(".auth-switch");

    const authHeading =
        document.querySelector(".auth-heading");

    const authEyebrow =
        authHeading?.querySelector(".eyebrow");

    const authTitle =
        authHeading?.querySelector("h2");

    const authDescription =
        authHeading?.querySelector("p");

    const loginButton =
        loginForm?.querySelector('button[type="submit"]');

    const registerButton =
        registerForm?.querySelector('button[type="submit"]');


    // =====================================
    // 3. CHECK REQUIRED ELEMENTS
    // =====================================

    const requiredElements = [

        authView,
        dashboardView,

        loginForm,
        registerForm,

        authMessage,
        authSwitch,

        authHeading,
        authEyebrow,
        authTitle,
        authDescription,

        showRegisterButton,
        showLoginButton,
        logoutButton,

        loginUsername,
        loginPassword,

        registerUsername,
        registerPassword,

        currentUsername,

        loginButton,
        registerButton

    ];

    if (requiredElements.some(element => !element)) {

        console.error(
            "Authentication initialization failed: HTML elements missing."
        );

        return;

    }


    // =====================================
    // 4. MESSAGE MANAGEMENT
    // =====================================

    function showMessage(message, type = "info") {

        authMessage.textContent = message;

        authMessage.className = `form-message ${type}`;

        authMessage.hidden = !message;

    }


    function clearMessage() {

        showMessage("");

    }


    // =====================================
    // 5. PAGE SWITCHING
    // =====================================

    function showLogin(message = "", type = "info") {

        loginForm.hidden = false;

        registerForm.hidden = true;

        authSwitch.hidden = false;

        authEyebrow.textContent = "WELCOME BACK";

        authTitle.textContent =
            "Sign in to your account";

        authDescription.textContent =
            "Enter your credentials to continue.";

        authView.hidden = false;

        dashboardView.hidden = true;

        showMessage(message, type);

    }


    function showRegister() {

        loginForm.hidden = true;

        registerForm.hidden = false;

        authSwitch.hidden = true;

        authEyebrow.textContent = "GET STARTED";

        authTitle.textContent =
            "Create your account";

        authDescription.textContent =
            "Register to start monitoring your websites.";

        clearMessage();

        registerUsername.focus();

    }


    // =====================================
    // 6. INPUT VALIDATION
    // =====================================

    function validateCredentials(username, password) {

        const usernamePattern =
            /^[A-Za-z0-9_]{3,32}$/;

        if (!usernamePattern.test(username)) {

            return "Username must contain 3 to 32 letters, numbers or underscores.";

        }

        if (password.length < 8 || password.length > 64) {

            return "Password must contain 8 to 64 characters.";

        }

        return null;

    }


    // =====================================
    // 7. BUTTON LOADING MANAGEMENT
    // =====================================

    function setButtonLoading(button, loading, message = "") {

        if (loading) {

            if (button.disabled) {
                return;
            }

            button.dataset.originalHtml = button.innerHTML;

            button.disabled = true;

            button.textContent = message;

        } else {

            button.disabled = false;

            if (button.dataset.originalHtml !== undefined) {

                button.innerHTML = button.dataset.originalHtml;

                delete button.dataset.originalHtml;

            }

        }

    }


    // =====================================
    // 8. DASHBOARD ACCESS
    // =====================================

    function showDashboard(username) {

        authView.hidden = true;

        dashboardView.hidden = false;

        currentUsername.textContent = username;

        if (userAvatar) {

            userAvatar.textContent =
                username.charAt(0).toUpperCase();

        }

        // Notify dashboard module

        window.dispatchEvent(
            new CustomEvent("auth:authenticated", {

                detail: {
                    username: username
                }

            })
        );

    }


    // =====================================
    // 9. LOGIN
    // =====================================

    loginForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (!loginForm.reportValidity()) {
            return;
        }

        const username = loginUsername.value.trim();

        const password = loginPassword.value;

        const validationError =
            validateCredentials(username, password);

        if (validationError) {

            showMessage(validationError, "error");

            return;

        }

        clearMessage();

        setButtonLoading(
            loginButton,
            true,
            "Signing in..."
        );

        try {

            // Send login request

            const result = await API.login(
                username,
                password
            );


            // Validate API response

            if (
                !result ||
                typeof result.access_token !== "string" ||
                result.access_token.length === 0 ||
                result.token_type !== "Bearer" ||
                !Number.isInteger(result.expires_in) ||
                result.expires_in < 1
            ) {

                throw new Error(
                    "Invalid authentication response from server."
                );

            }


            // Save authentication session

            sessionStorage.setItem(
                CONFIG.TOKEN_KEY,
                result.access_token
            );

            sessionStorage.setItem(
                CONFIG.USERNAME_KEY,
                username
            );


            // Clear password

            loginPassword.value = "";


            // Open dashboard

            showDashboard(username);

        } catch (error) {

            // Remove incomplete session if storage failed

            API.clearSession();

            console.error("Login failed:", error);

            showMessage(
                error.message || "Unable to sign in. Please try again.",
                "error"
            );

        } finally {

            setButtonLoading(loginButton, false);

        }

    });


    // =====================================
    // 10. REGISTRATION
    // =====================================

    registerForm.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (!registerForm.reportValidity()) {
            return;
        }

        const username = registerUsername.value.trim();

        const password = registerPassword.value;

        const validationError =
            validateCredentials(username, password);

        if (validationError) {

            showMessage(validationError, "error");

            return;

        }

        clearMessage();

        setButtonLoading(
            registerButton,
            true,
            "Creating account..."
        );

        try {

            // Send registration request

            const result = await API.register(
                username,
                password
            );


            // Validate registration response

            if (
                !result ||
                !Number.isInteger(result.id) ||
                result.id < 1 ||
                result.username !== username
            ) {

                throw new Error(
                    "Invalid registration response from server."
                );

            }


            // Clear registration form

            registerForm.reset();


            // Return to login form

            loginUsername.value = username;

            showLogin(
                "Account created successfully. Please sign in.",
                "success"
            );

            loginPassword.focus();

        } catch (error) {

            console.error("Registration failed:", error);

            showMessage(
                error.message || "Unable to create account. Please try again.",
                "error"
            );

        } finally {

            setButtonLoading(registerButton, false);

        }

    });


    // =====================================
    // 11. FORM SWITCHING
    // =====================================

    showRegisterButton.addEventListener("click", function () {

        showRegister();

    });


    showLoginButton.addEventListener("click", function () {

        showLogin();

        loginUsername.focus();

    });


    // =====================================
    // 12. LOGOUT
    // =====================================

    logoutButton.addEventListener("click", function () {

        // Clear session

        API.clearSession();


        // Reset forms

        loginForm.reset();

        registerForm.reset();


        // Return to login page

        showLogin(
            "You have signed out successfully.",
            "success"
        );

    });


    // =====================================
    // 13. UNAUTHORIZED SESSION HANDLING
    // =====================================

    window.addEventListener(
        "auth:unauthorized",
        function () {

            showLogin(
                "Your session has expired. Please sign in again.",
                "error"
            );

        }
    );


    // =====================================
    // 14. CLEAN OLD CREDENTIAL PARAMETERS
    // =====================================

    function cleanCredentialParameters() {

        const params = new URLSearchParams(
            window.location.search
        );

        let changed = false;

        ["username", "password"].forEach(key => {

            if (params.has(key)) {

                params.delete(key);

                changed = true;

            }

        });

        if (changed) {

            const query = params.toString();

            const cleanURL =
                window.location.pathname +
                (query ? `?${query}` : "") +
                window.location.hash;

            window.history.replaceState(
                null,
                document.title,
                cleanURL
            );

        }

    }


    // =====================================
    // 15. INITIALIZE AUTHENTICATION
    // =====================================

    function initializeAuthentication() {

        cleanCredentialParameters();

        const token = API.getToken();

        const username =
            sessionStorage.getItem(CONFIG.USERNAME_KEY);


        if (token && username) {

            showDashboard(username);

        } else {

            API.clearSession();

            showLogin();

        }

    }


    // =====================================
    // 16. START MODULE
    // =====================================

    /*
       Wait until all scripts are loaded.
       This ensures dashboard.js has registered
       its authentication event listeners.
    */

    if (document.readyState === "complete") {

        initializeAuthentication();

    } else {

        window.addEventListener(
            "load",
            initializeAuthentication,
            { once: true }
        );

    }


    console.log(
        "Monitorly Authentication module loaded successfully."
    );

})();
