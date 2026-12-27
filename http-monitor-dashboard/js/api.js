
"use strict";

/**
 * Monitorly - Central API Module
 */

(function () {

    const config = window.APP_CONFIG;

    if (!config) {
        throw new Error("Application configuration not found.");
    }

    const API_BASE_URL = config.API_BASE_URL.replace(/\/+$/, "");


    // =====================================
    // 1. API ERROR
    // =====================================

    class APIError extends Error {

        constructor(message, status = 0, code = "unknown_error", data = null) {

            super(message);

            this.name = "APIError";
            this.status = status;
            this.code = code;
            this.data = data;

        }

    }


    // =====================================
    // 2. SESSION MANAGEMENT
    // =====================================

    function getToken() {

        return sessionStorage.getItem(config.TOKEN_KEY);

    }


    function clearSession() {

        sessionStorage.removeItem(config.TOKEN_KEY);

        sessionStorage.removeItem(config.USERNAME_KEY);

    }


    function handleUnauthorized(error) {

        clearSession();

        window.dispatchEvent(
            new CustomEvent("auth:unauthorized", {
                detail: error
            })
        );

    }


    // =====================================
    // 3. HTTP ERROR MESSAGES
    // =====================================

    function getStatusMessage(status) {

        const messages = {

            400: "Invalid request. Check your input.",

            401: "Authentication failed. Please sign in again.",

            403: "You do not have permission to perform this action.",

            404: "The requested resource was not found.",

            409: "This operation conflicts with existing data.",

            415: "The server expected application/json.",

            422: "The submitted data is invalid.",

            429: "Too many requests. Please try again later.",

            500: "Internal server error.",

            503: "The server is temporarily unavailable."

        };

        return messages[status] ||
            `Request failed with status ${status}.`;

    }


    // =====================================
    // 4. MAIN HTTP REQUEST
    // =====================================

    async function request(path, options = {}) {

        const {

            method = "GET",

            body,

            auth = false,

            headers = {}

        } = options;


        const requestHeaders = new Headers(headers);

        requestHeaders.set("Accept", "application/json");


        // JSON Content Type

        if (body !== undefined) {

            requestHeaders.set(
                "Content-Type",
                "application/json"
            );

        }


        // Authentication

        if (auth) {

            const token = getToken();

            if (!token) {

                const error = new APIError(
                    "Authentication required. Please sign in.",
                    401,
                    "unauthorized"
                );

                handleUnauthorized(error);

                throw error;

            }

            requestHeaders.set(
                "Authorization",
                `Bearer ${token}`
            );

        }


        // Timeout

        const controller = new AbortController();

        const timeoutId = window.setTimeout(
            () => controller.abort(),
            config.REQUEST_TIMEOUT
        );


        let response;

        let data = null;


        try {

            const fetchOptions = {

                method,

                headers: requestHeaders,

                signal: controller.signal,

                cache: "no-store"

            };


            if (body !== undefined) {

                fetchOptions.body = JSON.stringify(body);

            }


            response = await fetch(
                `${API_BASE_URL}${path}`,
                fetchOptions
            );


            // Read Response

            const responseText = await response.text();

            if (responseText) {

                try {

                    data = JSON.parse(responseText);

                } catch {

                    data = responseText;

                }

            }


        } catch (error) {

            if (error.name === "AbortError") {

                throw new APIError(
                    "Request timed out. Please try again.",
                    0,
                    "timeout"
                );

            }

            throw new APIError(
                "Unable to connect to the server.",
                0,
                "network_error"
            );

        } finally {

            window.clearTimeout(timeoutId);

        }


        // HTTP Error Handling

        if (!response.ok) {

            let message = null;

            let code = "http_error";


            if (data && typeof data === "object") {

                message =
                    data.message ||
                    data.detail ||
                    data.error ||
                    null;

                code = data.code || code;

            }


            const error = new APIError(

                typeof message === "string"
                    ? message
                    : getStatusMessage(response.status),

                response.status,

                code,

                data

            );


            if (response.status === 401 && auth) {

                handleUnauthorized(error);

            }

            throw error;

        }


        return data;

    }


    // =====================================
    // 5. AUTHENTICATION API
    // =====================================

    async function register(username, password) {

        return request("/users", {

            method: "POST",

            body: {
                username,
                password
            }

        });

    }


    async function login(username, password) {

        return request("/login", {

            method: "POST",

            body: {
                username,
                password
            }

        });

    }


    // =====================================
    // 6. URL MANAGEMENT API
    // =====================================

    async function getUrls() {

        return request("/urls", {

            method: "GET",

            auth: true

        });

    }


    async function createUrl(
        url,
        intervalSeconds,
        failureThreshold
    ) {

        return request("/urls", {

            method: "POST",

            auth: true,

            body: {

                url: url,

                interval_seconds: intervalSeconds,

                failure_threshold: failureThreshold

            }

        });

    }


    async function updateUrl(id, updates) {

        return request(
            `/urls/${encodeURIComponent(id)}`,
            {

                method: "PATCH",

                auth: true,

                body: updates

            }
        );

    }


    // =====================================
    // 7. STATISTICS API
    // =====================================

    async function getStatistics(id, date) {

        const query = new URLSearchParams({

            date: String(date)

        });

        return request(
            `/urls/${encodeURIComponent(id)}/statistics?${query}`,
            {

                method: "GET",

                auth: true

            }
        );

    }


    // =====================================
    // 8. ALERTS API
    // =====================================

    async function getAlerts(id) {

        return request(
            `/urls/${encodeURIComponent(id)}/alerts`,
            {

                method: "GET",

                auth: true

            }
        );

    }


    // =====================================
    // 9. PUBLIC API
    // =====================================

    window.API = Object.freeze({

        request,

        getToken,

        clearSession,

        APIError,

        register,

        login,

        getUrls,

        createUrl,

        updateUrl,

        getStatistics,

        getAlerts

    });


    console.log("Monitorly API initialized successfully.");

})();
