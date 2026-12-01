// ========================================
// STEP Store - Admin System
// admin.js
// ========================================

// ========================================
// 1. SUPABASE
// ========================================

function getSupabaseClient() {
    if (window.supabaseClient) return window.supabaseClient;
    console.error("Supabase Client غير موجود");
    return null;
}

// ========================================
// 2. PAGE DETECTION
// ========================================

function isLoginPage() {
    return Boolean(document.getElementById("loginForm"));
}

function isAdminDashboard() {
    return Boolean(document.getElementById("adminDashboard"));
}

function shouldInitAdminApp() {
    return isLoginPage() || isAdminDashboard();
}

// ========================================
// 3. LOGIN ELEMENTS
// ========================================

const loginForm = document.getElementById("loginForm");
const emailInput = document.getElementById("email");
const passwordInput = document.getElementById("password");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");
const passwordToggle = document.getElementById("passwordToggle");
const loginCard = document.getElementById("loginCard");
const pageTransition = document.getElementById("pageTransition");

// ========================================
// 4. ADMIN ELEMENTS
// ========================================
const logoutButton = document.getElementById("logoutButton");
const adminUsername = document.getElementById("adminUsername");
const adminRole = document.getElementById("adminRole");
const menuUsername = document.getElementById("menuUsername");
const menuEmail = document.getElementById("menuEmail");
const adminProductsList = document.getElementById("adminProductsList");
const adminOrdersList = document.getElementById("adminOrdersList");
const approvalRequests = document.getElementById("approvalRequests");
const statTotal = document.getElementById("statTotal");
const dashStatRevenue = document.getElementById("dashStatRevenue");
const dashStatNewOrders = document.getElementById("dashStatNewOrders");
const dashStatPending = document.getElementById("dashStatPending");
const dashStatProducts = document.getElementById("dashStatProducts");
const dashStatTodaySales = document.getElementById("dashStatTodaySales");
const dashStatCustomers = document.getElementById("dashStatCustomers");
const dashStatLowStock = document.getElementById("dashStatLowStock");
const dashPendingCard = document.getElementById("dashPendingCard");
const dashStatMonthSales = document.getElementById("dashStatMonthSales");
const dashStatAOV = document.getElementById("dashStatAOV");
const dashStatFollowUp = document.getElementById("dashStatFollowUp");
const sidebarNewOrdersBadge = document.getElementById("sidebarNewOrdersBadge");
const sidebarPendingBadge = document.getElementById("sidebarPendingBadge");
const sidebarLowStockBadge = document.getElementById("sidebarLowStockBadge");
const dashRecentOrdersList = document.getElementById("dashRecentOrdersList");
const dashTopSellingList = document.getElementById("dashTopSellingList");

// ========================================
// 5. ADD PRODUCT ELEMENTS
// ========================================

const addProductForm = document.getElementById("addProductForm");
const addProductModal = document.getElementById("addProductModal");
const openAddProductBtn = document.getElementById("openAddProductBtn");
const closeAddProductModal = document.getElementById("closeAddProductModal");
const cancelAddBtn = document.getElementById("cancelAddBtn");
const addName = document.getElementById("name");
const addPrice = document.getElementById("price");
const addOldPrice = document.getElementById("oldPrice");
const addBadge = document.getElementById("badge");
const addDescription = document.getElementById("description");
const addImageUrl = document.getElementById("imageUrl");
const addSubmitButton = document.getElementById("submitBtn");

// ========================================
// 6. EDIT PRODUCT ELEMENTS
// ========================================

const editModal = document.getElementById("editModal");
const closeEditModal = document.getElementById("closeEditModal");
const editProductForm = document.getElementById("editProductForm");
const editProductId = document.getElementById("editProductId");
const editName = document.getElementById("editName");
const editPrice = document.getElementById("editPrice");
const editOldPrice = document.getElementById("editOldPrice");
const editBadge = document.getElementById("editBadge");
const editDescription = document.getElementById("editDescription");
const editImageUrl = document.getElementById("editImageUrl");
const saveEditButton = document.getElementById("saveEditButton");
const cancelEditButton = document.getElementById("cancelEditButton");

// ========================================
// 7. ORDER MODAL ELEMENTS
// ========================================

const orderModal = document.getElementById("orderModal");
const closeOrderModalBtn = document.getElementById("closeOrderModal");
const orderModalDetails = document.getElementById("orderModalDetails");

// ========================================
// 8. APPROVAL MODAL ELEMENTS
// ========================================

const approvalModal = document.getElementById("approvalModal");
const closeApprovalModal = document.getElementById("closeApprovalModal");
const approvalModalBody = document.getElementById("approvalModalBody");
const approvalModalActions = document.getElementById("approvalModalActions");

// ========================================
// 9. ADJUST STOCK MODAL ELEMENTS
// ========================================

const adjustStockModal = document.getElementById("adjustStockModal");
const closeAdjustStockModal = document.getElementById("closeAdjustStockModal");
const adjustStockForm = document.getElementById("adjustStockForm");
const adjustProductId = document.getElementById("adjustProductId");
const adjustMovementType = document.getElementById("adjustMovementType");
const adjustQuantity = document.getElementById("adjustQuantity");
const adjustReason = document.getElementById("adjustReason");
const adjustNotes = document.getElementById("adjustNotes");
const cancelAdjustBtn = document.getElementById("cancelAdjustBtn");

// ========================================
// 10. GLOBAL VARIABLES
// ========================================
let postLoadCallback = null;
let currentAdmin = null;
let adminProducts = [];
let currentSessionToken = null;
let heartbeatInterval = null;
let adminProductSizes = {};
let adminOrders = [];
let adminApprovalRequests = [];

let currentApprovalFilter = "pending";
let currentInventoryFilter = "all";
let inventorySearchTerm = "";
let inventoryMovements = [];

let productsSearchFilters = { id: "", sku: "", name: "", price: "" };
let ordersSearchFilters = { id: "", name: "", phone: "", amount: "" };
let inventoryColumnFilters = { sku: "", name: "", available: "", reserved: "" };

let customOrderStatuses = null;
let currentExchangeOrder = null;
let currentExchangeReceivedOrder = null;
let currentAdjustProduct = null;
let currentAdjustType = "purchase";
let currentInvoiceOrder = null;

// ✅ الحالات اللي بتُحسب كمبيعات
const SOLD_STATUSES = [
    "delivered",
    "return_requested",
    "exchange_requested",
    "exchange_received",
    "exchange_shipped",
    "exchanged"
];

// ✅ مرتجع مستلم: بيتخصم من المبيعات (مش "قيد التنفيذ") ويظهر في سطر منفصل في التقارير
const RETURN_DEDUCTED_STATUSES = ["return_received"];

// ✅ قيمة البضاعة بدون الشحن (الشحن بيظهر في سطر منفصل)
function orderGoodsAmount(o) {
    return Math.max(0, Number(o.total_amount || 0) - Number(o.shipping_cost || 0));
}

// ✅ سطر صغير "الشحن (منفصل)" تحت الرقم
function _setShipNote(el, shipping) {
    if (!el) return;
    let n = el.parentElement && el.parentElement.querySelector(".ship-note");
    if (!n) {
        n = document.createElement("small");
        n.className = "ship-note";
        n.style.cssText = "display:block;font-size:11px;color:#64748b;font-weight:700;margin-top:2px;";
        el.insertAdjacentElement("afterend", n);
    }
    n.textContent = `+ شحن منفصل: ${Math.round(shipping).toLocaleString("en-US")} ج`;
}

// ========================================
// 11. HELPERS
// ========================================

function showLoginMessage(message, type = "error") {
    if (!loginMessage) return;
    if (!message) {
        loginMessage.textContent = "";
        loginMessage.className = "message";
        return;
    }
    loginMessage.textContent = message;
    loginMessage.className = "message show";
    loginMessage.classList.add(type === "success" ? "success" : "error");
}

function showPageTransition() {
    if (loginCard) loginCard.classList.add("login-success");
    if (pageTransition) pageTransition.classList.add("show");
}

function formatDate(dateValue) {
    if (!dateValue) return "-";
    const date = new Date(dateValue);
    if (isNaN(date.getTime())) return "-";
    return date.toLocaleString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
    });
}

function formatRelative(dateValue) {
    if (!dateValue) return "-";
    const date = new Date(dateValue);
    const now = new Date();
    const diffMs = now - date;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHr = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return "الآن";
    if (diffMin < 60) return `منذ ${diffMin} د`;
    if (diffHr < 24) return `منذ ${diffHr} س`;
    if (diffDay < 7) return `منذ ${diffDay} يوم`;
    return formatDate(dateValue);
}

function escapeAdminHTML(value) {
    return String(value ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#039;");
}

function parseSizes(value) {
    if (Array.isArray(value)) return value;
    if (!value) return [];
    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return parsed;
        } catch (error) {}
        return value.split(",").map(s => s.trim()).filter(Boolean);
    }
    return [];
}

function formatPrice(value) {
    return Number(value || 0).toLocaleString("en-US");
}

function normalizeBadge(value) {
    if (!value) return "";
    const text = String(value).trim();
    if (text === "new" || text === "New" || text === "جديد") return "جديد";
    if (text === "sale" || text === "Sale" || text === "خصم") return "خصم";
    return text;
}

// ✅ رابط الموقع اللايف (Vercel)
// لو هتغيّر الدومين بعدين، عدّل السطر ده بس
const SITE_BASE_URL = 'https://shoes-store-egypt.vercel.app';

function getTrackingUrl(orderId, customerPhone) {
    if (!SITE_BASE_URL) return null;
    return `${SITE_BASE_URL}/track.html?id=${orderId}&phone=${encodeURIComponent(customerPhone)}`;
}

function getProductById(id) {
    return adminProducts.find(p => Number(p.id) === Number(id));
}

function parseImagesArray(value) {
    if (Array.isArray(value)) return value;
    if (!value) return [];
    if (typeof value === "string") {
        try {
            const parsed = JSON.parse(value);
            if (Array.isArray(parsed)) return parsed;
        } catch (e) {}
    }
    return [];
}

function showToast(message, isError) {
    document.querySelector('.toast-notification')?.remove();
    const toast = document.createElement('div');
    toast.className = 'toast-notification';
    if (isError) toast.style.background = '#B4443C';
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => toast.classList.add('show'), 30);
    setTimeout(() => {
        toast.classList.remove('show');
        setTimeout(() => toast.remove(), 300);
    }, 2500);
}

// ========================================
// 12. SIZE-BASED STOCK HELPERS
// ========================================

function getProductSizes(productId) {
    return adminProductSizes[Number(productId)] || [];
}

function getSizeData(productId, size) {
    const sizes = getProductSizes(productId);
    return sizes.find(s => String(s.size) === String(size)) || null;
}

function getAvailableStock(product) {
    const sizes = getProductSizes(product.id);
    return sizes.reduce((sum, s) => {
        return sum + Math.max(0, Number(s.stock || 0) - Number(s.reserved || 0));
    }, 0);
}

function getProductReservedTotal(product) {
    const sizes = getProductSizes(product.id);
    return sizes.reduce((sum, s) => sum + Number(s.reserved || 0), 0);
}

function getProductTotalStock(product) {
    const sizes = getProductSizes(product.id);
    return sizes.reduce((sum, s) => sum + Number(s.stock || 0), 0);
}

function getStockStatus(product) {
    const sizes = getProductSizes(product.id);

    if (sizes.length) {
        const totalAvailable = sizes.reduce((sum, s) => {
            return sum + Math.max(0, Number(s.stock || 0) - Number(s.reserved || 0));
        }, 0);

        if (totalAvailable === 0) return "out";

        const hasOutSize = sizes.some(s => {
            const avail = Math.max(0, Number(s.stock) - Number(s.reserved));
            return avail === 0;
        });

        const hasLowSize = sizes.some(s => {
            const avail = Math.max(0, Number(s.stock) - Number(s.reserved));
            return avail > 0 && avail <= 5;
        });

        if (hasOutSize || hasLowSize) return "low";
        return "good";
    }

    const available = getAvailableStock(product);
    const threshold = Number(product.low_stock_threshold || 5);
    if (available === 0) return "out";
    if (available <= threshold) return "low";
    return "good";
}

// ========================================
// 13. SIZE TOGGLES HELPERS
// ========================================

function getSelectedSizes(gridId) {
    const grid = document.getElementById(gridId);
    if (!grid) return [];
    const checked = grid.querySelectorAll('input[type="checkbox"]:checked');
    return Array.from(checked)
        .map(input => input.value)
        .sort((a, b) => Number(a) - Number(b));
}

function getSizesWithQuantities(gridId) {
    const grid = document.getElementById(gridId);
    if (!grid) return [];
    const result = [];
    grid.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
        const row = cb.closest(".size-qty-row");
        if (!row) return;
        const qtyInput = row.querySelector(".size-qty-input");
        const qty = parseInt(qtyInput?.value || "0", 10) || 0;
        result.push({ size: cb.value, quantity: qty });
    });
    return result.sort((a, b) => Number(a.size) - Number(b.size));
}

function setSizeQuantities(gridId, sizesData) {
    const grid = document.getElementById(gridId);
    if (!grid) return;

    grid.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
        const row = cb.closest(".size-qty-row");
        const qtyInput = row?.querySelector(".size-qty-input");
        if (qtyInput) {
            qtyInput.value = "0";
            qtyInput.disabled = true;
        }
    });

    (sizesData || []).forEach(item => {
        const cb = grid.querySelector(`input[type="checkbox"][value="${item.size}"]`);
        if (!cb) return;
        cb.checked = true;
        const row = cb.closest(".size-qty-row");
        const qtyInput = row?.querySelector(".size-qty-input");
        if (qtyInput) {
            qtyInput.disabled = false;
            qtyInput.value = item.stock ?? item.quantity ?? 0;
        }
    });

    const mode = gridId === "editSizesGrid" ? "edit" : "add";
    updateTotalPreview(mode);
}

function resetSizesGrid(gridId) {
    const grid = document.getElementById(gridId);
    if (!grid) return;
    grid.querySelectorAll('input[type="checkbox"]').forEach(cb => {
        cb.checked = false;
        const row = cb.closest(".size-qty-row");
        const qtyInput = row?.querySelector(".size-qty-input");
        if (qtyInput) {
            qtyInput.value = "0";
            qtyInput.disabled = true;
        }
    });
    const mode = gridId === "editSizesGrid" ? "edit" : "add";
    updateTotalPreview(mode);
}

function toggleSizeQuantity(checkbox, mode = "add") {
    const row = checkbox.closest(".size-qty-row");
    if (!row) return;
    const qtyInput = row.querySelector(".size-qty-input");
    if (!qtyInput) return;

    if (checkbox.checked) {
        qtyInput.disabled = false;
        if (parseInt(qtyInput.value || "0", 10) === 0) {
            qtyInput.value = "";
        }
        qtyInput.focus();
    } else {
        qtyInput.disabled = true;
        qtyInput.value = "0";
    }

    updateTotalPreview(mode);
}

function updateTotalPreview(mode = "add") {
    const gridId = mode === "edit" ? "editSizesGrid" : "sizesGrid";
    const previewId = mode === "edit" ? "editTotalStockPreview" : "totalStockPreview";
    const grid = document.getElementById(gridId);
    const preview = document.getElementById(previewId);

    if (!grid || !preview) return;

    let total = 0;
    grid.querySelectorAll('input[type="checkbox"]:checked').forEach(cb => {
        const row = cb.closest(".size-qty-row");
        const qty = parseInt(row?.querySelector(".size-qty-input")?.value || "0", 10) || 0;
        total += qty;
    });

    preview.textContent = total;
}
// ========================================
// PROFIT MARGIN CALCULATOR
// ========================================

function calculateProfitMargin(mode) {
    const priceId = mode === "edit" ? "editPrice" : "price";
    const purchaseId = mode === "edit" ? "editPurchasePrice" : "purchasePrice";
    const boxId = mode === "edit" ? "editProfitMarginBox" : "addProfitMarginBox";
    const valueId = mode === "edit" ? "editProfitValue" : "addProfitValue";
    const percentId = mode === "edit" ? "editProfitPercent" : "addProfitPercent";

    const price = Number(document.getElementById(priceId)?.value || 0);
    const purchase = Number(document.getElementById(purchaseId)?.value || 0);

    const box = document.getElementById(boxId);
    const valueEl = document.getElementById(valueId);
    const percentEl = document.getElementById(percentId);

    if (!box || !valueEl || !percentEl) return;

    // لو فيه قيمة ناقصة → نخفي الصندوق
    if (price <= 0 || purchase <= 0) {
        box.style.display = "none";
        return;
    }

    const profit = price - purchase;
    const percent = (profit / price) * 100;

    box.style.display = "flex";
    valueEl.textContent = `${profit.toFixed(2)} ج`;
    percentEl.textContent = `${percent.toFixed(1)}%`;

    // ✅ تلوين حسب الربح
    box.classList.remove("positive", "negative", "neutral");

    if (profit > 0) {
        box.classList.add("positive");
    } else if (profit < 0) {
        box.classList.add("negative");
    } else {
        box.classList.add("neutral");
    }
}

window.calculateProfitMargin = calculateProfitMargin;

// ========================================
// 14. TIME HELPERS
// ========================================

function getOrderTimeRemaining(order) {
    if (order.status !== "pending" && order.status !== "payment_pending") {
        return null;
    }

    const created = new Date(order.created_at);
    const expiresAt = new Date(created.getTime() + 24 * 60 * 60 * 1000);
    const now = new Date();
    const diffMs = expiresAt - now;

    if (diffMs <= 0) {
        return { expired: true, text: "منتهي", color: "#991b1b" };
    }

    const hours = Math.floor(diffMs / 3600000);
    const minutes = Math.floor((diffMs % 3600000) / 60000);

    // ✅ نص مختلف حسب الحالة
    const isPaymentPending = order.status === "payment_pending";
    const prefix = isPaymentPending ? "مهلة التحويل:" : "باقي";

    if (hours > 6) {
        return { expired: false, text: `${prefix} ${hours}س`, color: "#16a34a" };
    } else if (hours > 2) {
        return { expired: false, text: `${prefix} ${hours}س ${minutes}د`, color: "#d97706" };
    } else {
        return { expired: false, text: `⚠️ ${prefix} ${hours}س ${minutes}د`, color: "#dc2626" };
    }
}

// ========================================
// 15. LOGIN PASSWORD TOGGLE
// ========================================

if (passwordToggle && passwordInput) {
    passwordToggle.addEventListener("click", function () {
        const icon = passwordToggle.querySelector("i");
        if (passwordInput.type === "password") {
            passwordInput.type = "text";
            if (icon) {
                icon.classList.remove("fa-eye");
                icon.classList.add("fa-eye-slash");
            }
        } else {
            passwordInput.type = "password";
            if (icon) {
                icon.classList.remove("fa-eye-slash");
                icon.classList.add("fa-eye");
            }
        }
    });
}

// ========================================
// 16. CURRENT ADMIN
// ========================================

async function getCurrentAdmin() {
    const client = getSupabaseClient();
    if (!client) return null;
    try {
        const { data: sessionData, error: sessionError } =
            await client.auth.getSession();
        if (sessionError || !sessionData?.session) return null;
        const user = sessionData.session.user;

        const { data: adminData, error: adminError } = await client
            .from("admin_users")
            .select("id, username, role, is_active")
            .eq("id", user.id)
            .maybeSingle();

        if (adminError || !adminData || adminData.is_active === false) {
            return null;
        }

        return { ...adminData, email: user.email };
    } catch (error) {
        console.error("getCurrentAdmin Error:", error);
        return null;
    }
}

// ========================================
// SESSION MANAGEMENT
// ========================================

function getDeviceInfo() {
    const ua = navigator.userAgent;
    let device = "جهاز غير معروف";

    if (ua.includes("Windows")) device = "Windows";
    else if (ua.includes("Mac")) device = "Mac";
    else if (ua.includes("Linux")) device = "Linux";
    else if (ua.includes("Android")) device = "Android";
    else if (ua.includes("iPhone") || ua.includes("iPad")) device = "iOS";

    let browser = "متصفح";
    if (ua.includes("Chrome")) browser = "Chrome";
    else if (ua.includes("Firefox")) browser = "Firefox";
    else if (ua.includes("Safari")) browser = "Safari";
    else if (ua.includes("Edge")) browser = "Edge";

    return `${browser} على ${device}`;
}

function generateSessionToken() {
    // Cryptographically random (was Math.random). Same token shape: <timestamp>_<random>.
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    const rand = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
    return `${Date.now()}_${rand}`;
}

async function checkActiveSession(adminId) {
    const client = getSupabaseClient();
    if (!client) return { has_active: false };

    try {
        const { data, error } = await client.rpc("check_admin_session", {
            p_admin_id: adminId
        });

        if (error) {
            console.warn("Check session error:", error);
            return { has_active: false };
        }

        return data || { has_active: false };
    } catch (err) {
        console.warn("Check session exception:", err);
        return { has_active: false };
    }
}

async function createAdminSession(adminId) {
    const client = getSupabaseClient();
    if (!client) return null;

    const token = generateSessionToken();
    const deviceInfo = getDeviceInfo();

    try {
        const { data, error } = await client.rpc("create_admin_session", {
            p_admin_id: adminId,
            p_session_token: token,
            p_device_info: deviceInfo
        });

        if (error) throw error;

        currentSessionToken = token;
        localStorage.setItem("adminSessionToken", token);

        return token;
    } catch (err) {
        console.error("Create session error:", err);
        return null;
    }
}

async function endAdminSession(reason = "logout") {
    const client = getSupabaseClient();
    const token = currentSessionToken || localStorage.getItem("adminSessionToken");

    if (!client || !token) return;

    try {
        await client.rpc("end_admin_session", {
            p_session_token: token,
            p_reason: reason
        });
    } catch (err) {
        console.warn("End session error:", err);
    }

    currentSessionToken = null;
    localStorage.removeItem("adminSessionToken");
}

async function verifyCurrentSession() {
    const client = getSupabaseClient();
    const token = localStorage.getItem("adminSessionToken");

    if (!client || !token || !currentAdmin) return true;

    try {
        const { data, error } = await client.rpc("verify_admin_session", {
            p_session_token: token
        });

        if (error) {
            console.warn("Verify session error:", error);
            return true; // ✅ نسمح بالمرور لو حصل خطأ مؤقت
        }

        return Boolean(data?.valid);
    } catch (err) {
        console.warn("Verify session exception:", err);
        return true;
    }
}

function startHeartbeat() {
    stopHeartbeat();

    heartbeatInterval = setInterval(async () => {
        const client = getSupabaseClient();
        const token = currentSessionToken || localStorage.getItem("adminSessionToken");
        if (!client || !token) return;

        try {
            await client.rpc("heartbeat_admin_session", {
                p_session_token: token
            });
        } catch (err) {
            console.warn("Heartbeat error:", err);
        }
    }, 60 * 1000); // كل دقيقة
}

function stopHeartbeat() {
    if (heartbeatInterval) {
        clearInterval(heartbeatInterval);
        heartbeatInterval = null;
    }
}

function getRoleName(role) {
    const roles = {
        super_admin: "مدير النظام",
        manager: "مدير",
        admin: "مسؤول"
    };
    return roles[role] || role || "مسؤول";
}

function isManager() {
    return Boolean(
        currentAdmin &&
        (currentAdmin.role === "manager" ||
            currentAdmin.role === "super_admin")
    );
}

// ========================================
// 17. LOGIN PAGE SESSION
// ========================================

async function checkLoginPageSession() {
    if (!isLoginPage()) return;

    // ✅ نتحقق من وجود التوكن الأول
    const token = localStorage.getItem("adminSessionToken");
    if (!token) return;

    const admin = await getCurrentAdmin();
    if (!admin) {
        // مستخدم مسجل بس مش أدمن — نمسح التوكن
        localStorage.removeItem("adminSessionToken");
        return;
    }

    // ✅ نتحقق إن الجلسة لسه صالحة قبل ما نعمل redirect
    const client = getSupabaseClient();
    if (!client) return;

    const { data } = await client.rpc("verify_admin_session", {
        p_session_token: token
    });

    if (data?.valid && data.admin_id === admin.id) {
        showPageTransition();
        setTimeout(() => {
            window.location.replace("admin.html");
        }, 500);
    } else {
        // جلسة منتهية — نمسحها ونخليه يسجل دخول
        localStorage.removeItem("adminSessionToken");
    }
}

if (loginForm) {
    loginForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const client = getSupabaseClient();
        if (!client) {
            showLoginMessage("تعذر الاتصال بقاعدة البيانات");
            return;
        }
        const email = emailInput.value.trim();
        const password = passwordInput.value;
        if (!email || !password) {
            showLoginMessage("اكتب البريد الإلكتروني وكلمة المرور");
            return;
        }
        loginButton.disabled = true;
        loginButton.textContent = "جاري تسجيل الدخول...";
        showLoginMessage("");

        try {
            const { data, error } =
                await client.auth.signInWithPassword({ email, password });

            if (error || !data?.user) {
                showLoginMessage("البريد الإلكتروني أو كلمة المرور غير صحيحة");
                return;
            }

            const { data: adminData, error: adminError } = await client
                .from("admin_users")
                .select("id, username, role, is_active")
                .eq("id", data.user.id)
                .maybeSingle();

            if (adminError || !adminData) {
                const { data: customerData } = await client
                    .from("customer_profiles")
                    .select("id")
                    .eq("id", data.user.id)
                    .maybeSingle();

                await client.auth.signOut();

                if (customerData) {
                    showLoginMessage("هذا حساب عميل. جاري تحويلك...");
                    setTimeout(() => {
                        window.location.replace("account-login.html");
                    }, 1500);
                    return;
                }

                showLoginMessage("هذا الحساب غير مسجل كمسؤول");
                return;
            }

            if (adminData.is_active === false) {
                await client.auth.signOut();
                showLoginMessage("هذا الحساب تم تعطيله");
                return;
            }

            // ✅ فحص الجلسة النشطة
            const sessionCheck = await checkActiveSession(data.user.id);

            if (sessionCheck.has_active) {
                await client.auth.signOut();
                const loggedInTime = sessionCheck.last_active_at
                    ? new Date(sessionCheck.last_active_at).toLocaleString("ar-EG")
                    : "-";

                showLoginMessage(
                    `⚠️ هذا الحساب مفتوح حاليًا على جهاز آخر\n` +
                    `الجهاز: ${sessionCheck.device_info || "غير معروف"}\n` +
                    `آخر نشاط: ${loggedInTime}\n\n` +
                    `اطلب من المدير إنهاء الجلسة`,
                    "error"
                );
                return;
            }

            // ✅ إنشاء جلسة جديدة
            const token = await createAdminSession(data.user.id);
            if (!token) {
                showLoginMessage("فشل إنشاء الجلسة، حاول مرة أخرى");
                return;
            }

            showLoginMessage("تم تسجيل الدخول بنجاح", "success");
            showPageTransition();
            setTimeout(() => {
                window.location.replace("admin.html");
            }, 800);
        } catch (error) {
            console.error(error);
            showLoginMessage("حدث خطأ أثناء تسجيل الدخول");
        } finally {
            loginButton.disabled = false;
            loginButton.textContent = "تسجيل الدخول";
        }
    });
}

// ========================================
// 18. TAB NAVIGATION
// ========================================

function switchTab(tabId) {
    // ✅ حماية الخزينة — للمديرين فقط
    if (tabId === "treasury" && currentAdmin) {
        const isManagerUser = (
            currentAdmin.role === "super_admin" ||
            currentAdmin.role === "manager"
        );

        if (!isManagerUser) {
            showToast("⚠️ الخزينة متاحة للمديرين فقط");
            return;
        }
    }

    document.querySelectorAll(".tab-content").forEach(tab => {
        tab.classList.remove("active");
    });
    document.querySelectorAll(".nav-item").forEach(item => {
        item.classList.remove("active");
    });

    const title = document.getElementById("pageTitle");
    const subtitle = document.getElementById("pageSubtitle");

    if (tabId === "dashboard") {
        document.getElementById("viewDashboard")?.classList.add("active");
        document.getElementById("tabNavDashboard")?.classList.add("active");
        title.textContent = "اللوحة الرئيسية";
        subtitle.textContent = "متابعة الأداء اليومي وطلبات STEP Store";

        // ✅ تحديث تلقائي
        loadAdminOrders();
        loadAdminProducts();
        loadApprovalRequests();
    } else if (tabId === "orders") {
        document.getElementById("viewOrders")?.classList.add("active");
        document.getElementById("tabNavOrders")?.classList.add("active");
        title.textContent = "طلبات العملاء والشحن";
        subtitle.textContent = "إدارة الطلبات ومتابعة حالات التوصيل";

        // ✅ تحديث تلقائي
        loadAdminOrders();
    } else if (tabId === "approvals") {
        document.getElementById("viewApprovals")?.classList.add("active");
        document.getElementById("tabNavApprovals")?.classList.add("active");
        title.textContent = "طلبات موافقة الموظفين";
        subtitle.textContent = "مراجعة واعتماد تعديلات الموظفين";

        // ✅ تحديث تلقائي
        loadApprovalRequests();
    } else if (tabId === "customers") {
        document.getElementById("viewCustomers")?.classList.add("active");
        document.getElementById("tabNavCustomers")?.classList.add("active");
        title.textContent = "إدارة العملاء";
        subtitle.textContent = "عرض وتحليل بيانات العملاء";

        // ✅ تحديث تلقائي
        loadCustomersScreen();
    } else if (tabId === "reviews") {
        document.getElementById("viewReviews")?.classList.add("active");
        document.getElementById("tabNavReviews")?.classList.add("active");
        title.textContent = "إدارة المراجعات";
        subtitle.textContent = "مراجعة وتقييم مراجعات العملاء";

        // ✅ تحديث تلقائي
        loadAdminReviews();
    } else if (tabId === "claims") {
        document.getElementById("viewClaims")?.classList.add("active");
        document.getElementById("tabNavClaims")?.classList.add("active");
        title.textContent = "طلبات ربط الحساب";
        subtitle.textContent = "مراجعة يدوية لطلبات ربط الطلبات القديمة";
        if (window.loadLinkClaims) window.loadLinkClaims();
    } else if (tabId === "treasury") {
        // ✅ فحص: super_admin أو manager
        const allowedRoles = ["super_admin", "manager"];
        if (!currentAdmin || !allowedRoles.includes(currentAdmin.role)) {
            alert("⚠️ الخزينة متاحة للمديرين فقط");
            return;
        }

        document.getElementById("viewTreasury")?.classList.add("active");
        document.getElementById("tabNavTreasury")?.classList.add("active");
        title.textContent = "الخزينة";
        subtitle.textContent = "إدارة المقبوضات والمدفوعات";

        // ✅ تحديث تلقائي
        loadTreasury();
    } else if (tabId === "products") {
        document.getElementById("viewProducts")?.classList.add("active");
        document.getElementById("tabNavProducts")?.classList.add("active");
        title.textContent = "إدارة المنتجات";
        subtitle.textContent = "إضافة وتعديل وحذف منتجات المتجر";

        // ✅ تحديث تلقائي
        loadAdminProducts();
    } else if (tabId === "inventory") {
        document.getElementById("viewInventory")?.classList.add("active");
        document.getElementById("tabNavInventory")?.classList.add("active");
        title.textContent = "المخزون";
        subtitle.textContent = "متابعة حركات المخزون والكميات المتاحة";

        // ✅ تحديث تلقائي
        loadAdminProducts().then(() => {
            loadInventory();
            loadMovements();
        });
    } else if (tabId === "reports") {
        document.getElementById("viewReports")?.classList.add("active");
        document.getElementById("tabNavReports")?.classList.add("active");
        title.textContent = "التقارير والتحليلات";
        subtitle.textContent = "مركز التقارير الشامل";

        backToReportsHome();
    }

    document.getElementById("sidebar")?.classList.remove("open");
    document.getElementById("mobileOverlay")?.classList.remove("show");

    // ✅ نزامن حالة المفضلة النشطة
    setTimeout(syncFavoritesActiveState, 50);
}

// ========================================
// 19. PROTECT ADMIN DASHBOARD
// ========================================

async function protectAdminDashboard() {
    if (!isAdminDashboard()) return;

    const client = getSupabaseClient();
    if (!client) {
        window.location.replace("admin-login.html");
        return;
    }

    const admin = await getCurrentAdmin();

    if (!admin) {
        const { data: sessionData } = await client.auth.getSession();
        const isCustomerSession = Boolean(sessionData?.session);

        if (isCustomerSession) {
            window.location.replace("account.html");
        } else {
            window.location.replace("admin-login.html");
        }
        return;
    }

    // ✅ التحقق من وجود جلسة
    const sessionToken = localStorage.getItem("adminSessionToken");
    if (!sessionToken) {
        window.location.replace("admin-login.html");
        return;
    }

    currentAdmin = admin;
    window.currentAdmin = admin;

    // ✅ التحقق من صحة الجلسة عبر RPC
    const { data: sessionCheck } = await client.rpc("verify_admin_session", {
        p_session_token: sessionToken
    });

    if (!sessionCheck?.valid) {
        localStorage.removeItem("adminSessionToken");
        await client.auth.signOut();
        window.location.replace("admin-login.html");
        return;
    }

    // ✅ تأكد إن الجلسة لصاحب الحساب ده
    if (sessionCheck.admin_id !== admin.id) {
        localStorage.removeItem("adminSessionToken");
        await client.auth.signOut();
        window.location.replace("admin-login.html");
        return;
    }

    currentSessionToken = sessionToken;
    startHeartbeat();
    document.getElementById("adminGuardStyle")?.remove();

    if (adminUsername) adminUsername.textContent = admin.username || admin.email || "Admin";
    if (adminRole) adminRole.textContent = getRoleName(admin.role);
    if (menuUsername) menuUsername.textContent = admin.username || "Admin";
    if (menuEmail) menuEmail.textContent = admin.email || "";

    await autoReleaseStaleOrders();

    await Promise.all([
        loadAdminProducts(),
        loadAdminOrders(),
        loadApprovalRequests()
    ]);

    updateDashboard();
    setupMobileMenu();
    setupUserDropdown();
    setupProductsSearch();
    setupAddProductModal();
    setupNotificationsDropdown();

    // ✅ تفعيل ميزات الـ Sidebar الجديدة
    initSidebarFeatures();

    // ✅ تطبيق صلاحيات الخزينة
    applyTreasuryPermissions();

    // ✅ تشغيل التحديث التلقائي
    startAutoRefresh();
}

// ========================================
// 20. MOBILE MENU
// ========================================

function setupMobileMenu() {
    const toggle = document.getElementById("mobileSidebarToggle");
    const sidebar = document.getElementById("sidebar");
    const overlay = document.getElementById("mobileOverlay");

    toggle?.addEventListener("click", () => {
        sidebar?.classList.toggle("open");
        overlay?.classList.toggle("show");
    });

    overlay?.addEventListener("click", () => {
        sidebar?.classList.remove("open");
        overlay?.classList.remove("show");
    });
}

// ========================================
// 21. USER DROPDOWN
// ========================================

function setupUserDropdown() {
    const dropdown = document.getElementById("userDropdown");
    const btn = document.getElementById("userInfoBtn");

    if (!dropdown || !btn) return;

    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("open");
    });

    document.addEventListener("click", (e) => {
        if (!dropdown.contains(e.target)) {
            dropdown.classList.remove("open");
        }
    });
}

// ========================================
// 22. NOTIFICATIONS DROPDOWN
// ========================================

function setupNotificationsDropdown() {
    const btn = document.getElementById("notificationsBtn");
    const dropdown = document.getElementById("notificationsDropdown");

    if (!btn || !dropdown) return;

    btn.addEventListener("click", (e) => {
        e.stopPropagation();
        dropdown.classList.toggle("open");
    });

    document.addEventListener("click", (e) => {
        if (!dropdown.contains(e.target) && !btn.contains(e.target)) {
            dropdown.classList.remove("open");
        }
    });
}

function closeNotificationsDropdown() {
    document.getElementById("notificationsDropdown")?.classList.remove("open");
}

// ========================================
// 23. ADD PRODUCT MODAL SETUP
// ========================================

function setupAddProductModal() {
    openAddProductBtn?.addEventListener("click", () => {
        addProductForm.reset();
        resetSizesGrid("sizesGrid");
        clearImageUpload("add");
        addImagesList = [];
        renderMultiImageGrid("add");

        // ✅ نخفي صندوق الهامش (لسه مفيش قيم)
        const box = document.getElementById("addProfitMarginBox");
        if (box) box.style.display = "none";

        addProductModal?.classList.add("open");
    });

    closeAddProductModal?.addEventListener("click", () => {
        addProductModal?.classList.remove("open");
    });

    cancelAddBtn?.addEventListener("click", () => {
        addProductModal?.classList.remove("open");
    });

    document.querySelectorAll("#sizesGrid .size-qty-input").forEach(input => {
        input.addEventListener("input", () => updateTotalPreview("add"));
    });
    document.querySelectorAll("#editSizesGrid .size-qty-input").forEach(input => {
        input.addEventListener("input", () => updateTotalPreview("edit"));
    });

    // ✅ ربط حساب الهامش
    document.getElementById("price")?.addEventListener("input", () => calculateProfitMargin("add"));
    document.getElementById("purchasePrice")?.addEventListener("input", () => calculateProfitMargin("add"));
    document.getElementById("editPrice")?.addEventListener("input", () => calculateProfitMargin("edit"));
    document.getElementById("editPurchasePrice")?.addEventListener("input", () => calculateProfitMargin("edit"));
}

// ========================================
// 24. AUTO RELEASE STALE ORDERS
// ========================================

async function autoReleaseStaleOrders() {
    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { data, error } = await client.rpc("auto_release_stale_orders");
        if (error) {
            console.warn("Auto release failed:", error);
            return;
        }

        const count = data?.released_count || 0;
        if (count > 0) {
            showToast(`تم تحرير ${count} طلب منتهي الصلاحية ⏱️`);
            await loadAdminProducts();
            await loadAdminOrders();
        }
    } catch (err) {
        console.warn("Auto release error:", err);
    }
}

// ========================================
// 25. ORDERS — LOAD & RENDER
// ========================================

async function loadAdminOrders() {
    const client = getSupabaseClient();
    if (!client || !adminOrdersList) return;

    adminOrdersList.innerHTML = `
        <tr>
            <td colspan="8" style="text-align:center;padding:30px;color:#64748b;">
                جاري تحميل الطلبات...
            </td>
        </tr>
    `;

    try {
        const { data, error } = await client
            .from("orders")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        adminOrders = data || [];
        window.adminOrders = adminOrders;

        // ✅ صفّر أي فلتر مخصص قبل ما نعرض "بانتظار الدفع" افتراضيًا
        customOrderStatuses = null;

        // ✅ تطبيق فلتر "بانتظار الدفع" افتراضيًا
        const oldOrders = adminOrders;
        adminOrders = adminOrders.filter(o => o.status === "payment_pending");
        renderAdminOrders();
        adminOrders = oldOrders;

        // ✅ ضبط الفلتر النشط بصريًا
        document.querySelectorAll(".filter-chip").forEach(b => b.classList.remove("active"));
        const paymentPendingBtn = document.querySelector('.filter-chip[onclick*="payment_pending"]');
        if (paymentPendingBtn) paymentPendingBtn.classList.add("active");

        updateDashboard();
        updateOrderFilterCounts();

        // ✅ تشغيل callback لو موجود
        if (typeof postLoadCallback === "function") {
            const cb = postLoadCallback;
            postLoadCallback = null;
            setTimeout(cb, 0);
        }
    } catch (error) {
        console.error("Load Orders Error:", error);
        postLoadCallback = null;
        adminOrdersList.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">
                    تعذر تحميل الطلبات
                    <br>
                    <small>${escapeAdminHTML(error.message)}</small>
                </td>
            </tr>
        `;
    }
}

function getStatusBadge(status) {
    const badges = {
        payment_pending: { text: "بانتظار الدفع", bg: "#dbeafe", color: "#1e40af" },
        pending: { text: "جديدة", bg: "#fef3c7", color: "#92400e" },
        preparing: { text: "قيد التحضير", bg: "#e0f2fe", color: "#0369a1" },
        shipped: { text: "تم الشحن", bg: "#f3e8ff", color: "#6b21a8" },
        delivered: { text: "تم التوصيل", bg: "#dcfce7", color: "#15803d" },
        return_requested: { text: "طلب استرجاع", bg: "#fef3c7", color: "#92400e" },
        return_received: { text: "تم استلام المنتج", bg: "#fed7aa", color: "#9a3412" },
        refunded: { text: "تم رد المبلغ", bg: "#dbeafe", color: "#1e40af" },
        exchange_requested: { text: "طلب استبدال", bg: "#fef3c7", color: "#92400e" },
        exchange_received: { text: "تم استلام المنتج", bg: "#fed7aa", color: "#9a3412" },
        exchange_shipped: { text: "تم شحن البديل", bg: "#e9d5ff", color: "#6b21a8" },
        exchanged: { text: "تم الاستبدال", bg: "#bbf7d0", color: "#166534" },
        cancelled: { text: "ملغى", bg: "#f3f4f6", color: "#4b5563" }
    };

    const badge = badges[status] || {
        text: status || "غير محدد",
        bg: "#f1f5f9",
        color: "#475569"
    };

    return `
        <span class="order-status-badge"
            style="background:${badge.bg};color:${badge.color};">
            ${escapeAdminHTML(badge.text)}
        </span>
    `;
}

function getAllowedStatuses(currentStatus) {
    const flows = {
        payment_pending: ["payment_pending", "pending", "cancelled"],
        pending: ["pending", "preparing", "cancelled"],
        preparing: ["preparing", "shipped", "cancelled"],
        shipped: ["shipped", "delivered", "cancelled"],
        delivered: ["delivered", "return_requested", "exchange_requested"],
        return_requested: ["return_requested", "return_received", "cancelled"],
        return_received: ["return_received", "refunded"],
        refunded: ["refunded"],
        exchange_requested: ["exchange_requested", "exchange_received", "cancelled"],
        exchange_received: ["exchange_received", "exchange_shipped"],
        exchange_shipped: ["exchange_shipped", "exchanged"],
        exchanged: ["exchanged"],
        cancelled: ["cancelled"]
    };
    return flows[currentStatus] || [currentStatus];
}

function isLockedStatus(status) {
    return (
        status === "refunded" ||
        status === "exchanged" ||
        status === "cancelled"
    );
}

const STATUS_REQUIRES_REASON = [
    "return_requested",
    "exchange_requested",
    "cancelled"
];

const STATUS_LABELS = {
    payment_pending: "بانتظار الدفع",
    pending: "جديدة",
    preparing: "قيد التحضير",
    shipped: "تم الشحن",
    delivered: "تم التوصيل",
    return_requested: "طلب استرجاع",
    return_received: "تم استلام المنتج للاسترجاع",
    refunded: "تم رد المبلغ",
    exchange_requested: "طلب استبدال",
    exchange_received: "تم استلام المنتج للاستبدال",
    exchange_shipped: "تم شحن البديل",
    exchanged: "تم الاستبدال",
    cancelled: "ملغى"
};

function renderStatusControl(order) {
    const current = order.status;

    if (isLockedStatus(current)) return getStatusBadge(current);

    // ✅ أزرار خاصة لـ "بانتظار الدفع"
    if (current === "payment_pending") {
        return `
            <div style="display:flex;gap:6px;justify-content:center;flex-wrap:wrap;">
                <button type="button" 
                    onclick="confirmInstaPayPayment(${Number(order.id)})"
                    style="background:#2563eb;color:#fff;padding:8px 12px;border-radius:8px;font-size:12px;font-weight:800;border:0;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:6px;flex:1;justify-content:center;">
                    <i class="fa-solid fa-check-circle"></i>
                    تأكيد الدفع
                </button>
                <button type="button" 
                    onclick="updateOrderStatus(${Number(order.id)}, 'cancelled')"
                    style="background:#fef2f2;color:#dc2626;padding:8px 12px;border-radius:8px;font-size:12px;font-weight:800;border:1.5px solid #fecaca;cursor:pointer;font-family:inherit;display:inline-flex;align-items:center;gap:6px;flex:1;justify-content:center;">
                    <i class="fa-solid fa-xmark"></i>
                    إلغاء
                </button>
            </div>
        `;
    }

    // ✅ "تم التوصيل" → زرارين صريحين
    if (current === "delivered") {
        return `
            <div style="display:flex;gap:6px;justify-content:center;">
                <button type="button" 
                    onclick="updateOrderStatus(${Number(order.id)}, 'return_requested')"
                    style="background:#fef3c7;color:#92400e;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:700;border:1.5px solid #fcd34d;cursor:pointer;font-family:inherit;"
                    title="طلب استرجاع">
                    <i class="fa-solid fa-rotate-left"></i>
                    استرجاع
                </button>
                <button type="button" 
                    onclick="openExchangeRequestModal(${Number(order.id)})"
                    style="background:#e0f2fe;color:#0369a1;padding:7px 12px;border-radius:8px;font-size:12px;font-weight:700;border:1.5px solid #7dd3fc;cursor:pointer;font-family:inherit;"
                    title="طلب استبدال">
                    <i class="fa-solid fa-arrows-rotate"></i>
                    استبدال
                </button>
            </div>
        `;
    }

    const allowed = getAllowedStatuses(current);
    const nextOptions = allowed.filter(s => s !== current);

    if (!nextOptions.length) return getStatusBadge(current);

    // ✅ لو الطلب قيد التحضير وفيه مشكلة في المخزون → نظهر تحذير
    let stockWarning = "";
    if (current === "preparing" && nextOptions.includes("shipped")) {
        const { canShip } = canShipOrder(order);
        if (!canShip) {
            stockWarning = `
                <div style="margin-top:6px;padding:5px 10px;background:#fef2f2;color:#dc2626;border-radius:6px;font-size:11px;font-weight:800;text-align:center;border:1px solid #fecaca;">
                    <i class="fa-solid fa-triangle-exclamation"></i>
                    مخزون غير كافي للشحن
                </div>
            `;
        }
    }

    const options = nextOptions.map(s => `
        <option value="${s}">
            ${STATUS_LABELS[s] || s}
        </option>
    `).join("");

    return `
        <select class="status-modern-select status-${current}"
            onchange="if(this.value) updateOrderStatus(${Number(order.id)}, this.value)">
            <option value="">تغيير إلى...</option>
            ${options}
        </select>
        ${stockWarning}
    `;
}

function renderAdminOrders() {
    if (!adminOrdersList) return;

    let filtered = adminOrders;
    const f = ordersSearchFilters;

    // ✅ فلتر مخصص من التنبيهات
    if (customOrderStatuses && customOrderStatuses.length > 0) {
        filtered = filtered.filter(o => customOrderStatuses.includes(o.status));
    }

    if (f.id) {
        filtered = filtered.filter(o => String(o.id).includes(f.id.trim()));
    }
    if (f.name) {
        filtered = filtered.filter(o =>
            String(o.customer_name || "").toLowerCase().includes(f.name.trim().toLowerCase())
        );
    }
    if (f.phone) {
        const term = f.phone.trim().toLowerCase();
        filtered = filtered.filter(o =>
            String(o.customer_phone || "").includes(term) ||
            String(o.governorate || o.city || "").toLowerCase().includes(term)
        );
    }
    if (f.amount) {
        filtered = filtered.filter(o =>
            String(o.total_amount || "").includes(f.amount.trim())
        );
    }

    if (!filtered.length) {
        adminOrdersList.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;padding:35px;color:#64748b;">
                    ${adminOrders.length === 0 ? "لا توجد طلبات مسجلة حالياً" : "لا توجد نتائج مطابقة للبحث"}
                </td>
            </tr>
        `;
        return;
    }

    adminOrdersList.innerHTML = filtered.map(order => {
        const totalAmount = Number(order.total_amount || 0).toLocaleString("en-US");
        const phone = escapeAdminHTML(order.customer_phone || "-");
        const governorate = escapeAdminHTML(
            order.governorate || order.customer_governorate || order.city || "-"
        );

        return `
            <tr>
                <td class="order-id-cell">
                    <span>#</span>${escapeAdminHTML(order.id)}
                </td>
                <td class="customer-cell">
                    <strong>${escapeAdminHTML(order.customer_name || "عميل")}</strong>
                </td>
                <td class="phone-cell">
                    <div class="phone">
                        <i class="fa-solid fa-phone"></i>
                        ${phone}
                    </div>
                    <div class="gov">
                        <i class="fa-solid fa-location-dot"></i>
                        ${governorate}
                    </div>
                </td>
                <td class="amount-cell">
                    ${totalAmount}
                    <span class="currency">ج.م</span>
                </td>
                <td>${getStatusBadge(order.status)}</td>
                <td class="date-cell">
                    ${formatDate(order.created_at)}
                    ${
                        (() => {
                            const rem = getOrderTimeRemaining(order);
                            if (!rem) return "";
                            const bg = rem.expired ? '#fee2e2' 
                                : rem.color === '#dc2626' ? '#fef2f2' 
                                : rem.color === '#d97706' ? '#fef3c7' 
                                : '#dcfce7';
                            return `
                                <div style="margin-top:6px;">
                                    <span style="display:inline-block;padding:4px 10px;border-radius:6px;font-size:11px;font-weight:800;background:${bg};color:${rem.color};">
                                        <i class="fa-solid fa-clock"></i>
                                        ${rem.text}
                                    </span>
                                </div>
                            `;
                        })()
                    }
                </td>
                <td>${renderStatusControl(order)}</td>
                <td>
                    <div style="display:flex;gap:6px;">
                        <button type="button" class="action-icon-btn preview"
                            onclick="viewOrderDetails(${Number(order.id)})"
                            title="عرض التفاصيل">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button type="button" class="action-icon-btn wa"
                            onclick="sendWhatsAppStatusUpdate(${Number(order.id)})"
                            title="إرسال واتساب">
                            <i class="fa-brands fa-whatsapp"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

// ========================================
// 26. ORDER FILTER
// ========================================

function filterOrders(status, btnElement) {
    // ✅ مسح الفلتر المخصص لما المستخدم يضغط على فلتر عادي
    customOrderStatuses = null;

    if (btnElement) {
        document.querySelectorAll(".filter-chip").forEach(button => {
            button.classList.remove("active");
        });
        btnElement.classList.add("active");
    }

    if (!adminOrdersList) return;

    let filtered;

    if (status === "all") {
        filtered = adminOrders;
    } else if (status === "exchange") {
        filtered = adminOrders.filter(o =>
            ["exchange_requested", "exchange_received", "exchange_shipped", "exchanged"].includes(o.status)
        );
    } else if (status === "return") {
        filtered = adminOrders.filter(o =>
            ["return_requested", "return_received", "refunded"].includes(o.status)
        );
    } else {
        filtered = adminOrders.filter(order => order.status === status);
    }

    if (!filtered.length) {
        adminOrdersList.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;padding:35px;color:#64748b;">
                    لا توجد طلبات في هذه الحالة
                </td>
            </tr>
        `;
        return;
    }

    const oldOrders = adminOrders;
    adminOrders = filtered;
    renderAdminOrders();
    adminOrders = oldOrders;
}
// ========================================
// ORDER FILTER COUNTS (شارات الأزرار)
// ========================================

function updateOrderFilterCounts() {
    if (!adminOrders || !Array.isArray(adminOrders)) return;

    const counts = {
        payment_pending: 0,
        pending: 0,
        preparing: 0,
        shipped: 0,
        delivered: 0,
        exchange: 0,
        return: 0,
        cancelled: 0,
        all: adminOrders.length
    };

    adminOrders.forEach(o => {
        const s = o.status;
        if (counts[s] !== undefined) counts[s]++;

        // ✅ استبدال: نستثني "exchanged" لأنه حالة نهائية
        if (["exchange_requested", "exchange_received", "exchange_shipped"].includes(s)) {
            counts.exchange++;
        }
        // ✅ استرجاع: نستثني "refunded" لأنه حالة نهائية
        if (["return_requested", "return_received"].includes(s)) {
            counts.return++;
        }
    });

    // ✅ الحالات النهائية — مش محتاجة Action (مش بتعرض العدد)
    const FINAL_STATUSES = ["delivered", "cancelled"];

    Object.keys(counts).forEach(key => {
        const el = document.querySelector(`.filter-chip[data-filter="${key}"] .filter-chip-count`);
        if (!el) return;

        const count = counts[key];

        // ✅ "الكل" → بيظهر دايماً (حتى لو صفر)
        if (key === "all") {
            el.textContent = count;
            el.style.display = "inline-flex";
            return;
        }

        // ✅ الحالات النهائية → مش بتظهر خالص
        if (FINAL_STATUSES.includes(key)) {
            el.style.display = "none";
            return;
        }

        // ✅ الحالات المحتاجة Action → تظهر بس لو > 0
        if (count > 0) {
            el.textContent = count;
            el.style.display = "inline-flex";
        } else {
            el.style.display = "none";
        }
    });
}

window.updateOrderFilterCounts = updateOrderFilterCounts;

// ========================================
// 27. UPDATE ORDER STATUS
// ========================================

async function updateOrderStatus(orderId, newStatus) {
    const order = adminOrders.find(
        item => Number(item.id) === Number(orderId)
    );
    if (!order) return;

    // ✅ لو استلام استبدال → افتح المودال
    if (newStatus === "exchange_received" && order.status === "exchange_requested") {
        openExchangeReceivedModal(orderId);
        return;
    }

    if (isLockedStatus(order.status)) {
        alert("لا يمكن تعديل حالة هذا الطلب — الحالة نهائية");
        renderAdminOrders();
        return;
    }

    const allowed = getAllowedStatuses(order.status);
    if (!allowed.includes(newStatus)) {
        alert("هذا التغيير في الحالة غير مسموح");
        renderAdminOrders();
        return;
    }

    if (STATUS_REQUIRES_REASON.includes(newStatus)) {
        openStatusReasonModal(order, newStatus);
        return;
    }

    // ✅ حالة الشحن: نفتح modal مخصص بالتحقق من المخزون
    if (newStatus === "shipped") {
        openShipConfirmModal(order.id);
        return;
    }

    let confirmMessage =
        `هل تريد تغيير حالة الطلب #${order.id} إلى "${STATUS_LABELS[newStatus]}"؟`;

    if (newStatus === "refunded" || newStatus === "exchanged") {
        confirmMessage += "\n\n⚠️ تحذير: هذه حالة نهائية!";
    }

    if (!confirm(confirmMessage)) {
        renderAdminOrders();
        return;
    }

    await applyStatusChange(order.id, newStatus, null, null);
}

async function applyStatusChange(orderId, newStatus, reason, notes) {
    const client = getSupabaseClient();
    if (!client) return false;

    const order = adminOrders.find(
        item => Number(item.id) === Number(orderId)
    );
    if (!order) return false;

    // ✅ الشحن: دالة قاعدة البيانات بتتأكد إن الطلب "قيد التحضير" وبتغيّر الحالة
    // وتخصم المخزون وتسجّل السجل في خطوة واحدة. لازم تتنادى قبل أي تغيير في الحالة.
    if (newStatus === "shipped" && order.status === "preparing") {
        try {
            const { error } = await client.rpc("process_order_shipped", {
                p_order_id: orderId
            });
            if (error) throw error;
            showToast("تم شحن الطلب وخصم الكميات من المخزون ✅");
        } catch (e) {
            console.warn("Ship failed:", e);
            showToast("⚠️ لم يتم الشحن: " + (e.message || "فشل خصم المخزون"), true);
            await loadAdminOrders();
            return false;
        }
        await loadAdminOrders();
        updateDashboard();
        await loadAdminProducts();
        return true;
    }

    // ✅ تأكيد دفع إنستاباي من القائمة: نفس خطوات زر التأكيد (تأكيد الدفع ثم تسجيل الخزينة)
    if (newStatus === "pending" && order.status === "payment_pending") {
        try {
            const { error } = await client.rpc("confirm_instapay_payment", {
                p_order_id: orderId
            });
            if (error) throw error;
        } catch (e) {
            console.warn("Confirm payment failed:", e);
            showToast("⚠️ لم يتم تأكيد الدفع: " + (e.message || "حدث خطأ"), true);
            await loadAdminOrders();
            return false;
        }
        try {
            const { error: transError } = await client.rpc("record_order_payment", {
                p_order_id: orderId,
                p_wallet_type: "instapay"
            });
            if (transError) throw transError;
            showToast("تم تأكيد الدفع وتسجيله في الخزينة ✅");
        } catch (e) {
            console.warn("Record payment failed:", e);
            showToast("تم التأكيد ⚠️ لكن فشل تسجيل الحركة في الخزينة", true);
        }
        await loadAdminOrders();
        updateDashboard();
        return true;
    }

    const historyEntry = {
        status: newStatus,
        reason: reason || null,
        notes: notes || null,
        by: currentAdmin?.username || currentAdmin?.email || "admin",
        at: new Date().toISOString()
    };

    const currentHistory = Array.isArray(order.status_history)
        ? order.status_history
        : [];
    const newHistory = [...currentHistory, historyEntry];

    const updates = {
        status: newStatus,
        status_history: newHistory,
        updated_at: new Date().toISOString()
    };

    if (newStatus === "return_requested" && reason) {
        updates.return_reason = reason;
    }
    if (newStatus === "exchange_requested" && reason) {
        updates.exchange_reason = reason;
    }

    // ✅ تسجيل وقت التوصيل الفعلي
    // order.status لسه محتفظ بالحالة القديمة لحد هذه اللحظة
    if (newStatus === "delivered" && order.status !== "delivered") {
        updates.delivered_at = new Date().toISOString();
    }

    try {
        const { error } = await client
            .from("orders")
            .update(updates)
            .eq("id", orderId);

        if (error) throw error;

        const oldStatus = order.status;
        order.status = newStatus;
        order.status_history = newHistory;

        if (newStatus === "return_requested" && reason) {
            order.return_reason = reason;
        }
        if (newStatus === "exchange_requested" && reason) {
            order.exchange_reason = reason;
        }

        // ✅ شحن بديل الاستبدال → خصم مخزون المنتج الجديد
        if (newStatus === "exchange_shipped" && oldStatus !== "exchange_shipped") {
            const stockError = await runStockStep("process_exchange_shipped", orderId);
            if (stockError) {
                await revertStatusChange(client, order, oldStatus, currentHistory);
                showToast("⚠️ لم يتم شحن البديل: " + stockError + " (رجعت الحالة زي ما كانت)", true);
                renderAdminOrders();
                return false;
            }
            showToast("تم خصم مخزون البديل ✅");
        }

        // ✅ استرجاع المنتج → نرجّع المخزون + نسجّل حركة return
        if (newStatus === "return_received" && oldStatus !== "return_received") {
            const stockError = await runStockStep("process_return_received", orderId);
            if (stockError) {
                await revertStatusChange(client, order, oldStatus, currentHistory);
                showToast("⚠️ لم يتم تسجيل استلام المرتجع: " + stockError + " (رجعت الحالة زي ما كانت)", true);
                renderAdminOrders();
                return false;
            }
            showToast("تم إرجاع المنتجات للمخزون ✅");
        }

        // ✅ تحرير الحجز عند الإلغاء فقط (مش refunded لأنها بتيجي بعد return_received)
        if (newStatus === "cancelled" && oldStatus !== newStatus) {
            const releaseError = await runStockStep("release_order_stock", orderId);
            if (releaseError) {
                showToast("⚠️ تم إلغاء الطلب لكن فشل تحرير الحجز: " + releaseError, true);
            }
        }

        renderAdminOrders();
        updateDashboard();
        await loadAdminProducts();
        return true;
    } catch (error) {
        console.error("Update Order Status Error:", error);
        alert("فشل تحديث حالة الطلب:\n\n" + error.message);
        renderAdminOrders();
        return false;
    }
}

// نادي دالة مخزون في قاعدة البيانات وارجع رسالة الخطأ (أو null لو نجحت)
async function runStockStep(rpcName, orderId) {
    const client = getSupabaseClient();
    try {
        const { error } = await client.rpc(rpcName, { p_order_id: orderId });
        if (error) {
            console.warn(rpcName + " failed:", error);
            return error.message || "فشل";
        }
        return null;
    } catch (e) {
        console.warn(rpcName + " failed:", e);
        return (e && e.message) || "فشل";
    }
}

// رجّع حالة الطلب وسجله زي ما كانوا لو خطوة المخزون فشلت بعد تغيير الحالة
async function revertStatusChange(client, order, oldStatus, oldHistory) {
    try {
        const { error } = await client
            .from("orders")
            .update({
                status: oldStatus,
                status_history: oldHistory,
                updated_at: new Date().toISOString()
            })
            .eq("id", order.id);
        if (error) throw error;
        order.status = oldStatus;
        order.status_history = oldHistory;
    } catch (e) {
        console.warn("Revert status failed:", e);
        showToast("⚠️ فشل رجوع الحالة، راجع الطلب #" + order.id, true);
    }
}

// ========================================
// 28. WHATSAPP
// ========================================

function sendWhatsAppStatusUpdate(orderId) {
    const order = adminOrders.find(
        item => Number(item.id) === Number(orderId)
    );

    if (!order || !order.customer_phone) {
        alert("رقم الهاتف غير مسجل لهذا الطلب");
        return;
    }

    let phone = String(order.customer_phone).replace(/\D/g, "");
    if (phone.startsWith("0")) phone = "2" + phone;

    // ✅ حماية: تأكد إن الرقم في النطاق المعقول
    if (phone.length < 11 || phone.length > 15) {
        alert("رقم الهاتف غير صحيح");
        return;
    }

    const trackingUrl = getTrackingUrl(order.id, order.customer_phone);
    const customerName = order.customer_name || "عميل";
    const totalAmount = Number(order.total_amount || 0).toLocaleString("en-US");

    // ✅ لو مفيش رابط (تطوير محلي)، منضيفوش في الرسالة
    const trackingLine = trackingUrl ? `\n\nلتتبع طلبك:\n${trackingUrl}` : '';

    // ✅ هيدر موحّد — يظهر في الـ notification وفي أول الرسالة
    const header = `طلب #${order.id} - STEP Store`;

    const messages = {
        payment_pending: `${header}\n\nمرحباً ${customerName}\n\nتم استلام طلبك من متجر STEP.\n\n==========\nلإتمام الدفع عبر إنستاباي\n==========\n\nرقم إنستاباي:\n01120915594\n\nاسم الحساب:\nMohamed El Hanafy\n\nالمبلغ المطلوب:\n${totalAmount} جنيه\n\n==========\n\nبعد التحويل، ابعتلنا صورة الإيصال هنا على واتساب عشان نأكد طلبك في أسرع وقت.${trackingLine}`,
        pending: `${header}\n\nمرحباً ${customerName}\n\nتم استلام طلبك من متجر STEP بنجاح.${trackingLine}`,
        preparing: `${header}\n\nمرحباً ${customerName}\n\nجاري تجهيز طلبك من متجر STEP.${trackingLine}`,
        shipped: `${header}\n\nمرحباً ${customerName}\n\nبشرى سارة! تم شحن طلبك وهو في طريقه إليك.${trackingLine}`,
        delivered: `${header}\n\nمرحباً ${customerName}\n\nتم توصيل طلبك بنجاح.\n\nشكراً لتسوقك من STEP!${trackingLine}`,
        return_requested: `${header}\n\nمرحباً ${customerName}\n\nتم تسجيل طلب الاسترجاع.${trackingLine}`,
        refunded: `${header}\n\nمرحباً ${customerName}\n\nتم رد مبلغ الطلب بنجاح.${trackingLine}`,
        exchanged: `${header}\n\nمرحباً ${customerName}\n\nتم استبدال الطلب بنجاح.${trackingLine}`,
        cancelled: `${header}\n\nمرحباً ${customerName}\n\nتم إلغاء طلبك.\n\nلو محتاج مساعدة كلمنا في أي وقت.`
    };

    const text = messages[order.status] ||
        `${header}\n\nمرحباً ${customerName}، تحديث بخصوص طلبك.${trackingLine}`;

    const waUrl = `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
    const waWindow = window.open(waUrl, "_blank");

    // ✅ لو الـ popup blocker منع الفتح، انسخ الرسالة للعميل
    if (!waWindow) {
        navigator.clipboard.writeText(text).then(() => {
            alert("⚠️ المتصفح منع فتح واتساب\n\nتم نسخ الرسالة — الصقها في واتساب يدويًا");
        }).catch(() => {
            prompt("انسخ الرسالة دي وأرسلها للعميل:", text);
        });
    }
}

// ========================================
// 29. COPY TRACKING LINK
// ========================================

function copyTrackingLink(orderId, customerPhone, buttonEl) {
    const url = getTrackingUrl(orderId, customerPhone);

    navigator.clipboard.writeText(url).then(() => {
        if (buttonEl) {
            const originalHTML = buttonEl.innerHTML;
            buttonEl.innerHTML = '<i class="fa-solid fa-check"></i> تم النسخ!';
            buttonEl.style.background = '#16a34a';
            setTimeout(() => {
                buttonEl.innerHTML = originalHTML;
                buttonEl.style.background = '#2563eb';
            }, 2000);
        }
    }).catch(err => {
        console.error('Copy failed:', err);
        prompt('انسخ الرابط ده:', url);
    });
}

// ========================================
// 30. VIEW ORDER DETAILS
// ========================================

function viewOrderDetails(orderId) {
    const order = adminOrders.find(
        item => Number(item.id) === Number(orderId)
    );

    if (!order || !orderModal || !orderModalDetails) return;

    const items = Array.isArray(order.items) ? order.items : [];
    const exchangeItems = order.exchange_details?.items || [];

    // ===== Items =====
    const itemsHTML = items.map((item) => {
        const quantity = Number(item.quantity || 1);
        const price = Number(item.price || 0);

        const product = getProductById(item.id);
        const image = item.image || product?.image || "";

        const exchangeInfo = exchangeItems.find(e =>
            Number(e.product_id) === Number(item.id) &&
            String(e.old_size) === String(item.size)
        );

        const effectiveSize = exchangeInfo?.new_size || item.size;
        const isExchanged = Boolean(exchangeInfo?.new_size);

        const sizeData = product ? getSizeData(product.id, effectiveSize) : null;
        const sizeAvailable = sizeData ? Math.max(0, Number(sizeData.stock) - Number(sizeData.reserved)) : 0;
        const sizeReserved = sizeData ? Number(sizeData.reserved) : 0;
        const sizeStock = sizeData ? Number(sizeData.stock) : 0;

        const canFulfill = sizeAvailable >= quantity;

        let stockHTML = "";
        if (product && sizeData) {
            stockHTML = `
                <div class="od-item-stock">
                    <span class="${canFulfill ? 'ok' : 'bad'}">
                        <i class="fa-solid ${canFulfill ? 'fa-circle-check' : 'fa-triangle-exclamation'}"></i>
                        ${canFulfill ? 'الكمية كافية' : `غير كافي - المتاح ${sizeAvailable}`}
                    </span>
                    <span><i class="fa-solid fa-box"></i> المطلوب: <strong>${quantity}</strong></span>
                    <span><i class="fa-solid fa-warehouse"></i> المتاح: <strong>${sizeAvailable}</strong></span>
                    ${sizeReserved > 0 ? `<span class="warn"><i class="fa-solid fa-lock"></i> محجوز: <strong>${sizeReserved}</strong></span>` : ""}
                    <span><i class="fa-solid fa-cubes"></i> الإجمالي: <strong>${sizeStock}</strong></span>
                    ${product.sku ? `<span><i class="fa-solid fa-barcode"></i> ${escapeAdminHTML(product.sku)}</span>` : ""}
                </div>
            `;
        } else if (product) {
            stockHTML = `
                <div class="od-item-stock">
                    <span class="bad"><i class="fa-solid fa-triangle-exclamation"></i> المقاس ${escapeAdminHTML(effectiveSize)} غير موجود</span>
                </div>
            `;
        }

        const sizeDisplayHTML = isExchanged
            ? `<div class="od-size-display exchanged">
                <span class="old">${escapeAdminHTML(item.size)}</span>
                <i class="fa-solid fa-arrow-left"></i>
                <span class="new">${escapeAdminHTML(exchangeInfo.new_size)}</span>
                <span class="tag">مستبدل</span>
               </div>`
            : `<div class="od-size-display"><span>المقاس:</span> <strong>${escapeAdminHTML(item.size || "-")}</strong></div>`;

        return `
            <div class="od-item">
                <div class="od-item-img" style="background-image:url('${escapeAdminHTML(image)}');"></div>
                <div class="od-item-info">
                    <h4>${escapeAdminHTML(item.name || "منتج")}</h4>
                    ${sizeDisplayHTML}
                    <div class="od-item-qty"><i class="fa-solid fa-cubes"></i> الكمية: <strong>${quantity}</strong></div>
                    ${stockHTML}
                </div>
                <div class="od-item-price">${(price * quantity).toLocaleString("en-US")} ج</div>
            </div>
        `;
    }).join("");

    // ===== Reasons =====
    const returnReasonHTML = order.return_reason
        ? `<div class="od-reason bad"><i class="fa-solid fa-rotate-left"></i> <strong>سبب الاسترجاع:</strong> ${escapeAdminHTML(order.return_reason)}</div>`
        : "";

    const exchangeReasonHTML = order.exchange_reason
        ? `<div class="od-reason warn"><i class="fa-solid fa-arrows-rotate"></i> <strong>سبب الاستبدال:</strong> ${escapeAdminHTML(order.exchange_reason)}</div>`
        : "";

    // ===== History (Collapsible) =====
    const history = Array.isArray(order.status_history) ? order.status_history : [];
    const historyHTML = history.length ? `
        <div class="od-collapsible" id="odHistory">
            <button type="button" class="od-collapsible-header" onclick="toggleOdHistory(this)">
                <div class="od-collapsible-title">
                    <i class="fa-solid fa-clock-rotate-left"></i>
                    <span>سجل تغييرات الحالة</span>
                    <span class="od-collapsible-count">${history.length}</span>
                </div>
                <i class="fa-solid fa-chevron-down od-collapsible-arrow"></i>
            </button>
            <div class="od-collapsible-body">
                <div class="od-timeline">
                    ${history.map(h => `
                        <div class="od-timeline-item">
                            <div class="od-timeline-status">${escapeAdminHTML(STATUS_LABELS[h.status] || h.status)}</div>
                            ${h.reason ? `<div class="od-timeline-reason">السبب: ${escapeAdminHTML(h.reason)}</div>` : ""}
                            ${h.notes ? `<div class="od-timeline-notes">${escapeAdminHTML(h.notes)}</div>` : ""}
                            <div class="od-timeline-meta">
                                <i class="fa-solid fa-user"></i> ${escapeAdminHTML(h.by || "-")}
                                <span>·</span>
                                ${formatDate(h.at)}
                            </div>
                        </div>
                    `).join("")}
                </div>
            </div>
        </div>
    ` : "";

    // ===== Tracking =====
    const trackUrl = order.customer_phone
        ? getTrackingUrl(order.id, order.customer_phone)
        : null;

    const trackingHTML = trackUrl ? `
        <div class="od-tracking">
            <div class="od-tracking-header">
                <i class="fa-solid fa-truck-fast"></i>
                <span>رابط تتبع الطلب</span>
            </div>
            <div class="od-tracking-url">${escapeAdminHTML(trackUrl)}</div>
            <button type="button" onclick="copyTrackingLink(${order.id}, '${escapeAdminHTML(order.customer_phone)}', this)" class="od-tracking-btn">
                <i class="fa-solid fa-copy"></i> نسخ الرابط
            </button>
        </div>
    ` : "";

    // ===== Customer Info =====
    const infoHTML = `
        <div class="od-info-grid">
            <div class="od-info-item">
                <i class="fa-solid fa-user"></i>
                <div>
                    <span>العميل</span>
                    <strong>${escapeAdminHTML(order.customer_name || "-")}</strong>
                </div>
            </div>
            <div class="od-info-item">
                <i class="fa-solid fa-phone"></i>
                <div>
                    <span>الهاتف</span>
                    <strong style="direction:ltr;">${escapeAdminHTML(order.customer_phone || "-")}</strong>
                </div>
            </div>
            <div class="od-info-item">
                <i class="fa-solid fa-location-dot"></i>
                <div>
                    <span>المحافظة</span>
                    <strong>${escapeAdminHTML(order.governorate || "-")}</strong>
                </div>
            </div>
            <div class="od-info-item">
                <i class="fa-solid fa-calendar"></i>
                <div>
                    <span>التاريخ</span>
                    <strong>${formatDate(order.created_at)}</strong>
                </div>
            </div>
        </div>
        <div class="od-address">
            <i class="fa-solid fa-house"></i>
            <div>
                <span>العنوان</span>
                <strong>${escapeAdminHTML(order.customer_address || "غير مدون")}</strong>
            </div>
        </div>
    `;

    // ===== Final HTML =====
    orderModalDetails.innerHTML = `
        <div class="od-wrapper">

            <!-- Header -->
            <div class="od-header">
                <div>
                    <div class="od-header-small">تفاصيل الطلب</div>
                    <h2>#${escapeAdminHTML(order.id)}</h2>
                </div>
                <div>${getStatusBadge(order.status)}</div>
            </div>

            <!-- Customer Info -->
            ${infoHTML}

            <!-- Tracking -->
            ${trackingHTML}

            <!-- Reasons -->
            ${returnReasonHTML}
            ${exchangeReasonHTML}

            <!-- Items -->
            <div class="od-section">
                <div class="od-section-title">
                    <i class="fa-solid fa-box"></i>
                    المنتجات (${items.length})
                </div>
                ${itemsHTML || "<p style='text-align:center;color:#94a3b8;padding:20px;'>لا توجد منتجات</p>"}
            </div>

            <!-- Summary -->
            <div class="od-summary">
                <div class="od-summary-row">
                    <span>المنتجات</span>
                    <strong>${Number(order.subtotal || order.total_amount || 0).toLocaleString("en-US")} ج</strong>
                </div>
                <div class="od-summary-row">
                    <span>الشحن</span>
                    <strong style="color:${Number(order.shipping_cost) === 0 ? '#16a34a' : '#111'};">
                        ${Number(order.shipping_cost) === 0 ? 'مجاني 🎉' : Number(order.shipping_cost || 0).toLocaleString("en-US") + ' ج'}
                    </strong>
                </div>
                <div class="od-summary-row total">
                    <span>الإجمالي</span>
                    <strong>${Number(order.total_amount || 0).toLocaleString("en-US")} ج</strong>
                </div>
            </div>

            <!-- Release Action -->
            ${(order.status === "pending" || order.status === "preparing") ? `
                <div class="od-action-box">
                    <div class="od-action-text">
                        <i class="fa-solid fa-clock"></i>
                        <span>إجراءات الحجز</span>
                    </div>
                    <button type="button" onclick="releaseOrderReservation(${order.id})" class="od-action-btn">
                        <i class="fa-solid fa-unlock"></i> تحرير الحجز
                    </button>
                </div>
            ` : ""}

            <!-- History (Collapsible) -->
            ${historyHTML}

        </div>
    `;

    // ✅ نظهر زر الطباعة
    currentInvoiceOrder = order;
    const printBtn = document.getElementById("printOrderInvoiceBtn");
    if (printBtn) printBtn.style.display = "inline-flex";

    orderModal.classList.add("open");
}

// ✅ دالة فتح/قفل السجل
function toggleOdHistory(btn) {
    const item = btn.closest(".od-collapsible");
    if (!item) return;

    item.classList.toggle("open");
}
if (closeOrderModalBtn) {
    closeOrderModalBtn.addEventListener("click", () => {
        orderModal?.classList.remove("open");
    });
}

// ========================================
// 31. RELEASE ORDER RESERVATION
// ========================================

async function releaseOrderReservation(orderId) {
    const confirmed = confirm(
        "هل تريد تحرير حجز هذا الطلب؟\n\n" +
        "⚠️ الكميات هترجع للمخزون المتاح"
    );
    if (!confirmed) return;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { error } = await client.rpc("release_order_stock", {
            p_order_id: orderId
        });

        if (error) throw error;

        showToast("تم تحرير الحجز ✅");
        orderModal?.classList.remove("open");

        await loadAdminProducts();
        await loadAdminOrders();
    } catch (err) {
        console.error("Release error:", err);
        alert("فشل التحرير:\n\n" + err.message);
    }
}

// ========================================
// 32. PRODUCTS — LOAD & RENDER
// ========================================

async function loadAdminProducts() {
    const client = getSupabaseClient();
    if (!client || !adminProductsList) return;

    try {
        const [productsRes, sizesRes] = await Promise.all([
            client
                .from("products")
                .select(`
                    id, name, price, old_price, badge, sizes, image,
                    created_at, description, sku, barcode,
                    low_stock_threshold,
                    created_by, created_by_username,
                    updated_by, updated_by_username, updated_at,
                    created_user_id, created_username,
                    updated_user_id, updated_username
                `)
                .order("id", { ascending: false }),
            client
                .from("product_sizes")
                .select("*")
                .order("size", { ascending: true })
        ]);

        if (productsRes.error) throw productsRes.error;

        adminProducts = productsRes.data || [];

        // Cost price is not readable through the table by customer accounts. Admins read it through an admin-only function.
        try {
            const { data: costRows, error: costError } = await client.rpc("admin_get_product_costs");
            if (costError) throw costError;
            const costMap = {};
            (costRows || []).forEach(row => { costMap[Number(row.id)] = row.purchase_price; });
            adminProducts.forEach(p => { p.purchase_price = costMap[Number(p.id)] ?? null; });
        } catch (costErr) {
            console.warn("Cost price load failed:", costErr);
        }
        window.adminProducts = adminProducts;

        adminProductSizes = {};
        (sizesRes.data || []).forEach(row => {
            const pid = Number(row.product_id);
            if (!adminProductSizes[pid]) adminProductSizes[pid] = [];
            adminProductSizes[pid].push(row);
        });

        if (statTotal) statTotal.textContent = adminProducts.length;
        if (dashStatProducts) dashStatProducts.textContent = adminProducts.length;

        renderAdminProducts();
        updateLowStockBadge();
    } catch (error) {
        console.error("Load Products Error:", error);
        adminProductsList.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">
                    حدث خطأ أثناء تحميل المنتجات
                    <br>
                    <small>${escapeAdminHTML(error.message)}</small>
                </td>
            </tr>
        `;
    }
}

function updateLowStockBadge() {
    const lowCount = adminProducts.filter(p => {
        const status = getStockStatus(p);
        return status === "low" || status === "out";
    }).length;

    if (sidebarLowStockBadge) {
        if (lowCount > 0) {
            sidebarLowStockBadge.textContent = lowCount;
            sidebarLowStockBadge.style.display = "inline-block";
        } else {
            sidebarLowStockBadge.style.display = "none";
        }
    }
}

function renderAdminProducts() {
    if (!adminProductsList) return;

    let filtered = adminProducts;
    const f = productsSearchFilters;

    if (f.id) {
        filtered = filtered.filter(p => String(p.id).includes(f.id.trim()));
    }
    if (f.sku) {
        filtered = filtered.filter(p =>
            String(p.sku || "").toLowerCase().includes(f.sku.trim().toLowerCase())
        );
    }
    if (f.name) {
        filtered = filtered.filter(p =>
            String(p.name || "").toLowerCase().includes(f.name.trim().toLowerCase())
        );
    }
    if (f.price) {
        filtered = filtered.filter(p =>
            String(p.price || "").includes(f.price.trim())
        );
    }

    if (!filtered.length) {
        adminProductsList.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;padding:35px;color:#64748b;">
                    ${adminProducts.length === 0 ? "لا توجد منتجات" : "لا توجد نتائج مطابقة"}
                </td>
            </tr>
        `;
        return;
    }

    adminProductsList.innerHTML = filtered.map(product => {
        const image = product.image ? escapeAdminHTML(product.image) : "";
        const name = escapeAdminHTML(product.name);
        const price = Number(product.price || 0);
        const available = getAvailableStock(product);
        const reserved = getProductReservedTotal(product);
        const status = getStockStatus(product);
        const sizesCount = getProductSizes(product.id).length;

        return `
            <tr>
                <td class="product-id-cell">#${product.id}</td>
                <td>
                    ${product.sku ? `
                        <span class="sku-badge">${escapeAdminHTML(product.sku)}</span>
                    ` : "<span style='color:#cbd5e1;'>—</span>"}
                </td>
                <td class="product-img-cell">
                    ${image ? `
                        <img src="${image}" alt="${name}">
                    ` : `
                        <div style="width:55px;height:55px;border-radius:12px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;color:#94a3b8;">
                            <i class="fa-solid fa-image"></i>
                        </div>
                    `}
                </td>
                <td class="product-name-cell">
                    <strong>${name}</strong>
                    ${product.badge ? `
                        <span style="display:inline-block;font-size:11px;padding:3px 8px;border-radius:6px;font-weight:800;background:${normalizeBadge(product.badge) === 'خصم' ? '#fee2e2' : '#dcfce7'};color:${normalizeBadge(product.badge) === 'خصم' ? '#991b1b' : '#166534'};">
                            ${escapeAdminHTML(normalizeBadge(product.badge))}
                        </span>
                    ` : ""}
                    ${sizesCount > 0 ? `
                        <div style="font-size:11px;color:#94a3b8;margin-top:4px;">
                            <i class="fa-solid fa-shoe-prints"></i>
                            ${sizesCount} مقاس
                        </div>
                    ` : ""}
                </td>
                <td class="price-cell">${price.toLocaleString("en-US")} ج</td>
                <td class="stock-cell">
                    <span class="stock-pill ${status}">
                        <i class="fa-solid fa-cubes"></i>
                        ${available}
                    </span>
                </td>
                <td>
                    ${reserved > 0
                        ? `<span class="stock-pill reserved">${reserved}</span>`
                        : `<span style="color:#cbd5e1;">0</span>`}
                </td>
                <td>
                    <div class="action-btns-group">
                        <button type="button" class="action-icon-btn edit"
                            onclick="prepareEditProduct(${Number(product.id)})"
                            title="تعديل المنتج">
                            <i class="fa-solid fa-pen"></i>
                        </button>
                        <button type="button" class="action-icon-btn stock"
                            onclick="openAdjustStockModal(${Number(product.id)})"
                            title="تعديل المخزون">
                            <i class="fa-solid fa-cubes"></i>
                        </button>
                        <button type="button" class="action-icon-btn batch-purchase"
                            onclick="openBatchPurchaseModal(${Number(product.id)})"
                            title="شراء دفعة من المورد">
                            <i class="fa-solid fa-boxes-stacked"></i>
                        </button>
                        <button type="button" class="action-icon-btn delete"
                            onclick="prepareDeleteProduct(${Number(product.id)})"
                            title="حذف">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

// ========================================
// 33. PRODUCTS SEARCH
// ========================================

function setupProductsSearch() {
    const productFields = ["Id", "Sku", "Name", "Price"];
    productFields.forEach(field => {
        const input = document.getElementById("search" + field);
        if (!input) return;

        input.addEventListener("input", () => {
            const key = field.toLowerCase();
            productsSearchFilters[key] = input.value;
            renderAdminProducts();
        });
    });

    const orderFields = ["Id", "Name", "Phone", "Amount"];
    orderFields.forEach(field => {
        const input = document.getElementById("orderSearch" + field);
        if (!input) return;

        input.addEventListener("input", () => {
            const key = field.toLowerCase();
            ordersSearchFilters[key] = input.value;
            renderAdminOrders();
        });
    });

    document.getElementById("invSearchInput")?.addEventListener("input", (e) => {
        inventorySearchTerm = e.target.value;
        renderInventoryList();
    });

    const invColumnFields = ["Sku", "Name", "Available", "Reserved"];
    invColumnFields.forEach(field => {
        const input = document.getElementById("invSearch" + field);
        if (!input) return;

        input.addEventListener("input", () => {
            const key = field.toLowerCase();
            inventoryColumnFilters[key] = input.value;
            renderInventoryList();
        });
    });
}

// ========================================
// 34. PRODUCT SNAPSHOT & CHANGE LOG
// ========================================

function getProductSnapshot(product) {
    const sizes = getProductSizes(product.id).map(s => ({
        size: s.size,
        stock: s.stock
    }));

    return {
        id: product.id,
        name: product.name || "",
        price: Number(product.price || 0),
        purchase_price: Number(product.purchase_price || 0),
        old_price: product.old_price == null ? null : Number(product.old_price),
        badge: product.badge || null,
        sizes: parseSizes(product.sizes),
        sizes_with_quantities: sizes,
        image: product.image || null,
        images: parseImagesArray(product.images),
        description: product.description || ""
    };
}

async function createProductChangeLog({
    productId, action, oldData = null, newData = null,
    performedBy = null, performedByUsername = null,
    approvedBy = null, approvedByUsername = null
}) {
    const client = getSupabaseClient();
    if (!client) throw new Error("غير متصل بـ Supabase");

    const { error } = await client.from("product_change_logs").insert({
        product_id: productId,
        action,
        old_data: oldData,
        new_data: newData,
        performed_by: performedBy,
        performed_by_username: performedByUsername,
        approved_by: approvedBy,
        approved_by_username: approvedByUsername
    });

    if (error) throw error;
}

// ========================================
// 35. EDIT PRODUCT FORM HELPERS
// ========================================

function getEditProductData() {
    const sizesWithQty = getSizesWithQuantities("editSizesGrid");
    return {
        name: editName?.value.trim() || "",
        price: Number(editPrice?.value || 0),
        purchase_price: Number(document.getElementById("editPurchasePrice")?.value || 0),
        old_price: editOldPrice?.value === "" ? null : Number(editOldPrice.value),
        badge: editBadge?.value.trim() || null,
        sizes: sizesWithQty.map(s => s.size),
        sizes_with_quantities: sizesWithQty,
        image: editImageUrl?.value.trim() || null,
        images: [...editImagesList],
        description: editDescription?.value.trim() || ""
    };
}

function validateProductData(data) {
    if (!data.name) {
        alert("اكتب اسم المنتج");
        return false;
    }
    if (!Number.isFinite(data.price) || data.price <= 0) {
        alert("اكتب سعر صحيح للمنتج");
        return false;
    }
    if (!data.sizes || data.sizes.length === 0) {
        alert("اختر مقاس واحد على الأقل");
        return false;
    }
    return true;
}

// ========================================
// 36. EDIT PRODUCT
// ========================================

function prepareEditProduct(productId) {
    const product = getProductById(productId);
    if (!product || !editModal) return;

    editProductId.value = product.id;
    editName.value = product.name || "";
    editPrice.value = product.price ?? "";

    // ✅ سعر الشراء
    const purchasePriceField = document.getElementById("editPurchasePrice");
    if (purchasePriceField) {
        purchasePriceField.value = product.purchase_price ?? "";
    }

    editOldPrice.value = product.old_price ?? "";
    editBadge.value = normalizeBadge(product.badge);
    editDescription.value = product.description || "";
    editImageUrl.value = product.image || "";

    // ✅ عرض صورة المنتج في الـ preview
    if (product.image) {
        showImagePreview(product.image, {
            emptyId: "editImageEmpty",
            previewId: "editImagePreview",
            previewImgId: "editImagePreviewImg"
        });
    } else {
        hideImagePreview({
            emptyId: "editImageEmpty",
            previewId: "editImagePreview"
        });
    }

    const sizesData = getProductSizes(product.id).map(s => ({
        size: s.size,
        stock: s.stock
    }));

    setSizeQuantities("editSizesGrid", sizesData);

    // ✅ تحميل الصور الإضافية
    editImagesList = parseImagesArray(product.images);
    renderMultiImageGrid("edit");

    // ✅ حساب الهامش
    calculateProfitMargin("edit");

    editModal.classList.add("open");
}

function closeEditProductModal() {
    if (!editModal) return;
    editModal.classList.remove("open");
}

if (closeEditModal) {
    closeEditModal.addEventListener("click", closeEditProductModal);
}
if (cancelEditButton) {
    cancelEditButton.addEventListener("click", closeEditProductModal);
}

// ========================================
// 37. CHANGE REQUEST
// ========================================

async function createChangeRequest(product, action, newData) {
    const client = getSupabaseClient();
    if (!client) throw new Error("Supabase غير متصل");

    const requestData = {
        product_id: product.id,
        action: action,
        requested_by: currentAdmin.id,
        requested_by_username: currentAdmin.username || currentAdmin.email || "Admin",
        old_data: getProductSnapshot(product),
        new_data: newData,
        status: "pending"
    };

    const { error } = await client
        .from("product_change_requests")
        .insert(requestData);

    if (error) throw error;
}

// ========================================
// 38. APPLY SIZE CHANGES
// ========================================

async function applySizeChanges(client, productId, newSizesWithQty, oldSizes) {
    const oldSizeMap = {};
    (oldSizes || []).forEach(s => {
        oldSizeMap[String(s.size)] = s;
    });

    const newSizeMap = {};
    newSizesWithQty.forEach(s => {
        newSizeMap[String(s.size)] = s;
    });

    const toDelete = Object.keys(oldSizeMap).filter(sz => !newSizeMap[sz]);
    if (toDelete.length) {
        await client
            .from("product_sizes")
            .delete()
            .eq("product_id", productId)
            .in("size", toDelete);
    }

    for (const item of newSizesWithQty) {
        const sizeKey = String(item.size);
        const existing = oldSizeMap[sizeKey];

        if (existing) {
            if (Number(existing.stock) !== Number(item.quantity)) {
                await client
                    .from("product_sizes")
                    .update({
                        stock: item.quantity,
                        updated_at: new Date().toISOString()
                    })
                    .eq("product_id", productId)
                    .eq("size", item.size);

                await client.from("inventory_movements").insert({
                    product_id: productId,
                    size: String(item.size),
                    movement_type: "adjustment",
                    quantity: item.quantity - Number(existing.stock),
                    previous_stock: Number(existing.stock),
                    new_stock: item.quantity,
                    reason: `تعديل مخزون مقاس ${item.size}`,
                    performed_by: currentAdmin.id,
                    performed_by_username: currentAdmin.username || currentAdmin.email
                });
            }
        } else {
            await client.from("product_sizes").insert({
                product_id: productId,
                size: item.size,
                stock: item.quantity,
                reserved: 0
            });

            if (item.quantity > 0) {
                await client.from("inventory_movements").insert({
                    product_id: productId,
                    size: String(item.size),
                    movement_type: "initial",
                    quantity: item.quantity,
                    previous_stock: 0,
                    new_stock: item.quantity,
                    reason: `إضافة مقاس ${item.size}`,
                    performed_by: currentAdmin.id,
                    performed_by_username: currentAdmin.username || currentAdmin.email
                });
            }
        }
    }
}

// ========================================
// 39. EDIT PRODUCT SUBMIT
// ========================================

if (editProductForm) {
    editProductForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        if (!currentAdmin) return;

        const productId = Number(editProductId.value);
        const product = getProductById(productId);
        if (!product) return;

        const newData = getEditProductData();
        if (!validateProductData(newData)) return;

        saveEditButton.disabled = true;
        saveEditButton.textContent = isManager() ? "جاري الحفظ..." : "جاري الإرسال...";

        try {
            const client = getSupabaseClient();

            if (isManager()) {
                const { error } = await client
                    .from("products")
                    .update({
                        name: newData.name,
                        price: newData.price,
                        purchase_price: newData.purchase_price || 0,
                        old_price: newData.old_price,
                        badge: newData.badge,
                        sizes: newData.sizes,
                        image: newData.image,
                        images: newData.images || [],
                        description: newData.description,
                        updated_by: currentAdmin.id,
                        updated_by_username: currentAdmin.username || currentAdmin.email,
                        updated_at: new Date().toISOString(),
                        updated_user_id: currentAdmin.id,
                        updated_username: currentAdmin.username || currentAdmin.email
                    })
                    .eq("id", product.id);

                if (error) throw error;

                const oldSizes = getProductSizes(product.id);
                await applySizeChanges(
                    client,
                    product.id,
                    newData.sizes_with_quantities,
                    oldSizes
                );

                await createProductChangeLog({
                    productId: product.id,
                    action: "update",
                    oldData: getProductSnapshot(product),
                    newData: newData,
                    performedBy: currentAdmin.id,
                    performedByUsername: currentAdmin.username || currentAdmin.email || "Manager"
                });

                showToast("تم تعديل المنتج بنجاح ✅");
            } else {
                await createChangeRequest(product, "update", newData);
                showToast("تم إرسال الطلب للموافقة ⏳");
            }

            closeEditProductModal();
            await loadAdminProducts();
            await loadApprovalRequests();
        } catch (error) {
            console.error("Edit Product Error:", error);
            alert("حدث خطأ:\n\n" + error.message);
        } finally {
            saveEditButton.disabled = false;
            saveEditButton.textContent = "حفظ التغييرات";
        }
    });
}

// ========================================
// 40. DELETE PRODUCT
// ========================================

async function prepareDeleteProduct(productId) {
    const product = getProductById(productId);
    if (!product) return;

    const confirmed = confirm(`هل تريد حذف المنتج؟\n\n${product.name}`);
    if (!confirmed) return;
    if (!currentAdmin) return;

    try {
        const client = getSupabaseClient();

        if (isManager()) {
            const { error } = await client
                .from("products")
                .delete()
                .eq("id", product.id);
            if (error) throw error;

            await createProductChangeLog({
                productId: product.id,
                action: "delete",
                oldData: getProductSnapshot(product),
                newData: null,
                performedBy: currentAdmin.id,
                performedByUsername: currentAdmin.username || currentAdmin.email || "Manager"
            });

            showToast("تم حذف المنتج بنجاح ✅");
        } else {
            await createChangeRequest(product, "delete", null);
            showToast("تم إرسال طلب الحذف للموافقة ⏳");
        }

        await loadAdminProducts();
        await loadApprovalRequests();
    } catch (error) {
        console.error("Delete Product Error:", error);
        alert("حدث خطأ:\n\n" + error.message);
    }
}

// ========================================
// 41. ADD PRODUCT SUBMIT
// ========================================

if (addProductForm) {
    addProductForm.addEventListener("submit", async function (event) {
        event.preventDefault();
        const client = getSupabaseClient();
        if (!client || !currentAdmin) return;

        const name = addName?.value.trim() || "";
        const price = Number(addPrice?.value || 0);
        const purchasePrice = Number(document.getElementById("purchasePrice")?.value || 0);
        const sizesWithQty = getSizesWithQuantities("sizesGrid");
        const sizes = sizesWithQty.map(s => s.size);
        const totalStock = sizesWithQty.reduce((sum, s) => sum + Number(s.quantity || 0), 0);

        if (!name || !Number.isFinite(price) || price <= 0) {
            alert("يرجى التأكد من إدخال البيانات الصحيحة");
            return;
        }

        if (!Number.isFinite(purchasePrice) || purchasePrice <= 0) {
            alert("يرجى إدخال سعر الشراء (التكلفة) بشكل صحيح");
            return;
        }

        if (purchasePrice >= price) {
            const ok = confirm(
                "⚠️ تنبيه: سعر الشراء أكبر من أو يساوي سعر البيع!\n\n" +
                "ده معناه إنك مش هتكسب أي ربح من المنتج ده.\n\n" +
                "هل تريد المتابعة؟"
            );
            if (!ok) return;
        }

        if (sizes.length === 0) {
            alert("اختر مقاس واحد على الأقل");
            return;
        }

        // ✅ الكميات اختيارية — يُسمح بـ 0

        addSubmitButton.disabled = true;
        addSubmitButton.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري الإضافة...';

        try {
            // ✅ توليد كود الصنف تلقائيًا
            const { data: newSku, error: skuError } = await client.rpc("generate_product_sku");
            if (skuError) throw new Error("فشل توليد كود الصنف: " + skuError.message);

            // ✅ توليد الباركود تلقائيًا
            const { data: newBarcode, error: barcodeError } = await client.rpc("generate_product_barcode");
            if (barcodeError) throw new Error("فشل توليد الباركود: " + barcodeError.message);

            const productData = {
                name,
                sku: newSku,
                barcode: newBarcode,
                price,
                purchase_price: purchasePrice,
                old_price: addOldPrice?.value === "" ? null : Number(addOldPrice.value),
                badge: addBadge?.value.trim() || null,
                sizes: sizes,
                image: addImageUrl?.value.trim() || null,
                images: [...addImagesList],
                description: addDescription?.value.trim() || "",
                created_by: currentAdmin.id,
                created_by_username: currentAdmin.username || currentAdmin.email,
                created_user_id: currentAdmin.id,
                created_username: currentAdmin.username || currentAdmin.email
            };

            const { data: insertedProduct, error } = await client
                .from("products")
                .insert(productData)
                .select("id, name, price, old_price, badge, sizes, image, images, created_at, description, sku, barcode, low_stock_threshold")
                .single();

            if (error) throw error;
            insertedProduct.purchase_price = purchasePrice;

            const sizeRows = sizesWithQty.map(item => ({
                product_id: insertedProduct.id,
                size: item.size,
                stock: Number(item.quantity || 0),
                reserved: 0
            }));

            if (sizeRows.length) {
                const { error: sizesError } = await client
                    .from("product_sizes")
                    .insert(sizeRows);
                if (sizesError) {
                    console.warn("Size insert failed:", sizesError);
                }
            }

            for (const item of sizesWithQty) {
                if (Number(item.quantity) > 0) {
                    try {
                        await client.from("inventory_movements").insert({
                            product_id: insertedProduct.id,
                            size: String(item.size),
                            movement_type: "initial",
                            quantity: Number(item.quantity),
                            previous_stock: 0,
                            new_stock: Number(item.quantity),
                            reason: `رصيد افتتاحي - مقاس ${item.size}`,
                            performed_by: currentAdmin.id,
                            performed_by_username: currentAdmin.username || currentAdmin.email
                        });
                    } catch (e) {
                        console.warn("Movement insert failed:", e);
                    }
                }
            }

            await createProductChangeLog({
                productId: insertedProduct.id,
                action: "create",
                oldData: null,
                newData: getProductSnapshot(insertedProduct),
                performedBy: currentAdmin.id,
                performedByUsername: currentAdmin.username || currentAdmin.email || "Admin"
            });

            showToast("تم إضافة المنتج بنجاح ✅");
            addProductModal?.classList.remove("open");
            addProductForm.reset();
            resetSizesGrid("sizesGrid");
            addImagesList = [];
            renderMultiImageGrid("add");
            await loadAdminProducts();
        } catch (error) {
            console.error(error);
            alert("حدث خطأ:\n\n" + error.message);
        } finally {
            addSubmitButton.disabled = false;
            addSubmitButton.innerHTML = '<i class="fa-solid fa-check"></i> إضافة المنتج';
        }
    });
}

// ========================================
// 42. INVENTORY
// ========================================

async function loadInventory() {
    const client = getSupabaseClient();
    if (!client) return;

    const listEl = document.getElementById("inventoryList");
    if (!listEl) return;

    listEl.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;">جاري التحميل...</td></tr>`;

    if (!adminProducts.length) {
        await loadAdminProducts();
    }

    const totalProducts = adminProducts.length;
    const totalStock = adminProducts.reduce((s, p) => s + getProductTotalStock(p), 0);
    const totalReserved = adminProducts.reduce((s, p) => s + getProductReservedTotal(p), 0);
    // ✅ عدد المنتجات اللي حالتها low فقط (مش out)
    const lowStockCount = adminProducts.filter(p => {
        return getStockStatus(p) === "low";
    }).length;

    // ✅ عدد المنتجات اللي حالتها out فقط
    const outStockCount = adminProducts.filter(p => {
        return getStockStatus(p) === "out";
    }).length;

    // ✅ التنبيه الذكي بيجمع الاتنين
    const lowStock = lowStockCount + outStockCount;

    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    set("invTotalProducts", totalProducts);
    set("invTotalStock", totalStock.toLocaleString("en-US"));
    set("invTotalReserved", totalReserved.toLocaleString("en-US"));
    set("invLowStock", lowStock);

    const countAll = document.getElementById("invCountAll");
    const countLow = document.getElementById("invCountLow");
    const countOut = document.getElementById("invCountOut");

    if (countAll) countAll.textContent = totalProducts;
    if (countLow) countLow.textContent = lowStockCount;
    if (countOut) countOut.textContent = outStockCount;

    renderInventoryList();

    // ✅ تشغيل callback لو موجود
    if (typeof postLoadCallback === "function") {
        const cb = postLoadCallback;
        postLoadCallback = null;
        setTimeout(cb, 0);
    }
}

function renderInventoryList() {
    const listEl = document.getElementById("inventoryList");
    if (!listEl) return;

    let filtered = [...adminProducts];

    if (inventorySearchTerm) {
        const term = inventorySearchTerm.toLowerCase();
        filtered = filtered.filter(p =>
            String(p.name || "").toLowerCase().includes(term) ||
            String(p.sku || "").toLowerCase().includes(term)
        );
    }

    const cf = inventoryColumnFilters;
    if (cf.sku) {
        filtered = filtered.filter(p =>
            String(p.sku || "").toLowerCase().includes(cf.sku.trim().toLowerCase())
        );
    }
    if (cf.name) {
        filtered = filtered.filter(p =>
            String(p.name || "").toLowerCase().includes(cf.name.trim().toLowerCase())
        );
    }
    if (cf.available) {
        filtered = filtered.filter(p =>
            String(getAvailableStock(p)).includes(cf.available.trim())
        );
    }
    if (cf.reserved) {
        filtered = filtered.filter(p =>
            String(getProductReservedTotal(p)).includes(cf.reserved.trim())
        );
    }

    if (currentInventoryFilter === "low") {
        filtered = filtered.filter(p => getStockStatus(p) === "low");
    } else if (currentInventoryFilter === "out") {
        filtered = filtered.filter(p => getStockStatus(p) === "out");
    }

    if (!filtered.length) {
        listEl.innerHTML = `
            <tr>
                <td colspan="7" style="text-align:center;padding:30px;color:#64748b;">
                    لا توجد منتجات مطابقة
                </td>
            </tr>
        `;
        return;
    }

    filtered.sort((a, b) => getAvailableStock(a) - getAvailableStock(b));

    listEl.innerHTML = filtered.map(product => {
        const available = getAvailableStock(product);
        const reserved = getProductReservedTotal(product);
        const total = getProductTotalStock(product);
        const status = getStockStatus(product);

        const barClass = status === "good" ? "good"
            : status === "low" ? "medium" : "low";

        const max = Math.max(total, 20);
        const percent = total > 0 ? Math.min(100, (available / max) * 100) : 0;

        const sizes = getProductSizes(product.id).sort((a, b) => Number(a.size) - Number(b.size));
        const sizesHTML = sizes.length
            ? `<div class="sizes-wrapper">${sizes.map(s => {
                const avail = Math.max(0, Number(s.stock) - Number(s.reserved));
                const cls = avail === 0 ? "out" : (avail <= 3 ? "low" : "good");
                return `
                    <span class="size-chip ${cls}" title="مقاس ${escapeAdminHTML(s.size)}: ${avail} متاح من ${s.stock}">
                        <span class="size-chip-num">${escapeAdminHTML(s.size)}</span>
                        <span class="size-chip-sep"></span>
                        <span class="size-chip-qty">${avail}</span>
                    </span>
                `;
            }).join("")}</div>`
            : `<span style="color:#cbd5e1;font-size:11px;">لا توجد مقاسات</span>`;

        return `
            <tr>
                <td>
                    ${product.sku ? `
                        <span class="sku-badge">${escapeAdminHTML(product.sku)}</span>
                    ` : "-"}
                </td>
                <td>
                    ${product.image ? `
                        <img src="${escapeAdminHTML(product.image)}"
                            style="width:50px;height:50px;object-fit:cover;border-radius:10px;border:1px solid #e5e7eb;">
                    ` : `
                        <div style="width:50px;height:50px;border-radius:10px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;color:#94a3b8;">
                            <i class="fa-solid fa-image"></i>
                        </div>
                    `}
                </td>
                <td>
                    <strong>${escapeAdminHTML(product.name)}</strong>
                    <div style="margin-top:6px;">${sizesHTML}</div>
                </td>
                <td>
                    <div style="font-weight:800;font-size:16px;color:${status === "out" ? "#dc2626" : status === "low" ? "#d97706" : "#16a34a"};">
                        ${available}
                    </div>
                    <div class="stock-bar">
                        <div class="stock-bar-fill ${barClass}" style="width:${percent}%"></div>
                    </div>
                </td>
                <td>
                    ${reserved > 0
                        ? `<span style="background:#fef3c7;color:#92400e;padding:3px 8px;border-radius:6px;font-weight:700;">${reserved}</span>`
                        : `<span style="color:#cbd5e1;">0</span>`}
                </td>
                <td><strong>${total}</strong></td>
                <td>
                    <button type="button" onclick="openAdjustStockModal(${Number(product.id)})"
                        style="border:none;background:#2563eb;color:#fff;border-radius:8px;padding:8px 12px;cursor:pointer;font-weight:700;font-size:12px;">
                        <i class="fa-solid fa-plus-minus"></i>
                        تعديل
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

function filterInventory(filter, btnEl) {
    currentInventoryFilter = filter;

    document.querySelectorAll(".inv-filter-chip").forEach(b => {
        b.classList.remove("active");
    });
    btnEl?.classList.add("active");

    renderInventoryList();
}

// ========================================
// 43. MOVEMENTS
// ========================================

async function loadMovements() {
    const client = getSupabaseClient();
    if (!client) return;

    const listEl = document.getElementById("movementsList");
    if (!listEl) return;

    listEl.innerHTML = `
        <div class="empty-state">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <p>جاري التحميل...</p>
        </div>
    `;

    try {
        const { data, error } = await client
            .from("inventory_movements")
            .select("*")
            .order("created_at", { ascending: false })
            .limit(20);

        if (error) throw error;

        inventoryMovements = data || [];
        renderMovements();
    } catch (error) {
        console.error("Load Movements Error:", error);
        listEl.innerHTML = `
            <div class="empty-state" style="color:#dc2626;">
                <i class="fa-solid fa-circle-exclamation"></i>
                <p>تعذر تحميل الحركات</p>
                <small>${escapeAdminHTML(error.message)}</small>
            </div>
        `;
    }
}

function renderMovements() {
    const listEl = document.getElementById("movementsList");
    if (!listEl) return;

    if (!inventoryMovements.length) {
        listEl.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-box-open"></i>
                <p>لا توجد حركات بعد</p>
            </div>
        `;
        return;
    }

    const typeLabels = {
        purchase: "شراء",
        sale: "بيع",
        damage: "تلف",
        adjustment: "تسوية",
        initial: "رصيد افتتاحي",
        return: "مرتجع"
    };

    listEl.innerHTML = inventoryMovements.map(m => {
        const product = getProductById(m.product_id);
        const isPositive = m.quantity > 0;
        const iconClass = m.movement_type === "sale"
            ? "out"
            : m.movement_type === "damage"
                ? "out"
                : isPositive ? "in" : "adjust";

        const icon = m.movement_type === "sale" ? "fa-cart-shopping"
            : m.movement_type === "damage" ? "fa-triangle-exclamation"
            : m.movement_type === "purchase" ? "fa-truck-ramp-box"
            : m.movement_type === "initial" ? "fa-flag"
            : "fa-sliders";

        return `
            <div class="movement-item">
                <div class="movement-icon ${iconClass}">
                    <i class="fa-solid ${icon}"></i>
                </div>
                <div class="movement-info">
                    <h4>${escapeAdminHTML(product?.name || "منتج محذوف")}</h4>
                    <p>
                        ${escapeAdminHTML(typeLabels[m.movement_type] || m.movement_type)}
                        ${m.reason ? ` · ${escapeAdminHTML(m.reason)}` : ""}
                        · ${escapeAdminHTML(m.performed_by_username || "system")}
                        · ${formatRelative(m.created_at)}
                    </p>
                </div>
                <div class="movement-change ${isPositive ? "positive" : "negative"}">
                    ${isPositive ? "+" : ""}${m.quantity}
                </div>
            </div>
        `;
    }).join("");
}
// ========================================
// ADJUST REASON OPTIONS (جديد)
// ========================================

const ADJUST_REASON_OPTIONS = {
    purchase: [
        "دفعة جديدة من المورد",
        "إعادة تعبئة مخزون",
        "تعويض مورد",
        "سبب آخر"
    ],
    adjustment: [
        "تسوية جرد",
        "تصحيح خطأ في التسجيل",
        "مرتجع من عميل (يدوي)",
        "سبب آخر"
    ],
    damage: [
        "تلف في المخزن",
        "تلف في النقل",
        "عيب مصنعي",
        "سبب آخر"
    ],
    return: [
        "استرجاع من عميل",
        "استرجاع من شركة الشحن",
        "سبب آخر"
    ]
};

// ✅ تعبئة قائمة الأسباب حسب نوع الحركة
function populateAdjustReasonOptions(type) {
    const select = document.getElementById("adjustReasonSelect");
    const customGroup = document.getElementById("adjustReasonCustomGroup");
    const customInput = document.getElementById("adjustReasonCustom");
    
    if (!select) return;
    
    const options = ADJUST_REASON_OPTIONS[type] || [];
    
    select.innerHTML = '<option value="">اختر السبب</option>' +
        options.map(o => 
            `<option value="${escapeAdminHTML(o)}">${escapeAdminHTML(o)}</option>`
        ).join("");
    
    if (customGroup) customGroup.style.display = "none";
    if (customInput) {
        customInput.value = "";
        customInput.required = false;
    }
}

// ✅ التعامل مع اختيار "سبب آخر"
function onAdjustReasonChange() {
    const select = document.getElementById("adjustReasonSelect");
    const customGroup = document.getElementById("adjustReasonCustomGroup");
    const customInput = document.getElementById("adjustReasonCustom");
    
    if (!select || !customGroup || !customInput) return;
    
    if (select.value === "سبب آخر") {
        customGroup.style.display = "block";
        customInput.required = true;
        customInput.focus();
    } else {
        customGroup.style.display = "none";
        customInput.required = false;
        customInput.value = "";
    }
}

window.populateAdjustReasonOptions = populateAdjustReasonOptions;
window.onAdjustReasonChange = onAdjustReasonChange;
// ========================================
// BATCH PURCHASE (جديد)
// ========================================

// ✅ رندر جدول المقاسات
function renderBatchSizesTable() {
    const body = document.getElementById("batchSizesBody");
    if (!body || !currentAdjustProduct) return;

    const sizes = getProductSizes(currentAdjustProduct.id)
        .sort((a, b) => Number(a.size) - Number(b.size));

    if (!sizes.length) {
        body.innerHTML = `
            <tr>
                <td colspan="4" style="text-align:center;padding:20px;color:#94a3b8;">
                    لا توجد مقاسات لهذا المنتج
                </td>
            </tr>
        `;
        return;
    }

    body.innerHTML = sizes.map(s => {
        const stock = Number(s.stock || 0);
        const reserved = Number(s.reserved || 0);
        const available = Math.max(0, stock - reserved);

        return `
            <tr data-size="${escapeAdminHTML(s.size)}">
                <td>
                    <input type="checkbox" class="batch-size-check" 
                        data-size="${escapeAdminHTML(s.size)}"
                        onchange="onBatchSizeToggle(this)">
                </td>
                <td>
                    <div style="font-weight:800;font-size:16px;color:#111;">
                        ${escapeAdminHTML(s.size)}
                    </div>
                    <div style="font-size:10px;color:#94a3b8;font-weight:700;margin-top:2px;">
                        الحالي: ${available}
                    </div>
                </td>
                <td>
                    <input type="number" 
                        class="batch-qty-input" 
                        data-size="${escapeAdminHTML(s.size)}"
                        min="0" step="1" value="0"
                        disabled
                        oninput="updateBatchPreview()">
                </td>
                <td>
                    <span class="batch-row-unit-price" data-size="${escapeAdminHTML(s.size)}">—</span>
                </td>
            </tr>
        `;
    }).join("");

    updateBatchPreview();
}

// ✅ عند تفعيل/إلغاء checkbox
function onBatchSizeToggle(checkbox) {
    const size = checkbox.dataset.size;
    const row = checkbox.closest("tr");
    const qtyInput = row?.querySelector(".batch-qty-input");

    if (!qtyInput) return;

    if (checkbox.checked) {
        qtyInput.disabled = false;
        qtyInput.value = "1";
        qtyInput.focus();
        qtyInput.select();
    } else {
        qtyInput.disabled = true;
        qtyInput.value = "0";
    }

    updateBatchPreview();
}

// ✅ تحديث الحسابات اللحظية
function updateBatchPreview() {
    const rows = document.querySelectorAll("#batchSizesBody tr");
    let totalQty = 0;

    rows.forEach(row => {
        const checkbox = row.querySelector(".batch-size-check");
        const qtyInput = row.querySelector(".batch-qty-input");
        const priceEl = row.querySelector(".batch-row-unit-price");

        if (!checkbox || !qtyInput || !priceEl) return;

        if (checkbox.checked) {
            const qty = parseInt(qtyInput.value || "0", 10) || 0;
            if (qty > 0) {
                totalQty += qty;
            }
        }
    });

    // تحديث إجمالي القطع
    const qtyEl = document.getElementById("batchTotalQty");
    if (qtyEl) qtyEl.textContent = totalQty;

    // حساب سعر القطعة
    const totalPriceInput = document.getElementById("batchTotalPrice");
    const totalPrice = Number(totalPriceInput?.value || 0);
    const unitPriceBox = document.getElementById("batchUnitPriceBox");
    const unitPriceEl = document.getElementById("batchUnitPrice");

    let unitPrice = 0;
    if (totalQty > 0 && totalPrice > 0) {
        unitPrice = totalPrice / totalQty;

        if (unitPriceBox) unitPriceBox.style.display = "flex";
        if (unitPriceEl) {
            // ✅ العرض بـ 2 خانات عشرية، الحساب بالقيمة الكاملة
            unitPriceEl.textContent = `${unitPrice.toFixed(2)} ج`;
        }
    } else {
        if (unitPriceBox) unitPriceBox.style.display = "none";
    }

    // تحديث سعر القطعة في كل صف
    rows.forEach(row => {
        const checkbox = row.querySelector(".batch-size-check");
        const qtyInput = row.querySelector(".batch-qty-input");
        const priceEl = row.querySelector(".batch-row-unit-price");

        if (!checkbox || !qtyInput || !priceEl) return;

        if (checkbox.checked && totalQty > 0 && totalPrice > 0) {
            const qty = parseInt(qtyInput.value || "0", 10) || 0;
            if (qty > 0) {
                const rowTotal = unitPrice * qty;
                priceEl.innerHTML = `
                    <div style="font-weight:800;color:#16a34a;font-size:14px;">
                        ${unitPrice.toFixed(2)} ج
                    </div>
                    <div style="font-size:10px;color:#94a3b8;font-weight:700;margin-top:2px;">
                        إجمالي: ${rowTotal.toFixed(2)} ج
                    </div>
                `;
            } else {
                priceEl.textContent = "—";
            }
        } else {
            priceEl.textContent = "—";
        }
    });
}

// ✅ التعامل مع "سبب آخر" في الدفعة
function onBatchReasonChange() {
    const select = document.getElementById("batchReasonSelect");
    const customGroup = document.getElementById("batchReasonCustomGroup");
    const customInput = document.getElementById("batchReasonCustom");

    if (!select || !customGroup || !customInput) return;

    if (select.value === "سبب آخر") {
        customGroup.style.display = "block";
        customInput.required = true;
        customInput.focus();
    } else {
        customGroup.style.display = "none";
        customInput.required = false;
        customInput.value = "";
    }
}

// ✅ حفظ الدفعة
async function saveBatchPurchase() {
    if (!currentAdjustProduct) return;

    const client = getSupabaseClient();
    if (!client) return;

    const productId = currentAdjustProduct.id;

    // ✅ جمع المقاسات المختارة
    const items = [];
    const rows = document.querySelectorAll("#batchSizesBody tr");

    rows.forEach(row => {
        const checkbox = row.querySelector(".batch-size-check");
        const qtyInput = row.querySelector(".batch-qty-input");

        if (!checkbox || !qtyInput) return;

        if (checkbox.checked) {
            const qty = parseInt(qtyInput.value || "0", 10) || 0;
            if (qty > 0) {
                items.push({
                    size: checkbox.dataset.size,
                    quantity: qty
                });
            }
        }
    });

    // ✅ Validation
    if (!items.length) {
        alert("اختر مقاس واحد على الأقل واكتب الكمية");
        return;
    }

    const totalPrice = Number(document.getElementById("batchTotalPrice")?.value || 0);
    if (!totalPrice || totalPrice <= 0) {
        alert("اكتب المبلغ الإجمالي المدفوع");
        document.getElementById("batchTotalPrice")?.focus();
        return;
    }

    // ✅ السبب
    const reasonSelect = document.getElementById("batchReasonSelect");
    const reasonCustom = document.getElementById("batchReasonCustom");
    let reason = reasonSelect?.value?.trim() || "";

    if (reason === "سبب آخر") {
        reason = reasonCustom?.value?.trim() || "";
    }

    if (!reason) {
        alert("اختر السبب");
        return;
    }

    const notes = document.getElementById("batchNotes")?.value?.trim() || "";

    // ✅ تأكيد
    const totalQty = items.reduce((s, i) => s + i.quantity, 0);
    const unitPrice = totalPrice / totalQty;

    const confirmed = confirm(
        `هل تريد تأكيد شراء ${totalQty} قطعة بمبلغ ${totalPrice.toLocaleString("en-US")} ج؟\n\n` +
        `سعر القطعة: ${unitPrice.toFixed(2)} ج`
    );

    if (!confirmed) return;

    // ✅ التنفيذ
    const btn = document.getElementById("saveBatchBtn");
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري الحفظ...';

    try {
        const { data, error } = await client.rpc("purchase_batch", {
            p_product_id: productId,
            p_items: items,
            p_total_price: totalPrice,
            p_reason: reason,
            p_notes: notes || null
        });

        if (error) throw error;
        if (!data?.success) throw new Error("فشل الحفظ");

        showToast(`تم شراء ${data.total_quantity} قطعة بسعر قطعة ${Number(data.unit_cost).toFixed(2)} ج ✅`);

        closeAdjustStockModalFn();

        await loadAdminProducts();
        await loadInventory();
        await loadMovements();
    } catch (error) {
        console.error("Batch Purchase Error:", error);
        alert("فشل الحفظ:\n\n" + error.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> تأكيد الشراء';
    }
}

window.onBatchSizeToggle = onBatchSizeToggle;
window.updateBatchPreview = updateBatchPreview;
window.onBatchReasonChange = onBatchReasonChange;
window.saveBatchPurchase = saveBatchPurchase;
// ========================================
// 44. ADJUST STOCK MODAL
// ========================================

function openAdjustStockModal(productId) {
    const product = getProductById(productId);
    if (!product) return;

    currentAdjustProduct = product;
    currentAdjustType = "purchase";

    document.querySelectorAll(".movement-type-tab").forEach(t => {
        t.classList.remove("active");
    });
    document.querySelector('.movement-type-tab[data-type="purchase"]')?.classList.add("active");

    document.getElementById("adjustProductName").textContent = product.name;
    document.getElementById("adjustProductSku").textContent = product.sku || "-";

    document.getElementById("adjustProductId").value = product.id;
    document.getElementById("adjustMovementType").value = "purchase";

    // ✅ إظهار الفورم العادي + إخفاء الدفعة (افتراضيًا)
    const singleForm = document.getElementById("adjustStockForm");
    const batchForm = document.getElementById("batchPurchaseForm");
    if (singleForm) singleForm.style.display = "block";
    if (batchForm) batchForm.style.display = "none";

    const sizeSelect = document.getElementById("adjustSizeSelect");
    const productSizes = getProductSizes(product.id)
        .sort((a, b) => Number(a.size) - Number(b.size));

    if (sizeSelect) {
        sizeSelect.innerHTML = '<option value="">اختر المقاس</option>' +
            productSizes.map(s => {
                const avail = Math.max(0, Number(s.stock) - Number(s.reserved));
                return `<option value="${escapeAdminHTML(s.size)}">
                    مقاس ${escapeAdminHTML(s.size)} (متاح: ${avail})
                </option>`;
            }).join("");
    }

    document.getElementById("adjustQuantityLabel").textContent = "الكمية المضافة *";
    document.getElementById("adjustQuantity").value = "";
    document.getElementById("adjustQuantity").min = "1";
    document.getElementById("adjustNotes").value = "";

    // ✅ تنظيف حقل سعر الشراء
    const costInput = document.getElementById("adjustUnitCost");
    if (costInput) {
        costInput.value = "";
        costInput.required = false;
    }

    // ✅ إخفاء الحقل افتراضيًا (هنظهره في selectMovementType)
    const costGroup = document.getElementById("adjustUnitCostGroup");
    if (costGroup) costGroup.style.display = "none";

    // ✅ نحمّل أسباب "شراء" افتراضيًا
    populateAdjustReasonOptions("purchase");

    // ✅ نظهر حقل سعر الشراء (لأن الافتراضي "شراء")
    if (currentAdjustProduct) {
        const product = getProductById(currentAdjustProduct.id);
        if (product?.purchase_price && Number(product.purchase_price) > 0 && costInput) {
            costInput.value = product.purchase_price;
        }
        if (costGroup) costGroup.style.display = "block";
        if (costInput) costInput.required = true;
    }

    updateAdjustPreview();

    adjustStockModal.classList.add("open");
}
// ✅ فتح مودال المخزون على تاب شراء دفعة مباشرة
function openBatchPurchaseModal(productId) {
    // نفتح مودال المخزون عادي الأول
    openAdjustStockModal(productId);

    // بعدين نضغط على تاب "شراء دفعة"
    setTimeout(() => {
        const batchTab = document.querySelector('.movement-type-tab[data-type="purchase_batch"]');
        if (batchTab) {
            batchTab.click();
        }
    }, 50);
}

window.openBatchPurchaseModal = openBatchPurchaseModal;

function closeAdjustStockModalFn() {
    adjustStockModal?.classList.remove("open");
    currentAdjustProduct = null;
}

function selectMovementType(type, btnEl) {
    currentAdjustType = type;

    document.querySelectorAll(".movement-type-tab").forEach(t => {
        t.classList.remove("active");
    });
    btnEl?.classList.add("active");

    document.getElementById("adjustMovementType").value = type;

    const label = document.getElementById("adjustQuantityLabel");
    const input = document.getElementById("adjustQuantity");

    if (type === "purchase") {
        label.textContent = "الكمية المضافة *";
        input.min = "1";
    } else if (type === "damage") {
        label.textContent = "الكمية التالفة *";
        input.min = "1";
    } else if (type === "return") {
        label.textContent = "الكمية المسترجعة *";
        input.min = "1";
    } else {
        label.textContent = "الكمية (موجب = إضافة، سالب = خصم) *";
        input.min = "";
    }

    // ✅ إظهار/إخفاء حقل سعر الشراء
    const unitCostGroup = document.getElementById("adjustUnitCostGroup");
    const unitCostInput = document.getElementById("adjustUnitCost");
    const unitCostLabel = document.getElementById("adjustUnitCostLabel");

    if (unitCostGroup && unitCostInput && unitCostLabel) {
        if (type === "purchase") {
            // شراء → إجباري
            unitCostGroup.style.display = "block";
            unitCostInput.required = true;
            unitCostLabel.textContent = "سعر الشراء للوحدة *";
            unitCostInput.value = "";

            // ✅ نملأه تلقائيًا من purchase_price بتاع المنتج لو موجود
            if (currentAdjustProduct) {
                const product = getProductById(currentAdjustProduct.id);
                if (product?.purchase_price && Number(product.purchase_price) > 0) {
                    unitCostInput.value = product.purchase_price;
                }
            }
        } else if (type === "return") {
            // مرتجع → اختياري
            unitCostGroup.style.display = "block";
            unitCostInput.required = false;
            unitCostLabel.textContent = "سعر الشراء للوحدة (اختياري)";
            unitCostInput.value = "";

            // ✅ نملأه من purchase_price برضو
            if (currentAdjustProduct) {
                const product = getProductById(currentAdjustProduct.id);
                if (product?.purchase_price && Number(product.purchase_price) > 0) {
                    unitCostInput.value = product.purchase_price;
                }
            }
        } else {
            // تسوية أو تلف → مخفي
            unitCostGroup.style.display = "none";
            unitCostInput.required = false;
            unitCostInput.value = "";
        }
    }

    // ✅ إظهار/إخفاء قسم شراء دفعة
    const batchForm = document.getElementById("batchPurchaseForm");
    const singleForm = document.getElementById("adjustStockForm");

    if (type === "purchase_batch") {
        // إخفاء الفورم العادي + إظهار الدفعة
        if (singleForm) singleForm.style.display = "none";
        if (batchForm) batchForm.style.display = "block";

        // رندر الجدول
        renderBatchSizesTable();

        // تصفير المبلغ
        const priceInput = document.getElementById("batchTotalPrice");
        if (priceInput) priceInput.value = "";

        const reasonSelect = document.getElementById("batchReasonSelect");
        if (reasonSelect) reasonSelect.value = "";

        const reasonCustomGroup = document.getElementById("batchReasonCustomGroup");
        if (reasonCustomGroup) reasonCustomGroup.style.display = "none";

        const notesField = document.getElementById("batchNotes");
        if (notesField) notesField.value = "";

        const unitPriceBox = document.getElementById("batchUnitPriceBox");
        if (unitPriceBox) unitPriceBox.style.display = "none";
    } else {
        // إظهار الفورم العادي + إخفاء الدفعة
        if (singleForm) singleForm.style.display = "block";
        if (batchForm) batchForm.style.display = "none";

        // ✅ نحدّث قائمة الأسباب حسب النوع
        populateAdjustReasonOptions(type);

        updateAdjustPreview();
    }
}

function updateAdjustPreview() {
    if (!currentAdjustProduct) return;

    const sizeSelect = document.getElementById("adjustSizeSelect");
    const selectedSize = sizeSelect?.value;

    let current = 0;
    if (selectedSize) {
        const sizeData = getSizeData(currentAdjustProduct.id, selectedSize);
        current = sizeData ? Number(sizeData.stock) : 0;
    }

    const qtyVal = parseInt(adjustQuantity.value || "0", 10);
    let change = 0;

    if (!isNaN(qtyVal)) {
        if (currentAdjustType === "purchase" || currentAdjustType === "return") {
            change = Math.abs(qtyVal); // ✅ إضافة (شراء أو مرتجع)
        } else if (currentAdjustType === "damage") {
            change = -Math.abs(qtyVal); // ✅ خصم (تلف)
        } else {
            change = qtyVal; // ✅ تسوية (بإشارته)
        }
    }

    const newVal = Math.max(0, current + change);

    document.getElementById("adjustFrom").textContent = current;
    const toEl = document.getElementById("adjustTo");
    toEl.textContent = newVal;
    toEl.classList.toggle("decrease", change < 0);
}

adjustQuantity?.addEventListener("input", updateAdjustPreview);

if (closeAdjustStockModal) {
    closeAdjustStockModal.addEventListener("click", closeAdjustStockModalFn);
}
if (cancelAdjustBtn) {
    cancelAdjustBtn.addEventListener("click", closeAdjustStockModalFn);
}

if (adjustStockForm) {
    adjustStockForm.addEventListener("submit", async function (e) {
        e.preventDefault();

        if (!currentAdjustProduct) return;

        const client = getSupabaseClient();
        if (!client) return;

        const productId = currentAdjustProduct.id;
        const size = document.getElementById("adjustSizeSelect")?.value;
        const type = currentAdjustType;
        const qtyVal = parseInt(adjustQuantity.value || "0", 10);
        const notes = adjustNotes.value.trim();

        // ✅ قراءة السبب من القائمة
        const reasonSelect = document.getElementById("adjustReasonSelect");
        const reasonCustom = document.getElementById("adjustReasonCustom");
        let reason = reasonSelect?.value?.trim() || "";

        if (reason === "سبب آخر") {
            reason = reasonCustom?.value?.trim() || "";
        }

        // ✅ قراءة سعر الشراء (لو النوع شراء أو مرتجع)
        let unitCost = null;
        if (type === "purchase" || type === "return") {
            const costInput = document.getElementById("adjustUnitCost");
            const costVal = Number(costInput?.value || 0);

            if (type === "purchase" && costVal <= 0) {
                alert("اكتب سعر الشراء للوحدة");
                costInput?.focus();
                return;
            }

            if (costVal > 0) {
                unitCost = costVal;
            }
        }

        if (!size) {
            alert("اختر المقاس");
            return;
        }

        if (isNaN(qtyVal) || qtyVal === 0) {
            alert("اكتب كمية صحيحة");
            return;
        }

        if (!reason) {
            alert("اكتب السبب");
            return;
        }

        let change = 0;
        if (type === "purchase" || type === "return") change = Math.abs(qtyVal);
        else if (type === "damage") change = -Math.abs(qtyVal);
        else change = qtyVal;

        const saveBtn = document.getElementById("saveAdjustBtn");
        saveBtn.disabled = true;
        saveBtn.textContent = "جاري الحفظ...";

        try {
            const { error } = await client.rpc("adjust_stock", {
                p_product_id: productId,
                p_size: size,
                p_quantity_change: change,
                p_movement_type: type,
                p_reason: reason,
                p_notes: notes || null,
                p_unit_cost: unitCost
            });

            if (error) throw error;

            showToast("تم تعديل المخزون بنجاح ✅");
            closeAdjustStockModalFn();

            await loadAdminProducts();
            await loadInventory();
            await loadMovements();
        } catch (error) {
            console.error("Adjust Stock Error:", error);
            alert("فشل التعديل:\n\n" + error.message);
        } finally {
            saveBtn.disabled = false;
            saveBtn.textContent = "تأكيد التعديل";
        }
    });
}

// ========================================
// 45. APPROVAL REQUESTS
// ========================================

async function loadApprovalRequests() {
    const client = getSupabaseClient();
    if (!client || !approvalRequests) return;

    approvalRequests.innerHTML = `
        <div style="text-align:center;padding:30px;color:#64748b;">
            جاري تحميل طلبات الموافقة...
        </div>
    `;

    try {
        const { data, error } = await client
            .from("product_change_requests")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        adminApprovalRequests = data || [];
        window.adminApprovalRequests = adminApprovalRequests;

        const pendingCount = adminApprovalRequests.filter(
            request => request.status === "pending"
        ).length;

        if (dashStatPending) {
            dashStatPending.textContent = pendingCount;
        }

        if (dashPendingCard) {
            dashPendingCard.style.display = "";
        }

        if (sidebarPendingBadge) {
            if (pendingCount > 0) {
                sidebarPendingBadge.textContent = pendingCount;
                sidebarPendingBadge.style.display = "inline-block";
            } else {
                sidebarPendingBadge.style.display = "none";
            }
        }

        renderApprovalRequests();
    } catch (error) {
        console.error("Approval Requests Error:", error);
        approvalRequests.innerHTML = `
            <div style="text-align:center;padding:30px;color:#dc2626;">
                حدث خطأ أثناء تحميل طلبات الموافقة
                <br>
                <small>${escapeAdminHTML(error.message)}</small>
            </div>
        `;
    }
}

function filterApprovalRequests(status, button) {
    currentApprovalFilter = status;
    document.querySelectorAll(".approval-filter-modern button").forEach(btn => {
        btn.classList.remove("active");
    });
    if (button) button.classList.add("active");
    renderApprovalRequests();
}

function renderApprovalRequests() {
    if (!approvalRequests) return;

    let requests = adminApprovalRequests;
    if (currentApprovalFilter !== "all") {
        requests = requests.filter(r => r.status === currentApprovalFilter);
    }

    if (!requests.length) {
        approvalRequests.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-check-circle"></i>
                <div>لا توجد طلبات في هذه القائمة</div>
            </div>
        `;
        return;
    }

    approvalRequests.innerHTML = requests.map(r => buildApprovalCard(r)).join("");
}

function buildApprovalCard(request) {
    const actionText = request.action === "update"
        ? "تعديل منتج"
        : request.action === "delete" ? "حذف منتج" : request.action;

    const statusText = request.status === "pending"
        ? "في انتظار الموافقة"
        : request.status === "approved" ? "تمت الموافقة" : "مرفوض";

    const statusClass = request.status === "pending"
        ? "status-waiting"
        : request.status === "approved" ? "status-approved" : "status-rejected";

    const product = getProductById(request.product_id);

    const productName = request.new_data?.name ||
        request.old_data?.name ||
        product?.name ||
        `المنتج #${request.product_id}`;

    const canApprove = isManager() && request.status === "pending";

    return `
        <div class="request-card">
            <div class="request-header">
                <div>
                    <div class="request-title">
                        ${escapeAdminHTML(actionText)} - طلب #${escapeAdminHTML(request.id)}
                    </div>
                    <div style="color:#64748b;margin-top:4px;">
                        ${escapeAdminHTML(productName)}
                    </div>
                </div>
                <span class="status-badge ${statusClass}">${statusText}</span>
            </div>

            <div class="request-info">
                <div><strong>المنتج رقم:</strong> ${escapeAdminHTML(request.product_id)}</div>
                <div><strong>مقدم الطلب:</strong> ${escapeAdminHTML(request.requested_by_username || "مسؤول")}</div>
                <div><strong>تاريخ الطلب:</strong> ${formatDate(request.created_at)}</div>
                ${request.approved_by_username ? `
                    <div><strong>تمت المراجعة بواسطة:</strong> ${escapeAdminHTML(request.approved_by_username)}</div>
                ` : ""}
                ${request.approved_at ? `
                    <div><strong>تاريخ المراجعة:</strong> ${formatDate(request.approved_at)}</div>
                ` : ""}
            </div>

            <div class="request-actions">
                <button type="button" class="details-btn"
                    onclick="viewApprovalRequest(${Number(request.id)})">
                    <i class="fa-solid fa-eye"></i> عرض التفاصيل
                </button>
                ${canApprove ? `
                    <button type="button" class="approve-btn"
                        onclick="approveChangeRequest(${Number(request.id)})">
                        <i class="fa-solid fa-check"></i> موافقة
                    </button>
                    <button type="button" class="reject-btn"
                        onclick="rejectChangeRequest(${Number(request.id)})">
                        <i class="fa-solid fa-xmark"></i> رفض
                    </button>
                ` : ""}
            </div>
        </div>
    `;
}

// ========================================
// 46. FORMAT REQUEST VALUE
// ========================================

function formatRequestValue(field, value) {
    if (value === null || value === undefined || value === "") {
        return "غير موجود";
    }
    if (field === "price") {
        return Number(value).toLocaleString("en-US") + " جنيه";
    }
    if (field === "old_price") {
        return value === null ? "غير موجود" : Number(value).toLocaleString("en-US") + " جنيه";
    }
    if (field === "sizes") {
        const sizes = parseSizes(value);
        return sizes.length
            ? sizes.map(size => `<span style="display:inline-block;background:#f1f5f9;padding:3px 7px;border-radius:5px;margin:2px;">${escapeAdminHTML(size)}</span>`).join("")
            : "لا توجد مقاسات";
    }
    if (field === "image") {
        const image = String(value);
        return `
            <div>
                <img src="${escapeAdminHTML(image)}" class="request-image-preview"
                    onerror="this.style.display='none'" alt="">
                <div style="margin-top:5px;word-break:break-all;font-size:11px;">
                    ${escapeAdminHTML(image)}
                </div>
            </div>
        `;
    }
    return escapeAdminHTML(String(value)).replace(/\n/g, "<br>");
}

function buildRequestChanges(request) {
    const oldData = request.old_data || {};
    const newData = request.new_data || {};

    const fields = [
        { key: "name", label: "اسم المنتج" },
        { key: "price", label: "السعر الحالي" },
        { key: "old_price", label: "السعر القديم" },
        { key: "badge", label: "الشارة" },
        { key: "sizes", label: "المقاسات" },
        { key: "image", label: "الصورة" },
        { key: "description", label: "الوصف" }
    ];

    const rows = fields.map(field => {
        let oldValue = oldData[field.key];
        let newValue = newData[field.key];

        if (field.key === "sizes") {
            oldValue = parseSizes(oldValue);
            newValue = parseSizes(newValue);
        }

        const oldComparable = JSON.stringify(oldValue ?? null);
        const newComparable = JSON.stringify(newValue ?? null);
        const changed = oldComparable !== newComparable;

        return `
            <tr>
                <th>${escapeAdminHTML(field.label)}</th>
                <td class="old-value">
                    ${changed ? `<strong style="color:#dc2626;font-size:11px;">قبل</strong><br>` : ""}
                    ${formatRequestValue(field.key, oldValue)}
                </td>
                <td class="new-value">
                    ${changed ? `<strong style="color:#16a34a;font-size:11px;">بعد</strong><br>` : ""}
                    ${formatRequestValue(field.key, newValue)}
                </td>
            </tr>
        `;
    }).join("");

    return `
        <table class="change-table">
            <thead>
                <tr>
                    <th>البيان</th>
                    <th>البيانات الحالية</th>
                    <th>التعديل المقترح</th>
                </tr>
            </thead>
            <tbody>${rows}</tbody>
        </table>
    `;
}

// ========================================
// 47. VIEW APPROVAL DETAILS
// ========================================

function viewApprovalRequest(requestId) {
    const request = adminApprovalRequests.find(
        item => Number(item.id) === Number(requestId)
    );

    if (!request || !approvalModal || !approvalModalBody) return;

    const actionText = request.action === "update"
        ? "تعديل المنتج"
        : request.action === "delete" ? "حذف المنتج" : request.action;

    const productName = request.new_data?.name ||
        request.old_data?.name ||
        `المنتج #${request.product_id}`;

    let bodyHTML = `
        <div style="background:#f8fafc;padding:15px;border-radius:10px;margin-bottom:18px;line-height:1.9;">
            <h3 style="margin-bottom:8px;">${escapeAdminHTML(actionText)}</h3>
            <div><strong>اسم المنتج:</strong> ${escapeAdminHTML(productName)}</div>
            <div><strong>رقم المنتج:</strong> ${escapeAdminHTML(request.product_id)}</div>
            <div><strong>مقدم الطلب:</strong> ${escapeAdminHTML(request.requested_by_username || "مسؤول")}</div>
            <div><strong>تاريخ الطلب:</strong> ${formatDate(request.created_at)}</div>
        </div>
    `;

    if (request.action === "delete") {
        const oldData = request.old_data || {};
        bodyHTML += `
            <div class="delete-warning">
                <strong><i class="fa-solid fa-triangle-exclamation"></i> طلب حذف المنتج</strong>
                <p>سيتم حذف المنتج بالكامل إذا تمت الموافقة.</p>
                <hr style="border:0;border-top:1px solid #fecdd3;margin:10px 0;">
                <div><strong>اسم المنتج:</strong> ${escapeAdminHTML(oldData.name || "-")}</div>
                <div><strong>السعر:</strong> ${formatRequestValue("price", oldData.price)}</div>
                <div><strong>الشارة:</strong> ${formatRequestValue("badge", oldData.badge)}</div>
                <div><strong>المقاسات:</strong> ${formatRequestValue("sizes", oldData.sizes)}</div>
            </div>
        `;
    } else {
        bodyHTML += `
            <div>
                <h3 style="margin-bottom:10px;">مقارنة البيانات</h3>
                <p style="color:#64748b;font-size:13px;margin-bottom:10px;">
                    البيانات باللون الأحمر هي الحالية، والأخضر هي التعديل المقترح.
                </p>
                ${buildRequestChanges(request)}
            </div>
        `;
    }

    approvalModalBody.innerHTML = bodyHTML;
    approvalModalActions.innerHTML = "";

    if (isManager() && request.status === "pending") {
        approvalModalActions.innerHTML = `
            <button type="button" class="modal-approve"
                onclick="approveChangeRequest(${Number(request.id)}, true)">
                <i class="fa-solid fa-check"></i> الموافقة وتنفيذ
            </button>
            <button type="button" class="modal-reject"
                onclick="rejectChangeRequest(${Number(request.id)}, true)">
                <i class="fa-solid fa-xmark"></i> رفض
            </button>
        `;
    }

    approvalModal.classList.add("open");
}

function closeApprovalRequestModal() {
    approvalModal?.classList.remove("open");
}

if (closeApprovalModal) {
    closeApprovalModal.addEventListener("click", closeApprovalRequestModal);
}

// ========================================
// 48. APPROVE CHANGE REQUEST
// ========================================

async function approveChangeRequest(requestId, fromModal = false) {
    if (!isManager()) {
        alert("ليس لديك صلاحية الموافقة");
        return;
    }
    const client = getSupabaseClient();
    if (!client) return;

    const confirmed = confirm("هل تريد الموافقة على هذا الطلب؟");
    if (!confirmed) return;

    try {
        const { data: request, error: requestError } = await client
            .from("product_change_requests")
            .select("*")
            .eq("id", requestId)
            .single();

        if (requestError) throw requestError;

        if (!request || request.status !== "pending") {
            alert("هذا الطلب تمت معالجته بالفعل");
            return;
        }

        if (request.action === "update") {
            const newData = request.new_data || {};
            const sizesWithQty = newData.sizes_with_quantities || [];

            const { error } = await client
                .from("products")
                .update({
                    name: newData.name || "",
                    price: Number(newData.price || 0),
                    purchase_price: Number(newData.purchase_price || 0),
                    old_price: newData.old_price == null ? null : Number(newData.old_price),
                    badge: newData.badge || null,
                    sizes: Array.isArray(newData.sizes) ? newData.sizes : [],
                    image: newData.image || null,
                    images: Array.isArray(newData.images) ? newData.images : [],
                    description: newData.description || "",
                    updated_by: request.requested_by,
                    updated_by_username: request.requested_by_username,
                    updated_at: new Date().toISOString(),
                    updated_user_id: request.requested_by,
                    updated_username: request.requested_by_username
                })
                .eq("id", request.product_id);

            if (error) throw error;

            if (sizesWithQty.length) {
                const oldSizes = (request.old_data?.sizes_with_quantities || []);
                await applySizeChanges(
                    client,
                    request.product_id,
                    sizesWithQty,
                    oldSizes
                );
            }

            await createProductChangeLog({
                productId: request.product_id,
                action: "update",
                oldData: request.old_data || null,
                newData: request.new_data || null,
                performedBy: request.requested_by,
                performedByUsername: request.requested_by_username,
                approvedBy: currentAdmin.id,
                approvedByUsername: currentAdmin.username || currentAdmin.email || "Manager"
            });
        } else if (request.action === "delete") {
            const { error } = await client
                .from("products")
                .delete()
                .eq("id", request.product_id);

            if (error) throw error;

            await createProductChangeLog({
                productId: request.product_id,
                action: "delete",
                oldData: request.old_data || null,
                newData: null,
                performedBy: request.requested_by,
                performedByUsername: request.requested_by_username,
                approvedBy: currentAdmin.id,
                approvedByUsername: currentAdmin.username || currentAdmin.email || "Manager"
            });
        }

        const { error: approvalError } = await client
            .from("product_change_requests")
            .update({
                status: "approved",
                approved_by: currentAdmin.id,
                approved_by_username: currentAdmin.username || currentAdmin.email,
                approved_at: new Date().toISOString()
            })
            .eq("id", request.id)
            .eq("status", "pending");

        if (approvalError) throw approvalError;

        showToast("تمت الموافقة بنجاح ✅");
        closeApprovalRequestModal();

        await loadAdminProducts();
        await loadApprovalRequests();
    } catch (error) {
        console.error("Approve Request Error:", error);
        alert("حدث خطأ:\n\n" + error.message);
    }
}

// ========================================
// 49. REJECT CHANGE REQUEST
// ========================================

async function rejectChangeRequest(requestId, fromModal = false) {
    if (!isManager()) {
        alert("ليس لديك صلاحية الرفض");
        return;
    }
    const client = getSupabaseClient();
    if (!client) return;

    const confirmed = confirm("هل تريد رفض هذا الطلب؟");
    if (!confirmed) return;

    try {
        const { error } = await client
            .from("product_change_requests")
            .update({
                status: "rejected",
                approved_by: currentAdmin.id,
                approved_by_username: currentAdmin.username || currentAdmin.email,
                approved_at: new Date().toISOString()
            })
            .eq("id", requestId)
            .eq("status", "pending");

        if (error) throw error;

        showToast("تم رفض الطلب ❌");
        closeApprovalRequestModal();
        await loadApprovalRequests();
    } catch (error) {
        console.error("Reject Request Error:", error);
        alert("حدث خطأ:\n\n" + error.message);
    }
}

// ========================================
// 50. STATUS REASON MODAL
// ========================================

const REASON_OPTIONS = {
    return_requested: [
        "المقاس غير مناسب", "اللون مختلف عن الصورة", "المنتج به عيب",
        "المنتج مختلف عن الوصف", "العميل غير رأيه", "سبب آخر"
    ],
    exchange_requested: [
        "المقاس غير مناسب", "اللون مختلف",
        "العميل عايز موديل تاني", "المنتج به عيب", "سبب آخر"
    ],
    cancelled: [
        "لم يتم التحويل خلال المدة المحددة",
        "العميل غيّر رأيه", "العميل مش بيرد",
        "العنوان غلط", "المنتج مش متوفر", "سبب آخر"
    ]
};

function openStatusReasonModal(order, newStatus) {
    const modal = document.getElementById("statusReasonModal");
    if (!modal) return;

    document.getElementById("statusReasonOrderId").value = order.id;
    document.getElementById("statusReasonNewStatus").value = newStatus;

    const titles = {
        return_requested: "طلب استرجاع",
        exchange_requested: "طلب استبدال",
        cancelled: "إلغاء الطلب"
    };

    document.getElementById("statusReasonTitle").textContent =
        `${titles[newStatus]} - الطلب #${order.id}`;
    document.getElementById("reasonTypeLabel").textContent = titles[newStatus];

    const select = document.getElementById("statusReasonSelect");
    const options = REASON_OPTIONS[newStatus] || [];

    select.innerHTML = '<option value="">اختر السبب</option>' +
        options.map(o => `<option value="${escapeAdminHTML(o)}">${escapeAdminHTML(o)}</option>`).join("");

    document.getElementById("statusReasonCustom").value = "";
    document.getElementById("statusReasonNotes").value = "";
    document.getElementById("reasonCustomGroup").style.display = "none";
    document.getElementById("statusReasonCustom").required = false;

    modal.classList.add("open");
    renderAdminOrders();
}

function closeStatusReasonModal() {
    document.getElementById("statusReasonModal")?.classList.remove("open");
}

document.getElementById("statusReasonSelect")?.addEventListener("change", function () {
    const customGroup = document.getElementById("reasonCustomGroup");
    const customInput = document.getElementById("statusReasonCustom");

    if (this.value === "سبب آخر") {
        customGroup.style.display = "block";
        customInput.required = true;
        customInput.focus();
    } else {
        customGroup.style.display = "none";
        customInput.required = false;
    }
});

document.getElementById("closeStatusReasonModal")?.addEventListener(
    "click", closeStatusReasonModal
);
document.getElementById("cancelStatusReasonBtn")?.addEventListener(
    "click", closeStatusReasonModal
);

document.getElementById("statusReasonForm")?.addEventListener("submit", async function (e) {
    e.preventDefault();

    const orderId = Number(document.getElementById("statusReasonOrderId").value);
    const newStatus = document.getElementById("statusReasonNewStatus").value;
    const selectedReason = document.getElementById("statusReasonSelect").value;
    const customReason = document.getElementById("statusReasonCustom").value.trim();
    const notes = document.getElementById("statusReasonNotes").value.trim();

    let finalReason = selectedReason;

    if (selectedReason === "سبب آخر") {
        if (!customReason) { alert("اكتب السبب"); return; }
        finalReason = customReason;
    }

    if (!finalReason) { alert("اختر السبب"); return; }

    const btn = document.getElementById("saveStatusReasonBtn");
    btn.disabled = true;
    btn.textContent = "جاري الحفظ...";

    await applyStatusChange(orderId, newStatus, finalReason, notes);

    btn.disabled = false;
    btn.textContent = "تأكيد التغيير";
    closeStatusReasonModal();
});

// ========================================
// 51. EXCHANGE REQUEST
// ========================================

function openExchangeRequestModal(orderId) {
    const order = adminOrders.find(o => Number(o.id) === Number(orderId));
    if (!order) return;

    if (!["delivered", "exchange_requested"].includes(order.status)) {
        alert("الاستبدال متاح فقط للطلبات المُسلَّمة");
        return;
    }

    currentExchangeOrder = order;

    const items = Array.isArray(order.items) ? order.items : [];

    const previousExchanges = order.exchange_details?.items || [];
    const previousKeys = new Set(
        previousExchanges.map(e => `${e.product_id}_${e.old_size}`)
    );

    const previousMap = {};
    previousExchanges.forEach(e => {
        previousMap[`${e.product_id}_${e.old_size}`] = e;
    });

    const itemsHTML = items.map((item, index) => {
        const product = getProductById(item.id);
        const image = item.image || product?.image || "";
        const key = `${item.id}_${item.size}`;
        const previous = previousMap[key];
        const wasSelected = previousKeys.has(key);
        const totalQty = Number(item.quantity || 1);
        const selectedQty = previous?.quantity || totalQty;

        return `
            <div class="exchange-item-row ${wasSelected ? "selected" : ""}" data-index="${index}">
                <div class="exchange-item-header">
                    <label class="exchange-checkbox-label">
                        <input type="checkbox" class="exchange-item-check" 
                            data-index="${index}" 
                            ${wasSelected ? "checked" : ""}
                            onchange="toggleExchangeItem(this)">
                        <span class="exchange-checkbox-custom"></span>
                    </label>
                    <div class="exchange-item-img"
                        style="background-image:url('${escapeAdminHTML(image)}');"></div>
                    <div class="exchange-item-info">
                        <div class="exchange-item-name">
                            ${escapeAdminHTML(item.name || "منتج")}
                        </div>
                        <div class="exchange-item-meta">
                            المقاس الحالي: 
                            <strong style="color:#8b5cf6;">${escapeAdminHTML(item.size || "-")}</strong>
                            · الكمية الأصلية: 
                            <strong>${totalQty}</strong>
                        </div>
                    </div>
                </div>
                
                <div class="exchange-item-qty-row">
                    <label class="exchange-qty-label">
                        <i class="fa-solid fa-cubes"></i>
                        الكمية المطلوب استبدالها:
                    </label>
                    <input 
                        type="number" 
                        class="exchange-qty-input" 
                        data-index="${index}"
                        min="1" 
                        max="${totalQty}" 
                        value="${selectedQty}"
                        ${wasSelected ? "" : "disabled"}
                    >
                    <span class="exchange-qty-max">/ ${totalQty}</span>
                </div>
            </div>
        `;
    }).join("");

    document.getElementById("exchangeRequestBody").innerHTML = `
        <div style="margin-bottom:16px;padding:12px 14px;background:#eff6ff;border:1px solid #dbeafe;border-radius:10px;">
            <div style="font-size:13px;color:#1e40af;font-weight:700;">
                <i class="fa-solid fa-info-circle"></i>
                الطلب رقم #${escapeAdminHTML(order.id)} — ${escapeAdminHTML(order.customer_name || "عميل")}
            </div>
        </div>
        ${itemsHTML}
    `;

    if (order.exchange_reason) {
        const reasonSelect = document.getElementById("exchangeRequestReason");
        for (let opt of reasonSelect.options) {
            if (opt.value === order.exchange_reason || opt.text === order.exchange_reason) {
                reasonSelect.value = opt.value || opt.text;
                break;
            }
        }
    } else {
        document.getElementById("exchangeRequestReason").value = "";
    }

    document.getElementById("exchangeRequestNotes").value =
        order.exchange_details?.notes || "";

    document.getElementById("exchangeRequestModal").classList.add("open");
}

function closeExchangeRequestModalFn() {
    document.getElementById("exchangeRequestModal")?.classList.remove("open");
    currentExchangeOrder = null;
}

function toggleExchangeItem(checkbox) {
    const index = checkbox.dataset.index;
    const row = document.querySelector(`.exchange-item-row[data-index="${index}"]`);
    const qtyInput = row?.querySelector(".exchange-qty-input");
    const checkboxes = document.querySelectorAll(".exchange-item-check:checked");

    if (currentExchangeOrder?.status === "exchange_requested") {
        if (checkboxes.length > 1) {
            checkbox.checked = false;
            alert("في وضع التعديل، نقدر نغيّر منتج واحد بس. احذف الطلب الأول لو عايز تبدّل منتجات تانية.");
            return;
        }
    }

    if (checkbox.checked) {
        row?.classList.add("selected");
        if (qtyInput) qtyInput.disabled = false;
    } else {
        row?.classList.remove("selected");
        if (qtyInput) {
            qtyInput.disabled = true;
            qtyInput.value = qtyInput.max;
        }
    }
}

async function saveExchangeRequest() {
    if (!currentExchangeOrder) return;

    const order = currentExchangeOrder;
    const client = getSupabaseClient();
    if (!client) return;

    const checkedBoxes = document.querySelectorAll(".exchange-item-check:checked");
    if (!checkedBoxes.length) {
        alert("اختر منتج واحد على الأقل");
        return;
    }

    const reason = document.getElementById("exchangeRequestReason")?.value;
    if (!reason) {
        alert("اختر السبب");
        return;
    }

    const notes = document.getElementById("exchangeRequestNotes")?.value.trim() || "";
    const items = Array.isArray(order.items) ? order.items : [];

    const previousExchanges = order.exchange_details?.items || [];
    const previousMap = {};
    previousExchanges.forEach(e => {
        previousMap[`${e.product_id}_${e.old_size}`] = e;
    });

    const selectedItems = Array.from(checkedBoxes).map(cb => {
        const idx = Number(cb.dataset.index);
        const item = items[idx];
        const key = `${item.id}_${item.size}`;
        const previous = previousMap[key];

        const row = document.querySelector(`.exchange-item-row[data-index="${idx}"]`);
        const qtyInput = row?.querySelector(".exchange-qty-input");
        const totalQty = Number(item.quantity || 1);
        let selectedQty = parseInt(qtyInput?.value || totalQty, 10);

        if (isNaN(selectedQty) || selectedQty < 1) selectedQty = 1;
        if (selectedQty > totalQty) selectedQty = totalQty;

        return {
            product_id: item.id,
            product_name: item.name,
            image: item.image,
            old_size: item.size,
            new_size: previous?.new_size || null,
            quantity: selectedQty,
            original_quantity: totalQty,
            reason: previous?.reason || reason
        };
    });

    const exchangeDetails = {
        items: selectedItems,
        notes: notes,
        requested_at: order.exchange_details?.requested_at || new Date().toISOString(),
        updated_at: new Date().toISOString()
    };

    const btn = document.getElementById("saveExchangeRequestBtn");
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري الحفظ...';

    try {
        const historyEntry = {
            status: "exchange_requested",
            reason: reason,
            notes: notes || null,
            by: currentAdmin?.username || currentAdmin?.email || "admin",
            at: new Date().toISOString()
        };

        const currentHistory = Array.isArray(order.status_history) ? order.status_history : [];
        const newHistory = [...currentHistory, historyEntry];

        const { error } = await client
            .from("orders")
            .update({
                status: "exchange_requested",
                exchange_reason: reason,
                exchange_details: exchangeDetails,
                status_history: newHistory,
                updated_at: new Date().toISOString()
            })
            .eq("id", order.id);

        if (error) throw error;

        order.status = "exchange_requested";
        order.exchange_reason = reason;
        order.exchange_details = exchangeDetails;
        order.status_history = newHistory;

        showToast("تم تسجيل طلب الاستبدال ✅");
        closeExchangeRequestModalFn();

        renderAdminOrders();
        updateDashboard();
    } catch (error) {
        console.error("Exchange Request Error:", error);
        alert("فشل تسجيل الطلب:\n\n" + error.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> تأكيد طلب الاستبدال';
    }
}

document.getElementById("closeExchangeRequestModal")?.addEventListener(
    "click", closeExchangeRequestModalFn
);
document.getElementById("cancelExchangeRequestBtn")?.addEventListener(
    "click", closeExchangeRequestModalFn
);
document.getElementById("saveExchangeRequestBtn")?.addEventListener(
    "click", saveExchangeRequest
);
document.getElementById("exchangeRequestModal")?.addEventListener("click", (e) => {
    if (e.target.id === "exchangeRequestModal") {
        closeExchangeRequestModalFn();
    }
});

// ========================================
// 52. EXCHANGE RECEIVED
// ========================================

function selectExchangeSize(btn, index) {
    const picker = btn.closest(".size-picker");
    if (!picker) return;

    picker.querySelectorAll(".size-pick-btn").forEach(b => {
        b.classList.remove("selected");
    });

    btn.classList.add("selected");

    const hidden = picker.querySelector(".exchange-newsize-value");
    if (hidden) hidden.value = btn.dataset.size;
}
// ========================================
// EXCHANGE HELPERS (جديد)
// ========================================

let exchangePickerIndex = null;

// ✅ تغيير نوع الاستبدال (مقاس / موديل)
function selectExchangeType(index, type, btnEl) {
    const item = document.querySelector(`.exchange-received-item[data-index="${index}"]`);
    if (!item) return;

    // تحديث الأزرار
    item.querySelectorAll(".movement-type-tab").forEach(b => b.classList.remove("active"));
    btnEl?.classList.add("active");

    // حفظ النوع
    item.dataset.exchangeType = type;

    const productSection = item.querySelector(".exchange-new-product-section");
    const sizeLabelText = item.querySelector(`.size-label-text[data-index="${index}"]`);

    if (type === "model") {
        // إظهار قسم اختيار المنتج
        if (productSection) productSection.style.display = "block";
        if (sizeLabelText) sizeLabelText.textContent = "مقاس المنتج الجديد *";
    } else {
        // إخفاء قسم اختيار المنتج + رجوع للمنتج الأصلي
        if (productSection) productSection.style.display = "none";
        if (sizeLabelText) sizeLabelText.textContent = "المقاس الجديد *";

        // تصفير حقل المنتج الجديد
        const hiddenProductId = item.querySelector(`.exchange-new-product-id[data-index="${index}"]`);
        if (hiddenProductId) hiddenProductId.value = "";

        const labelEl = item.querySelector(`.exchange-picked-product-label[data-index="${index}"]`);
        if (labelEl) labelEl.textContent = "اختر منتج...";

        // إعادة تحميل المقاسات من المنتج الأصلي
        const order = currentExchangeReceivedOrder;
        const originalItem = order?.exchange_details?.items?.[index];
        if (originalItem) {
            reloadExchangeSizePicker(index, originalItem.product_id, originalItem.old_size);
        }
    }
}

// ✅ فتح Product Picker لوضع الاستبدال
function openExchangeProductPicker(index) {
    exchangePickerIndex = index;
    openProductPicker("exchange");
}

// ✅ إعادة تحميل المقاسات لمنتج معين
function reloadExchangeSizePicker(index, productId, oldSize = null) {
    const picker = document.querySelector(`.size-picker[data-index="${index}"]`);
    if (!picker) return;

    const product = getProductById(productId);
    if (!product) return;

    const allSizes = parseSizes(product.sizes);
    const productSizesData = getProductSizes(productId);

    const sizesOptions = allSizes.map(sizeStr => {
        const sizeData = productSizesData.find(s => String(s.size) === String(sizeStr));
        const available = sizeData ? Math.max(0, Number(sizeData.stock) - Number(sizeData.reserved)) : 0;
        const isOld = oldSize && String(sizeStr) === String(oldSize);

        if (isOld) {
            return `
                <button type="button" class="size-pick-btn old" disabled>
                    <span class="size-pick-num">${escapeAdminHTML(sizeStr)}</span>
                    <span class="size-pick-label">الحالي</span>
                </button>
            `;
        }

        if (available === 0) {
            return `
                <button type="button" class="size-pick-btn unavailable" disabled>
                    <span class="size-pick-num">${escapeAdminHTML(sizeStr)}</span>
                    <span class="size-pick-label">غير متاح</span>
                </button>
            `;
        }

        return `
            <button type="button" class="size-pick-btn available" 
                data-size="${escapeAdminHTML(sizeStr)}"
                onclick="selectExchangeSize(this, ${index})">
                <span class="size-pick-num">${escapeAdminHTML(sizeStr)}</span>
                <span class="size-pick-label">متاح ${available}</span>
            </button>
        `;
    }).join("");

    // ✅ نجدّد المحتوى (نحافظ على hidden input)
    const hiddenInput = picker.querySelector(`.exchange-newsize-value[data-index="${index}"]`);
    picker.innerHTML = sizesOptions;
    if (hiddenInput) {
        hiddenInput.value = "";
        picker.appendChild(hiddenInput);
    }
}

// ✅ التعامل مع اختيار منتج جديد للاستبدال
function handleExchangeProductSelection(productId) {
    const index = exchangePickerIndex;
    if (index === null || index === undefined) return;

    const product = adminProducts.find(p => Number(p.id) === Number(productId));
    if (!product) return;

    // تحديث اسم المنتج المختار
    const labelEl = document.querySelector(`.exchange-picked-product-label[data-index="${index}"]`);
    if (labelEl) labelEl.textContent = product.name || `#${productId}`;

    // تحديث hidden input
    const hiddenInput = document.querySelector(`.exchange-new-product-id[data-index="${index}"]`);
    if (hiddenInput) hiddenInput.value = productId;

    // إعادة تحميل المقاسات من المنتج الجديد (بدون old_size)
    reloadExchangeSizePicker(index, productId, null);

    closeProductPicker();

    // تصفير المتغير بعد لحظة
    setTimeout(() => { exchangePickerIndex = null; }, 100);
}

function openExchangeReceivedModal(orderId) {
    const order = adminOrders.find(o => Number(o.id) === Number(orderId));
    if (!order) return;

    if (order.status !== "exchange_requested") {
        alert("هذا الإجراء متاح فقط لطلبات الاستبدال");
        return;
    }

    const items = order.exchange_details?.items || [];
    if (!items.length) {
        alert("لا يوجد منتجات في طلب الاستبدال");
        return;
    }

    currentExchangeReceivedOrder = order;

    // ✅ نحدد النوع الافتراضي من السبب
    const mainReason = order.exchange_reason || "";
    const defaultIsModel = /موديل|منتج تاني|منتج مختلف|موديل تاني|موديل مختلف/i.test(mainReason);

    const itemsHTML = items.map((item, index) => {
        const product = getProductById(item.product_id);
        const allSizes = product ? parseSizes(product.sizes) : [];
        const productSizesData = getProductSizes(item.product_id);

        const sizesOptions = allSizes.map(sizeStr => {
            const sizeData = productSizesData.find(s => String(s.size) === String(sizeStr));
            const available = sizeData ? Math.max(0, Number(sizeData.stock) - Number(sizeData.reserved)) : 0;
            const isOld = String(sizeStr) === String(item.old_size);

            if (isOld) {
                return `
                    <button type="button" class="size-pick-btn old" disabled>
                        <span class="size-pick-num">${escapeAdminHTML(sizeStr)}</span>
                        <span class="size-pick-label">الحالي</span>
                    </button>
                `;
            }

            if (available === 0) {
                return `
                    <button type="button" class="size-pick-btn unavailable" disabled>
                        <span class="size-pick-num">${escapeAdminHTML(sizeStr)}</span>
                        <span class="size-pick-label">غير متاح</span>
                    </button>
                `;
            }

            return `
                <button type="button" class="size-pick-btn available" 
                    data-size="${escapeAdminHTML(sizeStr)}"
                    onclick="selectExchangeSize(this, ${index})">
                    <span class="size-pick-num">${escapeAdminHTML(sizeStr)}</span>
                    <span class="size-pick-label">متاح ${available}</span>
                </button>
            `;
        }).join("");

        return `
            <div class="exchange-received-item" data-index="${index}" data-exchange-type="${defaultIsModel ? 'model' : 'size'}">
                <div class="exchange-received-header">
                    <div class="exchange-item-img" 
                        style="background-image:url('${escapeAdminHTML(item.image || '')}');"></div>
                    <div class="exchange-item-info">
                        <div class="exchange-item-name">
                            ${escapeAdminHTML(item.product_name || "منتج")}
                        </div>
                        <div class="exchange-item-meta">
                            المقاس القديم: 
                            <strong style="color:#dc2626;">${escapeAdminHTML(item.old_size)}</strong>
                            · الكمية: 
                            <strong>${item.quantity}</strong>
                        </div>
                    </div>
                </div>

                <!-- ✅ نوع الاستبدال -->
                <div class="movement-type-tabs" data-index="${index}">
                    <button type="button" 
                        class="movement-type-tab ${!defaultIsModel ? 'active' : ''}" 
                        data-type="size"
                        onclick="selectExchangeType(${index}, 'size', this)">
                        <i class="fa-solid fa-shoe-prints"></i> استبدال مقاس
                    </button>
                    <button type="button" 
                        class="movement-type-tab ${defaultIsModel ? 'active' : ''}" 
                        data-type="model"
                        onclick="selectExchangeType(${index}, 'model', this)">
                        <i class="fa-solid fa-box"></i> استبدال موديل
                    </button>
                </div>

                <!-- ✅ اختيار المنتج الجديد (يظهر فقط لو موديل) -->
                <div class="exchange-new-product-section" 
                    data-index="${index}" 
                    style="display:${defaultIsModel ? 'block' : 'none'};margin-bottom:14px;">
                    <label style="display:block;font-size:13px;font-weight:800;color:#334155;margin-bottom:8px;">
                        <i class="fa-solid fa-box" style="color:#8b5cf6;font-size:12px;"></i>
                        المنتج الجديد *
                    </label>
                    <button type="button" class="product-picker-btn" 
                        data-index="${index}"
                        onclick="openExchangeProductPicker(${index})">
                        <span class="exchange-picked-product-label" data-index="${index}">
                            اختر منتج...
                        </span>
                        <i class="fa-solid fa-chevron-down"></i>
                    </button>
                    <input type="hidden" 
                        class="exchange-new-product-id" 
                        data-index="${index}" 
                        value="">
                </div>

                <!-- ✅ اختيار المقاس -->
                <div class="exchange-received-newsize">
                    <label>
                        <i class="fa-solid fa-shoe-prints"></i>
                        <span class="size-label-text" data-index="${index}">
                            ${defaultIsModel ? 'مقاس المنتج الجديد *' : 'المقاس الجديد *'}
                        </span>
                    </label>
                    <div class="size-picker" data-index="${index}">
                        ${sizesOptions}
                        <input type="hidden" class="exchange-newsize-value" data-index="${index}" required>
                    </div>
                </div>
            </div>
        `;
    }).join("");

    document.getElementById("exchangeReceivedBody").innerHTML = `
        <div style="margin-bottom:16px;padding:12px 14px;background:#ecfdf5;border:1px solid #86efac;border-radius:10px;">
            <div style="font-size:13px;color:#166534;font-weight:700;">
                <i class="fa-solid fa-info-circle"></i>
                الطلب رقم #${escapeAdminHTML(order.id)} — 
                ${escapeAdminHTML(order.customer_name || "عميل")}
            </div>
            <div style="font-size:12px;color:#166534;margin-top:6px;">
                المقاس القديم سيرجع للمخزون، ويتم حجز الجديد تلقائيًا.
            </div>
        </div>
        ${itemsHTML}
    `;

    document.getElementById("exchangeReceivedModal").classList.add("open");
}
function closeExchangeReceivedModalFn() {
    document.getElementById("exchangeReceivedModal")?.classList.remove("open");
    currentExchangeReceivedOrder = null;
}

async function saveExchangeReceived() {
    if (!currentExchangeReceivedOrder) return;

    const order = currentExchangeReceivedOrder;
    const client = getSupabaseClient();
    if (!client) return;

    const newItems = [];
    const exchangeItems = order.exchange_details.items || [];

    for (let index = 0; index < exchangeItems.length; index++) {
        const itemEl = document.querySelector(`.exchange-received-item[data-index="${index}"]`);
        if (!itemEl) continue;

        const exchangeType = itemEl.dataset.exchangeType || "size";
        const newSize = itemEl.querySelector(`.exchange-newsize-value[data-index="${index}"]`)?.value;
        const newProductId = itemEl.querySelector(`.exchange-new-product-id[data-index="${index}"]`)?.value;

        // ✅ Validation
        if (!newSize) {
            alert(`اختر المقاس الجديد للعنصر #${index + 1}`);
            itemEl.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        if (exchangeType === "model" && !newProductId) {
            alert(`اختر المنتج الجديد للعنصر #${index + 1}`);
            itemEl.scrollIntoView({ behavior: "smooth", block: "center" });
            return;
        }

        const originalItem = exchangeItems[index];

        newItems.push({
            product_id: originalItem.product_id,
            product_name: originalItem.product_name,
            image: originalItem.image,
            old_size: originalItem.old_size,
            new_size: newSize,
            new_product_id: exchangeType === "model" ? Number(newProductId) : null,
            quantity: originalItem.quantity,
            reason: originalItem.reason
        });
    }

    const btn = document.getElementById("saveExchangeReceivedBtn");
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري الحفظ...';

    try {
        const { data, error } = await client.rpc("process_exchange_received", {
            p_order_id: order.id,
            p_new_items: newItems
        });

        if (error) throw error;
        if (!data?.success) throw new Error("فشل الاستلام");

        const historyEntry = {
            status: "exchange_received",
            reason: "تم استلام المنتج وتحديد المقاس الجديد",
            notes: null,
            by: currentAdmin?.username || currentAdmin?.email || "admin",
            at: new Date().toISOString()
        };

        const currentHistory = Array.isArray(order.status_history)
            ? order.status_history
            : [];
        const newHistory = [...currentHistory, historyEntry];

        const updatedDetails = {
            ...order.exchange_details,
            items: newItems,
            received_at: new Date().toISOString()
        };

        const { error: updateError } = await client
            .from("orders")
            .update({
                status: "exchange_received",
                exchange_details: updatedDetails,
                status_history: newHistory,
                updated_at: new Date().toISOString()
            })
            .eq("id", order.id);

        if (updateError) throw updateError;

        order.status = "exchange_received";
        order.exchange_details = updatedDetails;
        order.status_history = newHistory;

        showToast("تم استلام المنتج بنجاح ✅");
        closeExchangeReceivedModalFn();

        renderAdminOrders();
        updateDashboard();
        await loadAdminProducts();
    } catch (error) {
        console.error("Exchange Received Error:", error);
        alert("فشل الاستلام:\n\n" + error.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> تأكيد الاستلام';
    }
}

document.getElementById("closeExchangeReceivedModal")?.addEventListener(
    "click", closeExchangeReceivedModalFn
);
document.getElementById("cancelExchangeReceivedBtn")?.addEventListener(
    "click", closeExchangeReceivedModalFn
);
document.getElementById("saveExchangeReceivedBtn")?.addEventListener(
    "click", saveExchangeReceived
);
document.getElementById("exchangeReceivedModal")?.addEventListener("click", (e) => {
    if (e.target.id === "exchangeReceivedModal") {
        closeExchangeReceivedModalFn();
    }
});

// ========================================
// 53. NOTIFICATION FILTER HELPERS
// ========================================

function showLowStockProducts() {
    closeNotificationsDropdown();

    postLoadCallback = () => {
        const lowBtn = document.querySelector('.inv-filter-chip[data-filter="low"]');
        if (lowBtn) {
            document.querySelectorAll('.inv-filter-chip').forEach(b => b.classList.remove('active'));
            lowBtn.classList.add('active');
            currentInventoryFilter = 'low';
            renderInventoryList();
        }
    };

    switchTab('inventory');
}

function showOutOfStockProducts() {
    closeNotificationsDropdown();

    postLoadCallback = () => {
        const outBtn = document.querySelector('.inv-filter-chip[data-filter="out"]');
        if (outBtn) {
            document.querySelectorAll('.inv-filter-chip').forEach(b => b.classList.remove('active'));
            outBtn.classList.add('active');
            currentInventoryFilter = 'out';
            renderInventoryList();
        }
    };

    switchTab('inventory');
}

function showUrgentOrders() {
    closeNotificationsDropdown();

    postLoadCallback = () => {
        customOrderStatuses = ["pending"];
        document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
        const pendingChip = document.querySelector('.filter-chip[data-filter="pending"]');
        if (pendingChip) pendingChip.classList.add('active');
        renderAdminOrders();
    };

    switchTab('orders');
}

function showActiveOrders() {
    closeNotificationsDropdown();

    postLoadCallback = () => {
        customOrderStatuses = [
            "pending", "preparing", "shipped",
            "return_requested", "return_received",
            "exchange_requested", "exchange_received", "exchange_shipped"
        ];
        document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
        const allChip = document.querySelector('.filter-chip[data-filter="all"]');
        if (allChip) allChip.classList.add('active');
        renderAdminOrders();
    };

    switchTab('orders');
}

function showFollowUpOrders() {
    closeNotificationsDropdown();

    postLoadCallback = () => {
        customOrderStatuses = ["exchange_requested", "return_requested"];
        document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
        renderAdminOrders();
    };

    switchTab('orders');
}

function showExchangeOrders() {
    closeNotificationsDropdown();

    postLoadCallback = () => {
        customOrderStatuses = ["exchange_requested", "return_requested"];
        document.querySelectorAll('.filter-chip').forEach(b => b.classList.remove('active'));
        renderAdminOrders();
    };

    switchTab('orders');
}
function showPendingReviews() {
    closeNotificationsDropdown();

    postLoadCallback = () => {
        adminReviewsFilter = "pending";

        document.querySelectorAll(".reviews-filter-chip").forEach(b => {
            b.classList.remove("active");
            if (b.dataset.filter === "pending") {
                b.classList.add("active");
            }
        });

        renderAdminReviews();
    };

    switchTab('reviews');
}

window.showPendingReviews = showPendingReviews;
// ========================================
// 54. SMART ALERTS
// ========================================

function renderSmartAlerts(lowStockCount) {
    const listEl = document.getElementById("notificationsList");
    const badgeEl = document.getElementById("notificationsBadge");
    const countEl = document.getElementById("notificationsCount");

    if (!listEl || !badgeEl) return;

    const alerts = [];

    // ⚠️ منتجات نفذت أو قاربت على النفاد
    const outCount = adminProducts.filter(p => getStockStatus(p) === "out").length;
    const lowOnlyCount = adminProducts.filter(p => getStockStatus(p) === "low").length;

    if (lowOnlyCount > 0) {
        alerts.push({
            type: "warning",
            icon: "fa-triangle-exclamation",
            text: `${lowOnlyCount} ${lowOnlyCount === 1 ? "منتج قارب" : "منتجات قاربت"} على النفاد`,
            action: "showLowStockProducts()",
            actionText: "مراجعة"
        });
    }

    if (outCount > 0) {
        alerts.push({
            type: "danger",
            icon: "fa-circle-xmark",
            text: `${outCount} ${outCount === 1 ? "منتج نفذ" : "منتجات نفذت"} من المخزون`,
            action: "showOutOfStockProducts()",
            actionText: "مراجعة"
        });
    }

    // ⏰ طلبات قربت تنتهي
    const urgentOrders = adminOrders.filter(o => {
        if (o.status !== "pending") return false;
        const rem = getOrderTimeRemaining(o);
        if (!rem || rem.expired) return false;
        const created = new Date(o.created_at);
        const diffHr = (new Date() - created) / 3600000;
        return diffHr > 20;
    });

    if (urgentOrders.length > 0) {
        alerts.push({
            type: "danger",
            icon: "fa-clock",
            text: `${urgentOrders.length} ${urgentOrders.length === 1 ? "طلب قارب" : "طلبات قاربت"} على انتهاء الوقت`,
            action: "showUrgentOrders()",
            actionText: "عرض"
        });
    }

    // 🔄 طلبات استبدال/استرجاع محتاجة متابعة
    const pendingExchange = adminOrders.filter(o =>
        ["exchange_requested", "return_requested"].includes(o.status)
    ).length;

    if (pendingExchange > 0) {
        alerts.push({
            type: "info",
            icon: "fa-arrows-rotate",
            text: `${pendingExchange} ${pendingExchange === 1 ? "طلب" : "طلبات"} استبدال/استرجاع محتاجة متابعة`,
            action: "showExchangeOrders()",
            actionText: "عرض"
        });
    }

    // ✅ طلبات موافقة
    const pendingApprovals = adminApprovalRequests.filter(r => r.status === "pending").length;
    if (pendingApprovals > 0) {
        alerts.push({
            type: "warning",
            icon: "fa-user-check",
            text: `${pendingApprovals} ${pendingApprovals === 1 ? "طلب موافقة" : "طلبات موافقة"} من الموظفين`,
            action: "switchTab('approvals')",
            actionText: "مراجعة"
        });
    }

    // ✅ مراجعات بانتظار الموافقة
    const pendingReviews = adminReviews.filter(r => r.status === "pending").length;
    if (pendingReviews > 0) {
        alerts.push({
            type: "info",
            icon: "fa-star",
            text: `${pendingReviews} ${pendingReviews === 1 ? "مراجعة جديدة" : "مراجعات جديدة"} بانتظار الموافقة`,
            action: "showPendingReviews()",
            actionText: "مراجعة"
        });
    }

    if (alerts.length > 0) {
        badgeEl.textContent = alerts.length;
        badgeEl.style.display = "flex";
        if (countEl) countEl.textContent = alerts.length;
    } else {
        badgeEl.style.display = "none";
        if (countEl) countEl.textContent = 0;
    }

    if (!alerts.length) {
        listEl.innerHTML = `
            <div class="notifications-empty">
                <i class="fa-solid fa-check-circle"></i>
                <p>لا توجد تنبيهات</p>
            </div>
        `;
        return;
    }

    listEl.innerHTML = alerts.map(a => `
        <div class="notification-item notification-${a.type}">
            <div class="notification-icon">
                <i class="fa-solid ${a.icon}"></i>
            </div>
            <div class="notification-text">${a.text}</div>
            <button type="button" class="notification-action" onclick="${a.action}">
                ${a.actionText}
                <i class="fa-solid fa-arrow-left"></i>
            </button>
        </div>
    `).join("");
}

// ========================================
// 55. DASHBOARD RENDERING
// ========================================

function renderDashboardOrders() {
    if (!dashRecentOrdersList) return;

    const recent = adminOrders.slice(0, 5);

    const activeOrders = adminOrders.filter(o =>
        !["delivered", "cancelled", "refunded", "exchanged", "returned"].includes(o.status)
    );

    if (dashStatNewOrders) dashStatNewOrders.textContent = activeOrders.length;

    if (sidebarNewOrdersBadge) {
        if (activeOrders.length > 0) {
            sidebarNewOrdersBadge.textContent = activeOrders.length;
            sidebarNewOrdersBadge.style.display = "inline-block";
        } else {
            sidebarNewOrdersBadge.style.display = "none";
        }
    }

    if (!recent.length) {
        dashRecentOrdersList.innerHTML = `
            <tr>
                <td colspan="5" style="text-align:center;color:#64748b;">
                    لا توجد طلبات حديثة
                </td>
            </tr>
        `;
        return;
    }

    dashRecentOrdersList.innerHTML = recent.map(order => {
        const governorate = order.governorate || order.customer_governorate || order.city || "-";
        return `
            <tr>
                <td>#${escapeAdminHTML(order.id)}</td>
                <td>${escapeAdminHTML(order.customer_name || "عميل")}</td>
                <td>${escapeAdminHTML(governorate)}</td>
                <td>${Number(order.total_amount || 0).toLocaleString("en-US")} جنيه</td>
                <td>${getStatusBadge(order.status)}</td>
            </tr>
        `;
    }).join("");
}

async function loadCustomersCount() {
    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { data, error } = await client.rpc("get_customers_count");
        if (error) throw error;

        if (dashStatCustomers) {
            dashStatCustomers.textContent = data || 0;
        }
    } catch (err) {
        console.warn("Load customers count failed:", err);
    }
}

function openSalesPage() {
    switchTab('reports');
}

function updateDashboard() {
    // ===== المبيعات =====
    const soldOrders = adminOrders.filter(o => SOLD_STATUSES.includes(o.status));

    const totalRevenue = soldOrders.reduce(
        (sum, o) => sum + orderGoodsAmount(o), 0
    );
    const totalShipping = soldOrders.reduce((s, o) => s + Number(o.shipping_cost || 0), 0);

    if (dashStatRevenue) {
        dashStatRevenue.textContent = `${totalRevenue.toLocaleString("en-US")} ج.م`;
        _setShipNote(dashStatRevenue, totalShipping);
    }

    // مبيعات اليوم
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayOrders = soldOrders.filter(o => new Date(o.created_at) >= today);
    const todaySales = todayOrders.reduce((sum, o) => sum + orderGoodsAmount(o), 0);
    const todayShipping = todayOrders.reduce((s, o) => s + Number(o.shipping_cost || 0), 0);

    if (dashStatTodaySales) {
        dashStatTodaySales.textContent = `${todaySales.toLocaleString("en-US")} ج.م`;
        _setShipNote(dashStatTodaySales, todayShipping);
    }

    // ✅ مبيعات الشهر
    const monthStart = new Date();
    monthStart.setDate(1);
    monthStart.setHours(0, 0, 0, 0);
    const monthOrders = soldOrders.filter(o => new Date(o.created_at) >= monthStart);
    const monthSales = monthOrders.reduce((sum, o) => sum + orderGoodsAmount(o), 0);
    const monthShipping = monthOrders.reduce((s, o) => s + Number(o.shipping_cost || 0), 0);

    if (dashStatMonthSales) {
        dashStatMonthSales.textContent = `${monthSales.toLocaleString("en-US")} ج.م`;
        _setShipNote(dashStatMonthSales, monthShipping);
    }

    // ✅ متوسط قيمة الطلب (AOV)
    const aov = soldOrders.length > 0 ? totalRevenue / soldOrders.length : 0;
    if (dashStatAOV) {
        dashStatAOV.textContent = `${Math.round(aov).toLocaleString("en-US")} ج.م`;
    }

    // ===== منتجات قاربت على النفاد =====
    // ✅ نعرض "قاربت على النفاد" فقط (low)
    const lowStockCount = adminProducts.filter(p => {
        return getStockStatus(p) === "low";
    }).length;

    // ✅ "نفذت" فقط (out)
    const outOfStockCount = adminProducts.filter(p => {
        return getStockStatus(p) === "out";
    }).length;

    // ✅ المجموع للتنبيهات
    const totalNeedAttention = lowStockCount + outOfStockCount;

    if (dashStatLowStock) {
        dashStatLowStock.textContent = totalNeedAttention;
    }

    // ===== طلبات محتاجة متابعة (استبدال / استرجاع) =====
    const followUpCount = adminOrders.filter(o =>
        ["exchange_requested", "return_requested"].includes(o.status)
    ).length;

    if (dashStatFollowUp) {
        dashStatFollowUp.textContent = followUpCount;
    }

    // ===== أعلى عميل شراءً =====
    computeTopCustomer();

    // ===== التنبيهات =====
    updateLowStockBadge();
    renderSmartAlerts(totalNeedAttention);

    // ===== باقي الويدجت =====
    renderDashboardOrders();
    renderTopSelling();
    loadCustomersCount();

    // ✅ رسم الـ Sparkline
    renderSparkline();

    // ✅ الأقسام الجديدة
    renderDashboardSalesChart();
    renderWeekComparison();
    renderDashboardInsights();
    renderDashboardAttention();
    softenSmallSampleWeek();
}

// ========================================
// TOP CUSTOMER + SPARKLINE
// ========================================

function computeTopCustomer() {
    const el = document.getElementById("dashStatTopCustomer");
    const labelEl = document.getElementById("dashStatTopCustomerLabel");
    if (!el) return;

    const map = {};

    // ✅ الحساب عند التسليم فقط (SOLD_STATUSES) وبدون الشحن
    adminOrders
        .filter(o => SOLD_STATUSES.includes(o.status))
        .forEach(o => {
            const key = o.customer_id
                ? `id:${o.customer_id}`
                : `phone:${o.customer_phone || "unknown"}`;

            if (!map[key]) {
                map[key] = {
                    name: o.customer_name || "عميل",
                    phone: o.customer_phone || "-",
                    total: 0
                };
            }
            map[key].total += orderGoodsAmount(o);
        });

    const sorted = Object.values(map).sort((a, b) => b.total - a.total);

    if (!sorted.length) {
        el.textContent = "-";
        if (labelEl) labelEl.textContent = "أعلى عميل";
        return;
    }

    const top = sorted[0];
    el.textContent = top.name;
    el.title = `${top.name} — ${top.total.toLocaleString("en-US")} ج.م`;

    if (labelEl) {
        labelEl.textContent = `أعلى عميل · ${Math.round(top.total).toLocaleString("en-US")} ج.م`;
    }
}

function renderSparkline() {
    const canvas = document.getElementById("dashSparkline");
    if (!canvas) return;

    // آخر 7 أيام
    const days = [];
    const now = new Date();
    for (let i = 6; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        d.setHours(0, 0, 0, 0);
        days.push(d);
    }

    const soldOrders = adminOrders.filter(o => SOLD_STATUSES.includes(o.status));

    const values = days.map(day => {
        const next = new Date(day);
        next.setDate(next.getDate() + 1);
        return soldOrders
            .filter(o => {
                const d = new Date(o.created_at);
                return d >= day && d < next;
            })
            .reduce((sum, o) => sum + orderGoodsAmount(o), 0);
    });

    // إعداد الـ canvas
    const dpr = window.devicePixelRatio || 1;
    const w = 90;
    const h = 46;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    canvas.style.width = w + "px";
    canvas.style.height = h + "px";

    const ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, w, h);

    const max = Math.max(...values, 1);
    const stepX = w / (values.length - 1 || 1);

    // نقاط الرسم
    const points = values.map((v, i) => ({
        x: i * stepX,
        y: h - (v / max) * (h - 6) - 3
    }));

    // gradient تحت الخط
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, "rgba(22, 163, 74, 0.35)");
    grad.addColorStop(1, "rgba(22, 163, 74, 0)");

    // المسار المملوء
    ctx.beginPath();
    ctx.moveTo(points[0].x, h);
    points.forEach(p => ctx.lineTo(p.x, p.y));
    ctx.lineTo(points[points.length - 1].x, h);
    ctx.closePath();
    ctx.fillStyle = grad;
    ctx.fill();

    // الخط
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    points.forEach((p, i) => {
        if (i === 0) return;
        ctx.lineTo(p.x, p.y);
    });
    ctx.strokeStyle = "#16a34a";
    ctx.lineWidth = 2;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.stroke();

    // النقطة الأخيرة
    const last = points[points.length - 1];
    ctx.beginPath();
    ctx.arc(last.x - 1, last.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = "#16a34a";
    ctx.fill();
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1.5;
    ctx.stroke();
}

function renderTopSelling() {
    if (!dashTopSellingList) return;

    const productSales = {};
    const validOrders = adminOrders.filter(o => SOLD_STATUSES.includes(o.status));

    validOrders.forEach(order => {
        const items = Array.isArray(order.items) ? order.items : [];
        items.forEach(item => {
            const key = String(item.id ?? item.name ?? "unknown");
            if (!productSales[key]) {
                productSales[key] = {
                    id: item.id,
                    name: item.name || "منتج",
                    image: item.image || "",
                    quantity: 0,
                    revenue: 0
                };
            }
            const qty = Number(item.quantity || 1);
            const price = Number(item.price || 0);
            productSales[key].quantity += qty;
            productSales[key].revenue += qty * price;
        });
    });

    const topProducts = Object.values(productSales)
        .sort((a, b) => b.quantity - a.quantity)
        .slice(0, 5);

    if (!topProducts.length) {
        dashTopSellingList.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-chart-line"></i>
                <p>لا توجد مبيعات بعد</p>
            </div>
        `;
        return;
    }

    dashTopSellingList.innerHTML = topProducts.map((product, index) => {
        const rankColor = index === 0 ? "#fbbf24"
            : index === 1 ? "#94a3b8"
            : index === 2 ? "#cd7f32"
            : "#e5e7eb";
        const rankText = index === 0 ? "🥇"
            : index === 1 ? "🥈"
            : index === 2 ? "🥉"
            : `#${index + 1}`;

        return `
            <div class="top-item">
                <div class="top-item-info">
                    <div style="min-width:32px;height:32px;border-radius:50%;background:${rankColor};display:flex;align-items:center;justify-content:center;font-size:13px;font-weight:800;flex-shrink:0;">
                        ${rankText}
                    </div>
                    ${product.image ? `
                        <img src="${escapeAdminHTML(product.image)}" class="top-item-img" alt=""
                            onerror="this.style.display='none'">
                    ` : `
                        <div class="top-item-img" style="display:flex;align-items:center;justify-content:center;color:#94a3b8;">
                            <i class="fa-solid fa-image"></i>
                        </div>
                    `}
                    <div>
                        <div class="top-item-name">${escapeAdminHTML(product.name)}</div>
                        <div class="top-item-sales">${product.quantity} قطعة</div>
                    </div>
                </div>
                <div class="top-item-revenue">
                    ${product.revenue.toLocaleString("en-US")} ج.م
                </div>
            </div>
        `;
    }).join("");
}

// ========================================
// 56. LOGOUT
// ========================================

if (logoutButton) {
    logoutButton.addEventListener("click", async function () {
        const confirmed = confirm("هل أنت متأكد من تسجيل الخروج؟");
        if (!confirmed) return;

        stopHeartbeat();
        stopAutoRefresh();
        await endAdminSession("logout");

        const client = getSupabaseClient();
        if (client) await client.auth.signOut();

        window.location.replace("admin-login.html");
    });
}

// ========================================
// 57. CLOSE MODALS ON OUTSIDE CLICK
// ========================================

window.addEventListener("click", function (event) {
    if (event.target === editModal && editModal) closeEditProductModal();
    if (event.target === orderModal && orderModal) orderModal.classList.remove("open");
    if (event.target === approvalModal && approvalModal) closeApprovalRequestModal();
    if (event.target === adjustStockModal && adjustStockModal) closeAdjustStockModalFn();
    if (event.target === addProductModal && addProductModal) {
        addProductModal.classList.remove("open");
    }
    const statusReasonModal = document.getElementById("statusReasonModal");
    if (event.target === statusReasonModal && statusReasonModal) {
        closeStatusReasonModal();
    }
});

// ========================================
// 58. START
// ========================================

document.addEventListener("DOMContentLoaded", async function () {
    if (!shouldInitAdminApp()) return;

    if (isLoginPage()) {
        await checkLoginPageSession();
        return;
    }

    if (isAdminDashboard()) {
        try {
            await protectAdminDashboard();
            if (typeof setupImageUploads === "function") {
                setupImageUploads(); // ✅ تهيئة رفع الصور
            }
        } catch (error) {
            console.error("Admin dashboard init error:", error);
            window.location.replace("admin-login.html");
        }
    }
});

// ========================================
// 58.5 AUTO REFRESH (كل دقيقة)
// ========================================

let autoRefreshInterval = null;

function startAutoRefresh() {
    stopAutoRefresh();

    autoRefreshInterval = setInterval(async () => {
        if (!isAdminDashboard() || !currentAdmin) return;

        try {
            // ✅ 1) نحرر الطلبات المنتهية أولاً
            await autoReleaseStaleOrders();

            // ✅ 2) نحدّث الطلبات + التنبيهات
            await loadAdminOrders();
            await loadApprovalRequests();

            // ✅ 3) نحدّث المراجعات (عشان الإشعارات والشارة)
            await loadAdminReviews();

            // ✅ 4) لو المستخدم على شاشة المخزون، نحدّثها كمان
            const currentTab = document.querySelector(".tab-content.active")?.id;
            if (currentTab === "viewInventory") {
                await loadAdminProducts();
                loadInventory();
                loadMovements();
            }
        } catch (err) {
            console.warn("Auto refresh error:", err);
        }
    }, 60 * 1000); // كل دقيقة
}

function stopAutoRefresh() {
    if (autoRefreshInterval) {
        clearInterval(autoRefreshInterval);
        autoRefreshInterval = null;
    }
}

// ========================================
// 59. SESSION PROTECTION
// ========================================

window.addEventListener("pageshow", async function () {
    if (!isAdminDashboard()) return;

    try {
        if (!(await getCurrentAdmin())) {
            window.location.replace("admin-login.html");
        }
    } catch (error) {
        console.warn("Admin pageshow guard error:", error);
    }
});

// ✅ فحص الجلسة كل دقيقة — لو اتنهت من السوبر أدمن → يخرج فورًا
setInterval(async () => {
    if (isAdminDashboard() && currentAdmin && currentSessionToken) {
        const ok = await verifyCurrentSession();
        if (!ok) {
            stopHeartbeat();
            const client = getSupabaseClient();
            if (client) await client.auth.signOut();
            localStorage.removeItem("adminSessionToken");
            alert("تم إنهاء جلستك من قبل المدير. جاري تسجيل الخروج...");
            window.location.replace("admin-login.html");
        }
    }
}, 60 * 1000);

// ✅ إغلاق التاب مش بيلغي الجلسة (عشان لو رجع يكمل)
// الجلسة بتلغي تلقائيًا بعد 30 دقيقة عدم نشاط

// ========================================
// 60. GLOBAL FUNCTIONS
// ========================================

window.switchTab = switchTab;
window.filterOrders = filterOrders;
window.filterApprovalRequests = filterApprovalRequests;
window.loadAdminProducts = loadAdminProducts;
window.loadAdminOrders = loadAdminOrders;
window.loadApprovalRequests = loadApprovalRequests;
window.loadInventory = loadInventory;
window.loadMovements = loadMovements;
window.filterInventory = filterInventory;
window.updateOrderStatus = updateOrderStatus;
window.sendWhatsAppStatusUpdate = sendWhatsAppStatusUpdate;
window.viewOrderDetails = viewOrderDetails;
window.prepareEditProduct = prepareEditProduct;
window.prepareDeleteProduct = prepareDeleteProduct;
window.approveChangeRequest = approveChangeRequest;
window.rejectChangeRequest = rejectChangeRequest;
window.viewApprovalRequest = viewApprovalRequest;
window.closeEditProductModal = closeEditProductModal;
window.closeApprovalRequestModal = closeApprovalRequestModal;
window.openStatusReasonModal = openStatusReasonModal;
window.closeStatusReasonModal = closeStatusReasonModal;
window.copyTrackingLink = copyTrackingLink;
window.openAdjustStockModal = openAdjustStockModal;
window.selectMovementType = selectMovementType;
window.releaseOrderReservation = releaseOrderReservation;
window.toggleSizeQuantity = toggleSizeQuantity;
window.updateTotalPreview = updateTotalPreview;
window.openExchangeRequestModal = openExchangeRequestModal;
window.closeExchangeRequestModal = closeExchangeRequestModalFn;
window.openExchangeReceivedModal = openExchangeReceivedModal;
window.closeExchangeReceivedModal = closeExchangeReceivedModalFn;
window.selectExchangeSize = selectExchangeSize;
window.showLowStockProducts = showLowStockProducts;
window.showOutOfStockProducts = showOutOfStockProducts;
window.showUrgentOrders = showUrgentOrders;
window.showExchangeOrders = showExchangeOrders;
window.openSalesPage = openSalesPage;
window.showActiveOrders = showActiveOrders;
window.showFollowUpOrders = showFollowUpOrders;
// ========================================
// 61. REPORTS — MAIN
// ========================================

let currentReportKey = null;

let salesReportOrders = [];
let salesReportTab = "orders";  // "orders" | "products"
let salesReportFilters = {
    from: null,
    to: null,
    preset: "month",
    status: "delivered",
    governorate: "all",
    customer: ""
};

let customersReportRaw = [];
let customersReportFilters = { sort: "spent_desc", type: "all", search: "" };

let dailyReportFilters = { from: null, to: null, preset: "month" };
let govReportFilters = { from: null, to: null, preset: "month" };
let prodReportFilters = { from: null, to: null, preset: "month" };
let statusReportFilters = { from: null, to: null, preset: "month" };
let exchangeReportFilters = { from: null, to: null, preset: "month" };

let productsReportData = [];
let inventoryReportData = [];
let exchangeReportData = [];

const PAYMENT_METHODS_META = {
    cash: { text: "كاش عند الاستلام", icon: "fa-money-bill-wave" },
    instapay: { text: "InstaPay", icon: "fa-mobile-screen" },
    unknown: { text: "غير محدد", icon: "fa-circle-question" }
};

// ========================================
// 62. NAVIGATION
// ========================================

function openReport(key) {
    // 1) نروح لتاب التقارير الأول
    document.querySelectorAll(".tab-content").forEach(tab => tab.classList.remove("active"));
    document.querySelectorAll(".nav-item").forEach(item => item.classList.remove("active"));

    document.getElementById("viewReports")?.classList.add("active");
    document.getElementById("tabNavReports")?.classList.add("active");

    const title = document.getElementById("pageTitle");
    const subtitle = document.getElementById("pageSubtitle");
    if (title) title.textContent = "التقارير والتحليلات";

    // قفل السايدبار في الموبايل
    document.getElementById("sidebar")?.classList.remove("open");
    document.getElementById("mobileOverlay")?.classList.remove("show");

    // 2) نخفي الـ home ونظهر التقرير المطلوب
    currentReportKey = key;

    const home = document.getElementById('reportsHome');
    if (home) home.style.display = 'none';

    document.querySelectorAll('.report-panel').forEach(p => p.classList.remove('active'));

    const panelMap = {
        sales: 'reportSales',
        daily: 'reportDaily',
        governorate: 'reportGovernorate',
        customers: 'reportCustomers',
        products: 'reportProducts',
        inventory: 'reportInventory',
        itemLedger: 'reportItemLedger',
        status: 'reportStatus',
        exchange: 'reportExchange'
    };

    const panelId = panelMap[key];
    if (panelId) {
        document.getElementById(panelId)?.classList.add('active');
    }

    const titles = {
        sales: 'المبيعات التفصيلية',
        daily: 'المبيعات اليومية',
        governorate: 'المبيعات حسب المحافظة',
        customers: 'تقرير العملاء',
        products: 'أداء المنتجات',
        inventory: 'حركة المخزون',
        itemLedger: 'كارت الصنف',
        status: 'حالات الطلبات',
        exchange: 'الاستبدال والاسترجاع'
    };

    if (subtitle) subtitle.textContent = titles[key] || '';

    // 3) نحمّل بيانات التقرير
    loadReportByKey(key);
}

function backToReportsHome() {
    currentReportKey = null;

    document.querySelectorAll('.report-panel').forEach(p => p.classList.remove('active'));
    const home = document.getElementById('reportsHome');
    if (home) home.style.display = 'block';

    const subtitle = document.getElementById('pageSubtitle');
    if (subtitle) subtitle.textContent = 'مركز التقارير الشامل';
}

function loadReportByKey(key) {
    if (key === 'sales') loadSalesReport();
    else if (key === 'daily') loadDailyReport();
    else if (key === 'governorate') loadGovernorateReport();
    else if (key === 'customers') loadCustomersReport();
    else if (key === 'products') loadProductsReport();
    else if (key === 'inventory') loadInventoryReport();
    else if (key === 'itemLedger') loadItemLedgerReport();
    else if (key === 'status') loadStatusReport();
    else if (key === 'exchange') loadExchangeReport();
}

// ========================================
// 63. PRESETS HELPERS
// ========================================

function _getPresetRange(preset) {
    const now = new Date();
    const sod = d => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
    const eod = d => { const x = new Date(d); x.setHours(23, 59, 59, 999); return x; };

    if (preset === "today") return { from: sod(now), to: eod(now) };
    if (preset === "week") {
        const f = new Date(now); f.setDate(f.getDate() - 6);
        return { from: sod(f), to: eod(now) };
    }
    if (preset === "month") {
        const f = new Date(now.getFullYear(), now.getMonth(), 1);
        return { from: sod(f), to: eod(now) };
    }
    if (preset === "year") {
        const f = new Date(now.getFullYear(), 0, 1);
        return { from: sod(f), to: eod(now) };
    }
    return { from: null, to: null };
}

// Local (browser/Cairo) calendar date as YYYY-MM-DD. toISOString() uses UTC and shifts late-night dates by a day.
function _localYMD(d) {
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
}

function _applyPresetToFilters(preset, filters, fromId, toId) {
    filters.preset = preset;
    const r = _getPresetRange(preset);
    filters.from = r.from;
    filters.to = r.to;

    const fEl = document.getElementById(fromId);
    const tEl = document.getElementById(toId);
    if (fEl) fEl.value = r.from ? _localYMD(r.from) : '';
    if (tEl) tEl.value = r.to ? _localYMD(r.to) : '';
}

function _applyManualFilters(filters, fromId, toId) {
    const fv = document.getElementById(fromId)?.value || '';
    const tv = document.getElementById(toId)?.value || '';
    filters.from = fv ? new Date(fv + 'T00:00:00') : null;
    filters.to = tv ? new Date(tv + 'T23:59:59') : null;
    filters.preset = 'custom';
}

// ========================================
// 64. SALES PRESETS
// ========================================

function setGovPreset(preset, btnEl) {
    document.querySelectorAll("#reportGovernorate .preset-chip").forEach(b => b.classList.remove('active'));
    btnEl?.classList.add('active');
    _applyPresetToFilters(preset, govReportFilters, 'govDateFrom', 'govDateTo');
    loadGovernorateReport();
}

function setProdPreset(preset, btnEl) {
    document.querySelectorAll("#reportProducts .preset-chip").forEach(b => b.classList.remove('active'));
    btnEl?.classList.add('active');
    _applyPresetToFilters(preset, prodReportFilters, 'prodDateFrom', 'prodDateTo');
    loadProductsReport();
}

function setStatusPreset(preset, btnEl) {
    document.querySelectorAll("#reportStatus .preset-chip").forEach(b => b.classList.remove('active'));
    btnEl?.classList.add('active');
    _applyPresetToFilters(preset, statusReportFilters, null, null);
    loadStatusReport();
}

function setExchangePreset(preset, btnEl) {
    document.querySelectorAll("#reportExchange .preset-chip").forEach(b => b.classList.remove('active'));
    btnEl?.classList.add('active');
    _applyPresetToFilters(preset, exchangeReportFilters, null, null);
    loadExchangeReport();
}

// ========================================
// 65. FETCH ORDERS IN RANGE (helper)
// ========================================

async function _fetchOrdersInRange(filters) {
    const client = getSupabaseClient();
    if (!client) return [];

    let q = client.from("orders").select("*").order("created_at", { ascending: false });
    if (filters?.from) q = q.gte("created_at", filters.from.toISOString());
    if (filters?.to) q = q.lte("created_at", filters.to.toISOString());

    const { data, error } = await q;
    if (error) throw error;
    return data || [];
}

// ========================================
// 66. SALES REPORT
// ========================================

async function loadSalesReport() {
    const listEl = document.getElementById("salesOrdersList");
    const prodEl = document.getElementById("salesProductsList");
    if (listEl) listEl.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:30px;color:#94a3b8;">جاري التحميل...</td></tr>`;
    if (prodEl) prodEl.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:30px;color:#94a3b8;">جاري التحميل...</td></tr>`;

    // ✅ تحديث ملخص الفلاتر
    updateSalesFilterSummary();

    try {
        const allOrders = await _fetchOrdersInRange(salesReportFilters);

        // ✅ فلترة أولية (استثناء الملغي والمرتجع نهائيًا)
        let filtered = allOrders.filter(o => !["cancelled", "refunded"].includes(o.status));

        // ✅ فلترة الحالة
        if (salesReportFilters.status && salesReportFilters.status !== "all") {
            filtered = filtered.filter(o => o.status === salesReportFilters.status);
        }

        // ✅ فلترة المحافظة
        if (salesReportFilters.governorate && salesReportFilters.governorate !== "all") {
            filtered = filtered.filter(o => o.governorate === salesReportFilters.governorate);
        }

        // ✅ فلترة العميل (اسم أو هاتف)
        if (salesReportFilters.customer) {
            const term = salesReportFilters.customer.toLowerCase();
            filtered = filtered.filter(o =>
                String(o.customer_name || "").toLowerCase().includes(term) ||
                String(o.customer_phone || "").includes(term)
            );
        }

        // ✅ المبيعات = الطلبات المسلّمة (SOLD_STATUSES). الباقي يظهر في سطر "قيد التنفيذ" منفصل
        if (!salesReportFilters.status || salesReportFilters.status === "all") {
            salesReportInProgress = filtered.filter(o => !SOLD_STATUSES.includes(o.status) && !RETURN_DEDUCTED_STATUSES.includes(o.status));
            salesReportReturned = filtered.filter(o => RETURN_DEDUCTED_STATUSES.includes(o.status));
            filtered = filtered.filter(o => SOLD_STATUSES.includes(o.status));
        } else {
            salesReportInProgress = [];
            salesReportReturned = [];
        }

        salesReportOrders = filtered;

        renderSalesKPIs();
        renderSalesOrdersTable();
        renderSalesProductsTable();
    } catch (err) {
        console.error("Sales Report Error:", err);
        if (listEl) listEl.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">حدث خطأ: ${escapeAdminHTML(err.message)}</td></tr>`;
        if (prodEl) prodEl.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">حدث خطأ: ${escapeAdminHTML(err.message)}</td></tr>`;
    }
}

// ✅ طلبات قيد التنفيذ (غير داخلة في المبيعات إلا بعد التسليم) - سطر منفصل في التقارير
let salesReportInProgress = [];
let salesReportReturned = [];
function _returnedSummaryRow(orders, colspan) {
    if (!orders || !orders.length) return "";
    let total = 0;
    orders.forEach(o => {
        const oItems = Array.isArray(o.items) ? o.items : [];
        const g = oItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0);
        total += g - Number(o.discount_total || 0);
    });
    return `
            <tr class="returned-row">
                <td colspan="${colspan}" style="color:#9a3412;background:#fff7ed;font-weight:700;"><div style="max-width:320px;white-space:normal;line-height:1.7;">مرتجع مستلم (متخصم من المبيعات): ${orders.length} طلب، ${Math.round(total).toLocaleString("en-US")} ج</div></td>
            </tr>`;
}
function _inProgressSummaryRow(orders, colspan) {
    if (!orders || !orders.length) return "";
    let total = 0;
    orders.forEach(o => {
        const oItems = Array.isArray(o.items) ? o.items : [];
        const g = oItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0);
        total += g - Number(o.discount_total || 0) + Number(o.shipping_cost || 0);
    });
    return `
            <tr class="in-progress-row">
                <td colspan="${colspan}" style="color:#92400e;background:#fffbeb;font-weight:700;"><div style="max-width:320px;white-space:normal;line-height:1.7;">قيد التنفيذ (مش محسوب في المبيعات لحد التسليم): ${orders.length} طلب، ${Math.round(total).toLocaleString("en-US")} ج</div></td>
            </tr>`;
}

// ✅ حساب الإجماليات
function _calcSalesTotals(orders) {
    let gross = 0, discount = 0, shipping = 0, total = 0, items = 0;

    orders.forEach(o => {
        const oItems = Array.isArray(o.items) ? o.items : [];
        const orderGross = oItems.reduce((s, i) => s + Number(i.price || 0) * Number(i.quantity || 0), 0);
        const orderDiscount = Number(o.discount_total || 0);
        const orderShipping = Number(o.shipping_cost || 0);

        gross += orderGross;
        discount += orderDiscount;
        shipping += orderShipping;
        total += orderGross - orderDiscount + orderShipping;

        items += oItems.reduce((s, i) => s + Number(i.quantity || 0), 0);
    });

    const net = gross - discount;

    return { gross, discount, net, shipping, total, items, orders: orders.length };
}

function renderSalesKPIs() {
    const t = _calcSalesTotals(salesReportOrders);

    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };

    set("salesKpiGross", t.gross.toLocaleString("en-US"));
    set("salesKpiDiscount", t.discount.toLocaleString("en-US"));
    set("salesKpiNet", t.net.toLocaleString("en-US"));
    set("salesKpiShipping", t.shipping.toLocaleString("en-US"));
    set("salesKpiTotal", t.total.toLocaleString("en-US"));
}

function renderSalesOrdersTable() {
    const listEl = document.getElementById("salesOrdersList");
    const totalsEl = document.getElementById("salesOrdersTotals");
    const countEl = document.getElementById("salesOrdersCount");

    if (!listEl) return;

    if (countEl) countEl.textContent = `${salesReportOrders.length} طلب`;

    if (!salesReportOrders.length) {
        listEl.innerHTML = `<tr><td colspan="10" style="text-align:center;padding:35px;color:#64748b;">لا توجد طلبات</td></tr>`;
        if (totalsEl) totalsEl.innerHTML = _inProgressSummaryRow(salesReportInProgress, 10) + _returnedSummaryRow(salesReportReturned, 10);
        return;
    }

    listEl.innerHTML = salesReportOrders.map((o, i) => {
        const items = Array.isArray(o.items) ? o.items : [];
        const gross = items.reduce((s, item) => s + Number(item.price || 0) * Number(item.quantity || 0), 0);
        const discount = Number(o.discount_total || 0);
        const net = gross - discount;
        const shipping = Number(o.shipping_cost || 0);
        const total = net + shipping;

        const discountCell = discount > 0
            ? `<div class="discount-cell"><span class="discount-amount">${discount.toLocaleString("en-US")}</span><button type="button" class="discount-view-btn" onclick="showDiscountDetails(${Number(o.id)})" title="تفاصيل الخصم"><i class="fa-solid fa-magnifying-glass"></i></button></div>`
            : `<span class="discount-amount zero">0</span>`;

        return `
            <tr>
                <td style="color:#94a3b8;font-weight:800;">${i + 1}</td>
                <td class="order-id-cell"><span>#</span>${escapeAdminHTML(o.id)}</td>
                <td class="customer-cell"><strong>${escapeAdminHTML(o.customer_name || "عميل")}</strong></td>
                <td style="font-size:12px;color:#64748b;">${escapeAdminHTML(o.governorate || "-")}</td>
                <td class="amount-cell">${gross.toLocaleString("en-US")} <span class="currency">ج.م</span></td>
                <td>${discountCell}</td>
                <td class="amount-cell" style="color:#16a34a;">${net.toLocaleString("en-US")} <span class="currency">ج.م</span></td>
                <td class="amount-cell" style="font-size:12px;color:#64748b;">${shipping === 0 ? "مجاني" : shipping.toLocaleString("en-US") + " ج.م"}</td>
                <td class="amount-cell" style="color:#2563eb;font-weight:800;">${total.toLocaleString("en-US")} <span class="currency">ج.م</span></td>
                <td>
                    <button type="button" class="action-icon-btn preview" onclick="viewOrderDetails(${Number(o.id)})">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    // ✅ صف الإجمالي
    if (totalsEl) {
        const t = _calcSalesTotals(salesReportOrders);
        totalsEl.innerHTML = `
            <tr>
                <td colspan="2" class="totals-label">الإجمالي: ${t.orders} طلب</td>
                <td colspan="2" class="totals-value">${t.items} قطعة</td>
                <td class="totals-value">${t.gross.toLocaleString("en-US")} ج</td>
                <td class="totals-value" style="color:#dc2626;">${t.discount.toLocaleString("en-US")} ج</td>
                <td class="totals-value" style="color:#16a34a;">${t.net.toLocaleString("en-US")} ج</td>
                <td class="totals-value">${t.shipping.toLocaleString("en-US")} ج</td>
                <td class="totals-value" style="color:#2563eb;">${t.total.toLocaleString("en-US")} ج</td>
                <td></td>
            </tr>
        ` + _inProgressSummaryRow(salesReportInProgress, 10) + _returnedSummaryRow(salesReportReturned, 10);
    }
}

// ✅ دالة المنتجات (نفس منطق التوزيع)
function renderSalesProductsTable() {
    const listEl = document.getElementById("salesProductsList");
    const totalsEl = document.getElementById("salesProductsTotals");
    const countEl = document.getElementById("salesProductsCount");

    if (!listEl) return;

    // ✅ نبني قائمة المنتجات مع توزيع الخصم
    const productMap = {};

    salesReportOrders.forEach(o => {
        const items = Array.isArray(o.items) ? o.items : [];
        const orderGross = items.reduce((s, it) => s + Number(it.price || 0) * Number(it.quantity || 0), 0);
        const orderDiscount = Number(o.discount_total || 0);

        items.forEach(item => {
            const key = String(item.id ?? item.name ?? "unknown");
            const qty = Number(item.quantity || 1);
            const price = Number(item.price || 0);
            const before = qty * price;

            // ✅ توزيع الخصم بنسبة القيمة
            let discountShare = 0;
            if (orderDiscount > 0 && orderGross > 0) {
                discountShare = (before / orderGross) * orderDiscount;
            }

            if (!productMap[key]) {
                productMap[key] = {
                    id: item.id,
                    name: item.name || "منتج",
                    image: item.image || "",
                    qty: 0,
                    before: 0,
                    discount: 0
                };
            }

            productMap[key].qty += qty;
            productMap[key].before += before;
            productMap[key].discount += discountShare;
        });
    });

    const list = Object.values(productMap).sort((a, b) => b.before - a.before);

    if (countEl) {
        const totalQty = list.reduce((s, p) => s + p.qty, 0);
        countEl.textContent = `${totalQty} قطعة`;
    }

    if (!list.length) {
        listEl.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:35px;color:#64748b;">لا توجد منتجات</td></tr>`;
        if (totalsEl) totalsEl.innerHTML = "";
        return;
    }

    listEl.innerHTML = list.map((p, i) => {
        const net = p.before - p.discount;
        const discountCell = p.discount > 0
            ? `<span class="discount-amount">${Math.round(p.discount).toLocaleString("en-US")}</span>`
            : `<span class="discount-amount zero">0</span>`;

        return `
            <tr>
                <td style="color:#94a3b8;font-weight:800;">${i + 1}</td>
                <td>
                    ${p.image
                        ? `<img src="${escapeAdminHTML(p.image)}" style="width:45px;height:45px;border-radius:10px;object-fit:cover;">`
                        : `<div style="width:45px;height:45px;border-radius:10px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;color:#94a3b8;"><i class="fa-solid fa-image"></i></div>`
                    }
                </td>
                <td><strong>${escapeAdminHTML(p.name)}</strong></td>
                <td style="text-align:center;font-weight:800;color:#8b5cf6;font-size:15px;">${p.qty}</td>
                <td class="amount-cell">${Math.round(p.before).toLocaleString("en-US")} <span class="currency">ج.م</span></td>
                <td>${discountCell}</td>
                <td class="amount-cell" style="color:#16a34a;font-weight:800;">${Math.round(net).toLocaleString("en-US")} <span class="currency">ج.م</span></td>
                <td>
                    <button type="button" class="action-icon-btn preview" onclick="showProductSalesDetails('${escapeAdminHTML(p.id)}')" title="تفاصيل">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    // ✅ صف الإجمالي
    if (totalsEl) {
        const totalQty = list.reduce((s, p) => s + p.qty, 0);
        const totalBefore = list.reduce((s, p) => s + p.before, 0);
        const totalDiscount = list.reduce((s, p) => s + p.discount, 0);
        const totalNet = totalBefore - totalDiscount;

        totalsEl.innerHTML = `
            <tr>
                <td colspan="3" class="totals-label">الإجمالي: ${list.length} منتج</td>
                <td class="totals-value">${totalQty} قطعة</td>
                <td class="totals-value">${Math.round(totalBefore).toLocaleString("en-US")} ج</td>
                <td class="totals-value" style="color:#dc2626;">${Math.round(totalDiscount).toLocaleString("en-US")} ج</td>
                <td class="totals-value" style="color:#16a34a;">${Math.round(totalNet).toLocaleString("en-US")} ج</td>
                <td></td>
            </tr>
        `;
    }
}

function exportSalesCSV() {
    if (!salesReportOrders.length) {
        alert("لا توجد بيانات");
        return;
    }

    const headers = [
        "Order ID",
        "Date",
        "Customer",
        "Phone",
        "Governorate",
        "City",
        "Address",
        "Payment",
        "Status",
        "Items",
        "Subtotal",
        "Shipping",
        "Total"
    ];

    const rows = salesReportOrders.map(o => {
        const items = Array.isArray(o.items) ? o.items : [];
        const itemsCount = items.reduce((s, i) => s + Number(i.quantity || 0), 0);

        // ✅ الإجمالي بيتحسب صح حتى للطلبات القديمة
        const total = Number(o.total_amount || 0);
        const shipping = Number(o.shipping_cost || 0);
        const subtotal = Number(o.subtotal || 0) || (total - shipping);

        return [
            o.id,
            formatDateForCSV(o.created_at),
            o.customer_name || "",
            o.customer_phone || "",
            o.governorate || "",
            o.city || "",
            (o.customer_address || "").replace(/\n/g, " ").replace(/\r/g, ""),
            o.payment_method === "instapay" ? "InstaPay" : "كاش",
            getStatusLabelArabic(o.status),
            itemsCount,
            subtotal,
            shipping,
            total
        ];
    });

    downloadCSV([headers, ...rows], `step-sales-${Date.now()}.csv`);
}

// ========================================
// 67. DAILY REPORT
// ========================================

async function loadDailyReport() {
    const el = document.getElementById("dailyList");
    const totalsEl = document.getElementById("dailyTotals");
    if (el) el.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:#94a3b8;">جاري التحميل...</td></tr>`;
    if (totalsEl) totalsEl.innerHTML = "";

    try {
        const allOrders = await _fetchOrdersInRange(dailyReportFilters);

        // ✅ نستثني الملغية والمرتجعة نهائيًا
        const _live = allOrders.filter(o => 
            !["cancelled", "refunded"].includes(o.status)
        );
        // ✅ المبيعات = الطلبات المسلّمة (SOLD_STATUSES). الباقي سطر "قيد التنفيذ" منفصل
        const orders = _live.filter(o => SOLD_STATUSES.includes(o.status));
        const _inProg = _live.filter(o => !SOLD_STATUSES.includes(o.status) && !RETURN_DEDUCTED_STATUSES.includes(o.status));
        const _retRec = _live.filter(o => RETURN_DEDUCTED_STATUSES.includes(o.status));

        // ✅ تجميع حسب اليوم
        const map = {};
        orders.forEach(o => {
            const d = new Date(o.created_at);
            const key = _localYMD(d);

            if (!map[key]) {
                map[key] = {
                    date: key,
                    orders: 0,
                    gross: 0,
                    discount: 0,
                    net: 0,
                    shipping: 0,
                    total: 0
                };
            }

            const items = Array.isArray(o.items) ? o.items : [];
            const orderGross = items.reduce((s, it) => s + Number(it.price || 0) * Number(it.quantity || 0), 0);
            const orderDiscount = Number(o.discount_total || 0);
            const orderShipping = Number(o.shipping_cost || 0);
            const orderNet = orderGross - orderDiscount;
            const orderTotal = orderNet + orderShipping;

            map[key].orders++;
            map[key].gross += orderGross;
            map[key].discount += orderDiscount;
            map[key].net += orderNet;
            map[key].shipping += orderShipping;
            map[key].total += orderTotal;
        });

        const list = Object.values(map).sort((a, b) => b.date.localeCompare(a.date));

        // ✅ الإجماليات الكلية
        const totals = {
            orders: list.reduce((s, d) => s + d.orders, 0),
            gross: list.reduce((s, d) => s + d.gross, 0),
            discount: list.reduce((s, d) => s + d.discount, 0),
            net: list.reduce((s, d) => s + d.net, 0),
            shipping: list.reduce((s, d) => s + d.shipping, 0),
            total: list.reduce((s, d) => s + d.total, 0)
        };

        // ✅ KPIs
        const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        set("dailyKpiGross", totals.gross.toLocaleString("en-US"));
        set("dailyKpiDiscount", totals.discount.toLocaleString("en-US"));
        set("dailyKpiNet", totals.net.toLocaleString("en-US"));
        set("dailyKpiShipping", totals.shipping.toLocaleString("en-US"));
        set("dailyKpiTotal", totals.total.toLocaleString("en-US"));

        if (!list.length) {
            if (el) el.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:35px;color:#64748b;">لا توجد بيانات</td></tr>`;
            if (totalsEl) totalsEl.innerHTML = _inProgressSummaryRow(_inProg, 7) + _returnedSummaryRow(_retRec, 7);
            return;
        }

        // ✅ الجدول
        if (el) {
            el.innerHTML = list.map(d => {
                const dateObj = new Date(d.date);
                const dateStr = dateObj.toLocaleDateString("ar-EG-u-nu-latn", {
                    weekday: "long",
                    day: "numeric",
                    month: "short"
                });

                const discountCell = d.discount > 0
                    ? `<span style="color:#dc2626;font-weight:800;">${Math.round(d.discount).toLocaleString("en-US")}</span>`
                    : `<span style="color:#cbd5e1;">0</span>`;

                return `
                    <tr>
                        <td style="font-weight:700;color:#111;">${escapeAdminHTML(dateStr)}<div style="font-size:11px;color:#94a3b8;margin-top:3px;">${d.date}</div></td>
                        <td style="text-align:center;font-weight:800;color:#8b5cf6;">${d.orders}</td>
                        <td class="amount-cell">${Math.round(d.gross).toLocaleString("en-US")} <span class="currency">ج.م</span></td>
                        <td>${discountCell}</td>
                        <td class="amount-cell" style="color:#16a34a;font-weight:800;">${Math.round(d.net).toLocaleString("en-US")} <span class="currency">ج.م</span></td>
                        <td class="amount-cell" style="font-size:12px;color:#64748b;">${d.shipping === 0 ? "—" : Math.round(d.shipping).toLocaleString("en-US") + " ج.م"}</td>
                        <td class="amount-cell" style="color:#2563eb;font-weight:800;">${Math.round(d.total).toLocaleString("en-US")} <span class="currency">ج.م</span></td>
                    </tr>
                `;
            }).join("");
        }

        // ✅ صف الإجمالي
        if (totalsEl) {
            totalsEl.innerHTML = `
                <tr>
                    <td colspan="1" class="totals-label">الإجمالي: ${list.length} يوم</td>
                    <td class="totals-value" style="text-align:center;">${totals.orders} طلب</td>
                    <td class="totals-value">${Math.round(totals.gross).toLocaleString("en-US")} ج</td>
                    <td class="totals-value" style="color:#dc2626;">${Math.round(totals.discount).toLocaleString("en-US")} ج</td>
                    <td class="totals-value" style="color:#16a34a;">${Math.round(totals.net).toLocaleString("en-US")} ج</td>
                    <td class="totals-value">${Math.round(totals.shipping).toLocaleString("en-US")} ج</td>
                    <td class="totals-value" style="color:#2563eb;">${Math.round(totals.total).toLocaleString("en-US")} ج</td>
                </tr>
            ` + _inProgressSummaryRow(_inProg, 7) + _returnedSummaryRow(_retRec, 7);
        }
    } catch (err) {
        console.error("Daily Report Error:", err);
        if (el) el.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">حدث خطأ: ${escapeAdminHTML(err.message)}</td></tr>`;
    }
}

// ========================================
// 68. GOVERNORATE REPORT
// ========================================

async function loadGovernorateReport() {
    const el = document.getElementById("govList");
    if (el) el.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:#94a3b8;">جاري التحميل...</td></tr>`;

    try {
        const allOrders = await _fetchOrdersInRange(govReportFilters);

        // ✅ المبيعات = الطلبات المسلّمة (SOLD_STATUSES) فقط، زي الداشبورد
        const orders = allOrders.filter(o => SOLD_STATUSES.includes(o.status));
        const map = {};
        orders.forEach(o => {
            const g = o.governorate || "غير محدد";
            if (!map[g]) map[g] = { gov: g, orders: 0, items: 0, revenue: 0 };
            map[g].orders++;
            map[g].revenue += orderGoodsAmount(o);
            map[g].shipping = (map[g].shipping || 0) + Number(o.shipping_cost || 0);
            (Array.isArray(o.items) ? o.items : []).forEach(i => map[g].items += Number(i.quantity || 0));
        });
        const list = Object.values(map).sort((a, b) => b.revenue - a.revenue);
        const totalRev = list.reduce((s, x) => s + x.revenue, 0);

        const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        set("govKpiCount", list.length);
        set("govKpiTop", list[0]?.gov || "-");
        set("govKpiRevenue", totalRev.toLocaleString("en-US"));
        _setShipNote(document.getElementById("govKpiRevenue"), list.reduce((s, x) => s + (x.shipping || 0), 0));

        if (!list.length) { el.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:35px;color:#64748b;">لا توجد بيانات</td></tr>`; return; }

        el.innerHTML = list.map((g, i) => {
            const pct = totalRev > 0 ? Math.round((g.revenue / totalRev) * 100) : 0;
            return `<tr><td style="font-weight:800;color:#94a3b8;">${i+1}</td><td><strong>${escapeAdminHTML(g.gov)}</strong></td><td style="text-align:center;font-weight:800;">${g.orders}</td><td style="text-align:center;font-weight:800;">${g.items}</td><td class="amount-cell">${g.revenue.toLocaleString("en-US")} <span class="currency">ج.م</span></td><td class="amount-cell" style="font-size:13px;color:#64748b;">${Math.round(g.revenue / g.orders).toLocaleString("en-US")} ج.م</td><td><div class="gov-bar"><div class="gov-bar-fill" style="width:${pct}%"></div></div><div style="font-size:11px;color:#64748b;margin-top:4px;font-weight:700;">${pct}%</div></td></tr>`;
        }).join("");
    } catch (err) {
        if (el) el.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">حدث خطأ: ${escapeAdminHTML(err.message)}</td></tr>`;
    }
}

function exportGovernorateCSV() {
    const rows = Array.from(document.querySelectorAll("#govList tr")).map(tr =>
        Array.from(tr.querySelectorAll("td")).map(td => td.innerText.trim())
    );
    if (!rows.length) { alert("لا توجد بيانات"); return; }
    downloadCSV([["#","Governorate","Orders","Items","Revenue","AOV","Percent"], ...rows], `step-governorate-${Date.now()}.csv`);
}

// ========================================
// 69. CUSTOMERS REPORT
// ========================================

async function loadCustomersReport() {
    const listEl = document.getElementById("customersList");
    if (listEl) listEl.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:30px;color:#94a3b8;">جاري التحميل...</td></tr>`;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const [ordersRes, profilesRes] = await Promise.all([
            client.from("orders").select("*").order("created_at", { ascending: false }),
            client.from("customer_profiles").select("id, full_name, phone")
        ]);
        if (ordersRes.error) throw ordersRes.error;

        // ✅ العملاء: الحساب عند التسليم فقط (SOLD_STATUSES) وبدون الشحن
        const orders = (ordersRes.data || []).filter(o => 
            SOLD_STATUSES.includes(o.status)
        );
        const profiles = profilesRes.data || [];

        const byPhone = {}, byId = {};
        profiles.forEach(p => { if (p.phone) byPhone[String(p.phone)] = p; if (p.id) byId[String(p.id)] = p; });

        const map = new Map();
        orders.forEach(o => {
            const k = o.customer_id ? `id:${o.customer_id}` : `phone:${o.customer_phone || "unknown"}`;
            if (!map.has(k)) {
                const p = o.customer_id ? byId[String(o.customer_id)] : byPhone[String(o.customer_phone)];
                map.set(k, { key: k, name: p?.full_name || o.customer_name || "عميل", phone: p?.phone || o.customer_phone || "-", ordersCount: 0, totalSpent: 0, firstOrderAt: o.created_at, lastOrderAt: o.created_at, orders: [] });
            }
            const c = map.get(k);
            c.ordersCount++;
            c.totalSpent += orderGoodsAmount(o);
            c.orders.push(o);
            if (new Date(o.created_at) < new Date(c.firstOrderAt)) c.firstOrderAt = o.created_at;
            if (new Date(o.created_at) > new Date(c.lastOrderAt)) c.lastOrderAt = o.created_at;
        });

        customersReportRaw = Array.from(map.values());

        const sorted = [...customersReportRaw].sort((a, b) => b.totalSpent - a.totalSpent);
        const vipCount = Math.max(1, Math.ceil(sorted.length * 0.2));
        const vipKeys = new Set(sorted.slice(0, vipCount).filter(c => c.ordersCount >= 2).map(c => c.key));
        customersReportRaw.forEach(c => {
            c.isVIP = vipKeys.has(c.key);
            c.type = c.ordersCount === 1 ? "new" : "repeat";
        });

        renderCustomersKPIs();
        renderCustomersTable();
    } catch (err) {
        console.error(err);
        if (listEl) listEl.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">حدث خطأ: ${escapeAdminHTML(err.message)}</td></tr>`;
    }
}

function renderCustomersKPIs() {
    const c = customersReportRaw;
    const total = c.length;
    const totalSpent = c.reduce((s, x) => s + x.totalSpent, 0);
    const ltv = total > 0 ? totalSpent / total : 0;
    const newCount = c.filter(x => x.type === "new").length;
    const repeat = c.filter(x => x.type === "repeat").length;
    const rr = total > 0 ? Math.round((repeat / total) * 100) : 0;
    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    set("customersKpiTotal", total.toLocaleString("en-US"));
    set("customersKpiLTV", Math.round(ltv).toLocaleString("en-US"));
    set("customersKpiNew", newCount.toLocaleString("en-US"));
    set("customersKpiRepeatRate", `${rr}%`);
}

function setCustomerType(type, btnEl) {
    customersReportFilters.type = type;
    document.querySelectorAll(".customer-type-chips .preset-chip").forEach(b => b.classList.toggle("active", b.dataset.type === type));
    renderCustomersTable();
}

function renderCustomersTable() {
    const listEl = document.getElementById("customersList");
    const countEl = document.getElementById("customersCount");
    if (!listEl) return;

    let list = [...customersReportRaw];
    const t = customersReportFilters.type;
    if (t === "vip") list = list.filter(c => c.isVIP);
    else if (t === "new") list = list.filter(c => c.type === "new");
    else if (t === "repeat") list = list.filter(c => c.type === "repeat");

    const s = (customersReportFilters.search || "").trim().toLowerCase();
    if (s) list = list.filter(c => String(c.name).toLowerCase().includes(s) || String(c.phone).toLowerCase().includes(s));

    const sort = customersReportFilters.sort;
    list.sort((a, b) => {
        if (sort === "spent_desc") return b.totalSpent - a.totalSpent;
        if (sort === "orders_desc") return b.ordersCount - a.ordersCount;
        if (sort === "recent") return new Date(b.lastOrderAt) - new Date(a.lastOrderAt);
        if (sort === "name") return String(a.name).localeCompare(String(b.name), "ar");
        return 0;
    });

    if (countEl) countEl.textContent = `${list.length} عميل`;
    if (!list.length) { listEl.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:35px;color:#64748b;">لا يوجد عملاء مطابقين</td></tr>`; return; }

    listEl.innerHTML = list.map((c, i) => {
        const aov = c.ordersCount > 0 ? c.totalSpent / c.ordersCount : 0;
        const tb = c.type === "new" ? `<span class="type-badge new"><i class="fa-solid fa-user-plus"></i> جديد</span>` : `<span class="type-badge repeat"><i class="fa-solid fa-repeat"></i> متكرر</span>`;
        const vb = c.isVIP ? `<span class="vip-badge"><i class="fa-solid fa-crown"></i> VIP</span>` : "";
        return `<tr><td style="font-weight:800;color:#94a3b8;">${i+1}</td><td><div class="customer-cell-modern"><strong>${escapeAdminHTML(c.name)}</strong><small>${c.ordersCount} طلب</small>${vb}</div></td><td class="phone-cell"><div class="phone" style="direction:ltr;justify-content:flex-end;">${escapeAdminHTML(c.phone)}</div></td><td style="text-align:center;font-weight:800;font-size:15px;">${c.ordersCount}</td><td class="amount-cell">${c.totalSpent.toLocaleString("en-US")} <span class="currency">ج.م</span></td><td class="amount-cell" style="font-size:13px;color:#64748b;">${Math.round(aov).toLocaleString("en-US")} ج.م</td><td class="date-cell">${formatDate(c.lastOrderAt)}</td><td>${tb}</td><td><button type="button" class="action-icon-btn preview" onclick="showCustomerDetails('${escapeAdminHTML(c.key)}')"><i class="fa-solid fa-eye"></i></button></td></tr>`;
    }).join("");
}

function showCustomerDetails(key) {
    const c = customersReportRaw.find(x => x.key === key);
    if (!c || !orderModal || !orderModalDetails) return;

    const ordersHTML = c.orders.sort((a, b) => new Date(b.created_at) - new Date(a.created_at)).map(o => {
        const pm = (o.payment_method || "unknown").toLowerCase();
        const m = PAYMENT_METHODS_META[pm] || PAYMENT_METHODS_META.unknown;
        const cls = pm === "cash" ? "cash" : pm === "instapay" ? "instapay" : "unknown";
        return `<div class="order-detail-item" style="cursor:pointer;" onclick="viewOrderDetails(${Number(o.id)})"><div class="order-detail-info"><h4>طلب #${escapeAdminHTML(o.id)}</h4><div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">${getStatusBadge(o.status)}<span class="payment-badge ${cls}"><i class="fa-solid ${m.icon}"></i> ${escapeAdminHTML(m.text)}</span></div><div style="font-size:12px;color:#64748b;margin-top:8px;">${formatDate(o.created_at)}</div></div><div class="order-detail-price">${Number(o.total_amount || 0).toLocaleString("en-US")} ج</div></div>`;
    }).join("");

        const aov = c.ordersCount > 0 ? c.totalSpent / c.ordersCount : 0;
    orderModalDetails.innerHTML = `<h3 style="margin-bottom:14px;"><i class="fa-solid fa-user"></i> ملف العميل</h3><div style="background:#f8fafc;padding:16px;border-radius:12px;margin-bottom:18px;line-height:1.9;"><div><strong>الاسم:</strong> ${escapeAdminHTML(c.name)}</div><div><strong>الهاتف:</strong> <span style="direction:ltr;display:inline-block;">${escapeAdminHTML(c.phone)}</span></div><div><strong>عدد الطلبات:</strong> ${c.ordersCount}</div><div><strong>إجمالي الشراء:</strong> <span style="color:#16a34a;font-weight:800;">${c.totalSpent.toLocaleString("en-US")} ج.م</span></div><div><strong>متوسط الطلب:</strong> ${Math.round(aov).toLocaleString("en-US")} ج.م</div><div><strong>أول طلب:</strong> ${formatDate(c.firstOrderAt)}</div><div><strong>آخر طلب:</strong> ${formatDate(c.lastOrderAt)}</div>${c.isVIP ? `<div style="margin-top:8px;"><span class="vip-badge"><i class="fa-solid fa-crown"></i> عميل VIP</span></div>` : ""}</div><h4 style="margin-bottom:10px;"><i class="fa-solid fa-box"></i> سجل الطلبات (${c.ordersCount})</h4>${ordersHTML}`;

    // ✅ نخفي زر الطباعة (لأن ده ملف عميل مش طلب)
    currentInvoiceOrder = null;
    const printBtn = document.getElementById("printOrderInvoiceBtn");
    if (printBtn) printBtn.style.display = "none";

    orderModal.classList.add("open");
}

function exportCustomersCSV() {
    if (!customersReportRaw.length) { alert("لا توجد بيانات"); return; }
    let list = [...customersReportRaw];
    const t = customersReportFilters.type;
    if (t === "vip") list = list.filter(c => c.isVIP);
    else if (t === "new") list = list.filter(c => c.type === "new");
    else if (t === "repeat") list = list.filter(c => c.type === "repeat");
    const s = (customersReportFilters.search || "").trim().toLowerCase();
    if (s) list = list.filter(c => String(c.name).toLowerCase().includes(s) || String(c.phone).toLowerCase().includes(s));
    const headers = [
        "Customer Name",
        "Phone",
        "Orders Count",
        "Total Spent",
        "AOV",
        "First Order",
        "Last Order",
        "Type",
        "VIP"
    ];

    const rows = list.map(c => {
        const aov = c.ordersCount > 0 ? c.totalSpent / c.ordersCount : 0;
        return [
            c.name || "",
            c.phone || "",
            c.ordersCount,
            c.totalSpent,
            Math.round(aov),
            formatDateForCSV(c.firstOrderAt),
            formatDateForCSV(c.lastOrderAt),
            c.type === "new" ? "جديد" : "متكرر",
            c.isVIP ? "نعم" : "لا"
        ];
    });

    downloadCSV([headers, ...rows], `step-customers-${Date.now()}.csv`);
}

// ========================================
// 70. PRODUCTS PERFORMANCE
// ========================================

async function loadProductsReport() {
    const listEl = document.getElementById("productsReportList");
    if (listEl) listEl.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:#94a3b8;">جاري التحميل...</td></tr>`;

    try {
        const allOrders = await _fetchOrdersInRange(prodReportFilters);

        // ✅ المبيعات = الطلبات المسلّمة (SOLD_STATUSES) فقط، زي الداشبورد
        const orders = allOrders.filter(o => SOLD_STATUSES.includes(o.status));
        const map = {};
        orders.forEach(o => (Array.isArray(o.items) ? o.items : []).forEach(item => {
            const k = String(item.id ?? item.name);
            if (!map[k]) {
                const product = adminProducts.find(p => Number(p.id) === Number(item.id));
                map[k] = {
                    id: item.id, name: item.name || "منتج", image: item.image || "",
                    quantity: 0, revenue: 0,
                    stock: product ? getAvailableStock(product) : null
                };
            }
            map[k].quantity += Number(item.quantity || 1);
            map[k].revenue += Number(item.quantity || 1) * Number(item.price || 0);
        }));

        const list = Object.values(map).sort((a, b) => b.revenue - a.revenue);
        productsReportData = list;

        const totalItems = list.reduce((s, p) => s + p.quantity, 0);
        const totalRev = list.reduce((s, p) => s + p.revenue, 0);

        const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        set("prodKpiTotal", list.length);
        set("prodKpiItems", totalItems.toLocaleString("en-US"));
        set("prodKpiRevenue", totalRev.toLocaleString("en-US"));
        set("prodKpiTop", list[0]?.name || "-");

        if (!list.length) { listEl.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:35px;color:#64748b;">لا توجد مبيعات</td></tr>`; return; }

        listEl.innerHTML = list.map((p, i) => {
            let stockBadge = "-";
            if (p.stock !== null) {
                const cls = p.stock === 0 ? "out" : p.stock <= 5 ? "low" : "good";
                stockBadge = `<span class="stock-pill ${cls}">${p.stock}</span>`;
            }
            return `<tr><td style="font-weight:800;color:#94a3b8;">${i+1}</td><td>${p.image ? `<img src="${escapeAdminHTML(p.image)}" style="width:45px;height:45px;border-radius:10px;object-fit:cover;">` : `<div style="width:45px;height:45px;border-radius:10px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;color:#94a3b8;"><i class="fa-solid fa-image"></i></div>`}</td><td><strong>${escapeAdminHTML(p.name)}</strong></td><td style="text-align:center;font-weight:800;color:#8b5cf6;font-size:15px;">${p.quantity}</td><td class="amount-cell">${p.revenue.toLocaleString("en-US")} <span class="currency">ج.م</span></td><td style="text-align:center;">${stockBadge}</td><td><span style="font-size:12px;color:#16a34a;font-weight:800;">مبيع</span></td></tr>`;
        }).join("");
    } catch (err) {
        if (listEl) listEl.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">حدث خطأ: ${escapeAdminHTML(err.message)}</td></tr>`;
    }
}

function exportProductsCSV() {
    if (!productsReportData.length) { alert("لا توجد بيانات"); return; }
    const headers = ["#","Product","Qty Sold","Revenue","Stock"];
    const rows = productsReportData.map((p, i) => [
        i + 1,
        p.name || "",
        p.quantity,
        p.revenue,
        p.stock ?? "-"
    ]);
    downloadCSV([headers, ...rows], `step-products-${Date.now()}.csv`);
}

// ========================================
// 71. INVENTORY MOVEMENTS REPORT
// ========================================

async function loadInventoryReport() {
    const listEl = document.getElementById("inventoryReportList");
    if (listEl) listEl.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:#94a3b8;">جاري التحميل...</td></tr>`;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { data, error } = await client.from("inventory_movements").select("*").order("created_at", { ascending: false }).limit(500);
        if (error) throw error;
        inventoryReportData = data || [];
        renderInventoryReport();
    } catch (err) {
        if (listEl) listEl.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">حدث خطأ: ${escapeAdminHTML(err.message)}</td></tr>`;
    }
}

function renderInventoryReport() {
    const listEl = document.getElementById("inventoryReportList");
    if (!listEl) return;

    let list = [...inventoryReportData];
    const t = document.getElementById("invReportType")?.value || "all";

    // ✅ فلتر نوع الحركة
    if (t !== "all") {
        list = list.filter(m => m.movement_type === t);
    }

    // ✅ فلتر المنتج المختار من الـ Picker
    if (selectedPickerProductId !== null) {
        list = list.filter(m => 
            Number(m.product_id) === Number(selectedPickerProductId)
        );
    }

    const totalIn = list.filter(m => Number(m.quantity) > 0).reduce((s, m) => s + Number(m.quantity), 0);
    const totalOut = list.filter(m => Number(m.quantity) < 0).reduce((s, m) => s + Math.abs(Number(m.quantity)), 0);

    const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
    set("invReportKpiTotal", list.length.toLocaleString("en-US"));
    set("invReportKpiIn", totalIn.toLocaleString("en-US"));
    set("invReportKpiOut", totalOut.toLocaleString("en-US"));

    if (!list.length) { listEl.innerHTML = `<tr><td colspan="7" style="text-align:center;padding:35px;color:#64748b;">لا توجد حركات</td></tr>`; return; }

    const typeLabels = { purchase: "شراء", sale: "بيع", damage: "تلف", adjustment: "تسوية", initial: "رصيد افتتاحي", return: "مرتجع" };
    const typeColors = {
        purchase: { bg: "#dcfce7", color: "#16a34a" },
        sale: { bg: "#dbeafe", color: "#2563eb" },
        damage: { bg: "#fee2e2", color: "#dc2626" },
        adjustment: { bg: "#fef3c7", color: "#d97706" },
        initial: { bg: "#f3e8ff", color: "#8b5cf6" },
        return: { bg: "#fed7aa", color: "#c2410c" }
    };

    listEl.innerHTML = list.map(m => {
        const p = adminProducts.find(x => Number(x.id) === Number(m.product_id));
        const c = typeColors[m.movement_type] || { bg: "#f1f5f9", color: "#64748b" };
        const qty = Number(m.quantity);
        const sign = qty > 0 ? "+" : "";
        const qtyColor = qty > 0 ? "#16a34a" : "#dc2626";
        return `<tr><td class="date-cell">${formatDate(m.created_at)}</td><td><strong>${escapeAdminHTML(p?.name || "منتج محذوف")}</strong></td><td><span style="display:inline-block;padding:4px 10px;border-radius:8px;font-size:11px;font-weight:800;background:${c.bg};color:${c.color};">${escapeAdminHTML(typeLabels[m.movement_type] || m.movement_type)}</span></td><td style="font-weight:800;color:${qtyColor};font-size:15px;">${sign}${qty}</td><td style="font-weight:800;">${m.new_stock ?? "-"}</td><td style="font-size:12px;color:#475569;">${escapeAdminHTML(m.reason || "-")}</td><td style="font-size:12px;color:#94a3b8;">${escapeAdminHTML(m.performed_by_username || "system")}</td></tr>`;
    }).join("");
}

function exportInventoryCSV() {
    if (!inventoryReportData.length) {
        alert("لا توجد بيانات");
        return;
    }

    const typeLabels = {
        purchase: "شراء",
        sale: "بيع",
        damage: "تلف",
        adjustment: "تسوية",
        initial: "رصيد افتتاحي",
        return: "مرتجع"
    };

    const headers = [
        "Date",
        "Product",
        "Type",
        "Change",
        "New Stock",
        "Reason",
        "By"
    ];

    const rows = inventoryReportData.map(m => {
        const p = adminProducts.find(x => Number(x.id) === Number(m.product_id));
        return [
            formatDateForCSV(m.created_at),
            p?.name || "منتج محذوف",
            typeLabels[m.movement_type] || m.movement_type || "",
            Number(m.quantity || 0),
            Number(m.new_stock || 0),
            m.reason || "",
            m.performed_by_username || "system"
        ];
    });

    downloadCSV([headers, ...rows], `step-inventory-${Date.now()}.csv`);
}
// ========================================
// 72. STATUS REPORT
// ========================================

async function loadStatusReport() {
    const el = document.getElementById("statusFullBreakdown");
    if (el) el.innerHTML = `<div class="empty-state"><i class="fa-solid fa-spinner fa-spin"></i></div>`;

    try {
        const orders = await _fetchOrdersInRange(statusReportFilters);
        const map = {};
        orders.forEach(o => { const s = o.status || "unknown"; map[s] = (map[s] || 0) + 1; });

        const total = orders.length;
        const delivered = orders.filter(o => o.status === "delivered").length;
        const cancelled = orders.filter(o => o.status === "cancelled").length;
        const active = orders.filter(o => ["pending","preparing","shipped"].includes(o.status)).length;

        const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        set("statusKpiTotal", total);
        set("statusKpiDelivered", delivered);
        set("statusKpiActive", active);
        set("statusKpiCancelled", cancelled);

        const entries = Object.entries(map).sort((a, b) => b[1] - a[1]);
        if (!entries.length) { el.innerHTML = `<div class="empty-state"><p>لا توجد بيانات</p></div>`; return; }

        el.innerHTML = entries.map(([s, c]) => {
            const pct = total > 0 ? Math.round((c / total) * 100) : 0;
            return `<div class="breakdown-item"><div style="flex:1;display:flex;align-items:center;gap:12px;">${getStatusBadge(s)}<div style="font-size:12px;color:#64748b;font-weight:700;">${pct}%</div></div><div class="breakdown-value">${c} طلب</div></div>`;
        }).join("");
    } catch (err) {
        if (el) el.innerHTML = `<div class="empty-state" style="color:#dc2626;"><p>حدث خطأ: ${escapeAdminHTML(err.message)}</p></div>`;
    }
}

// ========================================
// 73. EXCHANGE / RETURN REPORT
// ========================================

async function loadExchangeReport() {
    const listEl = document.getElementById("exchangeList");
    if (listEl) listEl.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:30px;color:#94a3b8;">جاري التحميل...</td></tr>`;

    try {
        const orders = await _fetchOrdersInRange(exchangeReportFilters);
        const relevant = orders.filter(o => ["return_requested","return_received","refunded","exchange_requested","exchange_received","exchange_shipped","exchanged"].includes(o.status));
        exchangeReportData = relevant;

        const returns = relevant.filter(o => o.status.startsWith("return")).length;
        const exchanges = relevant.filter(o => o.status.startsWith("exchange")).length;
        const completed = relevant.filter(o => ["refunded","exchanged"].includes(o.status)).length;
        const value = relevant.reduce((s, o) => s + Number(o.total_amount || 0), 0);

        const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        set("exchKpiReturns", returns);
        set("exchKpiExchanges", exchanges);
        set("exchKpiCompleted", completed);
        set("exchKpiValue", value.toLocaleString("en-US"));

        if (!relevant.length) { listEl.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:35px;color:#64748b;">لا توجد طلبات استبدال أو استرجاع</td></tr>`; return; }

        listEl.innerHTML = relevant.map(o => {
            const reason = o.return_reason || o.exchange_reason || "-";
            return `<tr><td class="order-id-cell"><span>#</span>${escapeAdminHTML(o.id)}</td><td class="customer-cell"><strong>${escapeAdminHTML(o.customer_name || "عميل")}</strong></td><td class="phone-cell"><div class="phone" style="direction:ltr;justify-content:flex-end;">${escapeAdminHTML(o.customer_phone || "-")}</div></td><td class="date-cell">${formatDate(o.created_at)}</td><td>${getStatusBadge(o.status)}</td><td class="amount-cell">${Number(o.total_amount || 0).toLocaleString("en-US")} <span class="currency">ج.م</span></td><td style="font-size:12px;color:#475569;">${escapeAdminHTML(reason)}</td><td><button type="button" class="action-icon-btn preview" onclick="viewOrderDetails(${Number(o.id)})"><i class="fa-solid fa-eye"></i></button></td></tr>`;
        }).join("");
    } catch (err) {
        if (listEl) listEl.innerHTML = `<tr><td colspan="8" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">حدث خطأ: ${escapeAdminHTML(err.message)}</td></tr>`;
    }
}

// ========================================
// 74. CSV HELPER
// ========================================

function formatDateForCSV(dateValue) {
    if (!dateValue) return "";
    const d = new Date(dateValue);
    if (isNaN(d.getTime())) return "";
    const pad = n => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

// ✅ خريطة تحويل حالات الطلبات للعربي
function getStatusLabelArabic(status) {
    const map = {
        pending: "جديدة",
        preparing: "قيد التحضير",
        shipped: "تم الشحن",
        delivered: "تم التوصيل",
        return_requested: "طلب استرجاع",
        return_received: "تم استلام المنتج للاسترجاع",
        returned: "تم الاسترجاع",
        refunded: "تم رد المبلغ",
        exchange_requested: "طلب استبدال",
        exchange_received: "تم استلام المنتج للاستبدال",
        exchange_shipped: "تم شحن البديل",
        exchanged: "تم الاستبدال",
        cancelled: "ملغى"
    };
    return map[status] || status || "";
}

function downloadCSV(rows, filename) {
    // ✅ Excel في المنطقة العربية بيستخدم ; كفاصل افتراضي
    const SEP = ";";

    const escapeCell = (cell, colIndex, headers) => {
        if (cell == null) return "";
        let v = String(cell);

        // ✅ لو رقم موبايل → نستخدم صيغة ="" عشان Excel يخليه نص بدون Tab
        if (/^0\d{9,}$/.test(v)) {
            return `"=""${v}"""`;
        }

        if (
            v.includes(SEP) ||
            v.includes('"') ||
            v.includes("\n") ||
            v.includes("\r")
        ) {
            return `"${v.replace(/"/g, '""')}"`;
        }
        return v;
    };

    const headers = rows[0] || [];

    const csv = rows
        .map(row => row.map((cell, i) => escapeCell(cell, i, headers)).join(SEP))
        .join("\r\n");

    const blob = new Blob(["\uFEFF" + csv], {
        type: "text/csv;charset=utf-8;"
    });

    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast("تم تصدير الملف ✅");
}

// ========================================
// 75. WIRE INPUTS
// ========================================

document.addEventListener("DOMContentLoaded", () => {
    const s = document.getElementById("customersSearchInput");
    if (s) {
        let t;
        s.addEventListener("input", e => { clearTimeout(t); t = setTimeout(() => { customersReportFilters.search = e.target.value; renderCustomersTable(); }, 250); });
    }
    const so = document.getElementById("customersSortSelect");
    if (so) so.addEventListener("change", e => { customersReportFilters.sort = e.target.value; renderCustomersTable(); });

    // ✅ نوع الحركة
    const it = document.getElementById("invReportType");
    if (it) it.addEventListener("change", renderInventoryReport);

    // ✅ بحث المنتج في الـ Picker (SKU)
    const pickerSku = document.getElementById("pickerSearchSku");
    if (pickerSku) {
        let t;
        pickerSku.addEventListener("input", e => {
            clearTimeout(t);
            t = setTimeout(() => {
                renderProductPickerList(e.target.value, document.getElementById("pickerSearchName")?.value || "");
            }, 200);
        });
    }

    // ✅ بحث المنتج في الـ Picker (Name)
    const pickerName = document.getElementById("pickerSearchName");
    if (pickerName) {
        let t;
        pickerName.addEventListener("input", e => {
            clearTimeout(t);
            t = setTimeout(() => {
                renderProductPickerList(document.getElementById("pickerSearchSku")?.value || "", e.target.value);
            }, 200);
        });
    }
});

// ========================================
// 76. GLOBAL EXPORTS
// ========================================

window.openReport = openReport;
window.backToReportsHome = backToReportsHome;
window.setGovPreset = setGovPreset;
window.setProdPreset = setProdPreset;
window.setStatusPreset = setStatusPreset;
window.setExchangePreset = setExchangePreset;
window.exportSalesCSV = exportSalesCSV;
window.exportCustomersCSV = exportCustomersCSV;
window.exportGovernorateCSV = exportGovernorateCSV;
window.exportProductsCSV = exportProductsCSV;
window.exportInventoryCSV = exportInventoryCSV;
window.setCustomerType = setCustomerType;
window.showCustomerDetails = showCustomerDetails;
window.loadDailyReport = loadDailyReport;
window.loadGovernorateReport = loadGovernorateReport;
window.loadProductsReport = loadProductsReport;
window.loadInventoryReport = loadInventoryReport;
window.loadStatusReport = loadStatusReport;
window.loadExchangeReport = loadExchangeReport;

// ========================================
// 77. PRODUCT IMAGE UPLOAD
// ========================================

const SUPABASE_STORAGE_BUCKET = "product-images";

function setupImageUploads() {
    setupOneImageUpload({
        zoneId: "addImageZone",
        fileId: "addImageFile",
        emptyId: "addImageEmpty",
        previewId: "addImagePreview",
        previewImgId: "addImagePreviewImg",
        loadingId: "addImageLoading",
        urlInputId: "imageUrl"
    });

    setupOneImageUpload({
        zoneId: "editImageZone",
        fileId: "editImageFile",
        emptyId: "editImageEmpty",
        previewId: "editImagePreview",
        previewImgId: "editImagePreviewImg",
        loadingId: "editImageLoading",
        urlInputId: "editImageUrl"
    });

    // ✅ تهيئة رفع الصور المتعددة
    setupMultiImageUploads();
}

function setupOneImageUpload(config) {
    const zone = document.getElementById(config.zoneId);
    const fileInput = document.getElementById(config.fileId);
    const urlInput = document.getElementById(config.urlInputId);

    if (!zone || !fileInput) return;

    // ✅ ضغط على المنطقة → فتح نافذة اختيار الملف
    zone.addEventListener("click", (e) => {
        if (e.target.closest(".image-remove-btn")) return;
        fileInput.click();
    });

    // ✅ اختيار ملف
    fileInput.addEventListener("change", (e) => {
        const file = e.target.files?.[0];
        if (file) uploadProductImage(file, config);
    });

    // ✅ سحب وإفلات
    zone.addEventListener("dragover", (e) => {
        e.preventDefault();
        zone.classList.add("dragover");
    });
    zone.addEventListener("dragleave", () => {
        zone.classList.remove("dragover");
    });
    zone.addEventListener("drop", (e) => {
        e.preventDefault();
        zone.classList.remove("dragover");
        const file = e.dataTransfer.files?.[0];
        if (file && file.type.startsWith("image/")) {
            uploadProductImage(file, config);
        }
    });

    // ✅ لو المستخدم لصق رابط في الـ input
    urlInput?.addEventListener("input", () => {
        const url = urlInput.value.trim();
        if (url) {
            showImagePreview(url, config);
        } else {
            hideImagePreview(config);
        }
    });
}

async function uploadProductImage(file, config) {
    // ✅ التحقق
    if (!file.type.startsWith("image/")) {
        alert("الملف المختار ليس صورة");
        return;
    }

    if (file.size > 5 * 1024 * 1024) {
        alert("حجم الصورة أكبر من 5 ميجا");
        return;
    }

    const client = getSupabaseClient();
    if (!client) return;

    const emptyEl = document.getElementById(config.emptyId);
    const previewEl = document.getElementById(config.previewId);
    const loadingEl = document.getElementById(config.loadingId);

    // ✅ إظهار حالة التحميل
    if (emptyEl) emptyEl.style.display = "none";
    if (previewEl) previewEl.style.display = "none";
    if (loadingEl) loadingEl.style.display = "flex";

    try {
        const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
        const filename = `products/${Date.now()}_${Math.random().toString(36).substring(2, 10)}.${ext}`;

        const { data, error } = await client.storage
            .from(SUPABASE_STORAGE_BUCKET)
            .upload(filename, file, {
                cacheControl: "3600",
                upsert: false
            });

        if (error) throw error;

        const { data: urlData } = client.storage
            .from(SUPABASE_STORAGE_BUCKET)
            .getPublicUrl(data.path);

        const publicUrl = urlData.publicUrl;

        // ✅ حفظ الرابط في الـ input
        const urlInput = document.getElementById(config.urlInputId);
        if (urlInput) urlInput.value = publicUrl;

        // ✅ عرض المعاينة
        showImagePreview(publicUrl, config);

        showToast("تم رفع الصورة ✅");

    } catch (err) {
        console.error("Upload error:", err);
        alert("فشل رفع الصورة:\n\n" + (err.message || "خطأ غير متوقع"));
        if (emptyEl) emptyEl.style.display = "flex";
    } finally {
        if (loadingEl) loadingEl.style.display = "none";
    }
}

function showImagePreview(url, config) {
    const emptyEl = document.getElementById(config.emptyId);
    const previewEl = document.getElementById(config.previewId);
    const previewImg = document.getElementById(config.previewImgId);

    if (emptyEl) emptyEl.style.display = "none";
    if (previewEl) previewEl.style.display = "flex";
    if (previewImg) previewImg.src = url;
}

function hideImagePreview(config) {
    const emptyEl = document.getElementById(config.emptyId);
    const previewEl = document.getElementById(config.previewId);

    if (emptyEl) emptyEl.style.display = "flex";
    if (previewEl) previewEl.style.display = "none";
}

function clearImageUpload(mode) {
    const map = {
        add: {
            emptyId: "addImageEmpty",
            previewId: "addImagePreview",
            previewImgId: "addImagePreviewImg",
            urlInputId: "imageUrl",
            fileId: "addImageFile"
        },
        edit: {
            emptyId: "editImageEmpty",
            previewId: "editImagePreview",
            previewImgId: "editImagePreviewImg",
            urlInputId: "editImageUrl",
            fileId: "editImageFile"
        }
    };

    const config = map[mode];
    if (!config) return;

    const urlInput = document.getElementById(config.urlInputId);
    if (urlInput) urlInput.value = "";

    const fileInput = document.getElementById(config.fileId);
    if (fileInput) fileInput.value = "";

    const previewImg = document.getElementById(config.previewImgId);
    if (previewImg) previewImg.src = "";

    hideImagePreview(config);
}

// ✅ Global exports
window.clearImageUpload = clearImageUpload;

// ========================================
// 78. MULTI IMAGE UPLOAD
// ========================================

let addImagesList = [];
let editImagesList = [];

const MAX_MULTI_IMAGES = 5;

function setupMultiImageUploads() {
    setupMultiImageInput("addImagesFile", "add");
    setupMultiImageInput("editImagesFile", "edit");
}

function setupMultiImageInput(fileInputId, mode) {
    const input = document.getElementById(fileInputId);
    if (!input) return;

    input.addEventListener("change", async (e) => {
        const files = Array.from(e.target.files || []);
        if (!files.length) return;

        input.value = "";
        await uploadMultipleImages(files, mode);
    });
}

async function uploadMultipleImages(files, mode) {
    const list = mode === "edit" ? editImagesList : addImagesList;
    const remaining = MAX_MULTI_IMAGES - list.length;

    if (remaining <= 0) {
        alert(`الحد الأقصى ${MAX_MULTI_IMAGES} صور إضافية`);
        return;
    }

    const filesToUpload = files.slice(0, remaining);

    if (files.length > remaining) {
        alert(`هيتم رفع ${remaining} صور بس (الحد الأقصى ${MAX_MULTI_IMAGES})`);
    }

    const client = getSupabaseClient();
    if (!client) return;

    for (const file of filesToUpload) {
        if (!file.type.startsWith("image/")) {
            alert(`الملف "${file.name}" ليس صورة`);
            continue;
        }

        if (file.size > 5 * 1024 * 1024) {
            alert(`الصورة "${file.name}" أكبر من 5 ميجا`);
            continue;
        }

        // ✅ نضيف placeholder
        const tempId = `temp_${Date.now()}_${Math.random()}`;
        list.push({ tempId, uploading: true });
        renderMultiImageGrid(mode);

        try {
            const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
            const filename = `products/${Date.now()}_${Math.random().toString(36).substring(2, 10)}.${ext}`;

            const { data, error } = await client.storage
                .from(SUPABASE_STORAGE_BUCKET)
                .upload(filename, file, {
                    cacheControl: "3600",
                    upsert: false
                });

            if (error) throw error;

            const { data: urlData } = client.storage
                .from(SUPABASE_STORAGE_BUCKET)
                .getPublicUrl(data.path);

            // ✅ نستبدل الـ placeholder بالرابط الحقيقي
            const idx = list.findIndex((x) => x.tempId === tempId);
            if (idx !== -1) {
                list[idx] = urlData.publicUrl;
            }

        } catch (err) {
            console.error("Upload error:", err);
            alert(`فشل رفع "${file.name}": ${err.message || "خطأ"}`);
            const idx = list.findIndex((x) => x.tempId === tempId);
            if (idx !== -1) list.splice(idx, 1);
        }

        renderMultiImageGrid(mode);
    }

    showToast("تم رفع الصور ✅");
}

function renderMultiImageGrid(mode) {
    const gridId = mode === "edit" ? "editImagesGrid" : "addImagesGrid";
    const grid = document.getElementById(gridId);
    if (!grid) return;

    // ✅ نضمن إن الـ input موجود (حماية إضافية)
    const fileInputId = mode === "edit" ? "editImagesFile" : "addImagesFile";
    if (!document.getElementById(fileInputId)) {
        console.warn("File input missing:", fileInputId);
        return;
    }

    const list = mode === "edit" ? editImagesList : addImagesList;

    const addBtnHTML = `
        <button type="button" class="multi-image-add" 
            onclick="document.getElementById('${mode === 'edit' ? 'editImagesFile' : 'addImagesFile'}').click()">
            <i class="fa-solid fa-plus"></i>
            <span>إضافة صور</span>
        </button>
    `;

    const itemsHTML = list.map((item, index) => {
        if (typeof item === "object" && item.uploading) {
            return `
                <div class="multi-image-item uploading">
                    <div class="upload-spinner">
                        <i class="fa-solid fa-spinner fa-spin"></i>
                    </div>
                </div>
            `;
        }

        return `
            <div class="multi-image-item">
                <img src="${escapeAdminHTML(item)}" alt="">
                <button type="button" class="multi-image-remove"
                    onclick="removeMultiImage('${mode}', ${index})">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </div>
        `;
    }).join("");

    grid.innerHTML = addBtnHTML + itemsHTML;
}

function removeMultiImage(mode, index) {
    const list = mode === "edit" ? editImagesList : addImagesList;
    if (index < 0 || index >= list.length) return;

    list.splice(index, 1);
    renderMultiImageGrid(mode);
}

// ✅ Global exports
window.removeMultiImage = removeMultiImage;
// ========================================
// 79.5 ITEM LEDGER STATE
// ========================================

let pickerMode = "inventory"; // "inventory" | "ledger"

let ledgerReportData = {
    productId: null,
    openingBalance: 0,
    rows: [],
    totalIn: 0,
    totalOut: 0,
    closingBalance: 0
};

let ledgerFilters = {
    productId: null,
    from: null,
    to: null,
    preset: "year"
};

// ========================================
// 79. PRODUCT PICKER (لل تقارير)
// ========================================
let selectedPickerProductId = null;
function openProductPicker(mode = "inventory") {
    pickerMode = mode;

    const modal = document.getElementById("productPickerModal");
    if (!modal) return;

    // ✅ نعبّي القائمة
    renderProductPickerList("", "");

    // ✅ نصفّر حقول البحث
    const skuInput = document.getElementById("pickerSearchSku");
    const nameInput = document.getElementById("pickerSearchName");
    if (skuInput) skuInput.value = "";
    if (nameInput) nameInput.value = "";

    modal.classList.add("open");
}

function openLedgerProductPicker() {
    openProductPicker("ledger");
}

function closeProductPicker() {
    document.getElementById("productPickerModal")?.classList.remove("open");
}

function renderProductPickerList(skuQuery, nameQuery) {
    const listEl = document.getElementById("productPickerList");
    if (!listEl) return;

    const sku = String(skuQuery || "").trim().toLowerCase();
    const name = String(nameQuery || "").trim().toLowerCase();

    let filtered = [...adminProducts];

    if (sku) {
        filtered = filtered.filter(p =>
            String(p.id).includes(sku) ||
            String(p.sku || "").toLowerCase().includes(sku)
        );
    }

    if (name) {
        filtered = filtered.filter(p =>
            String(p.name || "").toLowerCase().includes(name)
        );
    }

    if (!filtered.length) {
        listEl.innerHTML = `
            <div class="empty-state" style="padding:30px;">
                <i class="fa-solid fa-box-open"></i>
                <p>لا توجد منتجات مطابقة</p>
            </div>
        `;
        return;
    }

    // ✅ خيار "الكل" — يظهر في وضع المخزون بس
    const clearBtn = (pickerMode === "ledger" || pickerMode === "exchange") ? "" : `
        <div class="product-picker-item-clear" onclick="selectPickerProduct(null)">
            <i class="fa-solid fa-rotate-left"></i>
            عرض كل المنتجات
        </div>
    `;

    listEl.innerHTML = clearBtn + filtered.map(p => `
        <div class="product-picker-item ${selectedPickerProductId === p.id ? 'selected' : ''}"
            onclick="selectPickerProduct(${Number(p.id)})">
            <div class="product-picker-item-id">#${p.id}</div>
            <div class="product-picker-item-info">
                <strong>${escapeAdminHTML(p.name || "منتج")}</strong>
                <small>${p.sku ? `كود الصنف: ${escapeAdminHTML(p.sku)}` : "بدون كود"}</small>
            </div>
        </div>
    `).join("");
}

function selectPickerProduct(productId) {
    selectedPickerProductId = productId;

    // ✅ لو في وضع الاستبدال
    if (pickerMode === "exchange") {
        handleExchangeProductSelection(productId);
        return;
    }

    // ✅ لو في وضع كارت الصنف
    if (pickerMode === "ledger") {
        const labelEl = document.getElementById("ledgerProductPickerLabel");

        if (productId === null) {
            if (labelEl) {
                labelEl.textContent = "اختر منتج...";
                const pill = labelEl.closest(".filter-pill");
                if (pill) pill.classList.remove("active");
            }
            ledgerFilters.productId = null;
            populateLedgerSizes(null);
        } else {
            const product = adminProducts.find(p => Number(p.id) === Number(productId));
            if (labelEl) {
                labelEl.textContent = product?.name || `#${productId}`;
                const pill = labelEl.closest(".filter-pill");
                if (pill) pill.classList.add("active");
            }
            ledgerFilters.productId = productId;
            populateLedgerSizes(productId);
        }

        closeProductPicker();
        loadItemLedgerReport();
        return;
    }

    // ✅ الافتراضي: وضع المخزون
    const labelEl = document.getElementById("invProductPickerLabel");
    const btnEl = document.getElementById("invProductPickerBtn");

    if (productId === null) {
        if (labelEl) labelEl.textContent = "كل المنتجات";
        if (btnEl) btnEl.classList.remove("active");
    } else {
        const product = adminProducts.find(p => Number(p.id) === Number(productId));
        if (labelEl) labelEl.textContent = product?.name || `#${productId}`;
        if (btnEl) btnEl.classList.add("active");
    }

    closeProductPicker();
    renderInventoryReport();
}

// ✅ Global exports
window.openProductPicker = openProductPicker;
window.closeProductPicker = closeProductPicker;
window.selectPickerProduct = selectPickerProduct;
window.renderProductPickerList = renderProductPickerList;
// ========================================
// 80. CONFIRM INSTAPAY PAYMENT
// ========================================

async function confirmInstaPayPayment(orderId) {
    const confirmed = confirm(
        "هل تأكدت من استلام المبلغ في حساب إنستاباي؟\n\n" +
        "⚠️ بعد التأكيد، الطلب هيتحول لـ 'جديدة' وهيتسجل في الخزينة"
    );

    if (!confirmed) return;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        // ✅ 1) نأكد الدفع
        const { error } = await client.rpc("confirm_instapay_payment", {
            p_order_id: orderId
        });

        if (error) throw error;

        // ✅ 2) نسجل القبض في الخزينة
        try {
            const { error: transError } = await client.rpc("record_order_payment", {
                p_order_id: orderId,
                p_wallet_type: "instapay"
            });

            if (transError) {
                console.warn("Record payment failed:", transError);
                showToast("تم التأكيد ⚠️ لكن فشل تسجيل الحركة في الخزينة");
            } else {
                showToast("تم تأكيد الدفع وتسجيله في الخزينة ✅");
            }
        } catch (e) {
            console.warn("Treasury record failed:", e);
            showToast("تم التأكيد ⚠️ لكن فشل تسجيل الحركة");
        }

        await loadAdminOrders();
    } catch (err) {
        console.error("Confirm payment error:", err);
        alert("فشل التأكيد:\n\n" + err.message);
    }
}

// ========================================
// 81. SALES REPORT — FILTERS + TABS
// ========================================

function switchSalesSubTab(tab, btnEl) {
    salesReportTab = tab;

    document.querySelectorAll(".report-sub-tab").forEach(b => b.classList.remove("active"));
    btnEl?.classList.add("active");

    document.querySelectorAll(".report-sub-panel").forEach(p => p.classList.remove("active"));

    if (tab === "orders") {
        document.getElementById("salesTabOrders")?.classList.add("active");
    } else {
        document.getElementById("salesTabProducts")?.classList.add("active");
    }
}

function updateSalesFilterSummary() {
    ["date", "status", "governorate", "customer"].forEach(key => {
        updateFiltersChip("sales", key);
    });
}

window.switchSalesSubTab = switchSalesSubTab;

// ========================================
// 84. COLLAPSIBLE FILTERS + PICKER
// ========================================

let filterPickerState = {
    reportKey: null,
    filterKey: null
};

// ✅ Toggle filters body
function toggleFiltersBar(reportKey) {
    const body = document.getElementById(reportKey + "FiltersBody");
    const icon = document.getElementById(reportKey + "FiltersIcon");

    if (!body) return;

    body.classList.toggle("open");
    icon?.classList.toggle("open", body.classList.contains("open"));
}

// ✅ Open filter picker
function openFilterPicker(reportKey, filterKey) {
    filterPickerState.reportKey = reportKey;
    filterPickerState.filterKey = filterKey;

    const modal = document.getElementById("filterPickerModal");
    const titleEl = document.getElementById("filterPickerTitle");
    const subtitleEl = document.getElementById("filterPickerSubtitle");
    const bodyEl = document.getElementById("filterPickerBody");
    const iconEl = document.getElementById("filterPickerIcon");

    if (!modal || !bodyEl) return;

    const configs = {
        date: { title: "الفترة الزمنية", subtitle: "اختر الفترة اللي عايز تشوفها", icon: "fa-calendar", bg: "#eff6ff", color: "#2563eb" },
        status: { title: "حالة الطلب", subtitle: "اختر الحالة المطلوبة", icon: "fa-tag", bg: "#fef3c7", color: "#d97706" },
        governorate: { title: "المحافظة", subtitle: "اختر المحافظة", icon: "fa-location-dot", bg: "#dcfce7", color: "#16a34a" },
        customer: { title: "العميل", subtitle: "ابحث باسم العميل أو رقمه", icon: "fa-user", bg: "#f3e8ff", color: "#8b5cf6" }
    };

    const cfg = configs[filterKey] || configs.date;
    titleEl.textContent = cfg.title;
    subtitleEl.textContent = cfg.subtitle;
    iconEl.innerHTML = `<i class="fa-solid ${cfg.icon}"></i>`;
    iconEl.style.background = cfg.bg;
    iconEl.style.color = cfg.color;

    if (filterKey === "date") renderDatePicker(bodyEl, reportKey);
    else if (filterKey === "status") renderListPicker(bodyEl, reportKey, "status");
    else if (filterKey === "governorate") renderListPicker(bodyEl, reportKey, "governorate");
    else if (filterKey === "customer") renderCustomerPicker(bodyEl, reportKey);

    modal.classList.add("open");
}

function closeFilterPicker() {
    document.getElementById("filterPickerModal")?.classList.remove("open");
    filterPickerState = { reportKey: null, filterKey: null };
}

// ✅ Date Picker
function renderDatePicker(bodyEl, reportKey) {
    const filters = getFiltersByReport(reportKey);
    const fromStr = filters.from ? _localYMD(filters.from) : '';
    const toStr = filters.to ? _localYMD(filters.to) : '';

    bodyEl.innerHTML = `
        <div class="filter-picker-date">
            <div class="filter-picker-date-group">
                <label><i class="fa-solid fa-calendar-day"></i> من تاريخ</label>
                <input type="text" id="pickerDateFrom" value="${fromStr}" placeholder="اختر التاريخ..." readonly>
            </div>
            <div class="filter-picker-date-group">
                <label><i class="fa-solid fa-calendar-day"></i> إلى تاريخ</label>
                <input type="text" id="pickerDateTo" value="${toStr}" placeholder="اختر التاريخ..." readonly>
            </div>

            <div class="filter-picker-presets">
                <button type="button" class="filter-picker-preset ${filters.preset === 'today' ? 'active' : ''}" onclick="setPickerDatePreset('today', this)">اليوم</button>
                <button type="button" class="filter-picker-preset ${filters.preset === 'week' ? 'active' : ''}" onclick="setPickerDatePreset('week', this)">آخر 7 أيام</button>
                <button type="button" class="filter-picker-preset ${filters.preset === 'month' ? 'active' : ''}" onclick="setPickerDatePreset('month', this)">هذا الشهر</button>
                <button type="button" class="filter-picker-preset ${filters.preset === 'all' ? 'active' : ''}" onclick="setPickerDatePreset('all', this)">الكل</button>
            </div>

            <div class="filter-picker-actions">
                <button type="button" class="apply" onclick="applyDateFilter()">
                    <i class="fa-solid fa-check"></i> تطبيق
                </button>
                <button type="button" class="reset" onclick="resetDateFilter()">
                    <i class="fa-solid fa-rotate-left"></i> إعادة تعيين
                </button>
            </div>
        </div>
    `;

    // ✅ بعد ما HTML جاهز → فعّل Flatpickr
    setTimeout(() => {
        const options = {
            locale: "ar",
            dateFormat: "Y/m/d",
            altInput: true,
            altFormat: "Y/m/d",
            disableMobile: true,
            allowInput: false,
            static: false
        };

        const fromInput = document.getElementById("pickerDateFrom");
        const toInput = document.getElementById("pickerDateTo");

        if (fromInput) flatpickr(fromInput, options);
        if (toInput) flatpickr(toInput, options);
    }, 50);
}

function setPickerDatePreset(preset, btnEl) {
    document.querySelectorAll(".filter-picker-preset").forEach(b => b.classList.remove("active"));
    btnEl?.classList.add("active");

    const r = _getPresetRange(preset);
    const fromEl = document.getElementById("pickerDateFrom");
    const toEl = document.getElementById("pickerDateTo");

    // ✅ بصيغة Y/m/d
    const format = d => d ? `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}` : '';

    if (fromEl) {
        fromEl.value = format(r.from);
        if (fromEl._flatpickr) fromEl._flatpickr.setDate(r.from || null, false);
    }
    if (toEl) {
        toEl.value = format(r.to);
        if (toEl._flatpickr) toEl._flatpickr.setDate(r.to || null, false);
    }
}

function applyDateFilter() {
    const reportKey = filterPickerState.reportKey;
    const filters = getFiltersByReport(reportKey);

    const fromStr = document.getElementById("pickerDateFrom")?.value || '';
    const toStr = document.getElementById("pickerDateTo")?.value || '';

    filters.from = fromStr ? new Date(fromStr + 'T00:00:00') : null;
    filters.to = toStr ? new Date(toStr + 'T23:59:59') : null;

    const r_today = _getPresetRange("today");
    const r_week = _getPresetRange("week");
    const r_month = _getPresetRange("month");
    const key = d => d ? _localYMD(d) : '';

    if (fromStr === key(r_today.from) && toStr === key(r_today.to)) filters.preset = "today";
    else if (fromStr === key(r_week.from) && toStr === key(r_week.to)) filters.preset = "week";
    else if (fromStr === key(r_month.from) && toStr === key(r_month.to)) filters.preset = "month";
    else if (!fromStr && !toStr) filters.preset = "all";
    else filters.preset = "custom";

    updateFiltersChip(reportKey, "date");
    closeFilterPicker();
    reloadReport(reportKey);
}

function resetDateFilter() {
    const fromEl = document.getElementById("pickerDateFrom");
    const toEl = document.getElementById("pickerDateTo");

    if (fromEl) {
        fromEl.value = '';
        if (fromEl._flatpickr) fromEl._flatpickr.clear();
    }
    if (toEl) {
        toEl.value = '';
        if (toEl._flatpickr) toEl._flatpickr.clear();
    }

    document.querySelectorAll(".filter-picker-preset").forEach(b => {
        b.classList.toggle("active", b.textContent.trim() === "الكل");
    });
}

// ✅ List Picker (Status + Governorate)
function renderListPicker(bodyEl, reportKey, filterKey) {
    const filters = getFiltersByReport(reportKey);
    const currentValue = filters[filterKey] || "all";

    let options = [];

    if (filterKey === "status") {
        options = [
            { value: "all", label: "كل الحالات", icon: "fa-list" },
            { value: "delivered", label: "تم التوصيل", icon: "fa-circle-check" },
            { value: "pending", label: "جديدة", icon: "fa-clock" },
            { value: "preparing", label: "قيد التحضير", icon: "fa-box-open" },
            { value: "shipped", label: "تم الشحن", icon: "fa-truck-fast" },
            { value: "payment_pending", label: "بانتظار الدفع", icon: "fa-hourglass-half" }
        ];
    } else if (filterKey === "governorate") {
        const govs = new Set();
        adminOrders.forEach(o => { if (o.governorate) govs.add(o.governorate); });
        govs.add("القاهرة");
        govs.add("الجيزة");

        options = [
            { value: "all", label: "كل المحافظات", icon: "fa-map" },
            ...Array.from(govs).sort().map(g => ({
                value: g, label: g, icon: "fa-location-dot"
            }))
        ];
    }

    bodyEl.innerHTML = options.map(opt => `
        <button type="button" class="filter-picker-item ${currentValue === opt.value ? 'selected' : ''}"
            onclick="applyListFilter('${escapeAdminHTML(opt.value)}')">
            <i class="fa-solid ${opt.icon}"></i>
            <span>${escapeAdminHTML(opt.label)}</span>
            <span class="filter-picker-check"><i class="fa-solid fa-check"></i></span>
        </button>
    `).join("");
}

function applyListFilter(value) {
    const reportKey = filterPickerState.reportKey;
    const filterKey = filterPickerState.filterKey;
    const filters = getFiltersByReport(reportKey);

    filters[filterKey] = value;
    updateFiltersChip(reportKey, filterKey);
    closeFilterPicker();
    reloadReport(reportKey);
}

// ✅ استخراج قائمة العملاء الفريدين
function getUniqueCustomers() {
    const map = new Map();

    adminOrders.forEach(o => {
        if (!o.customer_name && !o.customer_phone) return;

        const key = o.customer_id
            ? `id:${o.customer_id}`
            : `phone:${o.customer_phone || "unknown"}`;

        if (!map.has(key)) {
            map.set(key, {
                key,
                name: o.customer_name || "عميل",
                phone: o.customer_phone || "-",
                ordersCount: 0,
                totalSpent: 0
            });
        }

        const c = map.get(key);
        c.ordersCount++;
        // ✅ الإنفاق = الطلبات المسلّمة فقط وبدون الشحن
        if (SOLD_STATUSES.includes(o.status)) c.totalSpent += orderGoodsAmount(o);
    });

    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
}

// ✅ Customer Picker
function renderCustomerPicker(bodyEl, reportKey) {
    const filters = getFiltersByReport(reportKey);
    const currentValue = filters.customer || "";

    bodyEl.innerHTML = `
        <div class="customer-picker-wrapper">
            <!-- ✅ حقول البحث -->
            <div class="customer-picker-search">
                <div class="customer-picker-search-field">
                    <i class="fa-solid fa-user"></i>
                    <input type="text" id="pickerCustomerName" placeholder="ابحث بالاسم...">
                </div>
                <div class="customer-picker-search-field">
                    <i class="fa-solid fa-phone"></i>
                    <input type="text" id="pickerCustomerPhone" placeholder="ابحث بالهاتف...">
                </div>
            </div>

            <!-- ✅ قائمة العملاء -->
            <div class="customer-picker-list" id="customerPickerList">
                <!-- هتتعبى من JS -->
            </div>

            <!-- ✅ أزرار -->
            <div class="filter-picker-actions">
                <button type="button" class="reset" onclick="resetCustomerFilter()">
                    <i class="fa-solid fa-rotate-left"></i> إعادة تعيين
                </button>
            </div>
        </div>
    `;

    // ✅ نعرض القائمة الأولية
    renderCustomerList("", "", reportKey);

    // ✅ نربط حقول البحث
    setTimeout(() => {
        const nameInput = document.getElementById("pickerCustomerName");
        const phoneInput = document.getElementById("pickerCustomerPhone");

        if (nameInput) {
            let t;
            nameInput.addEventListener("input", (e) => {
                clearTimeout(t);
                t = setTimeout(() => {
                    renderCustomerList(
                        e.target.value,
                        document.getElementById("pickerCustomerPhone")?.value || "",
                        reportKey
                    );
                }, 200);
            });
            nameInput.focus();
        }

        if (phoneInput) {
            let t;
            phoneInput.addEventListener("input", (e) => {
                clearTimeout(t);
                t = setTimeout(() => {
                    renderCustomerList(
                        document.getElementById("pickerCustomerName")?.value || "",
                        e.target.value,
                        reportKey
                    );
                }, 200);
            });
        }
    }, 50);
}

// ✅ دالة عرض قائمة العملاء
function renderCustomerList(nameQuery, phoneQuery, reportKey) {
    const listEl = document.getElementById("customerPickerList");
    if (!listEl) return;

    const filters = getFiltersByReport(reportKey);
    const currentValue = filters.customer || "";

    const name = String(nameQuery || "").trim().toLowerCase();
    const phone = String(phoneQuery || "").trim().toLowerCase();

    let customers = getUniqueCustomers();

    // ✅ فلترة
    if (name) {
        customers = customers.filter(c =>
            String(c.name || "").toLowerCase().includes(name)
        );
    }
    if (phone) {
        customers = customers.filter(c =>
            String(c.phone || "").toLowerCase().includes(phone)
        );
    }

    // ✅ خيار "الكل"
    const clearBtn = `
        <button type="button" class="customer-picker-item customer-picker-clear ${!currentValue ? 'selected' : ''}"
            onclick="applyCustomerFilterValue('')">
            <div class="customer-picker-item-icon">
                <i class="fa-solid fa-users"></i>
            </div>
            <div class="customer-picker-item-info">
                <strong>كل العملاء</strong>
                <small>بدون فلتر</small>
            </div>
            <span class="customer-picker-item-check">
                <i class="fa-solid fa-check"></i>
            </span>
        </button>
    `;

    // ✅ العملاء
    if (!customers.length) {
        listEl.innerHTML = clearBtn + `
            <div class="customer-picker-empty">
                <i class="fa-solid fa-user-slash"></i>
                <p>لا يوجد عملاء مطابقين</p>
            </div>
        `;
        return;
    }

    const customersHTML = customers.map(c => {
        // ✅ نتأكد إن العميل الحالي محدد
        const isSelected = currentValue &&
            (String(c.name).includes(currentValue) || String(c.phone).includes(currentValue));

        return `
            <button type="button" class="customer-picker-item ${isSelected ? 'selected' : ''}"
                onclick="applyCustomerFilterValue('${escapeAdminHTML(c.name)}')">
                <div class="customer-picker-item-icon">
                    <i class="fa-solid fa-user"></i>
                </div>
                <div class="customer-picker-item-info">
                    <strong>${escapeAdminHTML(c.name)}</strong>
                    <small>
                        <i class="fa-solid fa-phone"></i>
                        ${escapeAdminHTML(c.phone)}
                        <span style="color:#cbd5e1;">·</span>
                        ${c.ordersCount} طلب
                    </small>
                </div>
                <span class="customer-picker-item-check">
                    <i class="fa-solid fa-check"></i>
                </span>
            </button>
        `;
    }).join("");

    listEl.innerHTML = clearBtn + customersHTML;
}

// ✅ عند اختيار عميل
function applyCustomerFilterValue(value) {
    const reportKey = filterPickerState.reportKey;
    const filters = getFiltersByReport(reportKey);

    filters.customer = value || "";
    updateFiltersChip(reportKey, "customer");
    closeFilterPicker();
    reloadReport(reportKey);
}

function applyCustomerFilter() {
    const reportKey = filterPickerState.reportKey;
    const filters = getFiltersByReport(reportKey);

    filters.customer = document.getElementById("pickerCustomerInput")?.value.trim() || "";
    updateFiltersChip(reportKey, "customer");
    closeFilterPicker();
    reloadReport(reportKey);
}

function resetCustomerFilter() {
    const nameInput = document.getElementById("pickerCustomerName");
    const phoneInput = document.getElementById("pickerCustomerPhone");

    if (nameInput) nameInput.value = "";
    if (phoneInput) phoneInput.value = "";

    renderCustomerList("", "", filterPickerState.reportKey);
}

// ✅ Helpers
function getFiltersByReport(reportKey) {
    if (reportKey === "sales") return salesReportFilters;
    if (reportKey === "daily") return dailyReportFilters;
    if (reportKey === "gov") return govReportFilters;
    if (reportKey === "prod") return prodReportFilters;
    if (reportKey === "status") return statusReportFilters;
    if (reportKey === "exchange") return exchangeReportFilters;
    return {};
}

function reloadReport(reportKey) {
    if (reportKey === "sales") loadSalesReport();
    else if (reportKey === "daily") loadDailyReport();
    else if (reportKey === "gov") loadGovernorateReport();
    else if (reportKey === "prod") loadProductsReport();
    else if (reportKey === "status") loadStatusReport();
    else if (reportKey === "exchange") loadExchangeReport();
}

function updateFiltersChip(reportKey, filterKey) {
    const filters = getFiltersByReport(reportKey);

    if (filterKey === "date") {
        const el = document.getElementById(reportKey + "ChipDate");
        if (!el) return;

        if (!filters.from || !filters.to) {
            el.textContent = "كل الفترات";
        } else {
            const f = filters.from.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" });
            const t = filters.to.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" });
            el.textContent = `${f} - ${t}`;
        }

        const pill = el.closest(".filter-pill");
        if (pill) pill.classList.toggle("active", filters.preset === "custom");
    } else if (filterKey === "status") {
        const el = document.getElementById(reportKey + "ChipStatus");
        if (!el) return;

        const labels = {
            all: "الكل",
            delivered: "تم التوصيل",
            pending: "جديدة",
            preparing: "قيد التحضير",
            shipped: "تم الشحن",
            payment_pending: "بانتظار الدفع"
        };

        el.textContent = labels[filters.status] || filters.status;
        const pill = el.closest(".filter-pill");
        if (pill) pill.classList.toggle("active", filters.status && filters.status !== "delivered");
    } else if (filterKey === "governorate") {
        const el = document.getElementById(reportKey + "ChipGov");
        if (!el) return;

        el.textContent = filters.governorate === "all" ? "الكل" : filters.governorate;
        const pill = el.closest(".filter-pill");
        if (pill) pill.classList.toggle("active", filters.governorate !== "all");
    } else if (filterKey === "customer") {
        const el = document.getElementById(reportKey + "ChipCustomer");
        if (!el) return;

        el.textContent = filters.customer || "الكل";
        const pill = el.closest(".filter-pill");
        if (pill) pill.classList.toggle("active", Boolean(filters.customer));
    }
}

window.toggleFiltersBar = toggleFiltersBar;
window.openFilterPicker = openFilterPicker;
window.closeFilterPicker = closeFilterPicker;
window.setPickerDatePreset = setPickerDatePreset;
window.applyDateFilter = applyDateFilter;
window.resetDateFilter = resetDateFilter;
window.applyListFilter = applyListFilter;
window.applyCustomerFilterValue = applyCustomerFilterValue;
window.renderCustomerList = renderCustomerList;
window.resetCustomerFilter = resetCustomerFilter;

// ✅ إغلاق Modal الفلاتر عند الضغط على الخلفية
document.getElementById("filterPickerModal")?.addEventListener("click", (e) => {
    if (e.target.id === "filterPickerModal") closeFilterPicker();
});

// ========================================
// 82. DISCOUNT DETAILS MODAL
// ========================================

function showDiscountDetails(orderId) {
    const order = salesReportOrders.find(o => Number(o.id) === Number(orderId)) ||
                  adminOrders.find(o => Number(o.id) === Number(orderId));
    if (!order) return;

    const modal = document.getElementById("discountDetailsModal");
    const body = document.getElementById("discountDetailsBody");
    if (!modal || !body) return;

    const items = Array.isArray(order.items) ? order.items : [];
    const orderGross = items.reduce((s, it) => s + Number(it.price || 0) * Number(it.quantity || 0), 0);
    const totalDiscount = Number(order.discount_total || 0);

    // ✅ لو مفيش خصم
    if (totalDiscount === 0) {
        body.innerHTML = `
            <div style="text-align:center;padding:30px 20px;">
                <div style="width:60px;height:60px;margin:0 auto 14px;border-radius:50%;background:#f1f5f9;color:#94a3b8;display:flex;align-items:center;justify-content:center;font-size:24px;">
                    <i class="fa-solid fa-percent"></i>
                </div>
                <h3 style="font-size:15px;font-weight:800;color:#111;margin-bottom:6px;">مفيش خصم على الطلب ده</h3>
                <p style="font-size:13px;color:#64748b;">الطلب اتباع بسعره الكامل بدون أي خصومات</p>
            </div>
        `;
        modal.classList.add("open");
        return;
    }

    // ✅ تفاصيل المصدر
    const discountType = order.discount_type || "manual";
    const discountCode = order.discount_code || null;
    const discountPercent = order.discount_percentage || null;

    const typeLabels = {
        coupon: "كود خصم",
        auto: "خصم تلقائي",
        manual: "خصم يدوي",
        mixed: "متعدد",
        none: "بدون"
    };

    let sourceHTML = `
        <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f5f5f5;">
            <span style="color:#64748b;font-size:13px;">نوع الخصم</span>
            <strong style="color:#111;font-size:13px;">${escapeAdminHTML(typeLabels[discountType] || discountType)}</strong>
        </div>
    `;

    if (discountCode) {
        sourceHTML += `
            <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f5f5f5;">
                <span style="color:#64748b;font-size:13px;">الكود</span>
                <strong style="color:#8b5cf6;font-size:13px;font-family:monospace;">${escapeAdminHTML(discountCode)}</strong>
            </div>
        `;
    }

    if (discountPercent) {
        sourceHTML += `
            <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f5f5f5;">
                <span style="color:#64748b;font-size:13px;">النسبة</span>
                <strong style="color:#dc2626;font-size:13px;">${discountPercent}%</strong>
            </div>
        `;
    }

    // ✅ توزيع الخصم على المنتجات
    const distributionHTML = items.map(item => {
        const qty = Number(item.quantity || 1);
        const price = Number(item.price || 0);
        const before = qty * price;
        const share = orderGross > 0 ? (before / orderGross) * totalDiscount : 0;
        const after = before - share;

        return `
            <div style="display:flex;justify-content:space-between;align-items:center;padding:12px;background:#f9fafb;border-radius:8px;margin-bottom:6px;gap:10px;">
                <div style="flex:1;min-width:0;">
                    <div style="font-size:13px;font-weight:700;color:#111;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${escapeAdminHTML(item.name || "منتج")}</div>
                    <div style="font-size:11px;color:#94a3b8;margin-top:3px;">الكمية: ${qty}</div>
                </div>
                <div style="text-align:left;font-size:12px;">
                    <div style="color:#64748b;text-decoration:line-through;">${Math.round(before).toLocaleString("en-US")} ج</div>
                    <div style="color:#dc2626;font-weight:800;">- ${Math.round(share).toLocaleString("en-US")} ج</div>
                    <div style="color:#16a34a;font-weight:800;">${Math.round(after).toLocaleString("en-US")} ج</div>
                </div>
            </div>
        `;
    }).join("");

    // ✅ التصميم النهائي
    body.innerHTML = `
        <div style="background:linear-gradient(135deg,#fef2f2,#fee2e2);border:1.5px solid #fecaca;border-radius:12px;padding:18px;margin-bottom:18px;text-align:center;">
            <div style="font-size:12px;color:#991b1b;font-weight:700;margin-bottom:6px;">إجمالي الخصم</div>
            <div style="font-size:28px;font-weight:800;color:#dc2626;">${totalDiscount.toLocaleString("en-US")} <span style="font-size:16px;">ج.م</span></div>
        </div>

        <div style="margin-bottom:18px;">
            <div style="font-size:13px;font-weight:800;color:#111;margin-bottom:10px;display:flex;align-items:center;gap:8px;">
                <i class="fa-solid fa-tag" style="color:#8b5cf6;"></i>
                مصدر الخصم
            </div>
            <div style="background:#fafbfc;border-radius:10px;padding:6px 14px;">
                ${sourceHTML}
            </div>
        </div>

        <div>
            <div style="font-size:13px;font-weight:800;color:#111;margin-bottom:10px;display:flex;align-items:center;gap:8px;">
                <i class="fa-solid fa-cubes" style="color:#8b5cf6;"></i>
                التوزيع على المنتجات
            </div>
            ${distributionHTML}
        </div>

        <div style="margin-top:14px;padding:12px 14px;background:#f0fdf4;border:1px solid #86efac;border-radius:10px;display:flex;justify-content:space-between;font-size:13px;">
            <span style="color:#166534;font-weight:700;">صافي بعد الخصم:</span>
            <strong style="color:#16a34a;font-size:15px;">${Math.round(orderGross - totalDiscount).toLocaleString("en-US")} ج.م</strong>
        </div>
    `;

    modal.classList.add("open");
}

function closeDiscountDetailsModal() {
    document.getElementById("discountDetailsModal")?.classList.remove("open");
}

// ========================================
// 83. PRODUCT SALES DETAILS
// ========================================

function showProductSalesDetails(productId) {
    if (productId === null || productId === undefined) return;

    const product = adminProducts.find(p => Number(p.id) === Number(productId));
    if (!product) {
        alert("المنتج غير موجود");
        return;
    }

    // ✅ نجمع كل الطلبات اللي فيها المنتج ده
    const relevantOrders = salesReportOrders.filter(o => {
        const items = Array.isArray(o.items) ? o.items : [];
        return items.some(it => Number(it.id) === Number(productId));
    });

    if (!relevantOrders.length) {
        alert("لا توجد طلبات بيع للمنتج ده");
        return;
    }

    // ✅ نبني جدول الطلبات
    const ordersHTML = relevantOrders.map(o => {
        const items = Array.isArray(o.items) ? o.items : [];
        const productItems = items.filter(it => Number(it.id) === Number(productId));
        const qty = productItems.reduce((s, it) => s + Number(it.quantity || 0), 0);
        const value = productItems.reduce((s, it) => s + Number(it.price || 0) * Number(it.quantity || 0), 0);

        return `
            <div class="order-detail-item" style="cursor:pointer;" onclick="closeDiscountDetailsModal(); viewOrderDetails(${Number(o.id)})">
                <div class="order-detail-info">
                    <h4 style="font-size:14px;">طلب #${escapeAdminHTML(o.id)}</h4>
                    <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:6px;">
                        ${getStatusBadge(o.status)}
                    </div>
                    <div style="font-size:12px;color:#64748b;margin-top:8px;">
                        ${escapeAdminHTML(o.customer_name || "عميل")} · ${formatDate(o.created_at)}
                    </div>
                </div>
                <div style="text-align:left;">
                    <div style="font-size:12px;color:#64748b;">${qty} قطعة</div>
                    <div style="font-size:14px;font-weight:800;color:#2563eb;margin-top:4px;">${Math.round(value).toLocaleString("en-US")} ج</div>
                </div>
            </div>
        `;
    }).join("");

    const totalQty = relevantOrders.reduce((s, o) => {
        const items = Array.isArray(o.items) ? o.items : [];
        return s + items.filter(it => Number(it.id) === Number(productId))
                        .reduce((sum, it) => sum + Number(it.quantity || 0), 0);
    }, 0);

    const totalValue = relevantOrders.reduce((s, o) => {
        const items = Array.isArray(o.items) ? o.items : [];
        return s + items.filter(it => Number(it.id) === Number(productId))
                        .reduce((sum, it) => sum + Number(it.price || 0) * Number(it.quantity || 0), 0);
    }, 0);

    // ✅ نستخدم discountDetailsModal برضو
    const modal = document.getElementById("discountDetailsModal");
    const body = document.getElementById("discountDetailsBody");
    if (!modal || !body) return;

    body.innerHTML = `
        <div style="display:flex;gap:14px;padding:14px;background:#f8fafc;border-radius:12px;margin-bottom:18px;align-items:center;">
            ${product.image
                ? `<img src="${escapeAdminHTML(product.image)}" style="width:60px;height:60px;border-radius:10px;object-fit:cover;">`
                : `<div style="width:60px;height:60px;border-radius:10px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;color:#94a3b8;"><i class="fa-solid fa-image"></i></div>`
            }
            <div style="flex:1;min-width:0;">
                <div style="font-size:15px;font-weight:800;color:#111;">${escapeAdminHTML(product.name)}</div>
                ${product.sku ? `<div style="font-size:11px;color:#94a3b8;margin-top:4px;font-family:monospace;">${escapeAdminHTML(product.sku)}</div>` : ""}
            </div>
        </div>

        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:18px;">
            <div style="background:#f3e8ff;padding:14px;border-radius:10px;text-align:center;">
                <div style="font-size:22px;font-weight:800;color:#8b5cf6;">${totalQty}</div>
                <div style="font-size:11px;color:#64748b;font-weight:700;margin-top:4px;">قطعة مُباعة</div>
            </div>
            <div style="background:#dcfce7;padding:14px;border-radius:10px;text-align:center;">
                <div style="font-size:22px;font-weight:800;color:#16a34a;">${Math.round(totalValue).toLocaleString("en-US")}</div>
                <div style="font-size:11px;color:#64748b;font-weight:700;margin-top:4px;">إجمالي المبيعات (ج.م)</div>
            </div>
        </div>

        <div style="font-size:13px;font-weight:800;color:#111;margin-bottom:10px;display:flex;align-items:center;gap:8px;">
            <i class="fa-solid fa-list" style="color:#8b5cf6;"></i>
            الطلبات (${relevantOrders.length})
        </div>
        ${ordersHTML}
    `;

    modal.classList.add("open");
}

window.showDiscountDetails = showDiscountDetails;
window.closeDiscountDetailsModal = closeDiscountDetailsModal;
window.showProductSalesDetails = showProductSalesDetails;
// ========================================
// 84. ITEM LEDGER (كارت الصنف)
// ========================================

// ✅ Presets للتواريخ
function setLedgerPreset(preset, btnEl) {
    document.querySelectorAll("#reportItemLedger .preset-chip").forEach(b => b.classList.remove('active'));
    btnEl?.classList.add('active');

    ledgerFilters.preset = preset;

    const r = _getPresetRange(preset);
    ledgerFilters.from = r.from;
    ledgerFilters.to = r.to;

    const fromEl = document.getElementById("ledgerDateFrom");
    const toEl = document.getElementById("ledgerDateTo");

    if (fromEl) {
        fromEl.value = formatYMD(r.from);
        if (fromEl._flatpickr) fromEl._flatpickr.setDate(r.from || null, false);
    }
    if (toEl) {
        toEl.value = formatYMD(r.to);
        if (toEl._flatpickr) toEl._flatpickr.setDate(r.to || null, false);
    }

    loadItemLedgerReport();
}
// ========================================
// HELPERS — DATE FORMAT
// ========================================

// ✅ تنسيق YYYY/MM/DD
function formatYMD(d) {
    if (!d) return '';
    return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,'0')}/${String(d.getDate()).padStart(2,'0')}`;
}

// ✅ Parse YYYY/MM/DD
function parseYMD(str) {
    if (!str) return null;
    const parts = String(str).split('/').map(p => parseInt(p, 10));
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    const d = new Date(parts[0], parts[1] - 1, parts[2]);
    return isNaN(d.getTime()) ? null : d;
}

// ✅ تحديث لابل التواريخ
function updateLedgerDateLabels(fromDate, toDate) {
    const fromEl = document.getElementById("ledgerDateFrom");
    const toEl = document.getElementById("ledgerDateTo");
    const fromLabel = document.getElementById("ledgerDateFromLabel");
    const toLabel = document.getElementById("ledgerDateToLabel");

    if (fromEl) {
        fromEl.value = formatYMD(fromDate);
        if (fromEl._flatpickr) fromEl._flatpickr.setDate(fromDate || null, false);
    }
    if (toEl) {
        toEl.value = formatYMD(toDate);
        if (toEl._flatpickr) toEl._flatpickr.setDate(toDate || null, false);
    }

    if (fromLabel) {
        fromLabel.textContent = fromDate ? formatYMD(fromDate) : "YYYY/MM/DD";
        const pill = fromLabel.closest(".filter-pill");
        if (pill) pill.classList.toggle("active", Boolean(fromDate));
    }
    if (toLabel) {
        toLabel.textContent = toDate ? formatYMD(toDate) : "YYYY/MM/DD";
        const pill = toLabel.closest(".filter-pill");
        if (pill) pill.classList.toggle("active", Boolean(toDate));
    }
}

// ✅ تهيئة Flatpickr
function initLedgerDatePickers() {
    const fromEl = document.getElementById("ledgerDateFrom");
    const toEl = document.getElementById("ledgerDateTo");
    if (!fromEl || !toEl) return;
    if (fromEl._flatpickr) return;

    const opts = {
        locale: "ar",
        dateFormat: "Y/m/d",
        disableMobile: true,
        allowInput: false,
        static: true,
        onChange: function(selectedDates, dateStr) {
            if (this.element.id === "ledgerDateFrom") {
                const lbl = document.getElementById("ledgerDateFromLabel");
                if (lbl) {
                    lbl.textContent = dateStr || "YYYY/MM/DD";
                    const pill = lbl.closest(".filter-pill");
                    if (pill) pill.classList.toggle("active", Boolean(dateStr));
                }
            } else {
                const lbl = document.getElementById("ledgerDateToLabel");
                if (lbl) {
                    lbl.textContent = dateStr || "YYYY/MM/DD";
                    const pill = lbl.closest(".filter-pill");
                    if (pill) pill.classList.toggle("active", Boolean(dateStr));
                }
            }
        }
    };

    flatpickr(fromEl, opts);
    flatpickr(toEl, opts);
}

// ✅ فتح Date Picker
function openLedgerDatePicker(which) {
    initLedgerDatePickers();
    const el = which === "from"
        ? document.getElementById("ledgerDateFrom")
        : document.getElementById("ledgerDateTo");
    if (el && el._flatpickr) {
        el._flatpickr.open();
    }
}
// ✅ قائمة مقاسات المنتج (في الذاكرة)
let ledgerSizeList = [];

function populateLedgerSizes(productId) {
    if (!productId) {
        ledgerSizeList = [];
        return;
    }
    ledgerSizeList = getProductSizes(productId)
        .sort((a, b) => Number(a.size) - Number(b.size));
}

// ✅ فتح Modal المقاس
function openLedgerSizePicker() {
    if (!ledgerFilters.productId) {
        alert("اختر منتج أولاً");
        return;
    }
    if (!ledgerSizeList.length) {
        alert("لا توجد مقاسات لهذا المنتج");
        return;
    }
    renderLedgerSizeList();
    document.getElementById("sizePickerModal")?.classList.add("open");
}

// ✅ قفل Modal المقاس
function closeLedgerSizePicker() {
    document.getElementById("sizePickerModal")?.classList.remove("open");
}

// ✅ عرض قائمة المقاسات
function renderLedgerSizeList() {
    const body = document.getElementById("sizePickerBody");
    if (!body) return;

    const hidden = document.getElementById("ledgerSizeSelect");
    const currentSize = hidden?.value || "";

    body.innerHTML = ledgerSizeList.map(s => `
        <button type="button" class="filter-picker-item ${String(s.size) === String(currentSize) ? 'selected' : ''}"
            onclick="selectLedgerSize('${escapeAdminHTML(s.size)}')">
            <i class="fa-solid fa-shoe-prints"></i>
            <span>مقاس ${escapeAdminHTML(s.size)}</span>
            <span class="filter-picker-check"><i class="fa-solid fa-check"></i></span>
        </button>
    `).join("");
}

// ✅ اختيار مقاس
function selectLedgerSize(size) {
    const hidden = document.getElementById("ledgerSizeSelect");
    if (hidden) hidden.value = size;

    const label = document.getElementById("ledgerSizePickerLabel");
    if (label) {
        label.textContent = size ? `مقاس ${size}` : "اختر المقاس...";
        const pill = label.closest(".filter-pill");
        if (pill) pill.classList.toggle("active", Boolean(size));
    }

    closeLedgerSizePicker();
    loadItemLedgerReport();
}

// ✅ تعيين التواريخ الافتراضية (من أول السنة لحد اليوم)
function initLedgerDefaults() {
    const r = _getPresetRange("year");
    ledgerFilters.preset = "year";
    ledgerFilters.from = r.from;
    ledgerFilters.to = r.to;

    const fromEl = document.getElementById("ledgerDateFrom");
    const toEl = document.getElementById("ledgerDateTo");

    if (fromEl && r.from) {
        fromEl.value = formatYMD(r.from);
        if (fromEl._flatpickr) fromEl._flatpickr.setDate(r.from, false);
    }
    if (toEl && r.to) {
        toEl.value = formatYMD(r.to);
        if (toEl._flatpickr) toEl._flatpickr.setDate(r.to, false);
    }

    // ✅ جديد: تحديث اللابل اللي في الـ pill
    const fromLabel = document.getElementById("ledgerDateFromLabel");
    const toLabel = document.getElementById("ledgerDateToLabel");

    if (fromLabel) fromLabel.textContent = r.from ? formatYMD(r.from) : "YYYY/MM/DD";
    if (toLabel) toLabel.textContent = r.to ? formatYMD(r.to) : "YYYY/MM/DD";
}

// ✅ الدالة الرئيسية
async function loadItemLedgerReport() {
    const listEl = document.getElementById("ledgerList");
    if (!listEl) return;

    // ✅ لو التواريخ فاضية → نطبق preset "هذه السنة"
    const fromElCheck = document.getElementById("ledgerDateFrom");
    const toElCheck = document.getElementById("ledgerDateTo");

    if ((!fromElCheck?.value || !toElCheck?.value) && !ledgerFilters.from) {
        initLedgerDefaults();
    }

    // ✅ نقرا التواريخ من الحقول (بصيغة YYYY/MM/DD)
    const fromStr = fromElCheck?.value || '';
    const toStr = toElCheck?.value || '';

    const fromDate = parseYMD(fromStr);
    const toDate = parseYMD(toStr);

    ledgerFilters.from = fromDate
        ? new Date(fromDate.getFullYear(), fromDate.getMonth(), fromDate.getDate(), 0, 0, 0, 0)
        : null;

    ledgerFilters.to = toDate
        ? new Date(toDate.getFullYear(), toDate.getMonth(), toDate.getDate(), 23, 59, 59, 999)
        : null;

    // ✅ لو مفيش منتج
    if (!ledgerFilters.productId) {
        listEl.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:40px;color:#94a3b8;">
            <i class="fa-solid fa-box-open" style="font-size:32px;display:block;margin-bottom:10px;opacity:.5;"></i>
            اختر منتج لعرض كارت الصنف
        </td></tr>`;

        const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        set("ledgerKpiIn", "0");
        set("ledgerKpiOut", "0");
        set("ledgerKpiClosing", "0");
        set("ledgerOpeningValue", "0");
        set("ledgerCount", "0 حركة");

        const totalsEl = document.getElementById("ledgerTotals");
        if (totalsEl) totalsEl.innerHTML = "";

        return;
    }

    // ✅ لو مفيش مقاس
    const sizeEl = document.getElementById("ledgerSizeSelect");
    const selectedSize = sizeEl?.value || "";

    if (!selectedSize) {
        listEl.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:40px;color:#94a3b8;">
            <i class="fa-solid fa-shoe-prints" style="font-size:32px;display:block;margin-bottom:10px;opacity:.5;"></i>
            اختر المقاس لعرض كارت الصنف
        </td></tr>`;

        const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        set("ledgerKpiIn", "0");
        set("ledgerKpiOut", "0");
        set("ledgerKpiClosing", "0");
        set("ledgerOpeningValue", "0");
        set("ledgerCount", "0 حركة");

        const totalsEl = document.getElementById("ledgerTotals");
        if (totalsEl) totalsEl.innerHTML = "";

        return;
    }

    listEl.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:30px;color:#94a3b8;">جاري التحميل...</td></tr>`;

    try {
        const client = getSupabaseClient();
        if (!client) return;

        const productId = ledgerFilters.productId;

        // ✅ نجيب حركات المنتج + المقاس المحدد
        const { data: allMovements, error } = await client
            .from("inventory_movements")
            .select("*")
            .eq("product_id", productId)
            .eq("size", selectedSize)
            .order("created_at", { ascending: true });

        if (error) throw error;

        const movements = allMovements || [];

        // ✅ نحسب الرصيد الافتتاحي (الحركات قبل تاريخ "من")
        let openingBalance = 0;
        const filteredMovements = [];

        movements.forEach(m => {
            const mDate = new Date(m.created_at);

            if (ledgerFilters.from && mDate < ledgerFilters.from) {
                // ✅ قبل الفترة → في الرصيد الافتتاحي
                openingBalance += Number(m.quantity || 0);
            } else if (ledgerFilters.to && mDate > ledgerFilters.to) {
                // ✅ بعد الفترة → نتجاهلها
                return;
            } else {
                // ✅ داخل الفترة
                filteredMovements.push(m);
            }
        });

        // ✅ نحسب الرصيد بعد كل حركة
        let runningBalance = openingBalance;
        let totalIn = 0;
        let totalOut = 0;

        const rows = filteredMovements.map((m, i) => {
            const qty = Number(m.quantity || 0);
            runningBalance += qty;

            if (qty > 0) totalIn += qty;
            else totalOut += Math.abs(qty);

            return {
                ...m,
                index: i + 1,
                runningBalance,
                qtyIn: qty > 0 ? qty : 0,
                qtyOut: qty < 0 ? Math.abs(qty) : 0
            };
        });

        // ✅ نحفظ في الـ state
        ledgerReportData = {
            productId,
            size: selectedSize,
            openingBalance,
            rows,
            totalIn,
            totalOut,
            closingBalance: runningBalance
        };

        // ✅ نحدّث الـ KPIs
        const set = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
        set("ledgerKpiIn", totalIn.toLocaleString("en-US"));
        set("ledgerKpiOut", totalOut.toLocaleString("en-US"));
        set("ledgerKpiClosing", runningBalance.toLocaleString("en-US"));
        set("ledgerOpeningValue", openingBalance.toLocaleString("en-US"));

        const noteEl = document.getElementById("ledgerOpeningNote");
        if (noteEl) {
            if (ledgerFilters.from) {
                const d = ledgerFilters.from.toLocaleDateString("ar-EG-u-nu-latn", {
                    day: "numeric", month: "short", year: "numeric"
                });
                noteEl.textContent = `قبل ${d} - مقاس ${selectedSize}`;
            } else {
                noteEl.textContent = `مقاس ${selectedSize}`;
            }
        }

        set("ledgerCount", `${rows.length} حركة`);

        // ✅ نعرض الجدول
        renderItemLedgerTable();

    } catch (err) {
        console.error("Item Ledger Error:", err);
        listEl.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">حدث خطأ: ${escapeAdminHTML(err.message)}</td></tr>`;
    }
}

// ✅ عرض الجدول
function renderItemLedgerTable() {
    const listEl = document.getElementById("ledgerList");
    const totalsEl = document.getElementById("ledgerTotals");
    if (!listEl) return;

    const rows = ledgerReportData.rows || [];

    if (!rows.length) {
        listEl.innerHTML = `<tr><td colspan="9" style="text-align:center;padding:40px;color:#94a3b8;">
            <i class="fa-solid fa-inbox" style="font-size:32px;display:block;margin-bottom:10px;opacity:.5;"></i>
            لا توجد حركات في الفترة المحددة
        </td></tr>`;
        if (totalsEl) totalsEl.innerHTML = "";
        return;
    }

    // ✅ خريطة الأنواع
    const typeInfo = {
        initial:          { label: "رصيد افتتاحي",   bg: "#f3e8ff", color: "#7c3aed", icon: "fa-flag" },
        purchase:         { label: "استلام محلي",    bg: "#dcfce7", color: "#16a34a", icon: "fa-truck-ramp-box" },
        sale:             { label: "تسليم عميل",     bg: "#dbeafe", color: "#2563eb", icon: "fa-cart-shopping" },
        return:           { label: "مرتجع من عميل",  bg: "#fed7aa", color: "#c2410c", icon: "fa-rotate-left" },
        adjustment_plus:  { label: "تسوية إضافة",    bg: "#dcfce7", color: "#16a34a", icon: "fa-plus" },
        adjustment_minus: { label: "تسوية خصم",      bg: "#fee2e2", color: "#dc2626", icon: "fa-minus" },
        damage:           { label: "تلف",            bg: "#fee2e2", color: "#dc2626", icon: "fa-triangle-exclamation" },
        // ✅ للحركات القديمة اللي نوعها adjustment بس
        adjustment:       { label: "تسوية",           bg: "#fef3c7", color: "#d97706", icon: "fa-sliders" }
    };

    listEl.innerHTML = rows.map(r => {
        const info = typeInfo[r.movement_type] || {
            label: r.movement_type || "غير محدد",
            bg: "#f1f5f9", color: "#475569", icon: "fa-circle-info"
        };

        const dateStr = formatDate(r.created_at);

        // ✅ رقم المسند
        const docNum = r.document_number || "—";

        // ✅ المستفيد
        let beneficiary = "—";
        if (r.beneficiary_name) {
            beneficiary = r.beneficiary_name;
        } else if (r.reference_type === "order" && r.reference_id) {
            beneficiary = `طلب #${r.reference_id}`;
        } else if (r.performed_by_username) {
            beneficiary = r.performed_by_username;
        }

        return `
            <tr>
                <td style="color:#94a3b8;font-weight:800;">${r.index}</td>
                <td>
                    <span style="font-family:monospace;font-size:12px;background:#f1f5f9;padding:3px 8px;border-radius:6px;font-weight:800;color:#334155;">
                        ${escapeAdminHTML(docNum)}
                    </span>
                </td>
                <td class="date-cell" style="font-size:12px;">${dateStr}</td>
                <td>
                    <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:8px;font-size:11px;font-weight:800;background:${info.bg};color:${info.color};">
                        <i class="fa-solid ${info.icon}"></i>
                        ${escapeAdminHTML(info.label)}
                    </span>
                </td>
                <td style="font-size:12px;color:#475569;font-weight:700;">${escapeAdminHTML(beneficiary)}</td>
                <td style="text-align:center;font-weight:800;color:#16a34a;font-size:14px;">
                    ${r.qtyIn > 0 ? "+" + r.qtyIn : "—"}
                </td>
                <td style="text-align:center;font-weight:800;color:#dc2626;font-size:14px;">
                    ${r.qtyOut > 0 ? "-" + r.qtyOut : "—"}
                </td>
                <td style="text-align:center;font-weight:800;color:#111;font-size:14px;background:#fafbfc;">
                    ${r.runningBalance}
                </td>
                <td>
                    <button type="button" class="action-icon-btn preview" onclick="showMovementDetails(${r.index - 1})" title="تفاصيل">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");

    // ✅ صف الإجمالي
    if (totalsEl) {
        const d = ledgerReportData;
        totalsEl.innerHTML = `
            <tr>
                <td colspan="5" class="totals-label">الإجمالي: ${rows.length} حركة</td>
                <td class="totals-value" style="text-align:center;color:#16a34a;">+${d.totalIn}</td>
                <td class="totals-value" style="text-align:center;color:#dc2626;">-${d.totalOut}</td>
                <td class="totals-value" style="text-align:center;color:#2563eb;font-size:15px;">${d.closingBalance}</td>
                <td></td>
            </tr>
        `;
    }
}

// ✅ تفاصيل الحركة
function showMovementDetails(index) {
    const row = ledgerReportData.rows[index];
    if (!row) return;

    const modal = document.getElementById("movementDetailsModal");
    const body = document.getElementById("movementDetailsBody");
    const subtitle = document.getElementById("movementDetailsSubtitle");
    const iconEl = document.getElementById("movementDetailsIcon");

    if (!modal || !body) return;

    // ✅ خريطة الأنواع
    const typeInfo = {
        initial:          { label: "رصيد افتتاحي",   bg: "#f3e8ff", color: "#7c3aed", icon: "fa-flag" },
        purchase:         { label: "استلام محلي",    bg: "#dcfce7", color: "#16a34a", icon: "fa-truck-ramp-box" },
        sale:             { label: "تسليم عميل",     bg: "#dbeafe", color: "#2563eb", icon: "fa-cart-shopping" },
        return:           { label: "مرتجع من عميل",  bg: "#fed7aa", color: "#c2410c", icon: "fa-rotate-left" },
        adjustment_plus:  { label: "تسوية إضافة",    bg: "#dcfce7", color: "#16a34a", icon: "fa-plus" },
        adjustment_minus: { label: "تسوية خصم",      bg: "#fee2e2", color: "#dc2626", icon: "fa-minus" },
        damage:           { label: "تلف",            bg: "#fee2e2", color: "#dc2626", icon: "fa-triangle-exclamation" },
        adjustment:       { label: "تسوية",           bg: "#fef3c7", color: "#d97706", icon: "fa-sliders" }
    };

    const info = typeInfo[row.movement_type] || {
        label: row.movement_type || "غير محدد",
        bg: "#f1f5f9", color: "#475569", icon: "fa-circle-info"
    };

    if (iconEl) {
        iconEl.style.background = info.bg;
        iconEl.style.color = info.color;
        iconEl.innerHTML = `<i class="fa-solid ${info.icon}"></i>`;
    }

    if (subtitle) {
        subtitle.textContent = info.label;
    }

    // ✅ الصف السابق (للرصيد قبل)
    const prevBalance = index > 0
        ? ledgerReportData.rows[index - 1].runningBalance
        : ledgerReportData.openingBalance;

    const qty = Number(row.quantity || 0);
    const isPositive = qty > 0;

    body.innerHTML = `
        <div style="background:${info.bg};border:1.5px solid ${info.color}33;border-radius:12px;padding:18px;margin-bottom:16px;text-align:center;">
            <div style="font-size:12px;font-weight:800;color:${info.color};margin-bottom:6px;">${escapeAdminHTML(info.label)}</div>
            <div style="font-size:32px;font-weight:800;color:${info.color};direction:ltr;">
                ${isPositive ? "+" : ""}${qty}
            </div>
        </div>

        <div style="background:#fafbfc;border-radius:10px;padding:6px 14px;margin-bottom:16px;">
            <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0f0f0;">
                <span style="font-size:13px;color:#64748b;">رقم المسند</span>
                <strong style="font-size:13px;font-family:monospace;color:#334155;">${escapeAdminHTML(row.document_number || "—")}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0f0f0;">
                <span style="font-size:13px;color:#64748b;">التاريخ</span>
                <strong style="font-size:13px;color:#111;">${formatDate(row.created_at)}</strong>
            </div>
            ${row.beneficiary_name ? `
                <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0f0f0;">
                    <span style="font-size:13px;color:#64748b;">المستفيد</span>
                    <strong style="font-size:13px;color:#111;">${escapeAdminHTML(row.beneficiary_name)}</strong>
                </div>
            ` : ""}
            ${row.reference_id ? `
                <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0f0f0;">
                    <span style="font-size:13px;color:#64748b;">المرجع</span>
                    <strong style="font-size:13px;color:#8b5cf6;">#${escapeAdminHTML(row.reference_id)}</strong>
                </div>
            ` : ""}
            ${row.performed_by_username ? `
                <div style="display:flex;justify-content:space-between;padding:10px 0;">
                    <span style="font-size:13px;color:#64748b;">بواسطة</span>
                    <strong style="font-size:13px;color:#111;">${escapeAdminHTML(row.performed_by_username)}</strong>
                </div>
            ` : ""}
        </div>

        <div style="display:grid;grid-template-columns:1fr auto 1fr;gap:12px;align-items:center;padding:16px;background:#f8fafc;border-radius:12px;margin-bottom:16px;">
            <div style="text-align:center;">
                <div style="font-size:11px;color:#64748b;font-weight:700;margin-bottom:4px;">قبل</div>
                <div style="font-size:22px;font-weight:800;color:#64748b;">${prevBalance}</div>
            </div>
            <i class="fa-solid fa-arrow-left" style="color:#94a3b8;font-size:18px;"></i>
            <div style="text-align:center;">
                <div style="font-size:11px;color:#64748b;font-weight:700;margin-bottom:4px;">بعد</div>
                <div style="font-size:22px;font-weight:800;color:${isPositive ? '#16a34a' : '#dc2626'};">${row.runningBalance}</div>
            </div>
        </div>

        ${row.reason ? `
            <div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:12px 14px;margin-bottom:12px;">
                <div style="font-size:11px;font-weight:800;color:#92400e;margin-bottom:4px;">
                    <i class="fa-solid fa-circle-info"></i> السبب
                </div>
                <div style="font-size:13px;color:#78350f;line-height:1.6;">${escapeAdminHTML(row.reason)}</div>
            </div>
        ` : ""}

        ${row.notes ? `
            <div style="background:#eff6ff;border:1px solid #93c5fd;border-radius:10px;padding:12px 14px;">
                <div style="font-size:11px;font-weight:800;color:#1e40af;margin-bottom:4px;">
                    <i class="fa-solid fa-note-sticky"></i> ملاحظات
                </div>
                <div style="font-size:13px;color:#1e3a8a;line-height:1.6;">${escapeAdminHTML(row.notes)}</div>
            </div>
        ` : ""}
    `;

    modal.classList.add("open");
}

function closeMovementDetails() {
    document.getElementById("movementDetailsModal")?.classList.remove("open");
}

// ✅ تصدير CSV
function exportItemLedgerCSV() {
    if (!ledgerReportData.productId || !ledgerReportData.rows.length) {
        alert("لا توجد بيانات للتصدير");
        return;
    }

    const product = adminProducts.find(p => Number(p.id) === Number(ledgerReportData.productId));
    const productName = product?.name || `#${ledgerReportData.productId}`;

    const typeLabels = {
        initial: "رصيد افتتاحي",
        purchase: "استلام محلي",
        sale: "تسليم عميل",
        return: "مرتجع من عميل",
        adjustment_plus: "تسوية إضافة",
        adjustment_minus: "تسوية خصم",
        damage: "تلف",
        adjustment: "تسوية"
    };

    // ✅ رأس الملف
    const headers = [
        "#",
        "Document Number",
        "Date",
        "Type",
        "Beneficiary",
        "In",
        "Out",
        "Balance",
        "Reason",
        "Notes"
    ];

    // ✅ صف الرصيد الافتتاحي كأول صف
    const openingRow = [
        "0",
        "—",
        "—",
        "الرصيد الافتتاحي",
        "—",
        "—",
        "—",
        ledgerReportData.openingBalance,
        "قبل بداية الفترة",
        ""
    ];

    const dataRows = ledgerReportData.rows.map(r => [
        r.index,
        r.document_number || "",
        formatDateForCSV(r.created_at),
        typeLabels[r.movement_type] || r.movement_type,
        r.beneficiary_name || (r.reference_id ? `Order #${r.reference_id}` : ""),
        r.qtyIn || 0,
        r.qtyOut || 0,
        r.runningBalance,
        r.reason || "",
        r.notes || ""
    ]);

    // ✅ صف الإجمالي
    const totalsRow = [
        "الإجمالي",
        "",
        "",
        "",
        "",
        ledgerReportData.totalIn,
        ledgerReportData.totalOut,
        ledgerReportData.closingBalance,
        "",
        ""
    ];

    const csvRows = [headers, openingRow, ...dataRows, totalsRow];

    downloadCSV(csvRows, `item-ledger-${productName}-${Date.now()}.csv`);
}

// ✅ Exports
window.setLedgerPreset = setLedgerPreset;
window.loadItemLedgerReport = loadItemLedgerReport;
window.renderItemLedgerTable = renderItemLedgerTable;
window.showMovementDetails = showMovementDetails;
window.closeMovementDetails = closeMovementDetails;
window.exportItemLedgerCSV = exportItemLedgerCSV;
window.openLedgerProductPicker = openLedgerProductPicker;
window.initLedgerDefaults = initLedgerDefaults;
window.populateLedgerSizes = populateLedgerSizes;
window.confirmInstaPayPayment = confirmInstaPayPayment;
window.initLedgerDatePickers = initLedgerDatePickers;
// ========================================
// SHIP CONFIRM MODAL
// ========================================

let pendingShipOrderId = null;

/**
 * فحص المخزون لكل منتجات الطلب
 */
function canShipOrder(order) {
    const items = Array.isArray(order.items) ? order.items : [];
    const results = [];

    for (const item of items) {
        const product = getProductById(item.id);
        const sizeData = getSizeData(item.id, item.size);
        const available = sizeData ? Number(sizeData.stock || 0) : 0;
        const needed = Number(item.quantity || 1);
        const isAvailable = available >= needed;

        results.push({
            productId: item.id,
            name: item.name || "منتج",
            image: item.image || product?.image || "",
            sku: product?.sku || null,
            size: item.size,
            needed,
            available,
            isAvailable
        });
    }

    const canShip = results.every(r => r.isAvailable);
    const totalItems = results.reduce((s, r) => s + r.needed, 0);

    return { canShip, results, totalItems };
}

/**
 * فتح Modal الشحن
 */
function openShipConfirmModal(orderId) {
    const order = adminOrders.find(o => Number(o.id) === Number(orderId));
    if (!order) return;

    pendingShipOrderId = orderId;

    const modal = document.getElementById("shipConfirmModal");
    const body = document.getElementById("shipConfirmBody");
    const title = document.getElementById("shipConfirmOrderId");
    const confirmBtn = document.getElementById("shipConfirmBtn");

    if (!modal || !body) return;

    if (title) title.textContent = `#${order.id}`;

    const { canShip, results, totalItems } = canShipOrder(order);

    // ✅ Items list
    const itemsHTML = results.map(item => {
        const icon = item.isAvailable
            ? `<i class="fa-solid fa-circle-check" style="color:#16a34a;"></i>`
            : `<i class="fa-solid fa-circle-xmark" style="color:#dc2626;"></i>`;

        const bgColor = item.isAvailable ? "#f0fdf4" : "#fef2f2";
        const borderColor = item.isAvailable ? "#86efac" : "#fecaca";

        return `
            <div style="display:flex;gap:12px;padding:12px;background:${bgColor};border:1px solid ${borderColor};border-radius:10px;margin-bottom:8px;align-items:center;">
                <div style="width:52px;height:52px;border-radius:10px;background:#f5f5f5;background-image:url('${escapeAdminHTML(item.image)}');background-size:cover;background-position:center;flex-shrink:0;border:1px solid #e5e7eb;"></div>
                <div style="flex:1;min-width:0;">
                    <div style="font-size:13px;font-weight:800;color:#111;margin-bottom:4px;">${escapeAdminHTML(item.name)}</div>
                    <div style="font-size:11px;color:#64748b;display:flex;gap:10px;flex-wrap:wrap;">
                        <span>المقاس: <strong>${escapeAdminHTML(item.size)}</strong></span>
                        <span>المطلوب: <strong>${item.needed}</strong></span>
                        <span>المتاح: <strong style="color:${item.isAvailable ? '#16a34a' : '#dc2626'};">${item.available}</strong></span>
                    </div>
                </div>
                <div style="font-size:18px;flex-shrink:0;">${icon}</div>
            </div>
        `;
    }).join("");

    // ✅ Warning
    const warningHTML = canShip
        ? `
            <div style="background:#f0fdf4;border:1px solid #86efac;border-radius:10px;padding:12px;margin-bottom:12px;font-size:13px;color:#166534;display:flex;gap:10px;align-items:center;">
                <i class="fa-solid fa-circle-check" style="font-size:18px;"></i>
                <span>كل الكميات متوفرة. الشحن آمن ✅</span>
            </div>
        `
        : `
            <div style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:12px;margin-bottom:12px;font-size:13px;color:#991b1b;display:flex;gap:10px;align-items:flex-start;">
                <i class="fa-solid fa-triangle-exclamation" style="font-size:18px;flex-shrink:0;margin-top:2px;"></i>
                <div>
                    <strong style="display:block;margin-bottom:4px;">⚠️ لا يمكن الشحن</strong>
                    <span>بعض الكميات مش متوفرة في المخزون. عدّل المخزون الأول أو ألغِ الطلب.</span>
                </div>
            </div>
        `;

    // ✅ Summary
    const summaryHTML = `
        <div style="display:flex;justify-content:space-between;padding:12px 14px;background:#f9fafb;border-radius:10px;margin-top:12px;font-size:13px;">
            <span style="color:#64748b;">إجمالي القطع:</span>
            <strong style="color:#111;">${totalItems} قطعة</strong>
        </div>
    `;

    body.innerHTML = warningHTML + itemsHTML + summaryHTML;

    // ✅ Enable/Disable confirm button
    if (confirmBtn) {
        if (canShip) {
            confirmBtn.disabled = false;
            confirmBtn.style.opacity = "1";
            confirmBtn.style.cursor = "pointer";
            confirmBtn.innerHTML = '<i class="fa-solid fa-truck-fast"></i> تأكيد الشحن';
        } else {
            confirmBtn.disabled = true;
            confirmBtn.style.opacity = "0.5";
            confirmBtn.style.cursor = "not-allowed";
            confirmBtn.innerHTML = '<i class="fa-solid fa-ban"></i> مش ممكن الشحن';
        }
    }

    modal.classList.add("open");
}

/**
 * إغلاق Modal الشحن
 */
function closeShipConfirmModal() {
    document.getElementById("shipConfirmModal")?.classList.remove("open");
    pendingShipOrderId = null;
    renderAdminOrders();
}

/**
 * تأكيد الشحن — ينفذ تغيير الحالة
 */
async function confirmShipOrder() {
    if (!pendingShipOrderId) return;

    const orderId = pendingShipOrderId;
    const order = adminOrders.find(o => Number(o.id) === Number(orderId));
    if (!order) return;

    const { canShip } = canShipOrder(order);
    if (!canShip) {
        alert("لا يمكن الشحن — المخزون غير كافي");
        return;
    }

    const btn = document.getElementById("shipConfirmBtn");
    if (btn) {
        btn.disabled = true;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري الشحن...';
    }

    await applyStatusChange(orderId, "shipped", null, null);

    closeShipConfirmModal();
}

window.openShipConfirmModal = openShipConfirmModal;
window.closeShipConfirmModal = closeShipConfirmModal;
window.confirmShipOrder = confirmShipOrder;

// ✅ ربط زر تأكيد الشحن
document.getElementById("shipConfirmBtn")?.addEventListener("click", confirmShipOrder);
// ✅ ربط زر حفظ الدفعة
document.getElementById("saveBatchBtn")?.addEventListener("click", saveBatchPurchase);

// ✅ ربط زر إلغاء الدفعة
document.getElementById("cancelBatchBtn")?.addEventListener("click", closeAdjustStockModalFn);

// ========================================
// PRINT ORDER INVOICE
// ========================================

function printOrderInvoice() {
    if (!currentInvoiceOrder) {
        alert("لا يوجد طلب لطباعته");
        return;
    }

    const order = currentInvoiceOrder;
    const items = Array.isArray(order.items) ? order.items : [];

    // ✅ نحضّر بيانات الفاتورة
    document.getElementById("invOrderId").textContent = `#${order.id}`;
    document.getElementById("invOrderDate").textContent = formatDate(order.created_at);

    // بيانات العميل
    document.getElementById("invCustomerName").textContent = order.customer_name || "-";
    document.getElementById("invCustomerPhone").textContent = order.customer_phone || "-";
    document.getElementById("invGovernorate").textContent = order.governorate || "-";
    document.getElementById("invAddress").textContent = order.customer_address || "-";

    // ✅ المنتجات
    const itemsBody = document.getElementById("invItemsBody");
    itemsBody.innerHTML = items.map((item, index) => {
        const qty = Number(item.quantity || 1);
        const price = Number(item.price || 0);
        const lineTotal = price * qty;

        return `
            <tr>
                <td>${index + 1}</td>
                <td class="invoice-item-name">${escapeAdminHTML(item.name || "منتج")}</td>
                <td>
                    <span class="invoice-item-size">${escapeAdminHTML(item.size || "-")}</span>
                </td>
                <td class="invoice-item-qty">${qty}</td>
                <td class="invoice-item-price">${price.toLocaleString("en-US")} ج</td>
                <td class="invoice-item-total">${lineTotal.toLocaleString("en-US")} ج</td>
            </tr>
        `;
    }).join("");

    // ✅ الحساب
    const itemsTotal = items.reduce((sum, it) => {
        return sum + (Number(it.price) * Number(it.quantity));
    }, 0);

    const shipping = Number(order.shipping_cost || 0);
    const total = Number(order.total_amount || 0);

    document.getElementById("invSubtotal").textContent = `${itemsTotal.toLocaleString("en-US")} ج`;

    const shipEl = document.getElementById("invShipping");
    if (shipping === 0) {
        shipEl.textContent = "مجاني 🎉";
        shipEl.style.color = "#16a34a";
    } else {
        shipEl.textContent = `${shipping.toLocaleString("en-US")} ج`;
        shipEl.style.color = "#111";
    }

    document.getElementById("invTotal").textContent = `${total.toLocaleString("en-US")} ج`;

    // ✅ طريقة الدفع
    const paymentText = order.payment_method === "instapay"
        ? "InstaPay (تحويل فوري)"
        : "كاش عند الاستلام";

    document.getElementById("invPayment").textContent = paymentText;

    // ✅ توليد QR Code
    const qrContainer = document.getElementById("invQRCode");
    if (qrContainer) {
        qrContainer.innerHTML = "";

        const trackUrl = order.customer_phone
            ? getTrackingUrl(order.id, order.customer_phone)
            : null;

        if (trackUrl && typeof QRCode !== "undefined") {
            try {
                new QRCode(qrContainer, {
                    text: trackUrl,
                    width: 110,
                    height: 110,
                    colorDark: "#111827",
                    colorLight: "#ffffff",
                    correctLevel: QRCode.CorrectLevel.H
                });
            } catch (err) {
                console.warn("QR Code generation failed:", err);
                qrContainer.innerHTML = `
                    <div style="width:110px;height:110px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:11px;border-radius:8px;">
                        QR
                    </div>
                `;
            }
        } else {
            qrContainer.innerHTML = `
                <div style="width:110px;height:110px;background:#f1f5f9;display:flex;align-items:center;justify-content:center;color:#94a3b8;font-size:11px;border-radius:8px;">
                    QR
                </div>
            `;
        }
    }

    // ✅ نظهر الـ invoice print area
    const invoiceArea = document.getElementById("invoicePrintArea");
    if (!invoiceArea) return;

    invoiceArea.classList.add("show");

    // ✅ نستنى لحظة عشان QR Code يترسم
    setTimeout(() => {
        window.print();

        // ✅ نرجع نخفي بعد ما نطبع
        setTimeout(() => {
            invoiceArea.classList.remove("show");
        }, 500);
    }, 400);
}

// ✅ دالة إغلاق (اختيارية للـ preview)
function closeInvoicePreview() {
    document.getElementById("invoicePrintArea")?.classList.remove("show");
}

window.printOrderInvoice = printOrderInvoice;
window.closeInvoicePreview = closeInvoicePreview;
function closeInvoicePreview() {
    document.getElementById("invoicePrintArea")?.classList.remove("show");
}

window.printOrderInvoice = printOrderInvoice;
window.closeInvoicePreview = closeInvoicePreview;
// ========================================
// CUSTOMERS SCREEN (إدارة العملاء المتقدمة)
// ========================================

let adminCustomers = [];
let customersFilter = "all";
let customersSearchTerm = "";
let currentCustomerFileKey = null;

// ✅ تحميل بيانات شاشة العملاء
async function loadCustomersScreen() {
    const listEl = document.getElementById("customersAdminList");
    if (!listEl) return;

    listEl.innerHTML = `
        <tr>
            <td colspan="9" style="text-align:center;padding:40px;color:#94a3b8;">
                <i class="fa-solid fa-spinner fa-spin" style="font-size:24px;display:block;margin-bottom:10px;"></i>
                جاري التحميل...
            </td>
        </tr>
    `;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const [ordersRes, profilesRes, notesRes] = await Promise.all([
            client.from("orders").select("*").order("created_at", { ascending: false }),
            client.from("customer_profiles").select("id, full_name, phone, governorate, city, address, created_at"),
            client.from("customer_notes").select("*")
        ]);

        if (ordersRes.error) throw ordersRes.error;

        // ✅ نستثني الطلبات الملغية والمرتجعة
        const orders = (ordersRes.data || []).filter(o =>
            !["cancelled", "refunded"].includes(o.status)
        );
        const profiles = profilesRes.data || [];
        const notes = notesRes.data || [];

        // ✅ خرائط للبحث السريع
        const byPhone = {};
        const byId = {};
        profiles.forEach(p => {
            if (p.phone) byPhone[String(p.phone)] = p;
            if (p.id) byId[String(p.id)] = p;
        });

        // ✅ نبني قائمة العملاء من الطلبات
        const map = new Map();

        orders.forEach(o => {
            const key = o.customer_id
                ? `id:${o.customer_id}`
                : `phone:${o.customer_phone || "unknown"}`;

            if (!map.has(key)) {
                const p = o.customer_id
                    ? byId[String(o.customer_id)]
                    : byPhone[String(o.customer_phone)];

                map.set(key, {
                    key,
                    customerId: o.customer_id || null,
                    name: p?.full_name || o.customer_name || "عميل",
                    phone: p?.phone || o.customer_phone || "-",
                    governorate: p?.governorate || o.governorate || "-",
                    ordersCount: 0,
                    totalSpent: 0,
                    firstOrderAt: o.created_at,
                    lastOrderAt: o.created_at,
                    orders: [],
                    notes: []
                });
            }

            const c = map.get(key);
            c.ordersCount++;
            // ✅ إجمالي الشراء = الطلبات المسلّمة فقط وبدون الشحن (عدد الطلبات وسجلها يفضلوا كاملين)
            if (SOLD_STATUSES.includes(o.status)) {
                c.totalSpent += orderGoodsAmount(o);
                c.soldCount = (c.soldCount || 0) + 1;
            }
            c.orders.push(o);

            if (new Date(o.created_at) < new Date(c.firstOrderAt)) {
                c.firstOrderAt = o.created_at;
            }
            if (new Date(o.created_at) > new Date(c.lastOrderAt)) {
                c.lastOrderAt = o.created_at;
            }
        });

        // ✅ نضيف العملاء المسجلين اللي مفيهمش طلبات
        profiles.forEach(p => {
            const key = `id:${p.id}`;
            if (!map.has(key)) {
                map.set(key, {
                    key,
                    customerId: p.id,
                    name: p.full_name || "عميل",
                    phone: p.phone || "-",
                    governorate: p.governorate || "-",
                    ordersCount: 0,
                    totalSpent: 0,
                    firstOrderAt: p.created_at || null,
                    lastOrderAt: null,
                    orders: [],
                    notes: []
                });
            }
        });

        // ✅ نربط الملاحظات
        notes.forEach(n => {
            map.forEach(c => {
                const matchesId = n.customer_id && c.customerId
                    && String(n.customer_id) === String(c.customerId);
                const matchesPhone = n.customer_phone && c.phone && c.phone !== "-"
                    && String(n.customer_phone) === String(c.phone);

                if (matchesId || matchesPhone) {
                    c.notes.push(n);
                }
            });
        });

        adminCustomers = Array.from(map.values());

        // ✅ نحسب التصنيفات
        const now = Date.now();
        const thirtyDaysMs = 30 * 24 * 60 * 60 * 1000;

        adminCustomers.forEach(c => {
            const vipNote = c.notes.find(n => n.tag === "vip");
            const blockedNote = c.notes.find(n => n.tag === "blocked");
            const watchNote = c.notes.find(n => n.tag === "watch");

            if (vipNote) c.tag = "vip";
            else if (blockedNote) c.tag = "blocked";
            else if (watchNote) c.tag = "watch";
            else c.tag = null;

            if (c.ordersCount === 1) c.type = "new";
            else if (c.ordersCount >= 2) c.type = "repeat";
            else c.type = "no-orders";

            if (c.lastOrderAt) {
                const diff = now - new Date(c.lastOrderAt).getTime();
                c.isInactive = diff > thirtyDaysMs;
            } else {
                c.isInactive = false;
            }
        });

        renderCustomersScreen();
        updateCustomersStats();

    } catch (err) {
        console.error("Load Customers Error:", err);
        listEl.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">
                    حدث خطأ: ${escapeAdminHTML(err.message)}
                </td>
            </tr>
        `;
    }
}

// ✅ إحصائيات علوية + شارات الفلاتر
function updateCustomersStats() {
    const total = adminCustomers.length;
    const vip = adminCustomers.filter(c => c.tag === "vip").length;
    const isNew = adminCustomers.filter(c => c.type === "new").length;
    const repeat = adminCustomers.filter(c => c.type === "repeat").length;
    const inactive = adminCustomers.filter(c => c.isInactive).length;
    const blocked = adminCustomers.filter(c => c.tag === "blocked").length;

    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    set("custStatTotal", total);
    set("custStatVip", vip);
    set("custStatNew", isNew);
    set("custStatRepeat", repeat);

    set("chipCountAll", total);
    set("chipCountVip", vip);
    set("chipCountNew", isNew);
    set("chipCountRepeat", repeat);
    set("chipCountInactive", inactive);
    set("chipCountBlocked", blocked);
}

// ✅ عرض جدول العملاء
function renderCustomersScreen() {
    const listEl = document.getElementById("customersAdminList");
    const countEl = document.getElementById("custCountLabel");
    if (!listEl) return;

    let list = [...adminCustomers];

    if (customersFilter === "vip") {
        list = list.filter(c => c.tag === "vip");
    } else if (customersFilter === "new") {
        list = list.filter(c => c.type === "new");
    } else if (customersFilter === "repeat") {
        list = list.filter(c => c.type === "repeat");
    } else if (customersFilter === "inactive") {
        list = list.filter(c => c.isInactive);
    } else if (customersFilter === "blocked") {
        list = list.filter(c => c.tag === "blocked");
    }

    if (customersSearchTerm) {
        const term = customersSearchTerm.toLowerCase();
        list = list.filter(c =>
            String(c.name || "").toLowerCase().includes(term) ||
            String(c.phone || "").includes(term)
        );
    }

    list.sort((a, b) => b.totalSpent - a.totalSpent);

    if (countEl) countEl.textContent = `${list.length} عميل`;

    if (!list.length) {
        listEl.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center;padding:40px;color:#94a3b8;">
                    <i class="fa-solid fa-users-slash" style="font-size:32px;display:block;margin-bottom:10px;opacity:0.5;"></i>
                    لا يوجد عملاء مطابقين
                </td>
            </tr>
        `;
        return;
    }

    listEl.innerHTML = list.map((c, i) => {
        let tagBadge = "";

        if (c.tag === "vip") {
            tagBadge = `<span class="cust-tag-badge vip"><i class="fa-solid fa-crown"></i> VIP</span>`;
        } else if (c.tag === "blocked") {
            tagBadge = `<span class="cust-tag-badge blocked"><i class="fa-solid fa-ban"></i> محظور</span>`;
        } else if (c.type === "new") {
            tagBadge = `<span class="cust-tag-badge new"><i class="fa-solid fa-user-plus"></i> جديد</span>`;
        } else if (c.type === "repeat") {
            tagBadge = `<span class="cust-tag-badge repeat"><i class="fa-solid fa-repeat"></i> متكرر</span>`;
        } else if (c.isInactive) {
            tagBadge = `<span class="cust-tag-badge inactive"><i class="fa-solid fa-moon"></i> خامل</span>`;
        } else {
            tagBadge = `<span style="color:#cbd5e1;font-size:11px;font-weight:700;">—</span>`;
        }

        const phoneEscaped = escapeAdminHTML(c.phone);
        const keyEscaped = escapeAdminHTML(c.key);
        const custIdEscaped = escapeAdminHTML(c.customerId || "");

        return `
            <tr>
                <td style="color:#94a3b8;font-weight:800;">${i + 1}</td>
                <td>
                    <div class="cust-name-cell">
                        <strong>${escapeAdminHTML(c.name)}</strong>
                        ${c.notes.length > 0 ? `
                            <small>
                                <i class="fa-solid fa-note-sticky"></i>
                                ${c.notes.length} ملاحظة
                            </small>
                        ` : ""}
                    </div>
                </td>
                <td class="phone-cell">
                    <div class="phone" style="direction:ltr;justify-content:flex-end;">
                        ${phoneEscaped}
                    </div>
                </td>
                <td style="font-size:12px;color:#475569;font-weight:700;">
                    ${escapeAdminHTML(c.governorate || "-")}
                </td>
                <td style="text-align:center;font-weight:800;font-size:15px;color:#7c3aed;">
                    ${c.ordersCount}
                </td>
                <td class="amount-cell">
                    ${c.totalSpent.toLocaleString("en-US")} <span class="currency">ج.م</span>
                </td>
                <td class="date-cell" style="font-size:12px;">
                    ${c.lastOrderAt ? formatDate(c.lastOrderAt) : "-"}
                </td>
                <td>${tagBadge}</td>
                <td>
                    <div class="cust-action-btns">
                        <button type="button" class="cust-action-btn view"
                            onclick="openCustomerFileModal('${keyEscaped}')"
                            title="ملف العميل">
                            <i class="fa-solid fa-eye"></i>
                        </button>
                        <button type="button" class="cust-action-btn wa"
                            onclick="sendCustomerWhatsApp('${phoneEscaped}', '${escapeAdminHTML(c.name)}')"
                            title="إرسال واتساب">
                            <i class="fa-brands fa-whatsapp"></i>
                        </button>
                        <button type="button" class="cust-action-btn note"
                            onclick="openAddCustomerNoteModal('${custIdEscaped}', '${phoneEscaped}')"
                            title="إضافة ملاحظة">
                            <i class="fa-solid fa-note-sticky"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

// ✅ فلترة العملاء
function filterCustomers(type, btnEl) {
    customersFilter = type;

    document.querySelectorAll(".cust-filter-chip").forEach(b => b.classList.remove("active"));
    btnEl?.classList.add("active");

    renderCustomersScreen();
}

// ✅ البحث
function setupCustomersSearch() {
    const input = document.getElementById("custSearchInput");
    const clearBtn = document.getElementById("custSearchClear");
    if (!input) return;

    let timer;
    input.addEventListener("input", (e) => {
        const val = e.target.value;
        if (clearBtn) {
            clearBtn.style.display = val ? "flex" : "none";
        }
        clearTimeout(timer);
        timer = setTimeout(() => {
            customersSearchTerm = val;
            renderCustomersScreen();
        }, 250);
    });
}

function clearCustomerSearch() {
    const input = document.getElementById("custSearchInput");
    const clearBtn = document.getElementById("custSearchClear");
    if (input) input.value = "";
    if (clearBtn) clearBtn.style.display = "none";
    customersSearchTerm = "";
    renderCustomersScreen();
}

// ✅ إرسال واتساب
function sendCustomerWhatsApp(phone, name) {
    let cleanPhone = String(phone || "").replace(/\D/g, "");
    if (cleanPhone.startsWith("0")) cleanPhone = "2" + cleanPhone;

    if (cleanPhone.length < 11) {
        alert("رقم الهاتف غير صحيح");
        return;
    }

    const msg = `مرحباً ${name || ""}\n\nمعاك STEP Store\nعندنا عروض جديدة على الأحذية!\n\nلو محتاج أي حاجة كلمنا`;

    const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(msg)}`;
    window.open(waUrl, "_blank");
}

// ✅ ملف العميل (مودال كامل)
function openCustomerFileModal(key) {
    const c = adminCustomers.find(x => x.key === key);
    if (!c) return;

    currentCustomerFileKey = key;

    const modal = document.getElementById("customerFileModal");
    const body = document.getElementById("customerFileBody");
    const title = document.getElementById("custFileTitle");
    const subtitle = document.getElementById("custFileSubtitle");

    if (!modal || !body) return;

    if (title) title.textContent = c.name;
    if (subtitle) subtitle.textContent = c.firstOrderAt
        ? `عميل منذ ${formatDate(c.firstOrderAt)}`
        : `مسجل منذ ${formatDate(c.lastOrderAt || new Date())}`;

    const initial = String(c.name || "؟").trim().charAt(0).toUpperCase();
    const aov = (c.soldCount || 0) > 0 ? c.totalSpent / c.soldCount : 0;

    let tagLabel = "عميل عادي";
    let tagClass = "";
    if (c.tag === "vip") { tagLabel = "VIP"; tagClass = "vip"; }
    else if (c.tag === "blocked") { tagLabel = "محظور"; tagClass = "blocked"; }
    else if (c.tag === "watch") { tagLabel = "للمراقبة"; tagClass = "watch"; }
    else if (c.type === "new") { tagLabel = "جديد"; tagClass = "new"; }
    else if (c.type === "repeat") { tagLabel = "متكرر"; tagClass = "repeat"; }

    // ✅ الملاحظات
    const notesHTML = c.notes.length
        ? c.notes.map(n => {
            let noteTag = "";
            if (n.tag === "vip") noteTag = `<span class="cust-tag-badge vip"><i class="fa-solid fa-crown"></i> VIP</span>`;
            else if (n.tag === "blocked") noteTag = `<span class="cust-tag-badge blocked"><i class="fa-solid fa-ban"></i> محظور</span>`;
            else if (n.tag === "watch") noteTag = `<span class="cust-tag-badge inactive"><i class="fa-solid fa-eye"></i> مراقبة</span>`;
            else if (n.tag === "normal") noteTag = `<span class="cust-tag-badge new"><i class="fa-solid fa-user"></i> عادي</span>`;

            return `
                <div class="cust-note-item">
                    <div class="cust-note-header">
                        <div class="cust-note-meta">
                            ${noteTag}
                            <span class="cust-note-author">
                                <i class="fa-solid fa-user"></i>
                                ${escapeAdminHTML(n.created_by_username || "أدمن")}
                            </span>
                            <span class="cust-note-date">
                                ${formatDate(n.created_at)}
                            </span>
                        </div>
                        <button type="button" class="cust-note-delete"
                            onclick="deleteCustomerNote(${Number(n.id)})"
                            title="حذف">
                            <i class="fa-solid fa-trash"></i>
                        </button>
                    </div>
                    <div class="cust-note-text">${escapeAdminHTML(n.note)}</div>
                </div>
            `;
        }).join("")
        : `
            <div class="cust-notes-empty">
                <i class="fa-solid fa-note-sticky"></i>
                <p>لا توجد ملاحظات</p>
            </div>
        `;

    // ✅ سجل الطلبات
    const ordersHTML = c.orders.length
        ? c.orders
            .sort((a, b) => new Date(b.created_at) - new Date(a.created_at))
            .slice(0, 10)
            .map(o => `
                <div class="cust-order-history-item"
                    onclick="closeCustomerFileModal(); viewOrderDetails(${Number(o.id)})">
                    <div class="cust-order-info">
                        <h4>طلب #${escapeAdminHTML(o.id)}</h4>
                        <div class="cust-order-info-meta">
                            ${getStatusBadge(o.status)}
                            <span>${formatDate(o.created_at)}</span>
                        </div>
                    </div>
                    <div class="cust-order-total">
                        ${Number(o.total_amount || 0).toLocaleString("en-US")} ج
                    </div>
                </div>
            `).join("")
        : `
            <div class="cust-notes-empty">
                <i class="fa-solid fa-box-open"></i>
                <p>لا توجد طلبات</p>
            </div>
        `;

    const phoneEscaped = escapeAdminHTML(c.phone);
    const custIdEscaped = escapeAdminHTML(c.customerId || "");

    body.innerHTML = `
        <div class="cust-file-wrapper">

            <!-- Header -->
            <div class="cust-file-header">
                <div class="cust-file-avatar">${escapeAdminHTML(initial)}</div>
                <div class="cust-file-name-block">
                    <h3>${escapeAdminHTML(c.name)}</h3>
                    <p>${phoneEscaped}</p>
                    ${tagClass ? `<span class="cust-tag-badge ${tagClass}" style="margin-top:6px;display:inline-flex;">${escapeAdminHTML(tagLabel)}</span>` : ""}
                </div>
            </div>

            <!-- Stats -->
            <div class="cust-file-stats">
                <div class="cust-file-stat">
                    <strong>${c.ordersCount}</strong>
                    <span>عدد الطلبات</span>
                </div>
                <div class="cust-file-stat">
                    <strong>${c.totalSpent.toLocaleString("en-US")}</strong>
                    <span>إجمالي الشراء</span>
                </div>
                <div class="cust-file-stat">
                    <strong>${Math.round(aov).toLocaleString("en-US")}</strong>
                    <span>متوسط الطلب</span>
                </div>
            </div>

            <!-- Actions -->
            <div class="cust-file-actions">
                <button type="button" class="cust-file-action-btn whatsapp"
                    onclick="sendCustomerWhatsApp('${phoneEscaped}', '${escapeAdminHTML(c.name)}')">
                    <i class="fa-brands fa-whatsapp"></i>
                    إرسال واتساب
                </button>
                <button type="button" class="cust-file-action-btn add-note"
                    onclick="openAddCustomerNoteModal('${custIdEscaped}', '${phoneEscaped}')">
                    <i class="fa-solid fa-note-sticky"></i>
                    إضافة ملاحظة
                </button>
            </div>

            <!-- Notes -->
            <div>
                <div class="cust-file-section-title">
                    <i class="fa-solid fa-note-sticky"></i>
                    الملاحظات الداخلية (${c.notes.length})
                </div>
                <div class="cust-notes-list">
                    ${notesHTML}
                </div>
            </div>

            <!-- Order History -->
            <div>
                <div class="cust-file-section-title">
                    <i class="fa-solid fa-box"></i>
                    سجل الطلبات (${c.ordersCount})
                </div>
                <div class="cust-notes-list">
                    ${ordersHTML}
                </div>
            </div>

            <!-- Info Row -->
            <div style="padding:12px 16px;background:#f8fafc;border-radius:12px;font-size:12px;color:#64748b;font-weight:700;line-height:1.8;">
                <div><strong>المحافظة:</strong> ${escapeAdminHTML(c.governorate || "-")}</div>
                <div><strong>أول طلب:</strong> ${c.firstOrderAt ? formatDate(c.firstOrderAt) : "-"}</div>
                <div><strong>آخر طلب:</strong> ${c.lastOrderAt ? formatDate(c.lastOrderAt) : "-"}</div>
            </div>

        </div>
    `;

    modal.classList.add("open");
}

function closeCustomerFileModal() {
    document.getElementById("customerFileModal")?.classList.remove("open");
    currentCustomerFileKey = null;
}

// ✅ إضافة ملاحظة
function openAddCustomerNoteModal(customerId, customerPhone) {
    const modal = document.getElementById("addCustomerNoteModal");
    if (!modal) return;

    document.getElementById("noteCustomerId").value = customerId || "";
    document.getElementById("noteCustomerPhone").value = customerPhone || "";
    document.getElementById("noteTagSelect").value = "";
    document.getElementById("noteText").value = "";

    modal.classList.add("open");
}

function closeAddCustomerNoteModal() {
    document.getElementById("addCustomerNoteModal")?.classList.remove("open");
}

async function saveCustomerNote(e) {
    e.preventDefault();

    const client = getSupabaseClient();
    if (!client || !currentAdmin) return;

    const customerId = document.getElementById("noteCustomerId").value.trim();
    const customerPhone = document.getElementById("noteCustomerPhone").value.trim();
    const tag = document.getElementById("noteTagSelect").value;
    const note = document.getElementById("noteText").value.trim();

    if (!note) {
        alert("اكتب الملاحظة");
        return;
    }

    const btn = document.getElementById("saveCustomerNoteBtn");
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري الحفظ...';

    try {
        const { error } = await client.from("customer_notes").insert({
            customer_id: customerId || null,
            customer_phone: customerPhone || null,
            note: note,
            tag: tag || null,
            created_by: currentAdmin.id,
            created_by_username: currentAdmin.username || currentAdmin.email || "Admin"
        });

        if (error) throw error;

        showToast("تم حفظ الملاحظة");

        closeAddCustomerNoteModal();

        await loadCustomersScreen();

        if (currentCustomerFileKey) {
            openCustomerFileModal(currentCustomerFileKey);
        }
    } catch (error) {
        console.error("Save Note Error:", error);
        alert("فشل الحفظ:\n\n" + error.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> حفظ الملاحظة';
    }
}

// ✅ حذف ملاحظة
async function deleteCustomerNote(noteId) {
    const confirmed = confirm("هل تريد حذف هذه الملاحظة؟");
    if (!confirmed) return;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { error } = await client
            .from("customer_notes")
            .delete()
            .eq("id", noteId);

        if (error) throw error;

        showToast("تم حذف الملاحظة");

        await loadCustomersScreen();

        if (currentCustomerFileKey) {
            openCustomerFileModal(currentCustomerFileKey);
        }
    } catch (error) {
        console.error("Delete Note Error:", error);
        alert("فشل الحذف:\n\n" + error.message);
    }
}

// ✅ ربط أحداث شاشة العملاء
document.addEventListener("DOMContentLoaded", () => {
    setupCustomersSearch();

    document.getElementById("addCustomerNoteForm")
        ?.addEventListener("submit", saveCustomerNote);

    // ✅ إغلاق المودال عند الضغط على الخلفية
    document.getElementById("customerFileModal")
        ?.addEventListener("click", (e) => {
            if (e.target.id === "customerFileModal") {
                closeCustomerFileModal();
            }
        });

    document.getElementById("addCustomerNoteModal")
        ?.addEventListener("click", (e) => {
            if (e.target.id === "addCustomerNoteModal") {
                closeAddCustomerNoteModal();
            }
        });
});

// ✅ Exports
window.loadCustomersScreen = loadCustomersScreen;
window.filterCustomers = filterCustomers;
window.clearCustomerSearch = clearCustomerSearch;
window.openCustomerFileModal = openCustomerFileModal;
window.closeCustomerFileModal = closeCustomerFileModal;
window.openAddCustomerNoteModal = openAddCustomerNoteModal;
window.closeAddCustomerNoteModal = closeAddCustomerNoteModal;
window.deleteCustomerNote = deleteCustomerNote;
window.sendCustomerWhatsApp = sendCustomerWhatsApp;
// ========================================
// ADMIN REVIEWS MANAGEMENT
// ========================================

let adminReviews = [];
let adminReviewsFilter = "pending";
let currentReplyReviewId = null;

// ✅ تحميل المراجعات
async function loadAdminReviews() {
    const listEl = document.getElementById("adminReviewsList");
    if (!listEl) return;

    listEl.innerHTML = `
        <div class="empty-state">
            <i class="fa-solid fa-spinner fa-spin"></i>
            <p>جاري التحميل...</p>
        </div>
    `;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { data, error } = await client
            .from("product_reviews")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) throw error;

        adminReviews = data || [];

        updateAdminReviewsStats();
        renderAdminReviews();
        updateSidebarReviewsBadge();
    } catch (err) {
        console.error("Load Admin Reviews Error:", err);
        listEl.innerHTML = `
            <div class="empty-state" style="color:#dc2626;">
                <i class="fa-solid fa-circle-exclamation"></i>
                <p>تعذر تحميل المراجعات</p>
                <small>${escapeAdminHTML(err.message)}</small>
            </div>
        `;
    }
}

// ✅ إحصائيات
function updateAdminReviewsStats() {
    const total = adminReviews.length;
    const pending = adminReviews.filter(r => r.status === "pending").length;
    const approved = adminReviews.filter(r => r.status === "approved").length;
    const rejected = adminReviews.filter(r => r.status === "rejected").length;

    const approvedRatings = adminReviews.filter(r => r.status === "approved");
    const avg = approvedRatings.length
        ? (approvedRatings.reduce((s, r) => s + Number(r.rating || 0), 0) / approvedRatings.length).toFixed(1)
        : "0";

    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    set("revStatTotal", total);
    set("revStatPending", pending);
    set("revStatApproved", approved);
    set("revStatAvg", avg);

    set("revChipPending", pending);
    set("revChipApproved", approved);
    set("revChipRejected", rejected);
    set("revChipAll", total);
}

// ✅ شارة Sidebar
function updateSidebarReviewsBadge() {
    const badge = document.getElementById("sidebarPendingReviewsBadge");
    if (!badge) return;

    const pending = adminReviews.filter(r => r.status === "pending").length;

    if (pending > 0) {
        badge.textContent = pending;
        badge.style.display = "inline-block";
    } else {
        badge.style.display = "none";
    }
}

// ✅ فلترة
function filterAdminReviews(status, btnEl) {
    adminReviewsFilter = status;

    document.querySelectorAll(".reviews-filter-chip").forEach(b => b.classList.remove("active"));
    btnEl?.classList.add("active");

    renderAdminReviews();
}

// ✅ عرض القائمة
function renderAdminReviews() {
    const listEl = document.getElementById("adminReviewsList");
    const countEl = document.getElementById("revCountLabel");
    if (!listEl) return;

    let list = adminReviews;

    if (adminReviewsFilter !== "all") {
        list = list.filter(r => r.status === adminReviewsFilter);
    }

    if (countEl) countEl.textContent = `${list.length} مراجعة`;

    if (!list.length) {
        listEl.innerHTML = `
            <div class="empty-state">
                <i class="fa-solid fa-comments"></i>
                <p>لا توجد مراجعات في هذه القائمة</p>
            </div>
        `;
        return;
    }

    listEl.innerHTML = list.map(r => {
        const product = adminProducts.find(p => Number(p.id) === Number(r.product_id));
        const productName = product?.name || `منتج #${r.product_id}`;
        const productImage = product?.image || "";

        const initial = String(r.customer_name || "؟").trim().charAt(0).toUpperCase();
        const rating = Number(r.rating || 0);

        const starsHTML = Array.from({ length: 5 }, (_, i) => {
            return `<i class="fa-solid fa-star" style="${i < rating ? "color:#f59e0b;" : "color:#cbd5e1;"}"></i>`;
        }).join("");

        const statusLabels = {
            pending: { text: "بانتظار الموافقة", icon: "fa-clock" },
            approved: { text: "معتمدة", icon: "fa-circle-check" },
            rejected: { text: "مرفوضة", icon: "fa-circle-xmark" }
        };

        const statusInfo = statusLabels[r.status] || statusLabels.pending;

        const images = Array.isArray(r.images) ? r.images : [];
        const imagesHTML = images.length
            ? `
                <div class="admin-review-images">
                    ${images.map(img => `
                        <div class="admin-review-image" onclick="openReviewImage('${escapeAdminHTML(img)}')">
                            <img src="${escapeAdminHTML(img)}" alt="" loading="lazy">
                        </div>
                    `).join("")}
                </div>
            `
            : "";

        const replyHTML = r.admin_reply
            ? `
                <div class="admin-review-reply-box">
                    <div class="admin-review-reply-header">
                        <i class="fa-solid fa-reply"></i>
                        <strong>رد الإدارة (${escapeAdminHTML(r.admin_reply_by_username || "أدمن")})</strong>
                    </div>
                    <div class="admin-review-reply-text">
                        ${escapeAdminHTML(r.admin_reply)}
                    </div>
                    <div class="admin-review-reply-actions">
                        <button type="button" class="admin-review-reply-btn edit"
                            onclick="openReviewReplyModal(${Number(r.id)}, true)">
                            <i class="fa-solid fa-pen"></i>
                            تعديل
                        </button>
                        <button type="button" class="admin-review-reply-btn delete"
                            onclick="deleteReviewReply(${Number(r.id)})">
                            <i class="fa-solid fa-trash"></i>
                            حذف
                        </button>
                    </div>
                </div>
            `
            : "";

        // ✅ الأزرار حسب الحالة
        let actionsHTML = "";

        if (r.status === "pending") {
            actionsHTML = `
                <button type="button" class="admin-review-btn approve"
                    onclick="approveReview(${Number(r.id)})">
                    <i class="fa-solid fa-check"></i>
                    موافقة ونشر
                </button>
                <button type="button" class="admin-review-btn reject"
                    onclick="rejectReview(${Number(r.id)})">
                    <i class="fa-solid fa-xmark"></i>
                    رفض
                </button>
                <button type="button" class="admin-review-btn delete"
                    onclick="deleteAdminReview(${Number(r.id)})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            `;
        } else if (r.status === "approved") {
            actionsHTML = `
                ${r.admin_reply
                    ? ""
                    : `
                        <button type="button" class="admin-review-btn reply"
                            onclick="openReviewReplyModal(${Number(r.id)})">
                            <i class="fa-solid fa-reply"></i>
                            إضافة رد
                        </button>
                    `
                }
                <button type="button" class="admin-review-btn reject"
                    onclick="rejectReview(${Number(r.id)})">
                    <i class="fa-solid fa-ban"></i>
                    إلغاء النشر
                </button>
                <button type="button" class="admin-review-btn delete"
                    onclick="deleteAdminReview(${Number(r.id)})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            `;
        } else if (r.status === "rejected") {
            actionsHTML = `
                <button type="button" class="admin-review-btn approve"
                    onclick="approveReview(${Number(r.id)})">
                    <i class="fa-solid fa-check"></i>
                    موافقة ونشر
                </button>
                <button type="button" class="admin-review-btn delete"
                    onclick="deleteAdminReview(${Number(r.id)})">
                    <i class="fa-solid fa-trash"></i>
                </button>
            `;
        }

        return `
            <div class="admin-review-card status-${escapeAdminHTML(r.status)}">

                <div class="admin-review-header">
                    <div class="admin-review-customer">
                        <div class="admin-review-avatar">${escapeAdminHTML(initial)}</div>
                        <div class="admin-review-cust-info">
                            <strong>${escapeAdminHTML(r.customer_name || "عميل")}</strong>
                            <small>${escapeAdminHTML(r.customer_phone || "-")}</small>
                        </div>
                    </div>

                    <div class="admin-review-product">
                        <div class="admin-review-product-img"
                            style="${productImage ? `background-image:url('${escapeAdminHTML(productImage)}');` : ""}"></div>
                        <div class="admin-review-product-info">
                            <strong>${escapeAdminHTML(productName)}</strong>
                            <small>#${r.product_id}</small>
                        </div>
                    </div>
                </div>

                <div class="admin-review-meta">
                    <div class="admin-review-stars">${starsHTML}</div>
                    <span class="admin-review-rating-num">${rating}/5</span>
                    <span class="admin-review-status-badge ${escapeAdminHTML(r.status)}">
                        <i class="fa-solid ${statusInfo.icon}"></i>
                        ${statusInfo.text}
                    </span>
                    <span class="admin-review-date">${formatDate(r.created_at)}</span>
                </div>

                ${r.review_text ? `
                    <div class="admin-review-text">
                        ${escapeAdminHTML(r.review_text)}
                    </div>
                ` : ""}

                ${imagesHTML}
                ${replyHTML}

                <div class="admin-review-actions">
                    ${actionsHTML}
                </div>

            </div>
        `;
    }).join("");
}

// ✅ موافقة
async function approveReview(reviewId) {
    const confirmed = confirm("هل تريد الموافقة على هذه المراجعة ونشرها؟");
    if (!confirmed) return;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { error } = await client
            .from("product_reviews")
            .update({
                status: "approved",
                updated_at: new Date().toISOString()
            })
            .eq("id", reviewId);

        if (error) throw error;

        showToast("تمت الموافقة ✅");
        await loadAdminReviews();
    } catch (err) {
        console.error("Approve Review Error:", err);
        alert("فشل الموافقة:\n\n" + err.message);
    }
}

// ✅ رفض
async function rejectReview(reviewId) {
    const confirmed = confirm("هل تريد رفض هذه المراجعة؟");
    if (!confirmed) return;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { error } = await client
            .from("product_reviews")
            .update({
                status: "rejected",
                updated_at: new Date().toISOString()
            })
            .eq("id", reviewId);

        if (error) throw error;

        showToast("تم الرفض");
        await loadAdminReviews();
    } catch (err) {
        console.error("Reject Review Error:", err);
        alert("فشل الرفض:\n\n" + err.message);
    }
}

// ✅ حذف نهائي
async function deleteAdminReview(reviewId) {
    const confirmed = confirm(
        "⚠️ هل تريد حذف هذه المراجعة نهائيًا؟\n\nلا يمكن التراجع عن هذه العملية"
    );
    if (!confirmed) return;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { error } = await client
            .from("product_reviews")
            .delete()
            .eq("id", reviewId);

        if (error) throw error;

        showToast("تم الحذف");
        await loadAdminReviews();
    } catch (err) {
        console.error("Delete Review Error:", err);
        alert("فشل الحذف:\n\n" + err.message);
    }
}

// ✅ فتح مودال الرد
function openReviewReplyModal(reviewId, isEdit = false) {
    const review = adminReviews.find(r => Number(r.id) === Number(reviewId));
    if (!review) return;

    currentReplyReviewId = reviewId;

    // ✅ ننشئ modal ديناميكي
    let modal = document.getElementById("reviewReplyModal");

    if (!modal) {
        modal = document.createElement("div");
        modal.id = "reviewReplyModal";
        modal.className = "modal";
        modal.innerHTML = `
            <div class="modal-content reply-modal" style="max-width:520px;">
                <div class="modal-header">
                    <div class="modal-title-group">
                        <div class="modal-icon" style="background:#f3e8ff;color:#7c3aed;">
                            <i class="fa-solid fa-reply"></i>
                        </div>
                        <div>
                            <h2 id="reviewReplyTitle">إضافة رد</h2>
                            <p style="font-size:13px;color:#888;margin-top:2px;">
                                ردود الإدارة تظهر للجميع مع المراجعة
                            </p>
                        </div>
                    </div>
                    <button type="button" class="close-modal" onclick="closeReviewReplyModal()">&times;</button>
                </div>

                <div class="form-group">
                    <label for="reviewReplyText">الرد *</label>
                    <textarea id="reviewReplyText" rows="4"
                        placeholder="شكراً على مراجعتك..."
                        maxlength="500"></textarea>
                    <small style="display:block;margin-top:6px;color:#94a3b8;font-size:11px;font-weight:700;">
                        <span id="reviewReplyCount">0</span> / 500 حرف
                    </small>
                </div>

                <div class="modal-actions">
                    <button type="button" class="btn-primary-modal" onclick="saveReviewReply()">
                        <i class="fa-solid fa-check"></i>
                        حفظ الرد
                    </button>
                    <button type="button" class="btn-secondary-modal" onclick="closeReviewReplyModal()">
                        إلغاء
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(modal);

        // عداد الأحرف
        modal.querySelector("#reviewReplyText")?.addEventListener("input", (e) => {
            const counter = document.getElementById("reviewReplyCount");
            if (counter) counter.textContent = e.target.value.length;
        });

        // إغلاق عند النقر خارج
        modal.addEventListener("click", (e) => {
            if (e.target.id === "reviewReplyModal") {
                closeReviewReplyModal();
            }
        });
    }

    // ✅ نملأ البيانات
    const titleEl = document.getElementById("reviewReplyTitle");
    const textEl = document.getElementById("reviewReplyText");
    const counterEl = document.getElementById("reviewReplyCount");

    if (titleEl) titleEl.textContent = isEdit ? "تعديل الرد" : "إضافة رد";
    if (textEl) textEl.value = review.admin_reply || "";
    if (counterEl) counterEl.textContent = (review.admin_reply || "").length;

    modal.classList.add("open");
    setTimeout(() => textEl?.focus(), 100);
}

function closeReviewReplyModal() {
    document.getElementById("reviewReplyModal")?.classList.remove("open");
    currentReplyReviewId = null;
}

// ✅ حفظ الرد
async function saveReviewReply() {
    if (!currentReplyReviewId) return;

    const text = document.getElementById("reviewReplyText")?.value.trim() || "";

    if (!text || text.length < 2) {
        alert("اكتب الرد");
        return;
    }

    const client = getSupabaseClient();
    if (!client || !currentAdmin) return;

    try {
        const { error } = await client
            .from("product_reviews")
            .update({
                admin_reply: text,
                admin_reply_at: new Date().toISOString(),
                admin_reply_by: currentAdmin.id,
                admin_reply_by_username: currentAdmin.username || currentAdmin.email || "Admin",
                updated_at: new Date().toISOString()
            })
            .eq("id", currentReplyReviewId);

        if (error) throw error;

        showToast("تم حفظ الرد ✅");
        closeReviewReplyModal();
        await loadAdminReviews();
    } catch (err) {
        console.error("Save Reply Error:", err);
        alert("فشل الحفظ:\n\n" + err.message);
    }
}

// ✅ حذف الرد
async function deleteReviewReply(reviewId) {
    const confirmed = confirm("هل تريد حذف الرد؟");
    if (!confirmed) return;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const { error } = await client
            .from("product_reviews")
            .update({
                admin_reply: null,
                admin_reply_at: null,
                admin_reply_by: null,
                admin_reply_by_username: null,
                updated_at: new Date().toISOString()
            })
            .eq("id", reviewId);

        if (error) throw error;

        showToast("تم حذف الرد");
        await loadAdminReviews();
    } catch (err) {
        console.error("Delete Reply Error:", err);
        alert("فشل الحذف:\n\n" + err.message);
    }
}

// ✅ Exports
window.loadAdminReviews = loadAdminReviews;
window.filterAdminReviews = filterAdminReviews;
window.approveReview = approveReview;
window.rejectReview = rejectReview;
window.deleteAdminReview = deleteAdminReview;
window.openReviewReplyModal = openReviewReplyModal;
window.closeReviewReplyModal = closeReviewReplyModal;
window.saveReviewReply = saveReviewReply;
window.deleteReviewReply = deleteReviewReply;
// ========================================
// SIDEBAR V2 (Collapse + Search + Favorites)
// ========================================

const SIDEBAR_COLLAPSED_KEY = "sidebarCollapsed";
const SIDEBAR_FAVS_KEY = "sidebarFavorites";

// ✅ طي / فتح الـ Sidebar
function toggleSidebarCollapse() {
    const sidebar = document.getElementById("sidebar");
    if (!sidebar) return;

    sidebar.classList.toggle("collapsed");
    const isCollapsed = sidebar.classList.contains("collapsed");

    try {
        localStorage.setItem(SIDEBAR_COLLAPSED_KEY, isCollapsed ? "1" : "0");
    } catch (e) {}
}

// ✅ استرجاع الحالة المحفوظة
function restoreSidebarState() {
    if (window.innerWidth <= 1100) {
        document.getElementById("sidebar")?.classList.remove("collapsed");
        return;
    }

    try {
        if (localStorage.getItem(SIDEBAR_COLLAPSED_KEY) === "1") {
            document.getElementById("sidebar")?.classList.add("collapsed");
        }
    } catch (e) {}
}

// ✅ مراقبة حجم الشاشة
window.addEventListener("resize", () => {
    const sidebar = document.getElementById("sidebar");
    if (!sidebar) return;

    if (window.innerWidth <= 1100) {
        sidebar.classList.remove("collapsed");
    } else {
        restoreSidebarState();
    }
});

// ========================================
// SIDEBAR SEARCH
// ========================================

function setupSidebarSearch() {
    const input = document.getElementById("sidebarSearchInput");
    const clearBtn = document.getElementById("sidebarSearchClear");
    if (!input) return;

    let timer;
    input.addEventListener("input", (e) => {
        const val = e.target.value;
        if (clearBtn) clearBtn.style.display = val ? "flex" : "none";

        clearTimeout(timer);
        timer = setTimeout(() => filterSidebarNav(val), 150);
    });
}

function filterSidebarNav(query) {
    const q = String(query || "").trim().toLowerCase();
    const items = document.querySelectorAll("#mainNavMenu .nav-item");

    items.forEach(item => {
        if (!q) {
            item.style.display = "";
            return;
        }

        const searchText = String(item.dataset.search || "").toLowerCase();
        item.style.display = searchText.includes(q) ? "" : "none";
    });

    // نحدّث حالة قسم المفضلة
    renderSidebarFavorites();
}

function clearSidebarSearch() {
    const input = document.getElementById("sidebarSearchInput");
    const clearBtn = document.getElementById("sidebarSearchClear");

    if (input) input.value = "";
    if (clearBtn) clearBtn.style.display = "none";

    filterSidebarNav("");
}

// ========================================
// SIDEBAR FAVORITES
// ========================================

function getSidebarFavorites() {
    try {
        const raw = localStorage.getItem(SIDEBAR_FAVS_KEY);
        return raw ? JSON.parse(raw) : [];
    } catch (e) {
        return [];
    }
}

function saveSidebarFavorites(list) {
    try {
        localStorage.setItem(SIDEBAR_FAVS_KEY, JSON.stringify(list));
    } catch (e) {}
}

function toggleFavorite(e, key) {
    if (e) {
        e.preventDefault();
        e.stopPropagation();
    }

    if (!key) return;

    let favorites = getSidebarFavorites();

    if (favorites.includes(key)) {
        favorites = favorites.filter(k => k !== key);
        showToast("تم إزالة العنصر من المفضلة");
    } else {
        favorites.push(key);
        showToast("تم إضافة العنصر للمفضلة ⭐");
    }

    saveSidebarFavorites(favorites);

    renderSidebarFavorites();
    updateFavoriteStars();
}

function updateFavoriteStars() {
    const favorites = getSidebarFavorites();

    document.querySelectorAll("#mainNavMenu .nav-item").forEach(item => {
        const key = item.dataset.navKey;
        if (!key) return;

        const btn = item.querySelector(".nav-fav-btn");
        if (!btn) return;

        const icon = btn.querySelector("i");
        const isFav = favorites.includes(key);

        item.classList.toggle("is-favorite", isFav);

        if (icon) {
            icon.className = isFav ? "fa-solid fa-star" : "fa-regular fa-star";
        }

        btn.title = isFav ? "إزالة من المفضلة" : "إضافة للمفضلة";
    });
}

function renderSidebarFavorites() {
    const favWrapper = document.getElementById("sidebarFavorites");
    const menuEl = document.getElementById("favoritesMenu");
    if (!favWrapper || !menuEl) return;

    const favorites = getSidebarFavorites();

    // ✅ لو مفيش مفضلة، اخفي القسم
    if (!favorites.length) {
        favWrapper.style.display = "none";
        menuEl.innerHTML = "";
        return;
    }

    // ✅ لو فيه بحث، نخفي المفضلة عشان منلخبطش
    const searchInput = document.getElementById("sidebarSearchInput");
    const searchVal = searchInput?.value?.trim() || "";
    if (searchVal) {
        favWrapper.style.display = "none";
        return;
    }

    favWrapper.style.display = "";

    // ✅ نبني الـ clones
    const clones = [];

    favorites.forEach(key => {
        const original = document.querySelector(`#mainNavMenu .nav-item[data-nav-key="${key}"]`);
        if (!original) return;

        const clone = original.cloneNode(true);
        clone.removeAttribute("id");
        clone.classList.add("favorite-clone");
        clone.style.display = ""; // نضمن إنه ظاهر

        // ✅ نربط زر المفضلة في الكلون
        const btn = clone.querySelector(".nav-fav-btn");
        if (btn) {
            btn.onclick = (e) => toggleFavorite(e, key);
        }

        clones.push(clone);
    });

    menuEl.innerHTML = "";
    clones.forEach(c => menuEl.appendChild(c));
}

// ✅ نزامن الـ active state للمفضلة
function syncFavoritesActiveState() {
    const activeOriginal = document.querySelector('#mainNavMenu .nav-item.active');
    const key = activeOriginal?.dataset.navKey;

    document.querySelectorAll("#favoritesMenu .nav-item").forEach(item => {
        item.classList.toggle("active", item.dataset.navKey === key);
    });
}

// ✅ إضافة زر المفضلة لكل عنصر + ألوان
function injectSidebarFeatures() {
    const items = document.querySelectorAll("#mainNavMenu .nav-item");

    items.forEach(item => {
        const key = item.dataset.navKey;
        if (!key) return;

        // ✅ نضيف زر المفضلة لو مش موجود
        const link = item.querySelector("a");
        if (link && !link.querySelector(".nav-fav-btn")) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "nav-fav-btn";
            btn.title = "إضافة للمفضلة";
            btn.innerHTML = '<i class="fa-regular fa-star"></i>';
            btn.addEventListener("click", (e) => toggleFavorite(e, key));

            // ✅ نحطه بعد الـ nav-item-content (على الطرف التاني)
            link.appendChild(btn);
        }

        // ✅ نضيف --nav-color
        if (item.dataset.navColor) {
            item.style.setProperty("--nav-color", item.dataset.navColor);
        }
    });
}

// ✅ استدعاء كل حاجة عند تحميل الصفحة
function initSidebarFeatures() {
    // ✅ نضيف الأزرار والألوان
    injectSidebarFeatures();

    // ✅ نستعيد حالة الطي
    restoreSidebarState();

    // ✅ نفعّل البحث
    setupSidebarSearch();

    // ✅ نعرض المفضلة
    renderSidebarFavorites();
    updateFavoriteStars();

    // ✅ نزامن الحالة النشطة
    setTimeout(syncFavoritesActiveState, 100);
}

// ✅ Exports
window.toggleSidebarCollapse = toggleSidebarCollapse;
window.clearSidebarSearch = clearSidebarSearch;
window.toggleFavorite = toggleFavorite;
window.renderSidebarFavorites = renderSidebarFavorites;
window.updateFavoriteStars = updateFavoriteStars;
window.syncFavoritesActiveState = syncFavoritesActiveState;
window.initSidebarFeatures = initSidebarFeatures;
// ========================================
// BADGE MULTI-DIGIT CLASS
// ========================================

function updateBadgeSizes() {
    // ✅ كل شارات الـ Sidebar
    document.querySelectorAll(".sidebar .tab-badge").forEach(badge => {
        const text = badge.textContent.trim();
        const num = Number(text);

        if (!isNaN(num) && num >= 100) {
            badge.classList.add("multi-digit");
        } else {
            badge.classList.remove("multi-digit");
        }
    });

    // ✅ شارة الجرس
    const bellBadge = document.getElementById("notificationsBadge");
    if (bellBadge) {
        const num = Number(bellBadge.textContent.trim());
        if (!isNaN(num) && num >= 100) {
            bellBadge.classList.add("multi-digit");
        } else {
            bellBadge.classList.remove("multi-digit");
        }
    }
}

window.updateBadgeSizes = updateBadgeSizes;

// ✅ نتحقق من الأحجام عند التحميل + كل 5 ثواني
document.addEventListener("DOMContentLoaded", () => {
    setTimeout(updateBadgeSizes, 500);
    setInterval(updateBadgeSizes, 5000);
});
// ========================================
// DASHBOARD SALES CHART (14 DAYS)
// ========================================

let dashboardSalesChart = null;

function renderDashboardSalesChart() {
    const canvas = document.getElementById("dashSalesChart");
    if (!canvas) return;

    // ✅ لو Chart.js مش محمّل
    if (typeof Chart === "undefined") {
        console.warn("Chart.js not loaded");
        const w = canvas.parentElement;
        if (w && !w.querySelector(".dash-chart-msg")) {
            w.insertAdjacentHTML("beforeend", '<div class="dash-chart-msg">تعذّر تحميل الرسم البياني. تأكد من الاتصال بالإنترنت وحدّث الصفحة.</div>');
        }
        return;
    }

    // ✅ آخر 14 يوم
    const days = [];
    const now = new Date();

    for (let i = 13; i >= 0; i--) {
        const d = new Date(now);
        d.setDate(d.getDate() - i);
        d.setHours(0, 0, 0, 0);
        days.push(d);
    }

    // ✅ نجهز الطلبات المباعة
    const soldOrders = adminOrders.filter(o => SOLD_STATUSES.includes(o.status));

    // ✅ نحسب مبيعات كل يوم
    const values = days.map(day => {
        const next = new Date(day);
        next.setDate(next.getDate() + 1);

        return soldOrders
            .filter(o => {
                const d = new Date(o.created_at);
                return d >= day && d < next;
            })
            .reduce((sum, o) => sum + orderGoodsAmount(o), 0);
    });

    // ✅ إحصائيات الرسم
    const total = values.reduce((s, v) => s + v, 0);
    const avg = total / values.length;
    const max = Math.max(...values);
    const maxIdx = values.indexOf(max);
    const bestDay = max > 0 ? days[maxIdx] : null;

    // ✅ نحدّث الإحصائيات
    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    set("chartStatTotal", `${total.toLocaleString("en-US")} ج`);
    set("chartStatAvg", `${Math.round(avg).toLocaleString("en-US")} ج`);

    if (bestDay) {
        const dayName = bestDay.toLocaleDateString("ar-EG", { weekday: "long" });
        set("chartStatBest", dayName);
    } else {
        set("chartStatBest", "-");
    }

    // ✅ نجهز الـ labels
    const labels = days.map(d => {
        return d.toLocaleDateString("ar-EG-u-nu-latn", {
            day: "numeric",
            month: "short"
        });
    });

    // ✅ نطفي الرسم القديم لو موجود
    if (dashboardSalesChart) {
        dashboardSalesChart.destroy();
        dashboardSalesChart = null;
    }

    // ✅ نحضّر الـ context
    const ctx = canvas.getContext("2d");

    // ✅ Gradient للتعبئة
    const gradient = ctx.createLinearGradient(0, 0, 0, 280);
    gradient.addColorStop(0, "rgba(31, 138, 138, 0.28)");
    gradient.addColorStop(0.5, "rgba(31, 138, 138, 0.12)");
    gradient.addColorStop(1, "rgba(31, 138, 138, 0)");

    // ✅ نرسم
    dashboardSalesChart = new Chart(ctx, {
        type: "line",
        data: {
            labels: labels,
            datasets: [{
                label: "المبيعات (ج)",
                data: values,
                borderColor: "#1F8A8A",
                backgroundColor: gradient,
                borderWidth: 3,
                fill: true,
                tension: 0.4,
                pointRadius: 4,
                pointBackgroundColor: "#1F8A8A",
                pointBorderColor: "#fff",
                pointBorderWidth: 2,
                pointHoverRadius: 7,
                pointHoverBackgroundColor: "#14213D",
                pointHoverBorderColor: "#fff",
                pointHoverBorderWidth: 3
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            interaction: {
                intersect: false,
                mode: "index"
            },
            plugins: {
                legend: {
                    display: false
                },
                tooltip: {
                    backgroundColor: "#14213D",
                    titleColor: "#fff",
                    bodyColor: "#e5e7eb",
                    titleFont: {
                        family: "Tajawal",
                        size: 13,
                        weight: "800"
                    },
                    bodyFont: {
                        family: "Tajawal",
                        size: 13,
                        weight: "700"
                    },
                    padding: 12,
                    cornerRadius: 10,
                    displayColors: false,
                    callbacks: {
                        label: function (context) {
                            const val = context.parsed.y;
                            return `${val.toLocaleString("en-US")} ج`;
                        },
                        title: function (items) {
                            return items[0].label;
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        display: false,
                        drawBorder: false
                    },
                    ticks: {
                        color: "#94a3b8",
                        font: {
                            family: "Tajawal",
                            size: 11,
                            weight: "700"
                        },
                        maxRotation: 0,
                        autoSkip: true,
                        maxTicksLimit: 7
                    }
                },
                y: {
                    beginAtZero: true,
                    grid: {
                        color: "#f1f5f9",
                        drawBorder: false
                    },
                    ticks: {
                        color: "#94a3b8",
                        font: {
                            family: "Tajawal",
                            size: 11,
                            weight: "700"
                        },
                        callback: function (value) {
                            if (value >= 1000) {
                                return (value / 1000).toFixed(0) + "k";
                            }
                            return value;
                        }
                    }
                }
            }
        }
    });
}

// ✅ Exports
window.renderDashboardSalesChart = renderDashboardSalesChart;
// ========================================
// DASHBOARD WEEK COMPARISON
// ========================================

function renderWeekComparison() {
    const soldOrders = adminOrders.filter(o => SOLD_STATUSES.includes(o.status));

    // ✅ تحديد الأسبوع الحالي والماضي
    const now = new Date();

    // الأسبوع الحالي: من السبت الماضي (بداية الأسبوع) لليوم
    const currentWeekStart = new Date(now);
    currentWeekStart.setDate(now.getDate() - now.getDay() - 1); // -1 عشان الأسبوع يبدأ السبت
    currentWeekStart.setHours(0, 0, 0, 0);

    if (now.getDay() === 6) {
        // لو النهاردة سبت
        currentWeekStart.setDate(now.getDate());
    }

    // الأسبوع الماضي: 7 أيام قبل بداية الأسبوع الحالي
    const previousWeekStart = new Date(currentWeekStart);
    previousWeekStart.setDate(previousWeekStart.getDate() - 7);

    const previousWeekEnd = new Date(currentWeekStart);
    previousWeekEnd.setMilliseconds(-1);

    // ✅ نحسب إحصائيات الأسبوع الحالي
    const currentOrders = soldOrders.filter(o => {
        const d = new Date(o.created_at);
        return d >= currentWeekStart && d <= now;
    });

    const currentTotal = currentOrders.reduce(
        (sum, o) => sum + orderGoodsAmount(o),
        0
    );

    // ✅ نحسب إحصائيات الأسبوع الماضي
    const previousOrders = soldOrders.filter(o => {
        const d = new Date(o.created_at);
        return d >= previousWeekStart && d <= previousWeekEnd;
    });

    const previousTotal = previousOrders.reduce(
        (sum, o) => sum + orderGoodsAmount(o),
        0
    );

    // ✅ نحدّث القيم
    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    set("weekCurrentValue", `${currentTotal.toLocaleString("en-US")} ج`);
    set("weekCurrentOrders", `${currentOrders.length} طلب`);

    set("weekPreviousValue", `${previousTotal.toLocaleString("en-US")} ج`);
    set("weekPreviousOrders", `${previousOrders.length} طلب`);

    // ✅ نحسب النسبة
    const changeBox = document.getElementById("weekChangeBox");
    const changeIcon = document.getElementById("weekChangeIcon");
    const changeValue = document.getElementById("weekChangeValue");
    const changeText = document.getElementById("weekChangeText");

    if (!changeBox) return;

    // ✅ نشيل الكلاسات القديمة
    changeBox.classList.remove("up", "down", "same");

    if (previousTotal === 0 && currentTotal === 0) {
        // مفيش مبيعات في الاتنين
        changeBox.classList.add("same");
        if (changeIcon) changeIcon.innerHTML = '<i class="fa-solid fa-minus"></i>';
        if (changeValue) changeValue.textContent = "—";
        if (changeText) changeText.textContent = "لا توجد مبيعات في الفترة";
    } else if (previousTotal === 0) {
        // مبيعات جديدة بس
        changeBox.classList.add("up");
        if (changeIcon) changeIcon.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
        if (changeValue) changeValue.textContent = "+100%";
        if (changeText) changeText.textContent = "بداية مبيعات هذا الأسبوع 🎉";
    } else {
        const percent = ((currentTotal - previousTotal) / previousTotal) * 100;
        const absPercent = Math.abs(percent).toFixed(1);

        if (percent > 0) {
            changeBox.classList.add("up");
            if (changeIcon) changeIcon.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
            if (changeValue) changeValue.textContent = `+${absPercent}%`;
            if (changeText) changeText.textContent = "نمو في المبيعات 🚀";
        } else if (percent < 0) {
            changeBox.classList.add("down");
            if (changeIcon) changeIcon.innerHTML = '<i class="fa-solid fa-arrow-down"></i>';
            if (changeValue) changeValue.textContent = `-${absPercent}%`;
            if (changeText) changeText.textContent = "انخفاض في المبيعات";
        } else {
            changeBox.classList.add("same");
            if (changeIcon) changeIcon.innerHTML = '<i class="fa-solid fa-minus"></i>';
            if (changeValue) changeValue.textContent = "0%";
            if (changeText) changeText.textContent = "لا يوجد تغيير";
        }
    }
}

// ========================================
// DASHBOARD INSIGHTS (Best Day / Hour / Gov)
// ========================================

function renderDashboardInsights() {
    const soldOrders = adminOrders.filter(o => SOLD_STATUSES.includes(o.status));

    // ===== 1) أكثر يوم =====
    const dayMap = {};
    const dayNames = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

    soldOrders.forEach(o => {
        const d = new Date(o.created_at);
        const dayName = dayNames[d.getDay()];
        if (!dayMap[dayName]) dayMap[dayName] = { revenue: 0, count: 0 };
        dayMap[dayName].revenue += orderGoodsAmount(o);
        dayMap[dayName].count++;
    });

    const bestDayEntry = Object.entries(dayMap).sort((a, b) => b[1].revenue - a[1].revenue)[0];

    const dayEl = document.getElementById("insightBestDay");
    const dayValueEl = document.getElementById("insightBestDayValue");

    if (bestDayEntry) {
        if (dayEl) dayEl.textContent = bestDayEntry[0];
        if (dayValueEl) dayValueEl.textContent = `${Math.round(bestDayEntry[1].revenue).toLocaleString("en-US")} ج`;
    } else {
        if (dayEl) dayEl.textContent = "-";
        if (dayValueEl) dayValueEl.textContent = "لا توجد مبيعات";
    }

    // ===== 2) أكثر ساعة =====
    const hourMap = {};

    soldOrders.forEach(o => {
        const d = new Date(o.created_at);
        const hour = d.getHours();
        if (!hourMap[hour]) hourMap[hour] = 0;
        hourMap[hour]++;
    });

    const bestHourEntry = Object.entries(hourMap).sort((a, b) => b[1] - a[1])[0];

    const hourEl = document.getElementById("insightBestHour");
    const hourValueEl = document.getElementById("insightBestHourValue");

    if (bestHourEntry) {
        const hour = Number(bestHourEntry[0]);
        const nextHour = (hour + 1) % 24;

        const formatHour = h => {
            const period = h < 12 ? "ص" : "م";
            const h12 = h % 12 || 12;
            return `${h12} ${period}`;
        };

        if (hourEl) hourEl.textContent = `${formatHour(hour)} - ${formatHour(nextHour)}`;
        if (hourValueEl) hourValueEl.textContent = `${bestHourEntry[1]} طلب`;
    } else {
        if (hourEl) hourEl.textContent = "-";
        if (hourValueEl) hourValueEl.textContent = "لا توجد طلبات";
    }

    // ===== 3) أكثر محافظة =====
    const govMap = {};
    let totalRevenue = 0;

    soldOrders.forEach(o => {
        const gov = o.governorate || "غير محدد";
        if (!govMap[gov]) govMap[gov] = 0;
        govMap[gov] += orderGoodsAmount(o);
        totalRevenue += orderGoodsAmount(o);
    });

    const bestGovEntry = Object.entries(govMap).sort((a, b) => b[1] - a[1])[0];

    const govEl = document.getElementById("insightBestGov");
    const govValueEl = document.getElementById("insightBestGovValue");

    if (bestGovEntry) {
        const percent = totalRevenue > 0
            ? ((bestGovEntry[1] / totalRevenue) * 100).toFixed(1)
            : 0;

        if (govEl) govEl.textContent = bestGovEntry[0];
        if (govValueEl) govValueEl.textContent = `${percent}% من المبيعات`;
    } else {
        if (govEl) govEl.textContent = "-";
        if (govValueEl) govValueEl.textContent = "لا توجد مبيعات";
    }
}

// ✅ Exports
window.renderWeekComparison = renderWeekComparison;
window.renderDashboardInsights = renderDashboardInsights;

// ========================================
// TREASURY MANAGEMENT
// ========================================

let treasuryWallets = [];
let treasuryTransactions = [];
let treasuryFilter = "all";
let treasuryDateFilter = "month";
let treasurySearchTerm = "";

// ✅ تحميل بيانات الخزينة
async function loadTreasury() {
    const listEl = document.getElementById("treasuryList");
    if (!listEl) return;

    listEl.innerHTML = `
        <tr>
            <td colspan="9" style="text-align:center;padding:40px;color:#94a3b8;">
                <i class="fa-solid fa-spinner fa-spin" style="font-size:24px;display:block;margin-bottom:10px;"></i>
                جاري التحميل...
            </td>
        </tr>
    `;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        const [walletsRes, transactionsRes] = await Promise.all([
            client.from("wallets").select("*").eq("is_active", true).order("id"),
            client.from("transactions").select("*").order("created_at", { ascending: false })
        ]);

        if (walletsRes.error) throw walletsRes.error;

        treasuryWallets = walletsRes.data || [];
        treasuryTransactions = transactionsRes.data || [];

        // ✅ نحدّث كروت المحافظ
        const cashWallet = treasuryWallets.find(w => w.type === "cash");
        const instaWallet = treasuryWallets.find(w => w.type === "instapay");
        const total = treasuryWallets.reduce((s, w) => s + Number(w.current_balance || 0), 0);

        const set = (id, val) => {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        };

        set("walletCashBalance", `${Number(cashWallet?.current_balance || 0).toLocaleString("en-US")} ج`);
        set("walletInstaBalance", `${Number(instaWallet?.current_balance || 0).toLocaleString("en-US")} ج`);
        set("walletTotalBalance", `${Number(total).toLocaleString("en-US")} ج`);

        // ✅ نعرض الحركات
        renderTreasuryTransactions();

    } catch (err) {
        console.error("Load Treasury Error:", err);
        listEl.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">
                    حدث خطأ: ${escapeAdminHTML(err.message)}
                </td>
            </tr>
        `;
    }
}

// ✅ فلترة حسب التاريخ
function getTreasuryDateRange() {
    const now = new Date();
    const today = new Date(now);
    today.setHours(0, 0, 0, 0);

    if (treasuryDateFilter === "today") {
        const end = new Date(today);
        end.setDate(end.getDate() + 1);
        return { from: today, to: end };
    }

    if (treasuryDateFilter === "week") {
        const from = new Date(today);
        from.setDate(from.getDate() - 6);
        return { from, to: null };
    }

    if (treasuryDateFilter === "month") {
        const from = new Date(now.getFullYear(), now.getMonth(), 1);
        from.setHours(0, 0, 0, 0);
        return { from, to: null };
    }

    return { from: null, to: null };
}

// ✅ عرض الحركات
function renderTreasuryTransactions() {
    const listEl = document.getElementById("treasuryList");
    const countEl = document.getElementById("treasuryCountAll");
    if (!listEl) return;

    let list = [...treasuryTransactions];

    // ✅ فلتر التاريخ
    const range = getTreasuryDateRange();
    if (range.from) {
        list = list.filter(t => new Date(t.created_at) >= range.from);
    }
    if (range.to) {
        list = list.filter(t => new Date(t.created_at) < range.to);
    }

    // ✅ فلتر النوع
    if (treasuryFilter === "in" || treasuryFilter === "out") {
        list = list.filter(t => t.type === treasuryFilter);
    }

    // ✅ فلتر البحث
    if (treasurySearchTerm) {
        const term = treasurySearchTerm.toLowerCase();
        list = list.filter(t =>
            String(t.beneficiary_name || "").toLowerCase().includes(term) ||
            String(t.notes || "").toLowerCase().includes(term)
        );
    }

    // ✅ الإحصائيات
    const totalIn = list.filter(t => t.type === "in").reduce((s, t) => s + Number(t.amount || 0), 0);
    const totalOut = list.filter(t => t.type === "out").reduce((s, t) => s + Number(t.amount || 0), 0);
    const net = totalIn - totalOut;

    const set = (id, val) => {
        const el = document.getElementById(id);
        if (el) el.textContent = val;
    };

    set("treasuryStatIn", `${totalIn.toLocaleString("en-US")} ج`);
    set("treasuryStatOut", `${totalOut.toLocaleString("en-US")} ج`);
    set("treasuryStatNet", `${net.toLocaleString("en-US")} ج`);
    set("treasuryStatCount", list.length);

    // ✅ عدّادات الفلاتر
    const allInRange = treasuryTransactions.filter(t => {
        if (range.from && new Date(t.created_at) < range.from) return false;
        if (range.to && new Date(t.created_at) >= range.to) return false;
        return true;
    });

    set("treasuryCountAll", allInRange.length);
    set("treasuryCountIn", allInRange.filter(t => t.type === "in").length);
    set("treasuryCountOut", allInRange.filter(t => t.type === "out").length);

    if (countEl) countEl.textContent = allInRange.length;

    // ✅ عرض الجدول
    if (!list.length) {
        listEl.innerHTML = `
            <tr>
                <td colspan="9" style="text-align:center;padding:40px;color:#94a3b8;">
                    <i class="fa-solid fa-receipt" style="font-size:32px;display:block;margin-bottom:10px;opacity:0.5;"></i>
                    لا توجد حركات في الفترة المحددة
                </td>
            </tr>
        `;
        return;
    }

    const beneficiaryLabels = {
        customer: "عميل",
        supplier: "مورد",
        entity: "جهة",
        employee: "موظف",
        partner: "شريك",
        other: "أخرى"
    };

    listEl.innerHTML = list.map((t, i) => {
        const wallet = treasuryWallets.find(w => Number(w.id) === Number(t.wallet_id));
        const walletType = wallet?.type || "cash";

        const typeClass = t.type === "in" ? "in" : "out";
        const sign = t.type === "in" ? "+" : "-";

        const dateStr = formatDate(t.created_at);

        const beneficiaryTypeLabel = beneficiaryLabels[t.beneficiary_type] || "";

        return `
            <tr>
                <td style="color:#94a3b8;font-weight:800;">${i + 1}</td>
                <td class="date-cell" style="font-size:12px;">${dateStr}</td>
                <td>
                    <span class="treasury-type-badge ${typeClass}">
                        <i class="fa-solid fa-arrow-${t.type === "in" ? "down" : "up"}"></i>
                        ${t.type === "in" ? "قبض" : "صرف"}
                    </span>
                </td>
                <td>
                    <span class="treasury-wallet-badge ${walletType}">
                        <i class="fa-solid ${walletType === "cash" ? "fa-money-bill-wave" : "fa-mobile-screen"}"></i>
                        ${walletType === "cash" ? "نقدي" : "إنستاباي"}
                    </span>
                </td>
                <td>
                    <div class="treasury-beneficiary">
                        <strong>${escapeAdminHTML(t.beneficiary_name || "—")}</strong>
                        ${beneficiaryTypeLabel ? `<small>${beneficiaryTypeLabel}</small>` : ""}
                    </div>
                </td>
                <td style="font-size:12px;color:#475569;font-weight:600;">
                    ${escapeAdminHTML(t.notes || "—")}
                </td>
                <td>
                    <div class="treasury-amount ${typeClass}" style="direction:ltr;text-align:right;">
                        ${sign}${Number(t.amount || 0).toLocaleString("en-US")} ج
                    </div>
                </td>
                <td style="font-size:11.5px;color:#94a3b8;font-weight:700;">
                    ${escapeAdminHTML(t.performed_by_username || "—")}
                </td>
                <td>
                    <button type="button" class="action-icon-btn preview"
                        onclick="showTransactionDetails(${Number(t.id)})"
                        title="تفاصيل">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                </td>
            </tr>
        `;
    }).join("");
}

// ✅ فلتر النوع
function filterTreasury(type, btnEl) {
    treasuryFilter = type;

    document.querySelectorAll(".treasury-chip").forEach(b => b.classList.remove("active"));
    btnEl?.classList.add("active");

    renderTreasuryTransactions();
}

// ✅ فلتر التاريخ
function filterTreasuryByDate(value) {
    treasuryDateFilter = value || "month";
    renderTreasuryTransactions();
}

// ✅ البحث
function setupTreasurySearch() {
    const input = document.getElementById("treasurySearchInput");
    const clearBtn = document.getElementById("treasurySearchClear");
    if (!input) return;

    let timer;
    input.addEventListener("input", (e) => {
        const val = e.target.value;
        if (clearBtn) clearBtn.style.display = val ? "flex" : "none";

        clearTimeout(timer);
        timer = setTimeout(() => {
            treasurySearchTerm = val;
            renderTreasuryTransactions();
        }, 250);
    });
}

function clearTreasurySearch() {
    const input = document.getElementById("treasurySearchInput");
    const clearBtn = document.getElementById("treasurySearchClear");

    if (input) input.value = "";
    if (clearBtn) clearBtn.style.display = "none";

    treasurySearchTerm = "";
    renderTreasuryTransactions();
}

// ✅ Modal إضافة حركة
function openAddTransactionModal() {
    const modal = document.getElementById("addTransactionModal");
    if (!modal) return;

    const form = document.getElementById("addTransactionForm");
    if (form) form.reset();

    // ✅ نرجّع النوع "قبض" افتراضي
    selectTransactionType("in", document.querySelector('.transaction-type-btn[data-type="in"]'));

    modal.classList.add("open");
}

function closeAddTransactionModal() {
    document.getElementById("addTransactionModal")?.classList.remove("open");
}

// ✅ اختيار نوع الحركة
function selectTransactionType(type, btnEl) {
    const hidden = document.getElementById("transactionType");
    if (hidden) hidden.value = type;

    document.querySelectorAll(".transaction-type-btn").forEach(b => b.classList.remove("active"));
    btnEl?.classList.add("active");

    // ✅ نحدّث أيقونة ولون المودال
    const iconEl = document.getElementById("transactionModalIcon");
    const titleEl = document.getElementById("transactionModalTitle");

    if (iconEl) {
        if (type === "in") {
            iconEl.style.background = "#dcfce7";
            iconEl.style.color = "#16a34a";
            iconEl.innerHTML = '<i class="fa-solid fa-arrow-down"></i>';
        } else {
            iconEl.style.background = "#fee2e2";
            iconEl.style.color = "#dc2626";
            iconEl.innerHTML = '<i class="fa-solid fa-arrow-up"></i>';
        }
    }

    if (titleEl) {
        titleEl.textContent = type === "in" ? "تسجيل قبض" : "تسجيل صرف";
    }
}

// ✅ حفظ الحركة
async function saveTransaction(e) {
    e.preventDefault();

    const client = getSupabaseClient();
    if (!client || !currentAdmin) return;

    const walletId = Number(document.getElementById("transactionWallet")?.value);
    const type = document.getElementById("transactionType")?.value;
    const amount = Number(document.getElementById("transactionAmount")?.value || 0);
    const beneficiaryType = document.getElementById("transactionBeneficiaryType")?.value || null;
    const beneficiaryName = document.getElementById("transactionBeneficiaryName")?.value.trim() || null;
    const notes = document.getElementById("transactionNotes")?.value.trim() || null;

    if (!walletId || walletId <= 0) {
        alert("اختر المحفظة");
        return;
    }

    if (!amount || amount <= 0) {
        alert("اكتب مبلغ صحيح");
        return;
    }

    const btn = document.getElementById("saveTransactionBtn");
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري الحفظ...';

    try {
        const { data, error } = await client.rpc("add_transaction", {
            p_wallet_id: walletId,
            p_type: type,
            p_amount: amount,
            p_beneficiary_type: beneficiaryType,
            p_beneficiary_name: beneficiaryName,
            p_reference_type: "manual",
            p_reference_id: null,
            p_notes: notes
        });

        if (error) throw error;
        if (!data?.success) throw new Error("فشل الحفظ");

        showToast(`تم تسجيل الحركة ✅ — الرصيد الجديد: ${Number(data.new_balance).toLocaleString("en-US")} ج`);

        closeAddTransactionModal();
        await loadTreasury();

    } catch (err) {
        console.error("Save Transaction Error:", err);
        alert("فشل الحفظ:\n\n" + err.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> حفظ الحركة';
    }
}

// ✅ تعديل رصيد المحفظة
function openAdjustWalletModal(walletId, type) {
    const wallet = treasuryWallets.find(w => Number(w.id) === Number(walletId));
    if (!wallet) return;

    const modal = document.getElementById("adjustWalletModal");
    if (!modal) return;

    document.getElementById("adjustWalletId").value = walletId;
    document.getElementById("adjustWalletType").value = type;

    document.getElementById("adjustWalletName").textContent = wallet.name;
    document.getElementById("adjustWalletCurrent").textContent =
        `${Number(wallet.current_balance || 0).toLocaleString("en-US")} ج`;

    document.getElementById("adjustWalletNewBalance").value = wallet.current_balance || 0;
    document.getElementById("adjustWalletReason").value = "";

    modal.classList.add("open");
}

function closeAdjustWalletModal() {
    document.getElementById("adjustWalletModal")?.classList.remove("open");
}

async function saveWalletAdjust(e) {
    e.preventDefault();

    const client = getSupabaseClient();
    if (!client || !currentAdmin) return;

    const walletId = Number(document.getElementById("adjustWalletId")?.value);
    const newBalance = Number(document.getElementById("adjustWalletNewBalance")?.value || 0);
    const reason = document.getElementById("adjustWalletReason")?.value.trim() || "";

    if (!walletId) return;

    if (!reason) {
        alert("اكتب سبب التعديل");
        return;
    }

    if (newBalance < 0) {
        alert("الرصيد لا يمكن يكون سالب");
        return;
    }

    const btn = document.getElementById("saveWalletAdjustBtn");
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> جاري الحفظ...';

    try {
        const { data, error } = await client.rpc("set_wallet_balance", {
            p_wallet_id: walletId,
            p_new_balance: newBalance,
            p_reason: reason
        });

        if (error) throw error;
        if (!data?.success) throw new Error("فشل التعديل");

        showToast("تم تعديل الرصيد ✅");
        closeAdjustWalletModal();
        await loadTreasury();

    } catch (err) {
        console.error("Save Wallet Adjust Error:", err);
        alert("فشل التعديل:\n\n" + err.message);
    } finally {
        btn.disabled = false;
        btn.innerHTML = '<i class="fa-solid fa-check"></i> تأكيد التعديل';
    }
}

// ✅ تفاصيل الحركة
function showTransactionDetails(transactionId) {
    const t = treasuryTransactions.find(x => Number(x.id) === Number(transactionId));
    if (!t || !orderModal || !orderModalDetails) return;

    const wallet = treasuryWallets.find(w => Number(w.id) === Number(t.wallet_id));
    const walletType = wallet?.type || "cash";

    const beneficiaryLabels = {
        customer: "عميل",
        supplier: "مورد",
        entity: "جهة (إيجار، خدمات)",
        employee: "موظف",
        partner: "شريك",
        other: "أخرى"
    };

    const beneficiaryTypeLabel = beneficiaryLabels[t.beneficiary_type] || "غير محدد";
    const typeClass = t.type === "in" ? "in" : "out";

    orderModalDetails.innerHTML = `
        <div style="text-align:center;padding:20px 0;">
            <div style="width:80px;height:80px;margin:0 auto 16px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:32px;
                background:${t.type === "in" ? "linear-gradient(135deg,#dcfce7,#86efac)" : "linear-gradient(135deg,#fee2e2,#fca5a5)"};
                color:${t.type === "in" ? "#16a34a" : "#dc2626"};">
                <i class="fa-solid fa-arrow-${t.type === "in" ? "down" : "up"}"></i>
            </div>
            <div style="font-size:14px;color:#64748b;font-weight:700;margin-bottom:6px;">
                ${t.type === "in" ? "قبض" : "صرف"}
            </div>
            <div style="font-size:32px;font-weight:800;color:${t.type === "in" ? "#16a34a" : "#dc2626"};direction:ltr;">
                ${t.type === "in" ? "+" : "-"}${Number(t.amount).toLocaleString("en-US")} ج
            </div>
        </div>

        <div style="background:#f8fafc;padding:16px;border-radius:12px;margin-bottom:18px;">
            <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0f0f0;">
                <span style="font-size:13px;color:#64748b;">المحفظة</span>
                <strong style="font-size:13px;color:#111;">${escapeAdminHTML(wallet?.name || "—")}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0f0f0;">
                <span style="font-size:13px;color:#64748b;">نوع المستفيد</span>
                <strong style="font-size:13px;color:#111;">${escapeAdminHTML(beneficiaryTypeLabel)}</strong>
            </div>
            ${t.beneficiary_name ? `
                <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0f0f0;">
                    <span style="font-size:13px;color:#64748b;">اسم المستفيد</span>
                    <strong style="font-size:13px;color:#111;">${escapeAdminHTML(t.beneficiary_name)}</strong>
                </div>
            ` : ""}
            <div style="display:flex;justify-content:space-between;padding:10px 0;border-bottom:1px solid #f0f0f0;">
                <span style="font-size:13px;color:#64748b;">التاريخ</span>
                <strong style="font-size:13px;color:#111;">${formatDate(t.created_at)}</strong>
            </div>
            <div style="display:flex;justify-content:space-between;padding:10px 0;">
                <span style="font-size:13px;color:#64748b;">بواسطة</span>
                <strong style="font-size:13px;color:#111;">${escapeAdminHTML(t.performed_by_username || "—")}</strong>
            </div>
        </div>

        ${t.notes ? `
            <div style="background:#fffbeb;border:1px solid #fcd34d;border-radius:10px;padding:12px 14px;">
                <div style="font-size:11px;font-weight:800;color:#92400e;margin-bottom:6px;">
                    <i class="fa-solid fa-note-sticky"></i>
                    الوصف
                </div>
                <div style="font-size:13px;color:#78350f;line-height:1.7;">${escapeAdminHTML(t.notes)}</div>
            </div>
        ` : ""}
    `;

    orderModal.classList.add("open");

    // ✅ نخفي زر طباعة الفاتورة (ده مش طلب)
    currentInvoiceOrder = null;
    const printBtn = document.getElementById("printOrderInvoiceBtn");
    if (printBtn) printBtn.style.display = "none";
}

// ✅ تصدير CSV
function exportTreasuryCSV() {
    if (!treasuryTransactions.length) {
        alert("لا توجد بيانات");
        return;
    }

    const headers = [
        "#",
        "Date",
        "Type",
        "Wallet",
        "Beneficiary Type",
        "Beneficiary",
        "Notes",
        "Amount",
        "By"
    ];

    const typeLabels = {
        customer: "Customer",
        supplier: "Supplier",
        entity: "Entity",
        employee: "Employee",
        partner: "Partner",
        other: "Other"
    };

    const rows = treasuryTransactions.map((t, i) => {
        const wallet = treasuryWallets.find(w => Number(w.id) === Number(t.wallet_id));

        return [
            i + 1,
            formatDateForCSV(t.created_at),
            t.type === "in" ? "قبض" : "صرف",
            wallet?.type === "instapay" ? "InstaPay" : "Cash",
            typeLabels[t.beneficiary_type] || "",
            t.beneficiary_name || "",
            t.notes || "",
            Number(t.amount || 0),
            t.performed_by_username || ""
        ];
    });

    downloadCSV([headers, ...rows], `treasury-${Date.now()}.csv`);
}

// ✅ ربط الأحداث
document.addEventListener("DOMContentLoaded", () => {
    setupTreasurySearch();

    document.getElementById("addTransactionForm")
        ?.addEventListener("submit", saveTransaction);

    document.getElementById("adjustWalletForm")
        ?.addEventListener("submit", saveWalletAdjust);

    // ✅ إغلاق المودالات
    document.getElementById("addTransactionModal")
        ?.addEventListener("click", (e) => {
            if (e.target.id === "addTransactionModal") closeAddTransactionModal();
        });

    document.getElementById("adjustWalletModal")
        ?.addEventListener("click", (e) => {
            if (e.target.id === "adjustWalletModal") closeAdjustWalletModal();
        });
});

// ✅ Exports
window.loadTreasury = loadTreasury;
window.filterTreasury = filterTreasury;
window.filterTreasuryByDate = filterTreasuryByDate;
window.clearTreasurySearch = clearTreasurySearch;
window.openAddTransactionModal = openAddTransactionModal;
window.closeAddTransactionModal = closeAddTransactionModal;
window.selectTransactionType = selectTransactionType;
window.openAdjustWalletModal = openAdjustWalletModal;
window.closeAdjustWalletModal = closeAdjustWalletModal;
window.showTransactionDetails = showTransactionDetails;
window.exportTreasuryCSV = exportTreasuryCSV;
// ========================================
// TREASURY PERMISSIONS
// ========================================

function applyTreasuryPermissions() {
    if (!currentAdmin) return;

    const isManagerUser = (
        currentAdmin.role === "super_admin" ||
        currentAdmin.role === "manager"
    );

    // ✅ لو مش مدير → نخفي رابط الخزينة
    const treasuryNav = document.getElementById("tabNavTreasury");
    if (treasuryNav) {
        treasuryNav.style.display = isManagerUser ? "" : "none";
    }

    // ✅ نخفي من قائمة المفضلة (لو العميل ضافها في localStorage)
    if (!isManagerUser) {
        try {
            const favs = JSON.parse(localStorage.getItem("sidebarFavorites") || "[]");
            const filtered = favs.filter(k => k !== "treasury");
            if (filtered.length !== favs.length) {
                localStorage.setItem("sidebarFavorites", JSON.stringify(filtered));
            }
        } catch (e) {}
    }

    // ✅ نحدّث قائمة المفضلة عشان تختفي
    if (typeof renderSidebarFavorites === "function") {
        renderSidebarFavorites();
    }
}

window.applyTreasuryPermissions = applyTreasuryPermissions;
// ========================================
// TREASURY LEDGER (كشف الحساب)
// ========================================

let treasuryLedgerData = {
    walletId: "all",
    from: null,
    to: null,
    openingBalance: 0,
    rows: [],
    totalIn: 0,
    totalOut: 0,
    closingBalance: 0
};

let treasuryLedgerPreset = "month";

// ✅ تبديل بين Sub-tabs
function switchTreasurySubTab(subtab, btnEl) {
    // ✅ تحديث الأزرار
    document.querySelectorAll(".treasury-sub-tab").forEach(b => b.classList.remove("active"));
    btnEl?.classList.add("active");

    // ✅ تحديث الـ panels
    document.querySelectorAll(".treasury-sub-panel").forEach(p => p.classList.remove("active"));

    if (subtab === "transactions") {
        document.getElementById("treasuryPanelTransactions")?.classList.add("active");
    } else if (subtab === "ledger") {
        document.getElementById("treasuryPanelLedger")?.classList.add("active");

        // ✅ أول مرة يفتح، نحمّل الكشف
        if (!treasuryLedgerData.rows.length) {
            initTreasuryLedgerDefaults();
            loadTreasuryLedger();
        }
    }
}

// ✅ تعيين القيم الافتراضية (هذا الشهر)
function initTreasuryLedgerDefaults() {
    const now = new Date();

    // ✅ من بداية الشهر
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    monthStart.setHours(0, 0, 0, 0);

    // ✅ لحد اليوم
    const today = new Date();
    today.setHours(23, 59, 59, 999);

    setLedgerDates(monthStart, today);

    // ✅ فعّل preset "month"
    document.querySelectorAll(".ledger-preset").forEach(b => {
        b.classList.toggle("active", b.dataset.preset === "month");
    });

    treasuryLedgerPreset = "month";
}

// ✅ ضبط التواريخ + تحديث الحقول
function setLedgerDates(from, to) {
    const fromEl = document.getElementById("ledgerDateFrom");
    const toEl = document.getElementById("ledgerDateTo");

    if (fromEl) {
        fromEl.value = from ? formatYMDForInput(from) : "";
    }
    if (toEl) {
        toEl.value = to ? formatYMDForInput(to) : "";
    }

    treasuryLedgerData.from = from;
    treasuryLedgerData.to = to;
}

// ✅ تنسيق التاريخ للـ input (YYYY-MM-DD)
function formatYMDForInput(d) {
    if (!d) return "";
    const date = new Date(d);
    if (isNaN(date.getTime())) return "";

    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${day}`;
}

// ✅ Presets (هذا الشهر / آخر 7 أيام / هذه السنة / الكل)
function setLedgerPreset(preset, btnEl) {
    // ✅ تحديث الأزرار
    document.querySelectorAll(".ledger-preset").forEach(b => b.classList.remove("active"));
    btnEl?.classList.add("active");

    treasuryLedgerPreset = preset;

    const now = new Date();
    let from = null;
    let to = null;

    if (preset === "week") {
        from = new Date(now);
        from.setDate(from.getDate() - 6);
        from.setHours(0, 0, 0, 0);

        to = new Date(now);
        to.setHours(23, 59, 59, 999);
    } else if (preset === "month") {
        from = new Date(now.getFullYear(), now.getMonth(), 1);
        from.setHours(0, 0, 0, 0);

        to = new Date(now);
        to.setHours(23, 59, 59, 999);
    } else if (preset === "year") {
        from = new Date(now.getFullYear(), 0, 1);
        from.setHours(0, 0, 0, 0);

        to = new Date(now);
        to.setHours(23, 59, 59, 999);
    } else if (preset === "all") {
        from = null;
        to = null;
    }

    setLedgerDates(from, to);

    // ✅ نحمّل البيانات
    loadTreasuryLedger();
}

// ✅ لما يتغير فلتر (خزينة أو تاريخ)
function onLedgerFilterChange() {
    // ✅ نحدّث الـ preset لـ "custom"
    document.querySelectorAll(".ledger-preset").forEach(b => b.classList.remove("active"));

    const fromEl = document.getElementById("ledgerDateFrom");
    const toEl = document.getElementById("ledgerDateTo");

    treasuryLedgerData.from = fromEl?.value ? new Date(fromEl.value + "T00:00:00") : null;
    treasuryLedgerData.to = toEl?.value ? new Date(toEl.value + "T23:59:59") : null;
}

// ✅ تحميل كشف الحساب
async function loadTreasuryLedger() {
    const listEl = document.getElementById("ledgerListBody");
    if (!listEl) return;

    listEl.innerHTML = `
        <tr>
            <td colspan="8" style="text-align:center;padding:40px;color:#94a3b8;">
                <i class="fa-solid fa-spinner fa-spin" style="font-size:24px;display:block;margin-bottom:10px;"></i>
                جاري التحميل...
            </td>
        </tr>
    `;

    const client = getSupabaseClient();
    if (!client) return;

    try {
        // ✅ نحدّد الفلاتر
        const walletSelect = document.getElementById("ledgerWalletSelect");
        const walletFilter = walletSelect?.value || "all";

        const fromEl = document.getElementById("ledgerDateFrom");
        const toEl = document.getElementById("ledgerDateTo");

        const from = fromEl?.value ? new Date(fromEl.value + "T00:00:00") : null;
        const to = toEl?.value ? new Date(toEl.value + "T23:59:59") : null;

        // ✅ نجيب كل الحركات
        let query = client
            .from("transactions")
            .select("*")
            .order("created_at", { ascending: true });

        if (walletFilter !== "all") {
            query = query.eq("wallet_id", Number(walletFilter));
        }

        const { data: allMovements, error } = await query;

        if (error) throw error;

        // ✅ نحسب الرصيد الافتتاحي (قبل الفترة)
        let openingBalance = 0;
        const inRange = [];

        (allMovements || []).forEach(t => {
            const tDate = new Date(t.created_at);

            if (from && tDate < from) {
                // ✅ قبل الفترة → في الرصيد الافتتاحي
                const amount = Number(t.amount || 0);
                if (t.type === "in") openingBalance += amount;
                else openingBalance -= amount;
            } else if (to && tDate > to) {
                // ✅ بعد الفترة → نتجاهلها
                return;
            } else {
                // ✅ داخل الفترة
                inRange.push(t);
            }
        });

        // ✅ نحسب الرصيد بعد كل حركة
        let runningBalance = openingBalance;
        let totalIn = 0;
        let totalOut = 0;

        const rows = inRange.map((t, i) => {
            const amount = Number(t.amount || 0);
            const change = t.type === "in" ? amount : -amount;
            runningBalance += change;

            if (t.type === "in") totalIn += amount;
            else totalOut += amount;

            return {
                ...t,
                index: i + 1,
                runningBalance,
                qtyIn: t.type === "in" ? amount : 0,
                qtyOut: t.type === "out" ? amount : 0
            };
        });

        // ✅ نحفظ في الـ state
        treasuryLedgerData = {
            walletId: walletFilter,
            from,
            to,
            openingBalance,
            rows,
            totalIn,
            totalOut,
            closingBalance: runningBalance
        };

        // ✅ نعرض
        renderTreasuryLedger();

    } catch (err) {
        console.error("Load Treasury Ledger Error:", err);
        listEl.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;padding:30px;color:#dc2626;font-weight:700;">
                    حدث خطأ: ${escapeAdminHTML(err.message)}
                </td>
            </tr>
        `;
    }
}

// ✅ عرض كشف الحساب
function renderTreasuryLedger() {
    const listEl = document.getElementById("ledgerListBody");
    const totalsEl = document.getElementById("ledgerTotals");
    if (!listEl) return;

    const d = treasuryLedgerData;

    // ✅ الرصيد الافتتاحي
    const openingEl = document.getElementById("ledgerOpeningBalance");
    if (openingEl) {
        openingEl.textContent = `${d.openingBalance.toLocaleString("en-US")} ج`;
    }

    // ✅ الفترة
    const periodEl = document.getElementById("ledgerPeriodText");
    if (periodEl) {
        if (d.from && d.to) {
            const f = d.from.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" });
            const t = d.to.toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short" });
            periodEl.textContent = `${f} → ${t}`;
        } else {
            periodEl.textContent = "كل الفترات";
        }
    }

    // ✅ عدد الحركات
    const countTopEl = document.getElementById("ledgerCountTop");
    if (countTopEl) countTopEl.textContent = d.rows.length;

    const countLabelEl = document.getElementById("ledgerCountLabel");
    if (countLabelEl) countLabelEl.textContent = `${d.rows.length} حركة`;

    // ✅ note الرصيد الافتتاحي
    const noteEl = document.getElementById("ledgerOpeningNote");
    if (noteEl) {
        if (d.from) {
            const dt = d.from.toLocaleDateString("ar-EG-u-nu-latn", {
                day: "numeric", month: "short", year: "numeric"
            });
            noteEl.textContent = `قبل ${dt}`;
        } else {
            noteEl.textContent = "قبل بداية الفترة";
        }
    }

    // ✅ لو مفيش حركات
    if (!d.rows.length) {
        listEl.innerHTML = `
            <tr>
                <td colspan="8" style="text-align:center;padding:40px;color:#94a3b8;">
                    <i class="fa-solid fa-book" style="font-size:32px;display:block;margin-bottom:10px;opacity:0.5;"></i>
                    لا توجد حركات في الفترة المحددة
                </td>
            </tr>
        `;
        if (totalsEl) totalsEl.innerHTML = "";
        return;
    }

    // ✅ خريطة أنواع المستندات
    const typeLabels = {
        order: "قبض عميل",
        purchase: "شراء من مورد",
        manual: "حركة يدوية",
        refund: "استرجاع",
        adjustment: "تسوية"
    };

    // ✅ الأيقونات
    const typeIcons = {
        order: "fa-shopping-cart",
        purchase: "fa-truck-ramp-box",
        manual: "fa-hand-holding-dollar",
        refund: "fa-rotate-left",
        adjustment: "fa-sliders"
    };

    // ✅ عرض الصفوف
    listEl.innerHTML = d.rows.map(r => {
        const wallet = treasuryWallets.find(w => Number(w.id) === Number(r.wallet_id));
        const walletType = wallet?.type || "cash";

        const typeClass = r.type === "in" ? "in" : "out";
        const typeIcon = typeIcons[r.reference_type] || "fa-circle-info";
        const typeLabel = typeLabels[r.reference_type] || "حركة";

        const dateStr = new Date(r.created_at).toLocaleDateString("ar-EG-u-nu-latn", {
            day: "numeric", month: "short", year: "numeric"
        });

        // ✅ البيان
        let statement = r.notes || "—";
        if (r.beneficiary_name) {
            statement = `${r.beneficiary_name} — ${statement}`;
        }

        // ✅ رقم المستند
        let docNumber = "—";
        if (r.reference_type === "order" && r.reference_id) {
            docNumber = `#${r.reference_id}`;
        } else if (r.id) {
            docNumber = `TR-${String(r.id).padStart(5, "0")}`;
        }

        return `
            <tr>
                <td style="color:#94a3b8;font-weight:800;text-align:center;">${r.index}</td>
                <td>
                    <span class="ledger-doc-number">${escapeAdminHTML(docNumber)}</span>
                </td>
                <td style="font-size:12px;font-weight:700;color:#334155;">${dateStr}</td>
                <td>
                    <span class="ledger-type-badge ${typeClass}">
                        <i class="fa-solid ${typeIcon}"></i>
                        ${escapeAdminHTML(typeLabel)}
                    </span>
                </td>
                <td style="font-size:12.5px;color:#475569;font-weight:600;max-width:280px;">
                    ${escapeAdminHTML(statement)}
                </td>
                <td>
                    ${r.qtyIn > 0
                        ? `<div class="ledger-amount-in">+${r.qtyIn.toLocaleString("en-US")} ج</div>`
                        : `<span style="color:#cbd5e1;">—</span>`
                    }
                </td>
                <td>
                    ${r.qtyOut > 0
                        ? `<div class="ledger-amount-out">-${r.qtyOut.toLocaleString("en-US")} ج</div>`
                        : `<span style="color:#cbd5e1;">—</span>`
                    }
                </td>
                <td>
                    <div class="ledger-balance ${r.runningBalance >= 0 ? 'positive' : 'negative'}">
                        ${r.runningBalance.toLocaleString("en-US")} ج
                    </div>
                </td>
            </tr>
        `;
    }).join("");

    // ✅ صف الإجمالي
    if (totalsEl) {
        totalsEl.innerHTML = `
            <tr>
                <td colspan="5" class="totals-label" style="text-align:right;">
                    الإجمالي: ${d.rows.length} حركة
                </td>
                <td class="totals-value in" style="text-align:right;">
                    +${d.totalIn.toLocaleString("en-US")} ج
                </td>
                <td class="totals-value out" style="text-align:right;">
                    -${d.totalOut.toLocaleString("en-US")} ج
                </td>
                <td class="totals-value" style="text-align:right;color:#0f172a !important;">
                    ${d.closingBalance.toLocaleString("en-US")} ج
                </td>
            </tr>
        `;
    }
}

// ✅ تصدير CSV
function exportTreasuryLedgerCSV() {
    if (!treasuryLedgerData.rows.length) {
        alert("لا توجد بيانات للتصدير");
        return;
    }

    const headers = [
        "#",
        "Document",
        "Date",
        "Type",
        "Statement",
        "In (Cash)",
        "Out (Cash)",
        "Balance"
    ];

    const rows = treasuryLedgerData.rows.map(r => {
        const typeLabels = {
            order: "Customer Payment",
            purchase: "Purchase",
            manual: "Manual",
            refund: "Refund",
            adjustment: "Adjustment"
        };

        let statement = r.notes || "";
        if (r.beneficiary_name) {
            statement = `${r.beneficiary_name} - ${statement}`;
        }

        return [
            r.index,
            r.reference_type === "order" && r.reference_id
                ? `#${r.reference_id}`
                : `TR-${String(r.id).padStart(5, "0")}`,
            formatDateForCSV(r.created_at),
            typeLabels[r.reference_type] || "Movement",
            statement,
            r.qtyIn > 0 ? r.qtyIn : 0,
            r.qtyOut > 0 ? r.qtyOut : 0,
            r.runningBalance
        ];
    });

    const openingRow = [
        0,
        "—",
        "—",
        "Opening Balance",
        "قبل بداية الفترة",
        0,
        0,
        treasuryLedgerData.openingBalance
    ];

    const totalsRow = [
        "الإجمالي",
        "",
        "",
        "",
        "",
        treasuryLedgerData.totalIn,
        treasuryLedgerData.totalOut,
        treasuryLedgerData.closingBalance
    ];

    downloadCSV(
        [headers, openingRow, ...rows, totalsRow],
        `treasury-ledger-${Date.now()}.csv`
    );
}

// ✅ Exports
window.switchTreasurySubTab = switchTreasurySubTab;
window.setLedgerPreset = setLedgerPreset;
window.onLedgerFilterChange = onLedgerFilterChange;
window.loadTreasuryLedger = loadTreasuryLedger;
window.exportTreasuryLedgerCSV = exportTreasuryLedgerCSV;
window.initTreasuryLedgerDefaults = initTreasuryLedgerDefaults;


// ========================================
// DASHBOARD ATTENTION PANEL (read-only, from loaded data)
// ========================================
function renderDashboardAttention() {
    const box = document.getElementById("dashAttention");
    if (!box) return;
    const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const num = (n) => Number(n || 0).toLocaleString("en-US");

    // 1) بانتظار الدفع (انستاباي)
    const waiting = adminOrders.filter(o => o.status === "payment_pending");
    let oldestH = null;
    waiting.forEach(o => {
        const h = (Date.now() - new Date(o.created_at).getTime()) / 36e5;
        if (oldestH === null || h > oldestH) oldestH = h;
    });
    const waitSum = waiting.reduce((s, o) => s + Number(o.total_amount || 0), 0);

    // 2) مقاسات قاربت على النفاد
    const low = [];
    (adminProducts || []).forEach(p => {
        getProductSizes(p.id).forEach(s => {
            const a = Math.max(0, Number(s.stock || 0) - Number(s.reserved || 0));
            if (a <= 5) low.push({ name: p.name, size: s.size, a });
        });
    });
    low.sort((x, y) => ((x.a === 0) - (y.a === 0)) || (x.a - y.a));

    // 3) طلبات جديدة محتاجة متابعة
    const fresh = adminOrders.filter(o => o.status === "pending");

    const card = (cls, icon, title, big, sub, extra, onclick) => `
        <div class="dash-attn-card ${cls}" ${onclick ? `onclick="${onclick}" style="cursor:pointer"` : ""}>
            <div class="dash-attn-head"><i class="fa-solid ${icon}"></i><span>${title}</span></div>
            <div class="dash-attn-big"><bdi>${big}</bdi></div>
            <div class="dash-attn-sub">${sub}</div>
            ${extra || ""}
        </div>`;

    const waitSub = waiting.length
        ? `<bdi>${num(waitSum)}</bdi> ج.م · أقدم طلب بقاله <bdi>${Math.floor(oldestH)}</bdi> ساعة`
        : "مفيش طلبات بانتظار الدفع";
    const lowNear = low.filter(x => x.a > 0).length;
    const lowOut = low.length - lowNear;
    const lowList = low.length
        ? `<ul class="dash-attn-list">${low.slice(0, 4).map(x => `<li><span>${esc(x.name)} · مقاس <bdi>${esc(x.size)}</bdi></span><b class="${x.a === 0 ? "z" : ""}">${x.a === 0 ? "نفد" : "باقي <bdi>" + x.a + "</bdi>"}</b></li>`).join("")}</ul>`
        : "";

    box.innerHTML =
        card("attn-blue", "fa-hourglass-half", "بانتظار الدفع", waiting.length, waitSub, "", "switchTab('orders')") +
        card("attn-amber", "fa-box-open", "مقاسات قاربت على النفاد", lowNear, low.length ? (lowOut ? `و <bdi>${lowOut}</bdi> مقاس نفد · المتاح فعلياً بعد المحجوز (٥ أو أقل)` : "المتاح فعلياً بعد المحجوز (٥ أو أقل)") : "كل المقاسات متوفرة", lowList, "switchTab('inventory')") +
        card("attn-green", "fa-bell", "طلبات جديدة", fresh.length, fresh.length ? "محتاجة مراجعة وتجهيز" : "مفيش طلبات جديدة", "", "switchTab('orders');setTimeout(function(){var c=document.querySelector('.filter-chip[data-filter=pending]');if(c)c.click();},400)");
}
window.renderDashboardAttention = renderDashboardAttention;


// Small-sample week comparison: keep counts, avoid alarming % emphasis
function softenSmallSampleWeek() {
    const box = document.getElementById("weekChangeBox");
    if (!box) return;
    const n = (id) => parseInt(String((document.getElementById(id) || {}).textContent || "0").replace(/[^0-9]/g, ""), 10) || 0;
    const cur = n("weekCurrentOrders"), prev = n("weekPreviousOrders");
    box.classList.remove("small");
    const old = box.parentElement.querySelector(".dash-week-note");
    if (old) old.remove();
    if (cur < 10 && prev < 10) {
        box.classList.add("small");
        box.insertAdjacentHTML("afterend", `<div class="dash-week-note">عينة صغيرة (<bdi>${cur}</bdi> و <bdi>${prev}</bdi> طلب)، النسبة للمقارنة فقط.</div>`);
    }
}
window.softenSmallSampleWeek = softenSmallSampleWeek;
