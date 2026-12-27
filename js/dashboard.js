
"use strict";

/**
 * Monitorly - Dashboard Module
 *
 * Features:
 * - Load monitored URLs
 * - Display monitoring status
 * - Create and update URLs
 * - Daily statistics
 * - CSS-based statistics chart
 * - Display alerts
 * - Refresh data
 * - Navigation and error handling
 */

(function () {

    // =====================================
    // 1. DEPENDENCIES
    // =====================================

    const API = window.API;

    if (!API) {
        console.error("Dashboard API is not available.");
        return;
    }


    // =====================================
    // 2. DOM ELEMENTS
    // =====================================

    const elements = {

        totalUrls: document.getElementById("total-urls"),
        upUrls: document.getElementById("up-urls"),
        downUrls: document.getElementById("down-urls"),
        pendingUrls: document.getElementById("pending-urls"),

        tableBody: document.getElementById("urls-table-body"),

        refreshButton: document.getElementById("refresh-urls"),
        addButton: document.getElementById("add-url-button"),

        statisticsContent: document.getElementById("statistics-content"),
        alertsContent: document.getElementById("alerts-content"),

        logoutButton: document.getElementById("logout-button")

    };


    const requiredElements = Object.values(elements);

    if (requiredElements.some(element => !element)) {

        console.error(
            "Dashboard initialization failed: Required HTML elements are missing."
        );

        return;

    }


    // =====================================
    // 3. APPLICATION STATE
    // =====================================

    const state = {

        urls: [],

        selectedUrlId: null,

        activeToken: null,

        loading: false,

        initialized: false,

        editorMode: "create",

        editingUrl: null

    };


    // =====================================
    // 4. DASHBOARD STYLES
    // =====================================

    function injectDashboardStyles() {

        const style = document.createElement("style");

        style.textContent = `

            .dashboard-url-link {
                color: var(--primary);
                font-weight: 650;
                text-decoration: none;
            }

            .dashboard-url-link:hover {
                text-decoration: underline;
            }

            .dashboard-row-selected td {
                background: #f0fdfa;
            }

            .dashboard-actions {
                display: flex;
                align-items: center;
                gap: 7px;
            }

            .dashboard-action {
                padding: 6px 9px;
                border: 1px solid var(--border);
                border-radius: 6px;
                background: white;
                color: var(--text-secondary);
                font-size: 11px;
                font-weight: 650;
                cursor: pointer;
            }

            .dashboard-action:hover {
                border-color: var(--primary);
                color: var(--primary);
            }

            .dashboard-date-controls {
                display: flex;
                align-items: center;
                gap: 8px;
                flex-wrap: wrap;
            }

            .dashboard-date-controls label {
                color: var(--text-secondary);
                font-size: 11px;
                font-weight: 650;
            }

            .dashboard-date-input {
                min-height: 36px;
                max-width: 150px;
                padding: 6px 9px;
                border: 1px solid var(--border);
                border-radius: 7px;
                background: white;
                color: var(--text-primary);
                font: inherit;
                font-size: 11px;
            }

            .detail-content {
                display: flex;
                flex-direction: column;
                gap: 18px;
                min-width: 0;
            }

            .detail-caption {
                color: var(--text-secondary);
                font-size: 11px;
                overflow-wrap: anywhere;
            }

            .detail-metric-grid {
                display: grid;
                grid-template-columns: repeat(4, minmax(0, 1fr));
                gap: 9px;
            }

            .detail-metric {
                min-width: 0;
                padding: 13px 10px;
                border: 1px solid var(--border);
                border-radius: 9px;
                background: #fafcfe;
            }

            .detail-metric strong {
                display: block;
                font-size: 21px;
                margin-bottom: 5px;
                color: var(--text-primary);
            }

            .detail-metric span {
                color: var(--text-secondary);
                font-size: 10px;
            }

            .chart-heading {
                font-size: 12px;
                font-weight: 700;
                margin-bottom: 12px;
            }

            .checks-chart-track {
                display: flex;
                width: 100%;
                height: 15px;
                overflow: hidden;
                background: #e2e8f0;
                border-radius: 20px;
            }

            .checks-chart-success {
                height: 100%;
                background: #16a34a;
                transition: width 0.3s ease;
            }

            .checks-chart-failed {
                height: 100%;
                background: #dc2626;
                transition: width 0.3s ease;
            }

            .chart-legend {
                display: flex;
                flex-wrap: wrap;
                gap: 15px;
                margin-top: 12px;
                font-size: 11px;
                color: var(--text-secondary);
            }

            .legend-item {
                display: inline-flex;
                align-items: center;
                gap: 6px;
            }

            .legend-dot {
                width: 8px;
                height: 8px;
                border-radius: 50%;
            }

            .legend-dot.success {
                background: #16a34a;
            }

            .legend-dot.failed {
                background: #dc2626;
            }

            .detail-empty {
                color: var(--text-muted);
                font-size: 12px;
                line-height: 1.8;
            }

            .alert-list {
                display: flex;
                flex-direction: column;
                gap: 11px;
            }

            .alert-item {
                padding: 13px;
                border: 1px solid #fee2e2;
                border-left: 3px solid #dc2626;
                border-radius: 8px;
                background: #fffafa;
            }

            .alert-item strong {
                display: block;
                color: var(--danger);
                font-size: 12px;
                margin-bottom: 6px;
            }

            .alert-item p {
                color: var(--text-primary);
                font-size: 11px;
                line-height: 1.7;
                margin-bottom: 5px;
            }

            .alert-item time {
                color: var(--text-muted);
                font-size: 10px;
            }

            .monitor-dialog {
                width: min(460px, calc(100vw - 30px));
                max-width: 460px;
                padding: 0;
                margin: auto;
                border: none;
                border-radius: 15px;
                background: white;
                color: var(--text-primary);
                box-shadow: 0 20px 70px rgba(15, 23, 42, 0.2);
            }

            .monitor-dialog::backdrop {
                background: rgba(15, 23, 42, 0.55);
                backdrop-filter: blur(3px);
            }

            .monitor-dialog form {
                display: flex;
                flex-direction: column;
                gap: 18px;
                padding: 25px;
            }

            .monitor-dialog h2 {
                font-size: 20px;
                margin-bottom: 7px;
            }

            .monitor-dialog .dialog-description {
                color: var(--text-secondary);
                font-size: 12px;
                line-height: 1.7;
            }

            .monitor-dialog .dialog-field {
                display: flex;
                flex-direction: column;
                gap: 8px;
            }

            .monitor-dialog label {
                font-size: 12px;
                font-weight: 650;
            }

            .monitor-dialog input {
                width: 100%;
                height: 43px;
                padding: 0 12px;
                border: 1px solid var(--border);
                border-radius: 8px;
                background: #f8fafc;
                color: var(--text-primary);
                font: inherit;
                font-size: 13px;
            }

            .monitor-dialog input:focus {
                outline: none;
                border-color: var(--primary);
            }

            .monitor-dialog input:disabled {
                opacity: 0.65;
                cursor: not-allowed;
            }

            .dialog-hint {
                color: var(--text-muted);
                font-size: 10px;
            }

            .dialog-message {
                padding: 10px;
                border-radius: 7px;
                color: var(--danger);
                background: var(--danger-bg);
                font-size: 12px;
                line-height: 1.7;
                overflow-wrap: anywhere;
            }

            .dialog-actions {
                display: flex;
                justify-content: flex-end;
                gap: 9px;
            }

            .dialog-cancel {
                min-height: 40px;
                padding: 0 15px;
                border: 1px solid var(--border);
                border-radius: 8px;
                background: white;
                color: var(--text-secondary);
                font-weight: 650;
            }

            .dialog-save {
                min-height: 40px;
                padding: 0 17px;
                border: none;
                border-radius: 8px;
                background: var(--primary);
                color: white;
                font-weight: 700;
            }

            .dialog-save:disabled {
                opacity: 0.6;
                cursor: wait;
            }

            .dashboard-toast {
                position: fixed;
                top: 20px;
                right: 20px;
                z-index: 9999;
                max-width: min(380px, calc(100vw - 40px));
                padding: 14px 18px;
                border-radius: 9px;
                background: #172033;
                color: white;
                font-size: 13px;
                line-height: 1.7;
                box-shadow: 0 8px 30px rgba(15, 23, 42, 0.2);
            }

            .dashboard-toast.success {
                border-left: 4px solid #22c55e;
            }

            .dashboard-toast.error {
                border-left: 4px solid #ef4444;
            }

            @media (max-width: 760px) {

                .detail-metric-grid {
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                }

                .dashboard-date-controls {
                    width: 100%;
                }

                .dashboard-date-input {
                    flex: 1;
                }

            }

        `;

        document.head.appendChild(style);

    }


    // =====================================
    // 5. HELPER FUNCTIONS
    // =====================================

    function createElement(tag, className = "", text = "") {

        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        if (text !== "") {
            element.textContent = String(text);
        }

        return element;

    }


    function createCell(content) {

        const cell = document.createElement("td");

        if (content instanceof Node) {
            cell.appendChild(content);
        } else {
            cell.textContent = String(content ?? "—");
        }

        return cell;

    }


    function formatDateTime(value) {

        if (!value) {
            return "Not checked yet";
        }

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) {
            return "—";
        }

        return new Intl.DateTimeFormat(undefined, {

            dateStyle: "medium",
            timeStyle: "short"

        }).format(date);

    }


    function getUTCDate() {

        return new Date().toISOString().slice(0, 10);

    }


    function getDateFromLastCheck(url) {

        if (!url.last_checked_at) {
            return getUTCDate();
        }

        const date = new Date(url.last_checked_at);

        if (Number.isNaN(date.getTime())) {
            return getUTCDate();
        }

        return date.toISOString().slice(0, 10);

    }


    function showToast(message, type = "success") {

        let toast = document.querySelector(".dashboard-toast");

        if (!toast) {

            toast = createElement(
                "div",
                "dashboard-toast"
            );

            toast.setAttribute("role", "status");

            document.body.appendChild(toast);

        }

        toast.className = `dashboard-toast ${type}`;

        toast.textContent = message;

        if (window.dashboardToastTimer) {
            window.clearTimeout(window.dashboardToastTimer);
        }

        window.dashboardToastTimer = window.setTimeout(() => {

            toast.remove();

        }, 4000);

    }


    function showPanelMessage(element, message) {

        element.className = "empty-panel";

        element.textContent = message;

    }


    // =====================================
    // 6. TABLE STRUCTURE
    // =====================================

    function prepareTable() {

        const headerRow = document.querySelector(
            "#urls-table-body"
        )?.closest("table")?.querySelector("thead tr");

        if (headerRow) {

            const headers = headerRow.querySelectorAll("th");

            if (headers.length === 7) {

                const thresholdHeader = createElement(
                    "th",
                    "",
                    "Failure Threshold"
                );

                headers[2].after(thresholdHeader);

            }

        }

        const emptyCell = document.querySelector(
            "#urls-empty-state td"
        );

        if (emptyCell) {
            emptyCell.colSpan = 8;
        }

    }


    // =====================================
    // 7. SUMMARY CARDS
    // =====================================

    function updateSummary() {

        const total = state.urls.length;

        const up = state.urls.filter(
            url => url.status === "up"
        ).length;

        const down = state.urls.filter(
            url => url.status === "down"
        ).length;

        const pending = state.urls.filter(
            url => url.status === "pending"
        ).length;


        elements.totalUrls.textContent = total;

        elements.upUrls.textContent = up;

        elements.downUrls.textContent = down;

        elements.pendingUrls.textContent = pending;

    }


    // =====================================
    // 8. TABLE EMPTY / ERROR STATE
    // =====================================

    function showTableMessage(message) {

        elements.tableBody.replaceChildren();

        const row = document.createElement("tr");

        const cell = createElement(
            "td",
            "empty-state",
            message
        );

        cell.colSpan = 8;

        row.appendChild(cell);

        elements.tableBody.appendChild(row);

    }


    // =====================================
    // 9. WEBSITE LINK
    // =====================================

    function createWebsiteLink(value) {

        const text = String(value || "Unknown URL");

        try {

            const parsed = new URL(text);

            if (
                parsed.protocol === "http:" ||
                parsed.protocol === "https:"
            ) {

                const link = createElement(
                    "a",
                    "dashboard-url-link",
                    text
                );

                link.href = parsed.href;

                link.target = "_blank";

                link.rel = "noopener noreferrer";

                return link;

            }

        } catch (error) {

            // Display invalid URL as plain text.

        }

        return createElement("span", "", text);

    }


    // =====================================
    // 10. RENDER URL TABLE
    // =====================================

    function renderUrls() {

        elements.tableBody.replaceChildren();

        if (state.urls.length === 0) {

            showTableMessage(
                "No websites registered. Use Add URL to start monitoring."
            );

            return;

        }


        state.urls.forEach(url => {

            const row = document.createElement("tr");

            if (String(url.id) === String(state.selectedUrlId)) {

                row.classList.add("dashboard-row-selected");

            }


            // Website

            row.appendChild(
                createCell(createWebsiteLink(url.url))
            );


            // Status

            const status = [
                "up",
                "down",
                "pending"
            ].includes(url.status)
                ? url.status
                : "pending";


            const statusLabels = {

                up: "UP",
                down: "DOWN",
                pending: "PENDING"

            };


            const badge = createElement(
                "span",
                `status-badge status-${status}`,
                statusLabels[status]
            );

            row.appendChild(createCell(badge));


            // Monitoring interval

            row.appendChild(
                createCell(`${url.interval_seconds} sec`)
            );


            // Failure threshold

            row.appendChild(
                createCell(url.failure_threshold)
            );


            // Last checked

            row.appendChild(
                createCell(formatDateTime(url.last_checked_at))
            );


            // HTTP status code

            row.appendChild(
                createCell(url.last_status_code ?? "—")
            );


            // Consecutive failures

            row.appendChild(
                createCell(url.consecutive_failures ?? 0)
            );


            // Actions

            const actions = createElement(
                "div",
                "dashboard-actions"
            );

            const viewButton = createElement(
                "button",
                "dashboard-action",
                "View"
            );

            viewButton.type = "button";

            viewButton.addEventListener("click", () => {

                selectUrl(url.id, true);

            });


            const editButton = createElement(
                "button",
                "dashboard-action",
                "Edit"
            );

            editButton.type = "button";

            editButton.addEventListener("click", () => {

                openEditor("edit", url);

            });


            actions.append(viewButton, editButton);

            row.appendChild(createCell(actions));


            elements.tableBody.appendChild(row);

        });

    }


    // =====================================
    // 11. STATISTICS DATE SELECTOR
    // =====================================

    const statisticsCard =
        elements.statisticsContent.closest(".content-card");

    const statisticsHeading =
        statisticsCard?.querySelector(".section-heading");

    const dateControls = createElement(
        "div",
        "dashboard-date-controls"
    );

    const dateLabel = createElement(
        "label",
        "",
        "Date (UTC)"
    );

    const dateInput = createElement(
        "input",
        "dashboard-date-input"
    );

    dateInput.type = "date";

    dateInput.id = "dashboard-statistics-date";

    dateInput.value = getUTCDate();

    dateLabel.htmlFor = dateInput.id;


    const loadStatisticsButton = createElement(
        "button",
        "secondary-button",
        "Load"
    );

    loadStatisticsButton.type = "button";


    dateControls.append(
        dateLabel,
        dateInput,
        loadStatisticsButton
    );

    if (statisticsHeading) {

        statisticsHeading.appendChild(dateControls);

    }


    // =====================================
    // 12. RENDER DAILY STATISTICS
    // =====================================

    function renderStatistics(data, url, date) {

        const total = Number(data.total_checks) || 0;

        const successful = Number(data.successful_checks) || 0;

        const failed = Number(data.failed_checks) || 0;


        const successRate = total > 0
            ? successful / total * 100
            : 0;

        const failedRate = total > 0
            ? failed / total * 100
            : 0;


        elements.statisticsContent.className =
            "detail-content";

        elements.statisticsContent.replaceChildren();


        // Date and website information

        const caption = createElement(
            "p",
            "detail-caption",
            `${url.url} · ${date} (UTC)`
        );

        elements.statisticsContent.appendChild(caption);


        // Metrics

        const metricGrid = createElement(
            "div",
            "detail-metric-grid"
        );


        const metrics = [

            ["Total Checks", total],

            ["Successful", successful],

            ["Failed", failed],

            ["Success Rate", `${successRate.toFixed(1)}%`]

        ];


        metrics.forEach(([label, value]) => {

            const card = createElement(
                "div",
                "detail-metric"
            );

            const number = createElement(
                "strong",
                "",
                value
            );

            const title = createElement(
                "span",
                "",
                label
            );

            card.append(number, title);

            metricGrid.appendChild(card);

        });


        elements.statisticsContent.appendChild(metricGrid);


        // CSS Bar Chart

        const chartContainer = document.createElement("div");

        const chartTitle = createElement(
            "div",
            "chart-heading",
            "Successful vs Failed Checks"
        );


        const chartTrack = createElement(
            "div",
            "checks-chart-track"
        );

        chartTrack.setAttribute(
            "aria-label",
            "Daily successful and failed checks"
        );


        const successBar = createElement(
            "span",
            "checks-chart-success"
        );

        const failedBar = createElement(
            "span",
            "checks-chart-failed"
        );


        successBar.style.width = `${successRate}%`;

        failedBar.style.width = `${failedRate}%`;


        chartTrack.append(
            successBar,
            failedBar
        );


        const legend = createElement(
            "div",
            "chart-legend"
        );


        const successLegend = createElement(
            "span",
            "legend-item"
        );

        const successDot = createElement(
            "span",
            "legend-dot success"
        );

        successLegend.append(
            successDot,
            document.createTextNode(
                `Successful (${successful})`
            )
        );


        const failedLegend = createElement(
            "span",
            "legend-item"
        );

        const failedDot = createElement(
            "span",
            "legend-dot failed"
        );

        failedLegend.append(
            failedDot,
            document.createTextNode(
                `Failed (${failed})`
            )
        );


        legend.append(
            successLegend,
            failedLegend
        );


        chartContainer.append(
            chartTitle,
            chartTrack,
            legend
        );


        elements.statisticsContent.appendChild(chartContainer);


        if (total === 0) {

            elements.statisticsContent.appendChild(
                createElement(
                    "p",
                    "detail-empty",
                    "No monitoring checks were recorded for this date."
                )
            );

        }

    }


    // =====================================
    // 13. LOAD STATISTICS
    // =====================================

    async function loadStatistics(url, date) {

        showPanelMessage(
            elements.statisticsContent,
            "Loading daily statistics..."
        );


        try {

            const result = await API.getStatistics(
                url.id,
                date
            );


            // Ignore outdated responses

            if (
                String(state.selectedUrlId) !== String(url.id) ||
                dateInput.value !== date
            ) {
                return;
            }


            if (
                !result ||
                typeof result !== "object"
            ) {

                throw new Error(
                    "Invalid statistics response from server."
                );

            }


            renderStatistics(result, url, date);

        } catch (error) {

            if (
                String(state.selectedUrlId) === String(url.id) &&
                dateInput.value === date
            ) {

                showPanelMessage(
                    elements.statisticsContent,
                    `Unable to load statistics: ${error.message}`
                );

            }

            console.error("Statistics error:", error);

        }

    }


    // =====================================
    // 14. RENDER ALERTS
    // =====================================

    function renderAlerts(alerts, url) {

        if (alerts.length === 0) {

            showPanelMessage(
                elements.alertsContent,
                "No alerts have been recorded for this website."
            );

            return;

        }


        elements.alertsContent.className = "detail-content";

        elements.alertsContent.replaceChildren();


        const caption = createElement(
            "p",
            "detail-caption",
            `Alerts for ${url.url}`
        );

        elements.alertsContent.appendChild(caption);


        const list = createElement(
            "div",
            "alert-list"
        );


        alerts.forEach(alert => {

            const item = createElement(
                "article",
                "alert-item"
            );


            const title = createElement(
                "strong",
                "",
                `Alert #${alert.id}`
            );


            const description = createElement(
                "p",
                "",
                `${alert.failure_count} consecutive failures · Threshold: ${alert.failure_threshold}`
            );


            const time = createElement(
                "time",
                "",
                formatDateTime(alert.created_at)
            );


            item.append(
                title,
                description,
                time
            );

            list.appendChild(item);

        });


        elements.alertsContent.appendChild(list);

    }


    // =====================================
    // 15. LOAD ALERTS
    // =====================================

    async function loadAlerts(url) {

        showPanelMessage(
            elements.alertsContent,
            "Loading alerts..."
        );


        try {

            const result = await API.getAlerts(url.id);


            if (
                String(state.selectedUrlId) !== String(url.id)
            ) {
                return;
            }


            if (!Array.isArray(result)) {

                throw new Error(
                    "Invalid alerts response from server."
                );

            }


            renderAlerts(result, url);

        } catch (error) {

            if (
                String(state.selectedUrlId) === String(url.id)
            ) {

                showPanelMessage(
                    elements.alertsContent,
                    `Unable to load alerts: ${error.message}`
                );

            }

            console.error("Alerts error:", error);

        }

    }


    // =====================================
    // 16. SELECT WEBSITE
    // =====================================

    function selectUrl(id, scrollToDetails = false) {

        const url = state.urls.find(
            item => String(item.id) === String(id)
        );

        if (!url) {
            return;
        }


        state.selectedUrlId = url.id;

        renderUrls();


        // Use the last check's UTC date as the default date.

        dateInput.value = getDateFromLastCheck(url);


        // Load both resources independently.

        loadStatistics(
            url,
            dateInput.value
        );

        loadAlerts(url);


        if (scrollToDetails) {

            statisticsCard?.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

    }


    // =====================================
    // 17. CHANGE STATISTICS DATE
    // =====================================

    loadStatisticsButton.addEventListener(
        "click",
        function () {

            const url = state.urls.find(
                item =>
                    String(item.id) === String(state.selectedUrlId)
            );


            if (!url) {

                showToast(
                    "Select a website first.",
                    "error"
                );

                return;

            }


            if (!dateInput.value) {

                showToast(
                    "Please select a valid date.",
                    "error"
                );

                return;

            }


            loadStatistics(
                url,
                dateInput.value
            );

        }
    );


    // =====================================
    // 18. LOAD URL LIST
    // =====================================

    async function loadUrls(options = {}) {

        if (state.loading) {
            return;
        }


        state.loading = true;

        const originalButtonText =
            elements.refreshButton.textContent;


        elements.refreshButton.disabled = true;

        elements.refreshButton.textContent =
            "Loading...";


        try {

            const result = await API.getUrls();


            if (!Array.isArray(result)) {

                throw new Error(
                    "Invalid URL list response from server."
                );

            }


            // Use the real server response.

            const urls = [...result];


            // Include the latest create/update response.
            // This also supports non-persistent mock servers.

            if (options.serverItem) {

                const index = urls.findIndex(
                    item =>
                        String(item.id) ===
                        String(options.serverItem.id)
                );


                if (index >= 0) {

                    urls[index] = options.serverItem;

                } else {

                    urls.push(options.serverItem);

                }

            }


            urls.sort(
                (a, b) => Number(a.id) - Number(b.id)
            );


            state.urls = urls;


            updateSummary();


            // Keep selected URL or select the requested one.

            const preferredId =
                options.selectId ?? state.selectedUrlId;


            let selected = state.urls.find(
                item =>
                    String(item.id) === String(preferredId)
            );


            if (!selected && state.urls.length > 0) {

                selected = state.urls[0];

            }


            state.selectedUrlId = selected
                ? selected.id
                : null;


            renderUrls();


            if (selected) {

                dateInput.value =
                    getDateFromLastCheck(selected);

                await Promise.all([

                    loadStatistics(
                        selected,
                        dateInput.value
                    ),

                    loadAlerts(selected)

                ]);

            } else {

                showPanelMessage(
                    elements.statisticsContent,
                    "Add a website to view daily statistics."
                );

                showPanelMessage(
                    elements.alertsContent,
                    "Alerts will appear here when available."
                );

            }

        } catch (error) {

            console.error("URL loading error:", error);

            showTableMessage(
                `Unable to load websites: ${error.message}`
            );

            if (state.urls.length === 0) {
                updateSummary();
            }

            showToast(
                error.message || "Unable to load websites.",
                "error"
            );

        } finally {

            state.loading = false;

            elements.refreshButton.disabled = false;

            elements.refreshButton.textContent =
                originalButtonText;

        }

    }


    // =====================================
    // 19. URL EDITOR DIALOG
    // =====================================

    const editorDialog = document.createElement("dialog");

    editorDialog.className = "monitor-dialog";


    editorDialog.innerHTML = `

        <form id="url-editor-form">

            <div>

                <span class="eyebrow">
                    WEBSITE MONITORING
                </span>

                <h2 id="url-editor-title">
                    Add New URL
                </h2>

                <p class="dialog-description">
                    Configure the URL and its monitoring settings.
                </p>

            </div>


            <div class="dialog-field">

                <label for="editor-url">
                    Website URL
                </label>

                <input
                    type="url"
                    id="editor-url"
                    maxlength="2048"
                    placeholder="https://example.com"
                    required>

            </div>


            <div class="dialog-field">

                <label for="editor-interval">
                    Monitoring Interval (seconds)
                </label>

                <input
                    type="number"
                    id="editor-interval"
                    min="30"
                    max="300"
                    step="1"
                    value="30"
                    required>

                <span class="dialog-hint">
                    Allowed range: 30 to 300 seconds.
                </span>

            </div>


            <div class="dialog-field">

                <label for="editor-threshold">
                    Failure Threshold
                </label>

                <input
                    type="number"
                    id="editor-threshold"
                    min="0"
                    max="100"
                    step="1"
                    value="3"
                    required>

                <span class="dialog-hint">
                    Allowed range: 0 to 100 consecutive failures.
                </span>

            </div>


            <p
                id="url-editor-message"
                class="dialog-message"
                role="alert"
                hidden>
            </p>


            <div class="dialog-actions">

                <button
                    type="button"
                    id="editor-cancel"
                    class="dialog-cancel">
                    Cancel
                </button>

                <button
                    type="submit"
                    id="editor-save"
                    class="dialog-save">
                    Save URL
                </button>

            </div>

        </form>

    `;


    document.body.appendChild(editorDialog);


    const editorForm =
        document.getElementById("url-editor-form");

    const editorTitle =
        document.getElementById("url-editor-title");

    const editorUrl =
        document.getElementById("editor-url");

    const editorInterval =
        document.getElementById("editor-interval");

    const editorThreshold =
        document.getElementById("editor-threshold");

    const editorMessage =
        document.getElementById("url-editor-message");

    const editorCancel =
        document.getElementById("editor-cancel");

    const editorSave =
        document.getElementById("editor-save");


    function showEditorError(message) {

        editorMessage.textContent = message;

        editorMessage.hidden = false;

    }


    function openEditor(mode = "create", url = null) {

        state.editorMode = mode;

        state.editingUrl = url;


        editorForm.reset();

        editorMessage.hidden = true;

        editorMessage.textContent = "";


        if (mode === "edit" && url) {

            editorTitle.textContent = "Edit Monitoring Settings";

            editorUrl.value = url.url;

            editorUrl.disabled = true;

            editorInterval.value = url.interval_seconds;

            editorThreshold.value = url.failure_threshold;

            editorSave.textContent = "Save Changes";

        } else {

            editorTitle.textContent = "Add New URL";

            editorUrl.disabled = false;

            editorUrl.value = "";

            editorInterval.value = 30;

            editorThreshold.value = 3;

            editorSave.textContent = "Add URL";

        }


        if (!editorDialog.open) {

            editorDialog.showModal();

        }

        editorUrl.focus();

    }


    // =====================================
    // 20. SUBMIT URL EDITOR
    // =====================================

    editorForm.addEventListener(
        "submit",
        async function (event) {

            event.preventDefault();


            if (!editorForm.reportValidity()) {
                return;
            }


            const urlValue = editorUrl.value.trim();

            const interval = Number(
                editorInterval.value
            );

            const threshold = Number(
                editorThreshold.value
            );


            // URL validation

            let parsedUrl;

            try {

                parsedUrl = new URL(urlValue);

            } catch (error) {

                showEditorError(
                    "Please enter a valid website URL."
                );

                return;

            }


            if (
                parsedUrl.protocol !== "http:" &&
                parsedUrl.protocol !== "https:"
            ) {

                showEditorError(
                    "URL must start with http:// or https://."
                );

                return;

            }


            // Numeric validation

            if (
                !Number.isInteger(interval) ||
                interval < 30 ||
                interval > 300
            ) {

                showEditorError(
                    "Monitoring interval must be between 30 and 300 seconds."
                );

                return;

            }


            if (
                !Number.isInteger(threshold) ||
                threshold < 0 ||
                threshold > 100
            ) {

                showEditorError(
                    "Failure threshold must be between 0 and 100."
                );

                return;

            }


            // URL quota

            if (
                state.editorMode === "create" &&
                state.urls.length >= 20
            ) {

                showEditorError(
                    "You can register a maximum of 20 URLs."
                );

                return;

            }


            editorSave.disabled = true;

            editorSave.textContent = "Saving...";


            try {

                let result;


                if (state.editorMode === "create") {

                    // POST /urls

                    result = await API.createUrl(
                        parsedUrl.href,
                        interval,
                        threshold
                    );


                    if (
                        !result ||
                        !Number.isInteger(result.id) ||
                        result.id < 1 ||
                        typeof result.url !== "string" ||
                        !result.url
                    ) {

                        throw new Error(
                            "Invalid URL creation response."
                        );

                    }


                    showToast(
                        "Website registered successfully."
                    );

                } else {

                    // PATCH /urls/{id}

                    result = await API.updateUrl(
                        state.editingUrl.id,
                        {

                            interval_seconds: interval,

                            failure_threshold: threshold

                        }
                    );


                    if (
                        !result ||
                        !Number.isInteger(result.id) ||
                        result.id < 1 ||
                        String(result.id) !==
                        String(state.editingUrl.id)
                    ) {

                        throw new Error(
                            "Invalid URL update response."
                        );

                    }


                    showToast(
                        "Monitoring settings updated successfully."
                    );

                }


                editorDialog.close();


                // Refresh list and use the latest server response.

                await loadUrls({

                    selectId: result.id,

                    serverItem: result

                });


            } catch (error) {

                console.error("URL operation failed:", error);

                showEditorError(
                    error.message ||
                    "The operation could not be completed."
                );

            } finally {

                editorSave.disabled = false;

                editorSave.textContent =
                    state.editorMode === "create"
                        ? "Add URL"
                        : "Save Changes";

            }

        }
    );


    editorCancel.addEventListener("click", function () {

        editorDialog.close();

    });


    editorDialog.addEventListener("click", function (event) {

        if (event.target === editorDialog) {

            editorDialog.close();

        }

    });


    // =====================================
    // 21. ADD URL BUTTON
    // =====================================

    elements.addButton.addEventListener(
        "click",
        function () {

            if (state.urls.length >= 20) {

                showToast(
                    "You have reached the maximum limit of 20 URLs.",
                    "error"
                );

                return;

            }

            openEditor("create");

        }
    );


    // =====================================
    // 22. REFRESH BUTTON
    // =====================================

    elements.refreshButton.addEventListener(
        "click",
        function () {

            loadUrls();

        }
    );


    // =====================================
    // 23. DASHBOARD NAVIGATION
    // =====================================

    const navigationTargets = {

        overview: document.querySelector(".page-heading"),

        websites: document.querySelector(
            "#urls-table-body"
        )?.closest(".content-card"),

        statistics: statisticsCard,

        alerts: elements.alertsContent.closest(".content-card")

    };


    const navigationButtons = document.querySelectorAll(
        ".nav-item[data-page]"
    );


    navigationButtons.forEach(button => {

        button.addEventListener("click", function () {

            const page = button.dataset.page;

            const target = navigationTargets[page];


            navigationButtons.forEach(item => {

                item.classList.remove("active");

            });


            button.classList.add("active");


            if (target) {

                target.scrollIntoView({

                    behavior: "smooth",

                    block: "start"

                });

            }

        });

    });


    // =====================================
    // 24. AUTHENTICATION EVENTS
    // =====================================

    function handleAuthenticated() {

        const token = API.getToken();

        if (!token) {
            return;
        }


        // Avoid duplicate initialization.

        if (
            state.activeToken === token &&
            state.initialized
        ) {

            return;

        }


        state.activeToken = token;

        state.initialized = true;


        loadUrls();

    }


    function resetDashboard() {

        state.activeToken = null;

        state.initialized = false;

        state.urls = [];

        state.selectedUrlId = null;


        updateSummary();

        renderUrls();

        showPanelMessage(
            elements.statisticsContent,
            "Sign in to view statistics."
        );

        showPanelMessage(
            elements.alertsContent,
            "Sign in to view alerts."
        );

    }


    window.addEventListener(
        "auth:authenticated",
        handleAuthenticated
    );


    window.addEventListener(
        "auth:unauthorized",
        resetDashboard
    );


    elements.logoutButton.addEventListener(
        "click",
        resetDashboard
    );


    // =====================================
    // 25. INITIALIZE DASHBOARD
    // =====================================

    function initializeDashboard() {

        injectDashboardStyles();

        prepareTable();

        updateSummary();

        renderUrls();


        showPanelMessage(
            elements.statisticsContent,
            "Select a website to view daily statistics."
        );

        showPanelMessage(
            elements.alertsContent,
            "Select a website to view alerts."
        );


        console.log(
            "Monitorly Dashboard module initialized successfully."
        );

    }


    initializeDashboard();
    
    // Restore dashboard data when the page is refreshed
    handleAuthenticated();


})();
