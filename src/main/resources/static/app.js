const TOKEN_KEY = "expense_tracker_jwt";
const USERNAME_KEY = "expense_tracker_username";

const authSection = document.getElementById("auth-section");
const appSection = document.getElementById("app-section");
const currentUserSpan = document.getElementById("current-user");
const authMessageBox = document.getElementById("auth-message-box");
const loadingBanner = document.getElementById("loading-banner");
const toastContainer = document.getElementById("toast-container");

const tabLogin = document.getElementById("tab-login");
const tabRegister = document.getElementById("tab-register");
const loginForm = document.getElementById("login-form");
const registerForm = document.getElementById("register-form");

const navDashboard = document.getElementById("nav-dashboard");
const navTransactions = document.getElementById("nav-transactions");
const summarySection = document.getElementById("summary-section");
const chartsSection = document.getElementById("charts-section");
const recentTransactionsSection = document.getElementById("recent-transactions-section");
const recentTransactionsList = document.getElementById("recent-transactions-list");
const transactionsTableSection = document.getElementById("transactions-table-section");
const viewAllBtn = document.getElementById("view-all-btn");
const pageTitle = document.getElementById("page-title");

const txSearchInput = document.getElementById("tx-search");
const txFilterType = document.getElementById("tx-filter-type");
const openAddModalBtn = document.getElementById("open-add-modal-btn");
const topbarAddBtn = document.getElementById("topbar-add-btn");

const txModal = document.getElementById("tx-modal");
const txModalTitle = document.getElementById("tx-modal-title");
const closeModalBtn = document.getElementById("close-modal-btn");
const cancelModalBtn = document.getElementById("cancel-modal-btn");
const txSubmitBtn = document.getElementById("tx-submit-btn");

const transactionForm = document.getElementById("transaction-form");
const logoutBtn = document.getElementById("logout-btn");
const transactionsBody = document.getElementById("transactions-body");

const totalIncomeEl = document.getElementById("total-income");
const totalExpenseEl = document.getElementById("total-expense");
const netTotalEl = document.getElementById("net-total");
const transactionCountEl = document.getElementById("transaction-count");

const expenseChartCanvas = document.getElementById("expense-category-chart");
const expenseChartEmpty = document.getElementById("expense-chart-empty");
const categoryChartPeriod = document.getElementById("category-chart-period");

const barChartCanvas = document.getElementById("income-expense-chart");
const barChartEmpty = document.getElementById("bar-chart-empty");
const barChartPeriod = document.getElementById("bar-chart-period");

let expenseCategoryChart = null;
let incomeExpenseChart = null;
let allTransactions = [];
let editingTransactionId = null;

document.getElementById("tx-date").value = new Date().toISOString().split("T")[0];

function refreshIcons() {
    if (window.lucide) {
        window.lucide.createIcons();
    }
}

function showToast(text, type = "success") {
    const toast = document.createElement("div");
    toast.className = `toast toast-${type}`;

    const icon = document.createElement("i");
    icon.setAttribute("data-lucide", type === "success" ? "check-circle-2" : "alert-circle");

    const textEl = document.createElement("span");
    textEl.className = "toast-text";
    textEl.textContent = text;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "toast-close";
    closeBtn.setAttribute("aria-label", "Dismiss notification");
    closeBtn.innerHTML = '<i data-lucide="x"></i>';
    closeBtn.addEventListener("click", () => toast.remove());

    toast.append(icon, textEl, closeBtn);
    toastContainer.appendChild(toast);
    refreshIcons();

    setTimeout(() => {
        if (toast.isConnected) {
            toast.remove();
        }
    }, 3500);
}

function showMessage(text, type = "error") {
    if (getToken()) {
        showToast(text, type);
        return;
    }
    authMessageBox.textContent = text;
    authMessageBox.className = `message ${type}`;
}

function clearMessages() {
    authMessageBox.textContent = "";
    authMessageBox.className = "message hidden";
}

function setButtonLoading(button, isLoading, loadingText, defaultHtml) {
    if (!button) return;
    button.disabled = isLoading;
    if (isLoading) {
        button.textContent = loadingText;
    } else {
        button.innerHTML = defaultHtml;
        refreshIcons();
    }
}

function openTransactionModal(tx = null) {
    editingTransactionId = tx ? tx.id : null;
    txModalTitle.textContent = tx ? "Edit Transaction" : "Add Transaction";
    document.getElementById("tx-amount").value = tx ? tx.amount : "";
    document.getElementById("tx-type").value = tx ? tx.type : "EXPENSE";
    document.getElementById("tx-category").value = tx ? tx.category : "";
    document.getElementById("tx-date").value = tx ? tx.date : new Date().toISOString().split("T")[0];
    document.getElementById("tx-note").value = tx && tx.note ? tx.note : "";
    txModal.classList.remove("hidden");
    refreshIcons();
}

function closeTransactionModal() {
    editingTransactionId = null;
    transactionForm.reset();
    document.getElementById("tx-date").value = new Date().toISOString().split("T")[0];
    txModal.classList.add("hidden");
}

function setAuthTab(mode) {
    clearMessages();
    const isLogin = mode === "login";
    tabLogin.classList.toggle("active", isLogin);
    tabRegister.classList.toggle("active", !isLogin);
    tabLogin.setAttribute("aria-selected", String(isLogin));
    tabRegister.setAttribute("aria-selected", String(!isLogin));
    loginForm.classList.toggle("hidden", !isLogin);
    registerForm.classList.toggle("hidden", isLogin);
}

function setActivePage(page) {
    const isDashboard = page === "dashboard";
    navDashboard.classList.toggle("active", isDashboard);
    navTransactions.classList.toggle("active", !isDashboard);
    summarySection.classList.toggle("hidden", !isDashboard);
    chartsSection.classList.toggle("hidden", !isDashboard);
    recentTransactionsSection.classList.toggle("hidden", !isDashboard);
    transactionsTableSection.classList.toggle("hidden", isDashboard);
    pageTitle.textContent = isDashboard ? "Dashboard" : "Transactions";
}

function getToken() {
    return localStorage.getItem(TOKEN_KEY);
}

function saveAuth(authData) {
    localStorage.setItem(TOKEN_KEY, authData.token);
    localStorage.setItem(USERNAME_KEY, authData.username);
}

function clearAuth() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USERNAME_KEY);
}

function updateView() {
    const token = getToken();
    const username = localStorage.getItem(USERNAME_KEY);
    if (token) {
        authSection.classList.add("hidden");
        appSection.classList.remove("hidden");
        currentUserSpan.textContent = username || "User";
        setActivePage("dashboard");
        loadDashboard();
    } else {
        authSection.classList.remove("hidden");
        appSection.classList.add("hidden");
        currentUserSpan.textContent = "";
    }
    refreshIcons();
}

async function apiFetch(url, options = {}) {
    const headers = { ...(options.headers || {}) };
    if (options.body && !headers["Content-Type"]) {
        headers["Content-Type"] = "application/json";
    }
    const token = getToken();
    if (token) {
        headers["Authorization"] = `Bearer ${token}`;
    }

    const response = await fetch(url, { ...options, headers });

    if (response.status === 401 && token) {
        clearAuth();
        updateView();
        throw new Error("Session expired. Please login again.");
    }

    if (response.status === 204) {
        return null;
    }

    const data = await response.json().catch(() => null);
    if (!response.ok) {
        let errorMsg = (data && data.message) || `Request failed (${response.status})`;
        if (data && data.errors) {
            const details = Object.values(data.errors).join("; ");
            if (details) {
                errorMsg = `${errorMsg}: ${details}`;
            }
        }
        throw new Error(errorMsg);
    }

    return data;
}

tabLogin.addEventListener("click", () => setAuthTab("login"));
tabRegister.addEventListener("click", () => setAuthTab("register"));
navDashboard.addEventListener("click", () => setActivePage("dashboard"));
navTransactions.addEventListener("click", () => setActivePage("transactions"));
viewAllBtn.addEventListener("click", () => setActivePage("transactions"));
openAddModalBtn.addEventListener("click", () => openTransactionModal());
topbarAddBtn.addEventListener("click", () => openTransactionModal());
closeModalBtn.addEventListener("click", closeTransactionModal);
cancelModalBtn.addEventListener("click", closeTransactionModal);
txModal.addEventListener("click", (event) => {
    if (event.target === txModal) {
        closeTransactionModal();
    }
});
txSearchInput.addEventListener("input", applyTransactionFilters);
txFilterType.addEventListener("change", applyTransactionFilters);

loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessages();
    const submitBtn = loginForm.querySelector('button[type="submit"]');
    const defaultHtml = submitBtn.innerHTML;
    setButtonLoading(submitBtn, true, "Signing in...", defaultHtml);
    try {
        const data = await apiFetch("/api/auth/login", {
            method: "POST",
            body: JSON.stringify({
                usernameOrEmail: document.getElementById("login-identifier").value.trim(),
                password: document.getElementById("login-password").value
            })
        });
        saveAuth(data);
        loginForm.reset();
        updateView();
        showToast("Logged in successfully.", "success");
    } catch (err) {
        showMessage(err.message, "error");
    } finally {
        setButtonLoading(submitBtn, false, "", defaultHtml);
    }
});

registerForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    clearMessages();
    const submitBtn = registerForm.querySelector('button[type="submit"]');
    const defaultHtml = submitBtn.innerHTML;
    setButtonLoading(submitBtn, true, "Creating account...", defaultHtml);
    try {
        const data = await apiFetch("/api/auth/register", {
            method: "POST",
            body: JSON.stringify({
                username: document.getElementById("reg-username").value.trim(),
                email: document.getElementById("reg-email").value.trim(),
                password: document.getElementById("reg-password").value
            })
        });
        saveAuth(data);
        registerForm.reset();
        updateView();
        showToast("Registered and signed in.", "success");
    } catch (err) {
        showMessage(err.message, "error");
    } finally {
        setButtonLoading(submitBtn, false, "", defaultHtml);
    }
});

logoutBtn.addEventListener("click", () => {
    clearAuth();
    clearMessages();
    closeTransactionModal();
    updateView();
});

transactionForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const noteValue = document.getElementById("tx-note").value.trim();
    const payload = {
        amount: Number(document.getElementById("tx-amount").value),
        type: document.getElementById("tx-type").value,
        category: document.getElementById("tx-category").value.trim(),
        date: document.getElementById("tx-date").value,
        note: noteValue || null
    };

    const isEdit = editingTransactionId !== null;
    const url = isEdit ? `/api/transactions/${editingTransactionId}` : "/api/transactions";
    const method = isEdit ? "PUT" : "POST";
    const defaultHtml = txSubmitBtn.innerHTML;
    setButtonLoading(txSubmitBtn, true, "Saving...", defaultHtml);

    try {
        await apiFetch(url, {
            method,
            body: JSON.stringify(payload)
        });
        closeTransactionModal();
        showToast(isEdit ? "Transaction updated." : "Transaction added.", "success");
        await loadDashboard();
    } catch (err) {
        showToast(err.message, "error");
    } finally {
        setButtonLoading(txSubmitBtn, false, "", defaultHtml);
    }
});

async function deleteTransaction(id) {
    try {
        await apiFetch(`/api/transactions/${id}`, { method: "DELETE" });
        showToast("Transaction deleted.", "success");
        await loadDashboard();
    } catch (err) {
        showToast(err.message, "error");
    }
}

const CATEGORY_COLORS = [
    "cat-blue",
    "cat-purple",
    "cat-amber",
    "cat-teal",
    "cat-pink",
    "cat-indigo"
];

function getCategoryClass(categoryName) {
    let hash = 0;
    const text = String(categoryName || "");
    for (let i = 0; i < text.length; i++) {
        hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
    }
    return CATEGORY_COLORS[hash % CATEGORY_COLORS.length];
}

function formatAmount(value) {
    return `$${Number(value || 0).toFixed(2)}`;
}

function formatSignedAmount(value, type) {
    const sign = type === "INCOME" ? "+" : "-";
    return `${sign}${formatAmount(value)}`;
}

function createEmptyState(title, subtitle) {
    const wrapper = document.createElement("div");
    wrapper.className = "empty-state";

    const iconWrap = document.createElement("span");
    iconWrap.className = "empty-state-icon";
    iconWrap.innerHTML = '<i data-lucide="inbox"></i>';

    const strong = document.createElement("strong");
    strong.textContent = title;

    const span = document.createElement("span");
    span.textContent = subtitle;

    wrapper.append(iconWrap, strong, span);
    return wrapper;
}

function renderSummary(summary, txCount) {
    totalIncomeEl.textContent = formatAmount(summary.totalIncome);
    totalExpenseEl.textContent = formatAmount(summary.totalExpense);
    netTotalEl.textContent = formatAmount(summary.netTotal);
    transactionCountEl.textContent = String(txCount);
}

function renderRecentTransactions(transactions) {
    recentTransactionsList.innerHTML = "";
    if (!transactions || transactions.length === 0) {
        recentTransactionsList.appendChild(
            createEmptyState(
                "No transactions yet",
                "Add your first income or expense below to see your recent activity and monthly totals."
            )
        );
        refreshIcons();
        return;
    }

    const recent = transactions.slice(0, 5);
    for (const tx of recent) {
        const item = document.createElement("div");
        item.className = "recent-item";

        const left = document.createElement("div");
        left.className = "recent-left";

        const badge = document.createElement("span");
        badge.className = `cat-badge ${getCategoryClass(tx.category)}`;
        badge.textContent = tx.category;

        const meta = document.createElement("div");
        meta.className = "recent-meta";

        const noteEl = document.createElement("span");
        noteEl.className = "recent-note";
        noteEl.textContent = tx.note || tx.type;

        const dateEl = document.createElement("span");
        dateEl.className = "recent-date";
        dateEl.textContent = tx.date;

        meta.append(noteEl, dateEl);
        left.append(badge, meta);

        const amountEl = document.createElement("span");
        amountEl.className = `recent-amount ${tx.type === "INCOME" ? "amount-income" : "amount-expense"}`;
        amountEl.textContent = formatSignedAmount(tx.amount, tx.type);

        item.append(left, amountEl);
        recentTransactionsList.appendChild(item);
    }
}

function renderTransactions(transactions) {
    transactionsBody.innerHTML = "";
    if (!transactions || transactions.length === 0) {
        const row = document.createElement("tr");
        const cell = document.createElement("td");
        cell.colSpan = 6;
        cell.appendChild(
            createEmptyState(
                "No transactions found",
                "Your recorded income and expense entries will appear here."
            )
        );
        row.appendChild(cell);
        transactionsBody.appendChild(row);
        refreshIcons();
        return;
    }

    for (const tx of transactions) {
        const row = document.createElement("tr");

        const dateCell = document.createElement("td");
        dateCell.textContent = tx.date;

        const typeCell = document.createElement("td");
        const badge = document.createElement("span");
        badge.textContent = tx.type;
        badge.className = tx.type === "INCOME" ? "badge badge-income" : "badge badge-expense";
        typeCell.appendChild(badge);

        const categoryCell = document.createElement("td");
        const catBadge = document.createElement("span");
        catBadge.className = `cat-badge ${getCategoryClass(tx.category)}`;
        catBadge.textContent = tx.category;
        categoryCell.appendChild(catBadge);

        const amountCell = document.createElement("td");
        amountCell.className = tx.type === "INCOME" ? "amount-income" : "amount-expense";
        amountCell.textContent = formatSignedAmount(tx.amount, tx.type);

        const noteCell = document.createElement("td");
        noteCell.textContent = tx.note || "";

        const actionCell = document.createElement("td");
        actionCell.className = "col-action";
        const actionGroup = document.createElement("div");
        actionGroup.className = "action-group";

        const editBtn = document.createElement("button");
        editBtn.type = "button";
        editBtn.className = "icon-btn icon-btn-edit";
        editBtn.setAttribute("aria-label", "Edit transaction");
        editBtn.innerHTML = '<i data-lucide="pencil"></i>';
        editBtn.addEventListener("click", () => openTransactionModal(tx));

        const deleteBtn = document.createElement("button");
        deleteBtn.type = "button";
        deleteBtn.className = "icon-btn icon-btn-delete";
        deleteBtn.setAttribute("aria-label", "Delete transaction");
        deleteBtn.innerHTML = '<i data-lucide="trash-2"></i>';
        deleteBtn.addEventListener("click", () => deleteTransaction(tx.id));

        actionGroup.append(editBtn, deleteBtn);
        actionCell.appendChild(actionGroup);

        row.append(dateCell, typeCell, categoryCell, amountCell, noteCell, actionCell);
        transactionsBody.appendChild(row);
    }

    refreshIcons();
}

function applyTransactionFilters() {
    const query = txSearchInput.value.trim().toLowerCase();
    const typeFilter = txFilterType.value;

    const filtered = allTransactions.filter((tx) => {
        const matchesType = typeFilter === "ALL" || tx.type === typeFilter;
        const matchesQuery =
            !query ||
            String(tx.category || "").toLowerCase().includes(query) ||
            String(tx.note || "").toLowerCase().includes(query) ||
            String(tx.date || "").toLowerCase().includes(query);
        return matchesType && matchesQuery;
    });

    renderTransactions(filtered);
}

const CHART_PALETTE = [
    "#2563eb",
    "#0ea5e9",
    "#7c3aed",
    "#14b8a6",
    "#f59e0b",
    "#ec4899",
    "#6366f1",
    "#dc2626"
];

function formatPeriodLabel(summary) {
    if (!summary || !summary.year || !summary.month) {
        return "";
    }
    const date = new Date(summary.year, summary.month - 1, 1);
    return date.toLocaleString("en-US", { month: "short", year: "numeric" });
}

function renderCharts(summary, transactions) {
    const periodLabel = formatPeriodLabel(summary);
    categoryChartPeriod.textContent = periodLabel;
    barChartPeriod.textContent = periodLabel;

    if (!window.Chart) {
        return;
    }

    const expenseCategories = (summary.categoryTotals || []).filter(
        (item) => item.type === "EXPENSE" && Number(item.total) > 0
    );

    if (expenseCategoryChart) {
        expenseCategoryChart.destroy();
        expenseCategoryChart = null;
    }

    if (expenseCategories.length === 0) {
        expenseChartCanvas.classList.add("hidden");
        expenseChartEmpty.innerHTML = "";
        expenseChartEmpty.appendChild(
            createEmptyState("No expenses yet", "Add an expense to see category breakdown.")
        );
        expenseChartEmpty.classList.remove("hidden");
    } else {
        expenseChartEmpty.classList.add("hidden");
        expenseChartCanvas.classList.remove("hidden");
        expenseCategoryChart = new window.Chart(expenseChartCanvas, {
            type: "doughnut",
            data: {
                labels: expenseCategories.map((c) => c.category),
                datasets: [{
                    data: expenseCategories.map((c) => Number(c.total)),
                    backgroundColor: expenseCategories.map((_, idx) => CHART_PALETTE[idx % CHART_PALETTE.length]),
                    borderColor: "#ffffff",
                    borderWidth: 2
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: "62%",
                plugins: {
                    legend: {
                        position: "bottom",
                        labels: {
                            color: "#334155",
                            usePointStyle: true,
                            padding: 14,
                            font: { family: "Inter, sans-serif", size: 12 }
                        }
                    }
                }
            }
        });
    }

    const incomeTotal = Number(summary.totalIncome || 0);
    const expenseTotal = Number(summary.totalExpense || 0);
    const hasActivity = incomeTotal > 0 || expenseTotal > 0 || (transactions && transactions.length > 0);

    if (incomeExpenseChart) {
        incomeExpenseChart.destroy();
        incomeExpenseChart = null;
    }

    if (!hasActivity) {
        barChartCanvas.classList.add("hidden");
        barChartEmpty.innerHTML = "";
        barChartEmpty.appendChild(
            createEmptyState("No monthly totals", "Record income or expenses to compare totals.")
        );
        barChartEmpty.classList.remove("hidden");
    } else {
        barChartEmpty.classList.add("hidden");
        barChartCanvas.classList.remove("hidden");
        incomeExpenseChart = new window.Chart(barChartCanvas, {
            type: "bar",
            data: {
                labels: ["Income", "Expense"],
                datasets: [{
                    label: "Amount ($)",
                    data: [incomeTotal, expenseTotal],
                    backgroundColor: ["#16a34a", "#dc2626"],
                    borderRadius: 8,
                    barThickness: 48
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { color: "#475569", font: { family: "Inter, sans-serif", size: 12 } }
                    },
                    y: {
                        beginAtZero: true,
                        grid: { color: "#f1f5f9" },
                        ticks: {
                            color: "#64748b",
                            font: { family: "Inter, sans-serif", size: 12 },
                            callback: (val) => `$${val}`
                        }
                    }
                }
            }
        });
    }

    refreshIcons();
}

async function loadDashboard() {
    loadingBanner.classList.remove("hidden");
    try {
        const [transactions, summary] = await Promise.all([
            apiFetch("/api/transactions"),
            apiFetch("/api/summary")
        ]);
        allTransactions = transactions || [];
        renderSummary(summary, allTransactions.length);
        renderCharts(summary, allTransactions);
        renderRecentTransactions(allTransactions);
        applyTransactionFilters();
    } catch (err) {
        showToast(err.message, "error");
    } finally {
        loadingBanner.classList.add("hidden");
    }
}

updateView();
