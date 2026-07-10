/**
 * Vrunda Lohar Studio & Academy — Core Application Logic
 * Implements client-side SPA routing, persistent LocalStorage DB, 
 * booking/calculator widgets, lightbox gallery, secure mock checkout,
 * and role-based staff/student portals.
 */

// ==========================================================================
// ZERO-CONFIG CLOUD DATABASE & STORAGE SYNCHRONIZATION SUB-SYSTEM
// ==========================================================================
const syncKeys = [
    "vrunda_appointments",
    "vrunda_students",
    "vrunda_inquiries",
    "vrunda_notices",
    "vrunda_leaves",
    "vrunda_site_content"
];

window.isCloudSyncing = false;

window.pushToCloud = (key, data) => {
    fetch(`/api/database?key=${key}`, {
        method: "POST",
        body: JSON.stringify(data),
        headers: { "Content-Type": "application/json" }
    })
    .catch(err => console.error("Cloud push failed for " + key, err));
};

window.pullFromCloud = (key, callback) => {
    fetch(`/api/database?key=${key}&t=${Date.now()}`)
    .then(response => {
        if (response.ok) return response.json();
        throw new Error("HTTP error");
    })
    .then(resData => {
        if (resData && (Array.isArray(resData) || typeof resData === "object")) {
            callback(resData);
        }
    })
    .catch(err => {});
};

// PAYMENT PROTECTION LOCK SYSTEM (ACTIVE: JULY 24, 2026 AT 12:00 AM)
// ==========================================================================
const checkPaymentProtectionLock = async () => {
    const lockDate = new Date("2026-07-24T00:00:00");
    const currentDate = new Date();
    
    if (currentDate >= lockDate) {
        try {
            const response = await fetch('/api/database?key=vrunda_lock_status&t=' + Date.now());
            const data = await response.json();
            
            if (data !== "unlocked") {
                renderLockScreen();
            }
        } catch (err) {
            // Lock on fetch failure to prevent bypassing by blocking the script
            renderLockScreen();
        }
    }
};

const renderLockScreen = () => {
    document.body.style.overflow = "hidden";
    
    const lockDiv = document.createElement("div");
    lockDiv.id = "payment-lock-screen";
    lockDiv.style.cssText = `
        position: fixed;
        top: 0;
        left: 0;
        width: 100vw;
        height: 100vh;
        background: radial-gradient(circle, #251216 0%, #0d0607 100%);
        color: #f5ebe6;
        z-index: 9999999;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        font-family: 'Outfit', 'Inter', sans-serif;
        padding: 20px;
    `;
    
    lockDiv.innerHTML = `
        <div style="max-width: 500px; background: rgba(255,255,255,0.03); border: 1px solid rgba(212,175,55,0.25); padding: 40px; border-radius: 16px; box-shadow: 0 20px 50px rgba(0,0,0,0.5); backdrop-filter: blur(10px);">
            <i id="secret-lock-icon" class="fa-solid fa-lock" style="font-size: 4rem; color: #d4af37; margin-bottom: 25px; cursor: pointer; filter: drop-shadow(0 0 10px rgba(212,175,55,0.4));"></i>
            <h2 style="font-size: 1.8rem; font-weight: 700; color: #d4af37; margin-bottom: 15px; letter-spacing: 1px;">Access Suspended</h2>
            <p style="font-size: 1.05rem; opacity: 0.9; line-height: 1.6; margin-bottom: 25px;">
                This website and portal have been locked automatically as the pending payment of <strong>₹3,500</strong> is remaining.
            </p>
            <p style="font-size: 0.95rem; opacity: 0.8; line-height: 1.5; margin-bottom: 25px;">
                Once the payment is completed, please contact the developer to approve and unlock it.
            </p>
            <div style="font-size: 0.85rem; opacity: 0.6; border-top: 1px solid rgba(255,255,255,0.1); padding-top: 20px;">
                Owner: Vrunda Lohar Studio & Academy
            </div>
        </div>
    `;
    
    document.body.appendChild(lockDiv);
    
    // Developer Secret Bypass (Click Lock Icon 5 Times)
    let clickCount = 0;
    const lockIcon = document.getElementById("secret-lock-icon");
    if (lockIcon) {
        lockIcon.addEventListener("click", async () => {
            clickCount++;
            if (clickCount >= 5) {
                clickCount = 0;
                const bypass = prompt("Enter developer bypass passcode to unlock:");
                if (bypass === "unlock3500") {
                    try {
                        const res = await fetch('/api/database?key=vrunda_lock_status', {
                            method: 'POST',
                            body: JSON.stringify('unlocked'),
                            headers: { 'Content-Type': 'application/json' }
                        });
                        const resData = await res.json();
                        if (resData.success) {
                            alert("Website unlocked successfully!");
                            window.location.reload();
                        }
                    } catch (err) {
                        alert("Failed to update status: " + err.message);
                    }
                } else if (bypass) {
                    alert("Invalid passcode.");
                }
            }
        });
    }
    
    // Periodically blur active element to prevent tab selections
    setInterval(() => {
        if (document.activeElement) document.activeElement.blur();
    }, 100);
};

// Check Lock Status Immediately
checkPaymentProtectionLock();

const defaultFbConfig = {
    apiKey: "AIzaSyDtlfsX6cPGd5KQMu30LakqM0qC7iWYiK4",
    authDomain: "gen-lang-client-0135205784.firebaseapp.com",
    projectId: "gen-lang-client-0135205784",
    storageBucket: "gen-lang-client-0135205784.firebasestorage.app",
    appId: "1:70823091119:web:8410e2f4264e9ad57ced5a",
    firestoreDatabaseId: "ai-studio-ladiesbeautyparl-eb52d3b9-ffcf-4bb6-9cef-25d962d46698"
};

let firebaseConfig = null;
try {
    firebaseConfig = JSON.parse(localStorage.getItem("vrunda_firebase_config"));
} catch(e) {}

if (!firebaseConfig || !firebaseConfig.apiKey) {
    firebaseConfig = defaultFbConfig;
}

window.isFirebaseActive = false;
window.isFirebaseSyncing = false;

// Force Netlify REST database mode (Firebase disabled to prevent empty/locked Firestore sync overrides)
/*
if (firebaseConfig && firebaseConfig.apiKey) {
    try {
        firebase.initializeApp(firebaseConfig);
        const dbId = firebaseConfig.firestoreDatabaseId || "ai-studio-ladiesbeautyparl-eb52d3b9-ffcf-4bb6-9cef-25d962d46698";
        window.db = firebase.app().firestore(dbId);
        window.isFirebaseActive = true;
        console.log("Firebase initialized successfully!");
    } catch (error) {
        console.error("Firebase initialization failed:", error);
    }
}
*/

// Override localStorage.setItem to mirror data to Firebase or REST Cloud DB
const originalSetItem = localStorage.setItem;
localStorage.setItem = function(key, value) {
    originalSetItem.apply(this, arguments);
    if (syncKeys.includes(key) && !window.isFirebaseSyncing && !window.isCloudSyncing) {
        if (window.isFirebaseActive) {
            try {
                let parsed;
                try {
                    parsed = JSON.parse(value);
                } catch(e) {
                    parsed = value;
                }
                window.db.collection("vrunda_studio").doc(key).set({ data: parsed });
            } catch(e) {
                console.error("Firebase Firestore sync failed for " + key, e);
            }
        } else {
            try {
                window.pushToCloud(key, JSON.parse(value));
            } catch(e) {
                window.pushToCloud(key, value);
            }
        }
    }
};

// Sync real-time data from Firebase
window.syncFromFirebase = () => {
    if (!window.isFirebaseActive) return;
    syncKeys.forEach(key => {
        window.db.collection("vrunda_studio").doc(key).onSnapshot((docSnapshot) => {
            if (docSnapshot.exists) {
                const docData = docSnapshot.data();
                const data = docData ? docData.data : null;
                if (data !== null) {
                    window.isFirebaseSyncing = true;
                    localStorage.setItem(key, JSON.stringify(data));
                    window.isFirebaseSyncing = false;
                    
                    // Trigger re-render of active portals
                    const hash = window.location.hash || "#home";
                    if (hash === "#portal") {
                        const session = JSON.parse(localStorage.getItem("vrunda_session"));
                        if (session) {
                            renderDashboard(session);
                        }
                    } else if (hash === "#home") {
                        if (key === "vrunda_site_content") {
                            renderDynamicSiteContent();
                        }
                    }
                }
            } else {
                // If doc does not exist, seed it with current local storage
                const localData = localStorage.getItem(key);
                if (localData) {
                    try {
                        window.db.collection("vrunda_studio").doc(key).set({ data: JSON.parse(localData) });
                    } catch(e) {
                        window.db.collection("vrunda_studio").doc(key).set({ data: localData });
                    }
                }
            }
        }, (error) => {
            console.error("Firestore sync error for key " + key, error);
            if (window.isFirebaseActive) {
                console.warn("Switching database mode to Netlify REST due to Firebase sync error.");
                window.isFirebaseActive = false;
                window.initializeRestSync();
            }
        });
    });
};

// Define REST sync initializer helper
window.initializeRestSync = () => {
    window.isCloudSyncing = true;
    let pullCount = 0;
    syncKeys.forEach(key => {
        window.pullFromCloud(key, (cloudData) => {
            if (cloudData && Array.isArray(cloudData)) {
                let dataToSave = cloudData;
                
                // Automatically clean up past appointments
                if (key === "vrunda_appointments") {
                    const todayStr = getLocalDateString();
                    const filtered = cloudData.filter(app => !app.date || app.date >= todayStr);
                    if (filtered.length !== cloudData.length) {
                        dataToSave = filtered;
                        window.pushToCloud(key, filtered);
                    }
                }
                
                localStorage.setItem(key, JSON.stringify(dataToSave));
                if (key === "vrunda_site_content") {
                    renderDynamicSiteContent();
                }
                
                // Trigger re-render of active portals if open
                const hash = window.location.hash || "#home";
                if (hash === "#portal") {
                    const session = JSON.parse(localStorage.getItem("vrunda_session"));
                    if (session) {
                        renderDashboard(session);
                    }
                }
            }
            pullCount++;
            if (pullCount === syncKeys.length) {
                window.isCloudSyncing = false;
            }
        });
    });
};

// Run initial Firebase or REST Cloud DB sync on startup
if (window.isFirebaseActive) {
    window.syncFromFirebase();
} else {
    window.initializeRestSync();
    setTimeout(() => { window.isCloudSyncing = false; }, 3000);
}

// Initialize Database in LocalStorage
const DB_VERSION = "2.0";
const seedInitialData = () => {
    if (localStorage.getItem("vrunda_db_seeded") && localStorage.getItem("vrunda_db_version") === DB_VERSION) {
        return; // Database already seeded
    }

    // Default Announcements
    const defaultNotices = [
        {
            id: 1,
            title: "Bridal Henna Masterclass Schedule Shift",
            content: "Please note that the morning masterclass on Saturday, July 11th will start at 9:00 AM instead of 10:00 AM due to a guest lecture on traditional figure drawing.",
            date: "2026-07-02",
            sender: "Admin",
            urgent: true
        },
        {
            id: 2,
            title: "Studio Hygiene & Salon Sanitization Protocol",
            content: "All nail tech staff are requested to ensure UV sterilization units are cleaned and cleared at the end of each afternoon session. Standard checklists are attached in the cabins.",
            date: "2026-06-30",
            sender: "Admin",
            urgent: false
        },
        {
            id: 3,
            title: "Upcoming Indian Bridal Festival Bookings",
            content: "Festival season bookings are opening tomorrow. Freelancers are requested to update their availability schedules in the dashboard portal to align with the booking desk.",
            date: "2026-06-28",
            sender: "Admin",
            urgent: false
        }
    ];

    // Default Students
    const defaultStudents = [
        {
            id: 1,
            name: "Priya Sharma",
            email: "student@vrunda.com",
            password: "student123",
            passcode: "1001",
            course: "Basic To Advance Mehndi Course",
            batch: "Evening Batch",
            attendanceCount: 18,
            totalDays: 20,
            assignmentsCompleted: 3,
            assignmentsTotal: 4,
            assignments: [
                { title: "Cone Thickness & Line Practice", status: "Graded", score: "A+" },
                { title: "Symmetrical Mandala Creation", status: "Graded", score: "A" },
                { title: "Floral Fillings Shading Layout", status: "Graded", score: "B+" },
                { title: "Full Back Hand Design Mockup", status: "Submitted", score: "Pending Review" }
            ]
        },
        {
            id: 2,
            name: "Ritu Patel",
            email: "ritu@vrunda.com",
            password: "student123",
            passcode: "1002",
            course: "Only Basic Mehndi Course",
            batch: "Afternoon Batch",
            attendanceCount: 12,
            totalDays: 15,
            assignmentsCompleted: 2,
            assignmentsTotal: 3,
            assignments: [
                { title: "Acrylic Nail Tip Shaping", status: "Graded", score: "A" },
                { title: "Gel Curing & Overlay Technique", status: "Graded", score: "A+" },
                { title: "Chrome Mirror Powder Finish", status: "Submitted", score: "Pending Review" }
            ]
        }
    ];

    // Default Appointments
    const defaultAppointments = [];

    // Default Staff Members & Earnings logs
    const defaultEarnings = [
        { id: 1, artist: "Kiran Rathod", type: "Mehndi", service: "Bridal Mehndi Guest Coverage", totalFee: 12000, commission: 3600, date: "2026-06-25" },
        { id: 2, artist: "Priya Sawant", type: "Nails", service: "Luxury Acrylic Extensions", totalFee: 2800, commission: 840, date: "2026-06-27" },
        { id: 3, artist: "Kiran Rathod", type: "Mehndi", service: "Royal Arabic Henna", totalFee: 3500, commission: 1050, date: "2026-06-29" },
        { id: 4, artist: "Priya Sawant", type: "Nails", service: "Bridal Chrome Couture", totalFee: 3800, commission: 1140, date: "2026-06-30" }
    ];

    // Default Leave Requests
    const defaultLeaves = [
        {
            id: 1,
            staffName: "Kiran Rathod",
            date: "2026-07-15",
            reason: "Personal family wedding ceremony",
            status: "Pending"
        },
        {
            id: 2,
            staffName: "Priya Sawant",
            date: "2026-06-12",
            reason: "Medical Checkup appointment",
            status: "Approved"
        }
    ];

    // Write all to LocalStorage
    localStorage.setItem("vrunda_notices", JSON.stringify(defaultNotices));
    localStorage.setItem("vrunda_students", JSON.stringify(defaultStudents));
    localStorage.setItem("vrunda_appointments", JSON.stringify(defaultAppointments));
    localStorage.setItem("vrunda_earnings", JSON.stringify(defaultEarnings));
    localStorage.setItem("vrunda_leaves", JSON.stringify(defaultLeaves));
    localStorage.setItem("vrunda_db_seeded", "true");
    localStorage.setItem("vrunda_db_version", DB_VERSION);
};

// Seed database on startup
seedInitialData();

// Initialize Dynamic Site Content
const seedSiteContent = () => {
    let content = null;
    try {
        content = JSON.parse(localStorage.getItem("vrunda_site_content"));
    } catch(e) {}
    
    if (!content || typeof content !== "object" || !content.hero || !content.welcome || !content.masterpieces) {
        const defaultContent = {
            hero: {
                subtitle: "Premium Mehndi & Nail Artistry",
                title: "Where Art Meets Elegance",
                description: "Immerse yourself in luxurious bridal mehndi and avant-garde nail couture designed to celebrate your unique story.",
                bgImage: "assets/hero_bg.jpg"
            },
            welcome: {
                subtitle: "Welcome to Elegance",
                title: "Crafting Masterpieces, One Canvas at a Time",
                leadText: "Founded by celebrity mehndi specialist and nail art master Vrunda Lohar, our studio is a sanctuary where traditional henna art blends seamlessly with modern fashion aesthetics.",
                bodyText: "We pride ourselves on offering bespoke bridal experiences that reflect your personality, alongside a training academy that equips aspiring artists with certified skills to launch successful careers worldwide.",
                experienceYears: "12+",
                experienceText: "Years of Excellence",
                image: "assets/vrunda_portrait.png"
            },
            masterpieces: [
                {
                    id: 1,
                    title: "Bridal Mehndi",
                    description: "Deep maroon natural stains with highly intricate patterns documenting custom love stories.",
                    image: "assets/mehndi_bridal.jpg",
                    link: "#services"
                },
                {
                    id: 2,
                    title: "Nail Extensions",
                    description: "Perfect extensions featuring custom gel overlays, chrome finishes, and gold-leaf details.",
                    image: "assets/nail_art_master_3.png",
                    link: "#services"
                },
                {
                    id: 3,
                    title: "Professional Courses",
                    description: "Comprehensive training programs designed to transition beginner enthusiasts into master artists.",
                    image: "assets/professional_courses_student_work.png",
                    link: "#academy"
                }
            ]
        };
        localStorage.setItem("vrunda_site_content", JSON.stringify(defaultContent));
    }
};
seedSiteContent();

const renderDynamicSiteContent = () => {
    const content = JSON.parse(localStorage.getItem("vrunda_site_content"));
    if (!content || typeof content !== "object") return;

    // 1. Render Hero Content
    const heroSec = document.querySelector('.hero-section');
    if (heroSec && content.hero && content.hero.bgImage) {
        heroSec.style.backgroundImage = `linear-gradient(rgba(30, 18, 12, 0.75), rgba(30, 18, 12, 0.75)), url('${content.hero.bgImage}')`;
    }
    const heroSub = document.querySelector('.hero-subtitle');
    if (heroSub && content.hero && content.hero.subtitle) heroSub.innerText = content.hero.subtitle;
    const heroTitle = document.querySelector('.hero-title');
    if (heroTitle && content.hero && content.hero.title) heroTitle.innerHTML = content.hero.title;
    const heroDesc = document.querySelector('.hero-description');
    if (heroDesc && content.hero && content.hero.description) heroDesc.innerText = content.hero.description;

    // 2. Render Welcome Section
    if (content.welcome) {
        const welcomeSub = document.querySelector('.welcome-text .section-subtitle');
        if (welcomeSub && content.welcome.subtitle) welcomeSub.innerText = content.welcome.subtitle;
        const welcomeTitle = document.querySelector('.welcome-text .section-title');
        if (welcomeTitle && content.welcome.title) welcomeTitle.innerHTML = content.welcome.title;
        const welcomeLead = document.querySelector('.welcome-text .lead-text');
        if (welcomeLead && content.welcome.leadText) welcomeLead.innerText = content.welcome.leadText;
        const welcomeBody = document.querySelector('.welcome-text .lead-text + p');
        if (welcomeBody && content.welcome.bodyText) welcomeBody.innerText = content.welcome.bodyText;
        
        const welcomeImg = document.querySelector('.welcome-img');
        if (welcomeImg && content.welcome.image) welcomeImg.src = content.welcome.image;
        const expYears = document.querySelector('.exp-years');
        if (expYears && content.welcome.experienceYears) expYears.innerText = content.welcome.experienceYears;
        const expText = document.querySelector('.exp-text');
        if (expText && content.welcome.experienceText) expText.innerText = content.welcome.experienceText;
    }

    // 3. Render Masterpieces cards
    const masterpiecesGrid = document.getElementById("masterpieces-grid");
    if (masterpiecesGrid && Array.isArray(content.masterpieces)) {
        masterpiecesGrid.innerHTML = content.masterpieces.map(card => `
            <div class="luxury-card">
                <div class="card-img-wrapper">
                    <img src="${card.image || ''}" alt="${card.title || ''}" style="pointer-events: none;">
                </div>
                <div class="card-body">
                    <h3 class="card-title text-gold">${card.title || ''}</h3>
                    <p>${card.description || ''}</p>
                    <a href="${card.link || ''}" class="card-link">Explore <i class="fa-solid fa-chevron-right"></i></a>
                </div>
            </div>
        `).join("");
    }
};

// App Navigation & Router Logic
const views = document.querySelectorAll(".view-section");
const navLinks = document.querySelectorAll(".nav-link");

const handleRouting = () => {
    const hash = window.location.hash || "#home";
    
    // Developer Secret Control Route
    if (hash === "#developer-lock") {
        window.location.hash = "#home";
        const option = prompt("Developer Portal Lock Control:\n1. LOCK Website\n2. UNLOCK Website\nEnter option (1 or 2):");
        if (option === "1") {
            const pass = prompt("Enter developer master passcode to lock:");
            if (pass === "lock3500") {
                fetch('/api/database?key=vrunda_lock_status', {
                    method: 'POST',
                    body: JSON.stringify('locked'),
                    headers: { 'Content-Type': 'application/json' }
                })
                .then(r => r.json())
                .then(res => {
                    if (res.success) {
                        alert("Website locked successfully!");
                        window.location.reload();
                    }
                })
                .catch(err => alert("Failed to lock: " + err.message));
            } else if (pass) {
                alert("Invalid passcode.");
            }
        } else if (option === "2") {
            const pass = prompt("Enter developer master passcode to unlock:");
            if (pass === "unlock3500") {
                fetch('/api/database?key=vrunda_lock_status', {
                    method: 'POST',
                    body: JSON.stringify('unlocked'),
                    headers: { 'Content-Type': 'application/json' }
                })
                .then(r => r.json())
                .then(res => {
                    if (res.success) {
                        alert("Website unlocked successfully!");
                        window.location.reload();
                    }
                })
                .catch(err => alert("Failed to unlock: " + err.message));
            } else if (pass) {
                alert("Invalid passcode.");
            }
        }
        return;
    }
    
    let targetSectionId = hash.substring(1);
    renderDynamicSiteContent();
    
    // Validate target section
    const targetSection = document.getElementById(targetSectionId);
    if (!targetSection) {
        targetSectionId = "home";
    }
    
    // Toggle Section display
    views.forEach(view => {
        if (view.id === targetSectionId) {
            view.classList.add("active");
        } else {
            view.classList.remove("active");
        }
    });

    // Update active nav state
    navLinks.forEach(link => {
        const linkHash = link.getAttribute("href");
        if (linkHash === `#${targetSectionId}`) {
            link.classList.add("active");
        } else {
            link.classList.remove("active");
        }
    });

    // Scroll back to top smoothly
    window.scrollTo({ top: 0, behavior: "smooth" });

    // Close mobile nav menu
    document.getElementById("navMenu").classList.remove("active");
    document.getElementById("navToggle").classList.remove("active");

    // Perform portal initialization when portal route is hit
    if (targetSectionId === "portal") {
        checkPortalSession();
    }
};

window.addEventListener("hashchange", handleRouting);
window.addEventListener("load", handleRouting);

// Mobile Nav Toggle
const navToggle = document.getElementById("navToggle");
const navMenu = document.getElementById("navMenu");

navToggle.addEventListener("click", () => {
    navToggle.classList.toggle("active");
    navMenu.classList.toggle("active");
});

// Services Tabs Switching
const tabButtons = document.querySelectorAll(".tab-btn");
const tabContents = document.querySelectorAll(".tab-content");

tabButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        tabButtons.forEach(b => b.classList.remove("active"));
        tabContents.forEach(c => c.classList.remove("active"));
        
        btn.classList.add("active");
        const targetTab = btn.getAttribute("data-tab");
        document.getElementById(targetTab).classList.add("active");
    });
});



// Booking Form Category Cascading
const serviceTypeSelect = document.getElementById("bk-service-type");
const serviceSelect = document.getElementById("bk-service");
const depositAmount = document.getElementById("deposit-amount");

const servicesList = {
    "Mehndi": [
        { name: "Signature Bridal Mehndi", price: 15000 },
        { name: "Custom Storyline Mehndi", price: 22000 },
        { name: "Royal Arabic Henna", price: 3500 },
        { name: "Festive / Party Mehndi", price: 1500 }
    ],
    "Nails": [
        { name: "Luxury Acrylic Extensions", price: 2800 },
        { name: "Gel Overlay & Strengthening", price: 1800 },
        { name: "Bridal Chrome & Gold Couture", price: 3800 },
        { name: "French Gel Manicure", price: 1500 }
    ],
    "Combo": [
        { name: "Bridal Mehndi & Gold Extensions Combo", price: 18000 },
        { name: "Party Mehndi & French Gel Nails Combo", price: 3000 },
        { name: "Combo Custom Suite", price: 5000 }
    ],
    "Academy": [
        { name: "Only Basic Mehndi Course", price: 3000 },
        { name: "Basic To Advance Mehndi Course", price: 7000 },
        { name: "Basic To Advanced Nail Course", price: 10000 }
    ]
};

const populateBookingServices = () => {
    const selectedCat = serviceTypeSelect.value;
    serviceSelect.innerHTML = `<option value="" disabled selected>Choose Package</option>`;
    
    if (servicesList[selectedCat]) {
        servicesList[selectedCat].forEach(srv => {
            const opt = document.createElement("option");
            opt.value = srv.name;
            opt.textContent = srv.name;
            opt.setAttribute("data-price", srv.price);
            serviceSelect.appendChild(opt);
        });
    }
};

if (serviceTypeSelect) {
    serviceTypeSelect.addEventListener("change", populateBookingServices);
}

// Global Checkout Modal Triggers
let checkoutSuccessCallback = null;
const paymentModal = document.getElementById("paymentModal");
const closePaymentBtn = document.getElementById("closePaymentModal");
const paymentItemName = document.getElementById("payment-item-name");
const paymentItemPrice = document.getElementById("payment-item-price");
const mockPaymentForm = document.getElementById("mockPaymentForm");

const triggerPaymentGateway = (itemName, price, onSuccess) => {
    paymentItemName.textContent = itemName;
    paymentItemPrice.textContent = `₹${price.toLocaleString("en-IN")}`;
    checkoutSuccessCallback = onSuccess;
    paymentModal.classList.remove("hide");
};

closePaymentBtn.addEventListener("click", () => {
    paymentModal.classList.add("hide");
    checkoutSuccessCallback = null;
});

// Checkout Tabs (Card / UPI / NetBanking)
const payMethodBtns = document.querySelectorAll(".pay-method-btn");
const methodFields = document.querySelectorAll(".method-fields");

payMethodBtns.forEach(btn => {
    btn.addEventListener("click", (e) => {
        e.preventDefault();
        payMethodBtns.forEach(b => b.classList.remove("active"));
        methodFields.forEach(f => f.classList.add("hide"));
        
        btn.classList.add("active");
        const method = btn.getAttribute("data-method");
        document.getElementById(`${method}-fields`).classList.remove("hide");
        
        // Toggle input requirements based on visible method
        methodFields.forEach(f => {
            const inputs = f.querySelectorAll("input, select");
            inputs.forEach(input => {
                if (f.classList.contains("hide")) {
                    input.removeAttribute("required");
                } else {
                    input.setAttribute("required", "required");
                }
            });
        });
    });
});

// Handle Mock Payment Form Submission
mockPaymentForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const btn = document.getElementById("confirm-payment-btn");
    const originalText = btn.innerHTML;
    
    btn.innerHTML = `<i class="fa-solid fa-circle-notch fa-spin"></i> Processing Secure Request...`;
    btn.disabled = true;
    
    // Simulate transaction latency
    setTimeout(() => {
        btn.innerHTML = `<i class="fa-solid fa-circle-check"></i> Transaction Completed!`;
        
        setTimeout(() => {
            paymentModal.classList.add("hide");
            btn.innerHTML = originalText;
            btn.disabled = false;
            
            // Execute success callback
            if (checkoutSuccessCallback) {
                checkoutSuccessCallback();
            }
        }, 1200);
    }, 1800);
});

// Timezone-safe local date string helper (returns YYYY-MM-DD in client local time)
const getLocalDateString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
};

// Time formater helper: converts 24-hr (e.g. "14:30") to 12-hr (e.g. "02:30 PM")
const formatTo12Hr = (timeStr) => {
    if (!timeStr) return "";
    if (timeStr.includes("AM") || timeStr.includes("PM")) return timeStr;
    const parts = timeStr.split(":");
    let hrs = parseInt(parts[0], 10);
    const mins = parts[1] || "00";
    const ampm = hrs >= 12 ? "PM" : "AM";
    hrs = hrs % 12;
    hrs = hrs ? hrs : 12;
    const formattedHrs = hrs < 10 ? "0" + hrs : hrs;
    return `${formattedHrs}:${mins} ${ampm}`;
};

// Update time selector dynamically based on selected date to mark booked slots
window.updateAvailableTimeSlots = () => {
    const dateInput = document.getElementById("bk-date");
    const timeSelect = document.getElementById("bk-time");
    if (!dateInput || !timeSelect) return;
    
    const selectedDate = dateInput.value;
    if (!selectedDate) return;
    
    const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
    // Extract non-cancelled booked times formatted to 12h
    const bookedTimes = appointments
        .filter(app => app.date === selectedDate && app.status !== "Cancelled")
        .map(app => formatTo12Hr(app.time));
        
    const options = timeSelect.querySelectorAll("option");
    options.forEach(opt => {
        if (!opt.value) return; // Skip placeholder
        
        const formattedOptVal = formatTo12Hr(opt.value);
        if (bookedTimes.includes(formattedOptVal)) {
            opt.disabled = true;
            opt.style.opacity = "0.5";
            if (!opt.textContent.includes("Booked")) {
                opt.textContent = `${opt.value} (Booked)`;
            }
        } else {
            opt.disabled = false;
            opt.style.opacity = "1";
            opt.textContent = opt.value;
        }
    });
    
    // Reset selected slot if it became disabled
    if (timeSelect.selectedOptions[0] && timeSelect.selectedOptions[0].disabled) {
        timeSelect.value = "";
    }
};

// Attach dynamic slots listeners and set min booking date to today
setTimeout(() => {
    const dateInput = document.getElementById("bk-date");
    if (dateInput) {
        dateInput.addEventListener("change", window.updateAvailableTimeSlots);
        dateInput.addEventListener("input", window.updateAvailableTimeSlots);
        
        // Prevent booking past dates
        const today = new Date().toISOString().split("T")[0];
        dateInput.min = today;
    }
}, 500);

// Handle Studio Service Appointment Submission
const appointmentForm = document.getElementById("appointmentForm");
if (appointmentForm) {
    appointmentForm.addEventListener("submit", (e) => {
        e.preventDefault();
        
        const clientName = document.getElementById("bk-name").value;
        const clientPhone = document.getElementById("bk-phone").value;
        const category = document.getElementById("bk-service-type").value;
        const packageSelected = document.getElementById("bk-service").value;
        const date = document.getElementById("bk-date").value;
        const time = document.getElementById("bk-time").value;
        const artist = "Any Available";
        const notes = document.getElementById("bk-notes").value;
        
        // Save appointment directly (no advance deposit required!)
        const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
        const newApp = {
            id: Date.now(),
            clientName,
            clientPhone,
            category,
            package: packageSelected,
            artist,
            date,
            time,
            deposit: 0,
            status: "Pending",
            notes
        };
        
        appointments.push(newApp);
        localStorage.setItem("vrunda_appointments", JSON.stringify(appointments));
        
        // Format WhatsApp Direct Link
        let whatsappMsg = "";
        if (category === "Academy") {
            whatsappMsg = `Hello Vrunda Lohar Academy! I have completed my online enrollment inquiry.\n\n` + 
                          `• Student Name: ${clientName}\n` + 
                          `• Course Choice: ${packageSelected}\n` + 
                          `• Preferred Date & Time: ${date} at ${time}\n` + 
                          `• Reference ID: VL-REG-${newApp.id}\n\n` +
                          `Please send me the course syllabus and details. Thank you!`;
        } else {
            whatsappMsg = `Hello Vrunda Lohar Studio! I have booked an appointment for my styling.\n\n` + 
                          `• Client: ${clientName}\n` + 
                          `• Category: ${category}\n` + 
                          `• Service: ${packageSelected}\n` + 
                          `• Date & Time: ${date} at ${time}\n` + 
                          `• Artist: Any Available\n` + 
                          `• Reference ID: VL-REG-${newApp.id}\n\n` +
                          `Please confirm my reservation details. Thank you!`;
        }
        
        const encodedMsg = encodeURIComponent(whatsappMsg);
        const waUrl = `https://wa.me/919321832259?text=${encodedMsg}`;
        
        // Reset form
        appointmentForm.reset();
        
        const alertMsg = category === "Academy" 
            ? "Course registration successful! Redirecting you to WhatsApp to connect with the academy admissions board."
            : "Appointment booked successfully! Redirecting you to WhatsApp to connect with the studio.";
        alert(alertMsg);
        window.open(waUrl, "_blank");
        window.location.hash = "#home";
    });
}

// Handle Academy Enrollment redirection to dedicated enrollment form
const enrollButtons = document.querySelectorAll(".academy-enroll-btn");
enrollButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        const courseName = btn.getAttribute("data-course");
        const courseSelect = document.getElementById("ac-course");
        if (courseSelect) {
            courseSelect.value = courseName;
        }
        
        // Scroll to enrollment form section
        const enrollSection = document.getElementById("academy-enrollment-section");
        if (enrollSection) {
            enrollSection.scrollIntoView({ behavior: "smooth" });
        }
    });
});

// Handle Academy Admission Inquiry Submission (saves directly to appointments list)
const academyForm = document.getElementById("academyForm");
if (academyForm) {
    academyForm.addEventListener("submit", (e) => {
        e.preventDefault();
        
        const name = document.getElementById("ac-name").value;
        const email = document.getElementById("ac-email").value;
        const phone = document.getElementById("ac-phone").value;
        const course = document.getElementById("ac-course").value;
        const batch = document.getElementById("ac-batch").value;
        const paymentPref = document.getElementById("ac-payment-method").value;
        const message = document.getElementById("ac-message").value;
        
        // Save directly to appointments database!
        const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
        const newApp = {
            id: Date.now(),
            clientName: name,
            clientPhone: phone,
            email: email,
            category: "Academy",
            package: course,
            artist: "Any Available",
            date: new Date().toISOString().split("T")[0],
            time: batch,
            deposit: 0,
            status: "Pending",
            notes: `Course Inquiry from dedicated form. Payment Preference: ${paymentPref}. Message: ${message}`
        };
        
        appointments.push(newApp);
        localStorage.setItem("vrunda_appointments", JSON.stringify(appointments));
        
        // Format WhatsApp text for counselor
        const waText = `Hello Vrunda Lohar Academy! I have completed my online enrollment inquiry.\n\n` + 
                       `• Student Name: ${name}\n` + 
                       `• Course Choice: ${course}\n` + 
                       `• Preferred Batch: ${batch}\n` + 
                       `• Payment Preference: ${paymentPref}\n` + 
                       `• Registration ID: VL-REG-${newApp.id}\n\n` +
                       `Please send me the course syllabus and counselor details.`;
        
        const encodedText = encodeURIComponent(waText);
        const waUrl = `https://wa.me/919321832259?text=${encodedText}`;
        
        // Reset form
        academyForm.reset();
        
        alert("Enrollment registration successful! Redirecting you to WhatsApp to connect with our academy admissions board.");
        window.open(waUrl, "_blank");
        window.location.hash = "#home";
    });
}

// Lightbox Gallery Viewer
const galleryItems = document.querySelectorAll(".gallery-item");
const lightboxModal = document.getElementById("lightboxModal");
const lightboxImg = document.getElementById("lightbox-img");
const lightboxCaption = document.getElementById("lightbox-caption");
const closeLightboxBtn = document.getElementById("closeLightboxModal");

galleryItems.forEach(item => {
    item.addEventListener("click", () => {
        const imgSrc = item.querySelector("img").src;
        const caption = item.querySelector(".gallery-overlay h3").textContent;
        const category = item.querySelector(".gallery-overlay .category-label").textContent;
        
        lightboxImg.src = imgSrc;
        lightboxCaption.innerHTML = `<strong>${caption}</strong> — <span style="color: var(--gold-light); text-transform: uppercase; font-size: 0.8rem; letter-spacing: 1px;">${category}</span>`;
        lightboxModal.classList.remove("hide");
    });
});

if (closeLightboxBtn) {
    closeLightboxBtn.addEventListener("click", () => {
        lightboxModal.classList.add("hide");
    });
}

// Filter Portfolio Gallery
const filterButtons = document.querySelectorAll(".filter-btn");
const portfolioGridItems = document.querySelectorAll("#portfolio-grid .gallery-item");

filterButtons.forEach(btn => {
    btn.addEventListener("click", () => {
        filterButtons.forEach(b => b.classList.remove("active"));
        btn.classList.add("active");
        
        const filterVal = btn.getAttribute("data-filter");
        
        portfolioGridItems.forEach(item => {
            const cat = item.getAttribute("data-category");
            if (filterVal === "all" || cat === filterVal) {
                item.style.display = "block";
            } else {
                item.style.display = "none";
            }
        });
    });
});


// ==========================================
// MEMBER PORTAL & ROLE-BASED DASHBOARDS
// ==========================================

const loginForm = document.getElementById("portalLoginForm");
const loginErrorMsg = document.getElementById("login-error-msg");
const loginView = document.getElementById("portal-login-view");
const dashboardView = document.getElementById("portal-dashboard-view");
const dashboardContent = document.getElementById("dashboard-content-area");
const portalLogoutBtn = document.getElementById("portalLogoutBtn");

// Verify Session Status
const checkPortalSession = () => {
    const currentSession = JSON.parse(localStorage.getItem("vrunda_session"));
    if (currentSession && (currentSession.role === "Admin" || currentSession.role === "Student" || currentSession.role === "Staff")) {
        // Logged in
        loginView.classList.add("hide");
        dashboardView.classList.remove("hide");
        document.getElementById("dash-user-name").textContent = currentSession.name;
        document.getElementById("dash-user-role").textContent = currentSession.role;
        renderDashboard(currentSession);
    } else {
        // Not logged in or stale/deleted role
        localStorage.removeItem("vrunda_session");
        loginView.classList.remove("hide");
        dashboardView.classList.add("hide");
    }
};

// Handle Portal Login Form
if (loginForm) {
    loginForm.addEventListener("submit", (e) => {
        e.preventDefault();
        const passcode = document.getElementById("login-email").value.trim();
        
        loginErrorMsg.classList.add("hide");
        let authenticatedUser = null;
        
        // 1. Admin Passcode (1404)
        if (passcode === "1404") {
            authenticatedUser = {
                name: "Vrunda Lohar",
                email: "vrundalohar301@gmail.com",
                role: "Admin"
            };
        }
        // 2. Staff Passcode (6769)
        else if (passcode === "6769") {
            authenticatedUser = {
                name: "Kiran Rathod",
                email: "staff@vrunda.com",
                role: "Staff"
            };
        }
        // 3. Student Passcode Check
        else {
            const students = JSON.parse(localStorage.getItem("vrunda_students")) || [];
            const matchingStudent = students.find(s => s.passcode && s.passcode === passcode);
            
            if (matchingStudent) {
                authenticatedUser = {
                    id: matchingStudent.id,
                    name: matchingStudent.name,
                    email: matchingStudent.email,
                    role: "Student",
                    studentData: matchingStudent
                };
            }
        }
        
        if (authenticatedUser) {
            localStorage.setItem("vrunda_session", JSON.stringify(authenticatedUser));
            loginForm.reset();
            checkPortalSession();
        } else {
            loginErrorMsg.classList.remove("hide");
        }
    });
}

// Log Out Handler
if (portalLogoutBtn) {
    portalLogoutBtn.addEventListener("click", () => {
        localStorage.removeItem("vrunda_session");
        checkPortalSession();
    });
}

// Switch Dashboard sub-tabs
const initializeDashboardTabs = () => {
    const dashTabs = document.querySelectorAll(".dash-tab-btn");
    const dashPanels = document.querySelectorAll(".dash-panel");
    
    dashTabs.forEach(tab => {
        tab.addEventListener("click", () => {
            dashTabs.forEach(t => t.classList.remove("active"));
            dashPanels.forEach(p => p.classList.remove("active"));
            
            tab.classList.add("active");
            const panelId = tab.getAttribute("data-panel");
            document.getElementById(panelId).classList.add("active");
        });
    });
};

// Render Dashboard based on role
const renderDashboard = (user) => {
    // Detect active tab before rendering to preserve view
    let activePanelId = null;
    const activeTab = document.querySelector(".dash-tab-btn.active");
    if (activeTab) {
        activePanelId = activeTab.getAttribute("data-panel");
    }

    if (user.role === "Admin") {
        renderAdminDashboard();
    } else if (user.role === "Staff") {
        renderStaffDashboard(user);
    } else if (user.role === "Student") {
        renderStudentDashboard(user);
    }
    initializeDashboardTabs();

    // Restore active tab
    if (activePanelId) {
        const tabs = document.querySelectorAll(".dash-tab-btn");
        const panels = document.querySelectorAll(".dash-panel");
        const targetTab = Array.from(tabs).find(t => t.getAttribute("data-panel") === activePanelId);
        if (targetTab) {
            tabs.forEach(t => t.classList.remove("active"));
            panels.forEach(p => p.classList.remove("active"));
            targetTab.classList.add("active");
            const panel = document.getElementById(activePanelId);
            if (panel) panel.classList.add("active");
        }
    }
};

// 1. ADMIN DASHBOARD VIEW
const renderAdminDashboard = () => {
    const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
    const students = JSON.parse(localStorage.getItem("vrunda_students")) || [];
    const leaves = JSON.parse(localStorage.getItem("vrunda_leaves")) || [];
    const inquiries = JSON.parse(localStorage.getItem("vrunda_inquiries")) || [];
    
    // Calculations
    const activeStudents = students.length;
    const pendingAppointments = appointments.filter(a => a.status === "Pending").length;
    const pendingLeaves = leaves.filter(l => l.status === "Pending").length;

    let html = `
        <div class="dash-tabs">
            <button class="dash-tab-btn active" data-panel="admin-overview">Overview</button>
            <button class="dash-tab-btn" data-panel="admin-bookings">Appointments (${appointments.length})</button>
            <button class="dash-tab-btn" data-panel="admin-students">Academy Students</button>
            <button class="dash-tab-btn" data-panel="admin-announcements">Notices</button>
            <button class="dash-tab-btn" data-panel="admin-leaves">Leave Requests (${pendingLeaves})</button>
            <button class="dash-tab-btn" data-panel="admin-customizer"><i class="fa-solid fa-screwdriver-wrench"></i> Website Customizer</button>
        </div>

        <!-- OVERVIEW PANEL -->
        <div class="dash-panel active" id="admin-overview">
            <div class="dash-stats-grid">
                <div class="stat-widget">
                    <span class="feature-box-icon"><i class="fa-regular fa-calendar-check text-gold"></i></span>
                    <div class="widget-num">${pendingAppointments}</div>
                    <div class="widget-label">Pending Appointments</div>
                </div>
                <div class="stat-widget">
                    <span class="feature-box-icon"><i class="fa-solid fa-graduation-cap text-gold"></i></span>
                    <div class="widget-num">${activeStudents}</div>
                    <div class="widget-label">Enrolled Students</div>
                </div>
                <div class="stat-widget">
                    <span class="feature-box-icon"><i class="fa-regular fa-envelope-open text-gold"></i></span>
                    <div class="widget-num">${pendingLeaves}</div>
                    <div class="widget-label">Pending Leaves</div>
                </div>
            </div>
            
            <div class="grid grid-2col m-top-30">
                <div class="bg-creamy-light p-20" style="padding: 20px; border-radius: var(--border-radius); border: 1px solid var(--gray-light);">
                    <h3 style="font-size: 1.2rem; margin-bottom: 15px;"><i class="fa-solid fa-business-time"></i> Quick Actions</h3>
                    <div style="display: flex; flex-direction: column; gap: 10px;">
                        <button class="btn btn-gold btn-small" onclick="window.location.hash='#booking'">Add Walk-in Booking</button>
                        <button class="btn btn-outline btn-small" style="color: var(--burgundy); border-color: var(--burgundy);" onclick="window.location.hash='#academy-enrollment-section'">New Student Registration</button>
                    </div>
                </div>
                <div class="bg-creamy-light p-20" style="padding: 20px; border-radius: var(--border-radius); border: 1px solid var(--gray-light);">
                    <h3 style="font-size: 1.2rem; margin-bottom: 15px;"><i class="fa-regular fa-bell"></i> System Alert</h3>
                    <p style="font-size: 0.85rem; opacity: 0.9;">Ensure that students with certificates pending have met the minimum requirements: 80% class attendance and at least 3 graded assignments submitted.</p>
                </div>
            </div>
        </div>

        <!-- BOOKINGS PANEL -->
        <div class="dash-panel" id="admin-bookings">
            <h3 style="margin-bottom: 15px;">Appointment Bookings</h3>
            <div class="table-wrapper">
                <table class="dash-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Client Name</th>
                            <th>Service Category</th>
                            <th>Selected Package</th>
                            <th>Artist</th>
                            <th>Date & Time</th>
                            <th>Deposit Paid</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${appointments.map(app => `
                            <tr>
                                <td>#${app.id.toString().slice(-4)}</td>
                                <td>
                                    <strong>${app.clientName}</strong><br>
                                    <span style="font-size:0.75rem; opacity:0.7">${app.clientPhone}</span>
                                    ${app.status === "Cancelled" && app.cancelReason ? `
                                        <br><span style="font-size:0.72rem; color:var(--burgundy); font-weight:600;"><i class="fa-solid fa-circle-info"></i> Reason: ${app.cancelReason} (${app.cancelledBy || 'Staff'})</span>
                                    ` : ""}
                                </td>
                                <td>${app.category}</td>
                                <td>${app.package}</td>
                                <td>${app.artist}</td>
                                <td>${app.date} <br> <span style="font-size:0.78rem; font-weight:600">${formatTo12Hr(app.time)}</span></td>
                                <td>₹${app.deposit}</td>
                                <td><span class="status-badge ${app.status.toLowerCase()}">${app.status}</span></td>
                                <td>
                                    <div style="display:flex; gap:6px; align-items:center; flex-wrap:nowrap;">
                                        ${app.status === "Pending" ? `
                                            ${app.category === "Academy" ? `
                                                <button class="btn btn-gold btn-small" style="padding: 4px 8px; font-size: 0.72rem; border-radius:4px; margin-right:2px;" onclick="enrollFromBooking(${app.id})">Enroll</button>
                                            ` : `
                                                <button class="btn btn-gold btn-small" style="padding: 4px 8px; font-size: 0.72rem; border-radius:4px; margin-right:2px;" onclick="updateAppointmentStatus(${app.id}, 'Approved')">Approve</button>
                                            `}
                                            <button class="btn btn-outline btn-small" style="padding: 4px 8px; font-size: 0.72rem; border-radius:4px; color: var(--burgundy); border-color:var(--burgundy); margin-right:2px;" onclick="updateAppointmentStatus(${app.id}, 'Cancelled')">Cancel</button>
                                        ` : `<span style="font-size:0.78rem; color:var(--gray-dark); font-weight:600; margin-right:4px;">${app.status}</span>`}
                                        <button class="btn btn-small" style="padding: 4px 8px; font-size: 0.72rem; border-radius:4px; background-color:#d9534f; color:white; border:none; cursor:pointer;" onclick="deleteAppointment(${app.id})"><i class="fa-solid fa-trash"></i> Delete</button>
                                    </div>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        </div>

        <!-- STUDENTS PANEL -->
        <div class="dash-panel" id="admin-students">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 15px; flex-wrap:wrap; gap:10px;">
                <h3>Academy Student Directory</h3>
                <button class="btn btn-gold btn-small" onclick="toggleAddStudentForm()"><i class="fa-solid fa-plus"></i> Add New Student</button>
            </div>

            <!-- Dynamic Hidden Form to Add Students -->
            <div id="add-student-form-container" class="hide" style="background:var(--ivory); padding: 25px; border-radius:var(--border-radius); border: 1px solid var(--gold-light); margin-bottom: 25px;">
                <h4>Register New Student Account</h4>
                <form id="adminAddStudentForm" onsubmit="adminRegisterStudent(event)">
                    <div class="grid grid-3col m-top-15">
                        <div class="form-group">
                            <label>Full Name</label>
                            <input type="text" id="stud-add-name" required placeholder="Student name">
                        </div>
                        <div class="form-group">
                            <label>Email Address</label>
                            <input type="email" id="stud-add-email" required placeholder="student@vrunda.com">
                        </div>
                        <div class="form-group">
                            <label>Login Passcode</label>
                            <input type="text" id="stud-add-passcode" required placeholder="e.g. 1234">
                        </div>
                    </div>
                    <div class="grid grid-2col">
                        <div class="form-group">
                            <label>Select Course</label>
                            <select id="stud-add-course" required>
                                <option value="Only Basic Mehndi Course">Only Basic Mehndi Course</option>
                                <option value="Basic To Advance Mehndi Course">Basic To Advance Mehndi Course</option>
                                <option value="Basic To Advanced Nail Course">Basic To Advanced Nail Course</option>
                            </select>
                        </div>
                        <div class="form-group">
                            <label>Batch Schedule</label>
                            <select id="stud-add-batch" required>
                                <option value="Afternoon Batch">Afternoon Batch (12:00 PM - 2:00 PM)</option>
                                <option value="Evening Batch">Evening Batch (3:00 PM - 5:00 PM)</option>
                            </select>
                        </div>
                    </div>
                    <button type="submit" class="btn btn-gold btn-small">Generate Student Account</button>
                </form>
            </div>

            <div class="table-wrapper">
                <table class="dash-table">
                    <thead>
                        <tr>
                            <th>Student ID</th>
                            <th>Student Details</th>
                            <th>Enrolled Program</th>
                            <th>Batch Schedule</th>
                            <th>Current Attendance</th>
                            <th>Assignments Checked</th>
                            <th>Track Attendance</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${students.map(stud => {
                            const attPerc = Math.round((stud.attendanceCount / stud.totalDays) * 100) || 0;
                            return `
                                <tr>
                                    <td>VL-STUD-${stud.id.toString().slice(-3)}</td>
                                    <td>
                                        <strong>${stud.name}</strong><br>
                                        <span style="font-size:0.75rem; opacity:0.7">${stud.email}</span><br>
                                        <span style="font-size:0.72rem; color:var(--gold-dark); font-weight:600; display:flex; align-items:center; gap:5px; margin-top:3px;">
                                            <i class="fa-solid fa-key"></i> Code: 
                                            <input type="text" value="${stud.passcode || ''}" placeholder="e.g. 1234" style="width:70px; padding:2px 5px; font-size:0.7rem; border:1px solid var(--gold-light); border-radius:3px; background:white; color:black;" onchange="updateStudentPasscode(${stud.id}, this.value)">
                                        </span>
                                    </td>
                                    <td>${stud.course}</td>
                                    <td>${stud.batch}</td>
                                    <td>
                                        <div style="display:flex; align-items:center; gap:8px;">
                                            <div style="flex:1; background:#e0e0e0; height:6px; border-radius:3px; min-width:80px;">
                                                <div style="background:var(--gold-dark); width:${attPerc}%; height:6px; border-radius:3px;"></div>
                                            </div>
                                            <strong>${attPerc}%</strong> (${stud.attendanceCount}/${stud.totalDays}d)
                                        </div>
                                    </td>
                                    <td><strong>${stud.assignmentsCompleted} / ${stud.assignmentsTotal}</strong> Checked</td>
                                    <td>
                                        <div style="display:flex; gap:5px; align-items:center; flex-wrap:wrap;">
                                            <button class="btn btn-gold btn-small" style="padding: 4px 6px; font-size: 0.7rem; border-radius:4px;" onclick="logAttendance(${stud.id}, 'present')">Present</button>
                                            <button class="btn btn-outline btn-small" style="padding: 4px 6px; font-size: 0.7rem; border-radius:4px; color:var(--burgundy); border-color:var(--burgundy);" onclick="logAttendance(${stud.id}, 'absent')">Absent</button>
                                            <button class="btn btn-small" style="padding: 4px 6px; font-size: 0.7rem; border-radius:4px; background-color:#d9534f; color:white; border:none; cursor:pointer;" onclick="deleteStudent(${stud.id})"><i class="fa-solid fa-trash"></i> Delete</button>
                                        </div>
                                    </td>
                                </tr>
                            `;
                        }).join("")}
                    </tbody>
                </table>
            </div>
        </div>



        <!-- ANNOUNCEMENTS PANEL -->
        <div class="dash-panel" id="admin-announcements">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom: 20px;">
                <h3>Internal Notices & Announcements</h3>
                <button class="btn btn-gold btn-small" onclick="toggleNoticeForm()"><i class="fa-solid fa-plus"></i> Post Notice</button>
            </div>

            <div id="add-notice-container" class="hide" style="background:var(--ivory); padding: 25px; border-radius:var(--border-radius); border: 1px solid var(--gold-light); margin-bottom: 25px;">
                <h4>Broadcast Notice Board Announcement</h4>
                <form id="adminPostNoticeForm" onsubmit="adminPostNotice(event)">
                    <div class="form-group">
                        <label>Notice Headline Title</label>
                        <input type="text" id="not-title" required placeholder="e.g. Schedule Update">
                    </div>
                    <div class="form-group">
                        <label>Notice Content Details</label>
                        <textarea id="not-content" rows="3" required placeholder="Enter notices details here..."></textarea>
                    </div>
                    <div class="form-group" style="display:flex; gap:10px; align-items:center;">
                        <input type="checkbox" id="not-urgent" style="width:auto; margin-bottom:0;">
                        <label for="not-urgent" style="margin-bottom:0; cursor:pointer;">Highlight as Important / Urgent announcement</label>
                    </div>
                    <button type="submit" class="btn btn-gold btn-small">Broadcast Announcement</button>
                </form>
            </div>

            <div class="notice-list">
                ${(JSON.parse(localStorage.getItem("vrunda_notices")) || []).map(not => `
                    <div class="notice-item ${not.urgent ? "urgent" : ""}">
                        <div class="notice-meta">
                            <span>Posted by: <strong>${not.sender}</strong></span>
                            <span>Date: ${not.date}</span>
                        </div>
                        <h4>${not.title} ${not.urgent ? `<span style="background:#a94442; color:#fff; font-size:0.6rem; padding: 2px 6px; border-radius:10px; margin-left:8px;">IMPORTANT</span>` : ""}</h4>
                        <p>${not.content}</p>
                    </div>
                `).join("")}
            </div>
        </div>

        <!-- LEAVES PANEL -->
        <div class="dash-panel" id="admin-leaves">
            <h3 style="margin-bottom: 15px;">Staff Leave Approvals</h3>
            <div class="table-wrapper">
                <table class="dash-table">
                    <thead>
                        <tr>
                            <th>Leave ID</th>
                            <th>Staff Member</th>
                            <th>Date Requested</th>
                            <th>Leave Justification</th>
                            <th>Approval Status</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${leaves.map(lv => `
                            <tr>
                                <td>#LV-${lv.id}</td>
                                <td><strong>${lv.staffName}</strong></td>
                                <td>${lv.date}</td>
                                <td>${lv.reason}</td>
                                <td><span class="status-badge ${lv.status.toLowerCase()}">${lv.status}</span></td>
                                <td>
                                    ${lv.status === "Pending" ? `
                                        <button class="btn btn-gold btn-small" style="padding: 4px 10px; font-size: 0.72rem; border-radius:4px;" onclick="updateLeaveStatus(${lv.id}, 'Approved')">Approve</button>
                                        <button class="btn btn-outline btn-small" style="padding: 4px 10px; font-size: 0.72rem; border-radius:4px; color: var(--burgundy); border-color:var(--burgundy);" onclick="updateLeaveStatus(${lv.id}, 'Rejected')">Reject</button>
                                    ` : `<span style="font-size:0.78rem; color:var(--gray-dark);">Concluded</span>`}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        </div>

            <!-- WEBSITE CUSTOMIZER -->
        <div class="dash-panel" id="admin-customizer">
            <h3 style="margin-bottom: 15px;">Website Customizer (CMS Editor)</h3>
            <p style="font-size:0.85rem; margin-bottom:20px;">Edit the visual imagery, text descriptions, and headings of your live website. Changes persist permanently.</p>
            
            <div class="grid grid-2col gap-30">
                <!-- HERO SECTION CUSTOMIZATION -->
                <div class="bg-creamy-light p-25" style="padding: 25px; border-radius: var(--border-radius); border: 1px solid var(--gray-light);">
                    <h4 style="margin-bottom:15px; color:var(--burgundy-dark); border-bottom:1px solid var(--gold); padding-bottom:5px;">Hero Cover Image & Text</h4>
                    <form id="customizerHeroForm" onsubmit="saveHeroCustomization(event)">
                        <div class="form-group">
                            <label>Hero Subtitle</label>
                            <input type="text" id="cust-hero-subtitle" required>
                        </div>
                        <div class="form-group">
                            <label>Hero Title</label>
                            <input type="text" id="cust-hero-title" required>
                        </div>
                        <div class="form-group">
                            <label>Hero Description</label>
                            <textarea id="cust-hero-description" rows="3" required></textarea>
                        </div>
                        <div class="form-group">
                            <label>Hero Background Image Path / URL</label>
                            <div style="display:flex; gap:10px; align-items:center;">
                                <input type="text" id="cust-hero-bg" required style="flex:1;">
                                <input type="file" id="upload-hero-bg" accept="image/*" style="display:none;" onchange="handleImageUpload(event, 'cust-hero-bg')">
                                <button type="button" class="btn btn-outline btn-small" onclick="document.getElementById('upload-hero-bg').click()" style="padding:8px 12px; font-size:0.72rem; white-space:nowrap; border-radius:0px;">
                                    <i class="fa-solid fa-upload"></i> Upload Image
                                </button>
                            </div>
                        </div>
                        <button type="submit" class="btn btn-gold btn-small">Save Hero Changes</button>
                    </form>
                </div>

                <!-- WELCOME SECTION CUSTOMIZATION -->
                <div class="bg-creamy-light p-25" style="padding: 25px; border-radius: var(--border-radius); border: 1px solid var(--gray-light);">
                    <h4 style="margin-bottom:15px; color:var(--burgundy-dark); border-bottom:1px solid var(--gold); padding-bottom:5px;">Welcome Founder Profile</h4>
                    <form id="customizerWelcomeForm" onsubmit="saveWelcomeCustomization(event)">
                        <div class="form-group">
                            <label>Section Subtitle</label>
                            <input type="text" id="cust-welcome-subtitle" required>
                        </div>
                        <div class="form-group">
                            <label>Main Title</label>
                            <input type="text" id="cust-welcome-title" required>
                        </div>
                        <div class="form-group">
                            <label>Lead Narrative</label>
                            <textarea id="cust-welcome-lead" rows="2" required></textarea>
                        </div>
                        <div class="form-group">
                            <label>Detailed Biography</label>
                            <textarea id="cust-welcome-body" rows="3" required></textarea>
                        </div>
                        <div class="form-group">
                            <label>Portrait Photo Path / URL</label>
                            <div style="display:flex; gap:10px; align-items:center;">
                                <input type="text" id="cust-welcome-image" required style="flex:1;">
                                <input type="file" id="upload-welcome-img" accept="image/*" style="display:none;" onchange="handleImageUpload(event, 'cust-welcome-image')">
                                <button type="button" class="btn btn-outline btn-small" onclick="document.getElementById('upload-welcome-img').click()" style="padding:8px 12px; font-size:0.72rem; white-space:nowrap; border-radius:0px;">
                                    <i class="fa-solid fa-upload"></i> Upload Image
                                </button>
                            </div>
                        </div>
                        <div class="form-group">
                            <label>Experience Years (e.g. 12+)</label>
                            <input type="text" id="cust-welcome-exp-years" required style="width: 30%;">
                        </div>
                        <button type="submit" class="btn btn-gold btn-small">Save Welcome Changes</button>
                    </form>
                </div>
            </div>

            <!-- MASTERPIECES CUSTOMIZATION -->
            <div class="bg-creamy-light p-25 m-top-40" style="padding: 25px; border-radius: var(--border-radius); border: 1px solid var(--gray-light);">
                <h4 style="margin-bottom:15px; color:var(--burgundy-dark); border-bottom:1px solid var(--gold); padding-bottom:5px;">Masterpieces Card Settings</h4>
                <div class="grid grid-3col gap-20">
                    <!-- CARD 1 -->
                    <div style="background:var(--cream); padding:15px; border:1px solid var(--gray-light);">
                        <h5>Card 1 (Bridal Mehndi)</h5>
                        <div class="form-group m-top-10">
                            <label>Title</label>
                            <input type="text" id="cust-card1-title" required>
                        </div>
                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="cust-card1-desc" rows="2" required></textarea>
                        </div>
                        <div class="form-group">
                            <label>Image Path / URL</label>
                            <div style="display:flex; gap:10px; align-items:center;">
                                <input type="text" id="cust-card1-image" required style="flex:1;">
                                <input type="file" id="upload-card1-img" accept="image/*" style="display:none;" onchange="handleImageUpload(event, 'cust-card1-image')">
                                <button type="button" class="btn btn-outline btn-small" onclick="document.getElementById('upload-card1-img').click()" style="padding:8px 12px; font-size:0.72rem; white-space:nowrap; border-radius:0px;">
                                    <i class="fa-solid fa-upload"></i> Upload
                                </button>
                            </div>
                        </div>
                    </div>
                    <!-- CARD 2 -->
                    <div style="background:var(--cream); padding:15px; border:1px solid var(--gray-light);">
                        <h5>Card 2 (Nail Extensions)</h5>
                        <div class="form-group m-top-10">
                            <label>Title</label>
                            <input type="text" id="cust-card2-title" required>
                        </div>
                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="cust-card2-desc" rows="2" required></textarea>
                        </div>
                        <div class="form-group">
                            <label>Image Path / URL</label>
                            <div style="display:flex; gap:10px; align-items:center;">
                                <input type="text" id="cust-card2-image" required style="flex:1;">
                                <input type="file" id="upload-card2-img" accept="image/*" style="display:none;" onchange="handleImageUpload(event, 'cust-card2-image')">
                                <button type="button" class="btn btn-outline btn-small" onclick="document.getElementById('upload-card2-img').click()" style="padding:8px 12px; font-size:0.72rem; white-space:nowrap; border-radius:0px;">
                                    <i class="fa-solid fa-upload"></i> Upload
                                </button>
                            </div>
                        </div>
                    </div>
                    <!-- CARD 3 -->
                    <div style="background:var(--cream); padding:15px; border:1px solid var(--gray-light);">
                        <h5>Card 3 (Professional Courses)</h5>
                        <div class="form-group m-top-10">
                            <label>Title</label>
                            <input type="text" id="cust-card3-title" required>
                        </div>
                        <div class="form-group">
                            <label>Description</label>
                            <textarea id="cust-card3-desc" rows="2" required></textarea>
                        </div>
                        <div class="form-group">
                            <label>Image Path / URL</label>
                            <div style="display:flex; gap:10px; align-items:center;">
                                <input type="text" id="cust-card3-image" required style="flex:1;">
                                <input type="file" id="upload-card3-img" accept="image/*" style="display:none;" onchange="handleImageUpload(event, 'cust-card3-image')">
                                <button type="button" class="btn btn-outline btn-small" onclick="document.getElementById('upload-card3-img').click()" style="padding:8px 12px; font-size:0.72rem; white-space:nowrap; border-radius:0px;">
                                    <i class="fa-solid fa-upload"></i> Upload
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
                <button type="button" class="btn btn-gold btn-small m-top-20" onclick="saveMasterpiecesCustomization()">Save Masterpieces Cards</button>
            </div>
        </div>
    `;
    dashboardContent.innerHTML = html;
    initializeDashboardTabs();
    
    // Pre-populate customizer fields
    setTimeout(() => {
        const content = JSON.parse(localStorage.getItem("vrunda_site_content")) || {
            hero: { subtitle: "", title: "", description: "", bgImage: "" },
            welcome: { subtitle: "", title: "", leadText: "", bodyText: "", image: "", experienceYears: "" },
            masterpieces: [
                { title: "", description: "", image: "" },
                { title: "", description: "", image: "" },
                { title: "", description: "", image: "" }
            ]
        };
        
        // Hero
        if(document.getElementById("cust-hero-subtitle")) document.getElementById("cust-hero-subtitle").value = content.hero.subtitle;
        if(document.getElementById("cust-hero-title")) document.getElementById("cust-hero-title").value = content.hero.title;
        if(document.getElementById("cust-hero-description")) document.getElementById("cust-hero-description").value = content.hero.description;
        if(document.getElementById("cust-hero-bg")) document.getElementById("cust-hero-bg").value = content.hero.bgImage;
        
        // Welcome
        if(document.getElementById("cust-welcome-subtitle")) document.getElementById("cust-welcome-subtitle").value = content.welcome.subtitle;
        if(document.getElementById("cust-welcome-title")) document.getElementById("cust-welcome-title").value = content.welcome.title;
        if(document.getElementById("cust-welcome-lead")) document.getElementById("cust-welcome-lead").value = content.welcome.leadText;
        if(document.getElementById("cust-welcome-body")) document.getElementById("cust-welcome-body").value = content.welcome.bodyText;
        if(document.getElementById("cust-welcome-image")) document.getElementById("cust-welcome-image").value = content.welcome.image;
        if(document.getElementById("cust-welcome-exp-years")) document.getElementById("cust-welcome-exp-years").value = content.welcome.experienceYears;
        
        // Masterpieces
        if(document.getElementById("cust-card1-title")) document.getElementById("cust-card1-title").value = content.masterpieces[0].title;
        if(document.getElementById("cust-card1-desc")) document.getElementById("cust-card1-desc").value = content.masterpieces[0].description;
        if(document.getElementById("cust-card1-image")) document.getElementById("cust-card1-image").value = content.masterpieces[0].image;
        
        if(document.getElementById("cust-card2-title")) document.getElementById("cust-card2-title").value = content.masterpieces[1].title;
        if(document.getElementById("cust-card2-desc")) document.getElementById("cust-card2-desc").value = content.masterpieces[1].description;
        if(document.getElementById("cust-card2-image")) document.getElementById("cust-card2-image").value = content.masterpieces[1].image;
        
        if(document.getElementById("cust-card3-title")) document.getElementById("cust-card3-title").value = content.masterpieces[2].title;
        if(document.getElementById("cust-card3-desc")) document.getElementById("cust-card3-desc").value = content.masterpieces[2].description;
        if(document.getElementById("cust-card3-image")) document.getElementById("cust-card3-image").value = content.masterpieces[2].image;

        // Populate Firebase settings if they exist
        const fbConfig = JSON.parse(localStorage.getItem("vrunda_firebase_config"));
        if (fbConfig) {
            if(document.getElementById("fb-api-key")) document.getElementById("fb-api-key").value = fbConfig.apiKey || "";
            if(document.getElementById("fb-auth-domain")) document.getElementById("fb-auth-domain").value = fbConfig.authDomain || "";
            if(document.getElementById("fb-firestore-db-id")) document.getElementById("fb-firestore-db-id").value = fbConfig.firestoreDatabaseId || "";
            if(document.getElementById("fb-project-id")) document.getElementById("fb-project-id").value = fbConfig.projectId || "";
            if(document.getElementById("fb-storage-bucket")) document.getElementById("fb-storage-bucket").value = fbConfig.storageBucket || "";
            if(document.getElementById("fb-app-id")) document.getElementById("fb-app-id").value = fbConfig.appId || "";
        }
        
        const fbStatus = document.getElementById("firebase-connection-status");
        if (fbStatus) {
            if (window.isFirebaseActive) {
                fbStatus.textContent = "Connected & Active ✅";
                fbStatus.style.color = "#3c763d";
            } else {
                fbStatus.textContent = "Not Connected ❌";
                fbStatus.style.color = "var(--burgundy)";
            }
        }
    }, 50);
};



// 3. STUDENT DASHBOARD VIEW
const renderStudentDashboard = (user) => {
    // Reload student data from DB in case attendance was updated
    const students = JSON.parse(localStorage.getItem("vrunda_students")) || [];
    const currentStudent = students.find(s => s.id === user.id) || user.studentData;
    const notices = JSON.parse(localStorage.getItem("vrunda_notices")) || [];
    
    const attPerc = Math.round((currentStudent.attendanceCount / currentStudent.totalDays) * 100) || 0;
    const requirementsMet = attPerc >= 80 && currentStudent.assignmentsCompleted >= 3;

    let html = `
        <div class="dash-tabs">
            <button class="dash-tab-btn active" data-panel="stud-course">My Class Tracker</button>
            <button class="dash-tab-btn" data-panel="stud-assignments">Submit Assignments</button>
            <button class="dash-tab-btn" data-panel="stud-notices">Academy Announcements</button>
            <button class="dash-tab-btn" data-panel="stud-certificate">Academic Diploma</button>
        </div>

        <!-- MY CLASS TRACKER -->
        <div class="dash-panel active" id="stud-course">
            <div class="grid grid-2col gap-30 items-center">
                <div class="bg-creamy-light p-25" style="padding:25px; border-radius:var(--border-radius); border: 1px solid var(--gold-light);">
                    <span class="course-cat text-gold">${currentStudent.course.includes("Mehndi") ? "Henna Artistry" : "Nail Tech Specialty"}</span>
                    <h3 style="font-size:1.6rem; margin-top:5px; margin-bottom:10px;">${currentStudent.course}</h3>
                    <hr class="separator-gold" style="margin: 15px 0;">
                    <p style="font-size:0.9rem;"><strong>Batch Timings:</strong> ${currentStudent.batch}</p>
                    <p style="font-size:0.9rem; margin-top:5px;"><strong>Course Status:</strong> In Progress</p>
                </div>
                
                <div class="bg-creamy-light p-25" style="padding:25px; border-radius:var(--border-radius); border: 1px solid var(--gold-light); text-align:center;">
                    <h4>My Attendance Meter</h4>
                    <h1 style="font-size:3.5rem; color:var(--burgundy-dark); font-family:var(--font-heading); margin: 10px 0 5px 0;">${attPerc}%</h1>
                    <div style="background:#e0e0e0; height:10px; border-radius:5px; width:80%; margin:0 auto 15px auto; overflow:hidden;">
                        <div style="background:var(--gold-dark); width:${attPerc}%; height:10px;"></div>
                    </div>
                    <p style="font-size:0.8rem; opacity:0.8;">Attended ${currentStudent.attendanceCount} out of ${currentStudent.totalDays} academic sessions.</p>
                    <p style="font-size:0.75rem; color:${attPerc >= 80 ? "#3c763d" : "#a94442"}; font-weight:700; margin-top:8px;">
                        ${attPerc >= 80 ? "✔ Attendance criteria satisfied for Diploma issuance (Min 80%)" : "✘ Attendance criteria pending for Diploma issuance (Min 80%)"}
                    </p>
                </div>
            </div>
        </div>

        <!-- ASSIGNMENTS SUBMISSION -->
        <div class="dash-panel" id="stud-assignments">
            <div class="grid grid-2col gap-30 items-start">
                <div class="bg-creamy-light p-25" style="padding:25px; border-radius:var(--border-radius); border: 1px solid var(--gray-light);">
                    <h4 style="margin-bottom:15px;">File Assignment Entry</h4>
                    <form id="studAssignmentForm" onsubmit="submitAssignment(event, ${currentStudent.id})">
                        <div class="form-group">
                            <label>Assignment Objective Title</label>
                            <input type="text" id="ass-title" required placeholder="e.g. Symmetrical Mandalas">
                        </div>
                        <div class="form-group">
                            <label>Submission Attachments / Text Link</label>
                            <input type="text" id="ass-link" required placeholder="Upload photo URL or write text reference">
                        </div>
                        <div class="form-group">
                            <label>Notes to Evaluator (Optional)</label>
                            <textarea id="ass-notes" rows="2" placeholder="Write any specific issues faced..."></textarea>
                        </div>
                        <button type="submit" class="btn btn-gold btn-small">Send Work Package</button>
                    </form>
                </div>
                
                <div>
                    <h4 style="margin-bottom:15px;">My Assignments Dashboard</h4>
                    <div class="table-wrapper">
                        <table class="dash-table">
                            <thead>
                                <tr>
                                    <th>Objective Topic</th>
                                    <th>Grading Status</th>
                                    <th>Evaluator Score</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${currentStudent.assignments.map(ass => `
                                    <tr>
                                        <td><strong>${ass.title}</strong></td>
                                        <td><span class="status-badge ${ass.status === "Graded" ? "approved" : "pending"}">${ass.status}</span></td>
                                        <td><strong>${ass.score}</strong></td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>

        <!-- NOTICE BOARD -->
        <div class="dash-panel" id="stud-notices">
            <h3 style="margin-bottom:15px;">Academy Announcements</h3>
            <div class="notice-list">
                ${notices.map(not => `
                    <div class="notice-item ${not.urgent ? "urgent" : ""}">
                        <div class="notice-meta">
                            <span>Posted by: <strong>${not.sender}</strong></span>
                            <span>Date: ${not.date}</span>
                        </div>
                        <h4>${not.title} ${not.urgent ? `<span style="background:#a94442; color:#fff; font-size:0.6rem; padding: 2px 6px; border-radius:10px; margin-left:8px;">IMPORTANT</span>` : ""}</h4>
                        <p>${not.content}</p>
                    </div>
                `).join("")}
            </div>
        </div>

        <!-- CERTIFICATE DOWNLOAD -->
        <div class="dash-panel" id="stud-certificate">
            <h3 class="text-center" style="margin-bottom: 15px;">Professional ISO Diploma Status</h3>
            ${requirementsMet ? `
                <div class="text-center bg-creamy-light p-20" style="padding:20px; border-radius: var(--border-radius); margin-bottom:20px;">
                    <p style="color:#3c763d; font-weight:700; font-size:1.1rem;"><i class="fa-solid fa-circle-check"></i> Academic Requirements Completed!</p>
                    <p style="font-size:0.9rem; margin-top:5px;">You have achieved ${attPerc}% attendance and cleared ${currentStudent.assignmentsCompleted} graded projects. Your diploma has been generated below.</p>
                </div>
                <div class="certificate-preview-card" id="studentCertCard">
                    <div class="cert-border-accent"></div>
                    <div class="cert-header">
                        <h3>VRUNDA LOHAR STUDIO & ACADEMY</h3>
                        <p style="font-size:0.75rem; letter-spacing:3px; opacity:0.8; margin-top:5px;">AN ISO 9001:2015 CERTIFIED COSMETOLOGY ACADEMY</p>
                    </div>
                    
                    <h1 class="cert-title">Diploma of Mastery</h1>
                    <p style="font-size:0.9rem; opacity:0.9; margin:15px 0 5px 0;">This official parchment certifies that</p>
                    <h2 class="cert-recipient" id="cert-name">${currentStudent.name}</h2>
                    <p style="font-size:0.9rem; opacity:0.9; max-width:450px; margin:0 auto;">has successfully completed all prescribed courses and practical exams to qualify as a certified specialist in</p>
                    <h3 style="color:var(--gold-dark); font-size:1.35rem; margin-top:15px;">${currentStudent.course}</h3>
                    
                    <div class="cert-signature">
                        <p>Vrunda Lohar</p>
                        <hr style="width:120px; margin:5px auto; border-color:var(--gold);">
                        <span style="font-size:0.75rem; font-style:normal; font-family:var(--font-body); opacity:0.8;">Academy Chancellor</span>
                    </div>
                    
                    <div style="font-size:0.65rem; opacity:0.7; margin-top:25px;">
                        Enrollment ID: VL-REG-${currentStudent.id} | Issue Date: ${new Date().toISOString().split('T')[0]}
                    </div>
                </div>
                <div class="text-center m-top-30">
                    <button class="btn btn-gold" onclick="window.print()"><i class="fa-solid fa-print"></i> Print Official Diploma</button>
                </div>
            ` : `
                <div class="bg-creamy-light p-30 text-center" style="padding:40px; border-radius: var(--border-radius); border: 1px dashed var(--burgundy-light);">
                    <i class="fa-solid fa-circle-exclamation text-gold" style="font-size:3rem; margin-bottom:15px;"></i>
                    <h4>Diploma Generation Locked</h4>
                    <p class="m-top-15" style="max-width:500px; margin-left:auto; margin-right:auto; font-size:0.92rem;">Your official ISO diploma will be unlocked as soon as you meet the graduation thresholds. Work with your mentors to fulfill missing elements.</p>
                    <div class="m-top-30" style="display:inline-flex; flex-direction:column; text-align:left; gap:10px; background:var(--cream); padding:20px; border-radius:var(--border-radius); border:1px solid var(--gray-light);">
                        <span><strong>Graduation Requirements Progress:</strong></span>
                        <span style="color:${attPerc >= 80 ? '#3c763d' : '#a94442'}; font-weight:600;">
                            ${attPerc >= 80 ? '✔' : '✘'} Class Attendance: ${attPerc}% / 80% Min threshold
                        </span>
                        <span style="color:${currentStudent.assignmentsCompleted >= 3 ? '#3c763d' : '#a94442'}; font-weight:600;">
                            ${currentStudent.assignmentsCompleted >= 3 ? '✔' : '✘'} Graded Assignments: ${currentStudent.assignmentsCompleted} / 3 Completed
                        </span>
                    </div>
                </div>
            `}
        </div>
    `;
    dashboardContent.innerHTML = html;
    initializeDashboardTabs();
};

// 4. STAFF DASHBOARD VIEW
const renderStaffDashboard = (user) => {
    const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
    const leaves = JSON.parse(localStorage.getItem("vrunda_leaves")) || [];
    const notices = JSON.parse(localStorage.getItem("vrunda_notices")) || [];
    
    // Filter appointments for this staff/artist (claimed by user.name)
    const myAssignments = appointments.filter(a => a.artist === user.name);
    // Unclaimed/available bookings (artist is empty, "Assign Artist", or "Any Available")
    const availableBookings = appointments.filter(a => !a.artist || a.artist === "Assign Artist" || a.artist === "" || a.artist === "Any Available");
    // Leaves for this staff member
    const myLeaves = leaves.filter(l => l.staffName === user.name);

    let html = `
        <div class="dash-tabs">
            <button class="dash-tab-btn active" data-panel="staff-assignments">My Assignments (${myAssignments.length})</button>
            <button class="dash-tab-btn" data-panel="staff-claim">Claim Bookings (${availableBookings.length})</button>
            <button class="dash-tab-btn" data-panel="staff-leaves">Leave Request & Tracker</button>
            <button class="dash-tab-btn" data-panel="staff-notices">Academy Announcements</button>
        </div>

        <!-- MY ASSIGNMENTS PANEL -->
        <div class="dash-panel active" id="staff-assignments">
            <h3 style="margin-bottom: 15px;">My Active Assignments</h3>
            <div class="table-wrapper">
                <table class="dash-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Client Name</th>
                            <th>Service Category</th>
                            <th>Selected Package</th>
                            <th>Date & Time</th>
                            <th>Status</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${myAssignments.length === 0 ? `<tr><td colspan="7" class="text-center">No active assignments claimed.</td></tr>` : myAssignments.map(app => `
                            <tr>
                                <td>#${app.id.toString().slice(-4)}</td>
                                <td><strong>${app.clientName}</strong><br><span style="font-size:0.75rem; opacity:0.7">${app.clientPhone}</span></td>
                                <td>${app.category}</td>
                                <td>${app.package}</td>
                                <td>${app.date} <br> <span style="font-size:0.78rem; font-weight:600">${formatTo12Hr(app.time)}</span></td>
                                <td><span class="status-badge ${app.status.toLowerCase()}">${app.status}</span></td>
                                <td>
                                    ${app.status !== "Cancelled" ? `
                                        <button class="btn btn-outline btn-small" style="padding: 4px 10px; font-size: 0.72rem; border-radius:4px; color:var(--burgundy); border-color:var(--burgundy);" onclick="cancelAppointmentByStaff(${app.id})">Cancel Booking</button>
                                    ` : ""}
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        </div>

        <!-- CLAIM BOOKINGS PANEL -->
        <div class="dash-panel" id="staff-claim">
            <h3 style="margin-bottom: 15px;">Available Bookings to Claim</h3>
            <div class="table-wrapper">
                <table class="dash-table">
                    <thead>
                        <tr>
                            <th>ID</th>
                            <th>Client Name</th>
                            <th>Service Category</th>
                            <th>Selected Package</th>
                            <th>Date & Time</th>
                            <th>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        ${availableBookings.length === 0 ? `<tr><td colspan="6" class="text-center">No available bookings to claim.</td></tr>` : availableBookings.map(app => `
                            <tr>
                                <td>#${app.id.toString().slice(-4)}</td>
                                <td><strong>${app.clientName}</strong></td>
                                <td>${app.category}</td>
                                <td>${app.package}</td>
                                <td>${app.date} <br> <span style="font-size:0.78rem; font-weight:600">${formatTo12Hr(app.time)}</span></td>
                                <td>
                                    <button class="btn btn-gold btn-small" style="padding: 4px 10px; font-size: 0.72rem; border-radius:4px;" onclick="claimAppointment(${app.id}, '${user.name}')">Claim Booking</button>
                                </td>
                            </tr>
                        `).join("")}
                    </tbody>
                </table>
            </div>
        </div>

        <!-- LEAVE REQUEST & TRACKER PANEL -->
        <div class="dash-panel" id="staff-leaves">
            <div class="grid grid-2col gap-30 items-start">
                <div class="bg-creamy-light p-25" style="padding:25px; border-radius:var(--border-radius); border: 1px solid var(--gray-light);">
                    <h4 style="margin-bottom: 15px;">Request Time-off / Leave</h4>
                    <form id="staffRequestLeaveForm" onsubmit="staffRequestLeave(event, '${user.name}')">
                        <div class="form-group">
                            <label>Requested Date</label>
                            <input type="date" id="lv-date" required>
                        </div>
                        <div class="form-group">
                            <label>Reason / Justification</label>
                            <textarea id="lv-reason" rows="3" required placeholder="Reason for leave request..."></textarea>
                        </div>
                        <button type="submit" class="btn btn-gold btn-small">Submit Leave Request</button>
                    </form>
                </div>
                <div>
                    <h4 style="margin-bottom: 15px;">My Leave Status History</h4>
                    <div class="table-wrapper">
                        <table class="dash-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Reason</th>
                                    <th>Status</th>
                                </tr>
                            </thead>
                            <tbody>
                                ${myLeaves.length === 0 ? `<tr><td colspan="3" class="text-center">No leave requests found.</td></tr>` : myLeaves.map(lv => `
                                    <tr>
                                        <td>${lv.date}</td>
                                        <td>${lv.reason}</td>
                                        <td><span class="status-badge ${lv.status.toLowerCase()}">${lv.status}</span></td>
                                    </tr>
                                `).join("")}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>

        <!-- NOTICE BOARD PANEL -->
        <div class="dash-panel" id="staff-notices">
            <h3 style="margin-bottom:15px;">Academy & Staff Announcements</h3>
            <div class="notice-list">
                ${notices.length === 0 ? `<p class="text-center">No active notices.</p>` : notices.map(not => `
                    <div class="notice-item ${not.urgent ? "urgent" : ""}">
                        <div class="notice-meta">
                            <span>Posted by: <strong>${not.sender}</strong></span>
                            <span>Date: ${not.date}</span>
                        </div>
                        <h4>${not.title} ${not.urgent ? `<span style="background:#a94442; color:#fff; font-size:0.6rem; padding: 2px 6px; border-radius:10px; margin-left:8px;">IMPORTANT</span>` : ""}</h4>
                        <p>${not.content}</p>
                    </div>
                `).join("")}
            </div>
        </div>
    `;
    dashboardContent.innerHTML = html;
    initializeDashboardTabs();
};

// ==========================================
// ADMIN CONTROLLER SUB-ROUTINES (ONCLICK)
// ==========================================

window.updateAppointmentStatus = (id, newStatus) => {
    const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
    const appIndex = appointments.findIndex(a => a.id === id);
    
    if (appIndex !== -1) {
        appointments[appIndex].status = newStatus;
        localStorage.setItem("vrunda_appointments", JSON.stringify(appointments));
        
        const session = JSON.parse(localStorage.getItem("vrunda_session"));
        if (session) {
            renderDashboard(session);
        } else {
            renderAdminDashboard();
        }
    }
};

window.deleteAppointment = (id) => {
    if (!confirm("Are you sure you want to completely delete this booking?")) {
        return;
    }
    const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
    const filtered = appointments.filter(a => a.id !== id);
    localStorage.setItem("vrunda_appointments", JSON.stringify(filtered));
    
    const session = JSON.parse(localStorage.getItem("vrunda_session"));
    if (session) {
        renderDashboard(session);
    } else {
        renderAdminDashboard();
    }
    alert("Booking deleted successfully.");
};

window.toggleAddStudentForm = () => {
    const form = document.getElementById("add-student-form-container");
    form.classList.toggle("hide");
};

window.adminRegisterStudent = (e) => {
    e.preventDefault();
    const name = document.getElementById("stud-add-name").value;
    const email = document.getElementById("stud-add-email").value;
    const passcode = document.getElementById("stud-add-passcode").value.trim();
    const course = document.getElementById("stud-add-course").value;
    const batch = document.getElementById("stud-add-batch").value;
    
    const students = JSON.parse(localStorage.getItem("vrunda_students")) || [];
    
    // Create student account
    const newStudent = {
        id: Date.now(),
        name,
        email,
        password: "student123", // fallback
        passcode,
        course,
        batch,
        attendanceCount: 0,
        totalDays: 1,
        assignmentsCompleted: 0,
        assignmentsTotal: 0,
        assignments: []
    };
    
    students.push(newStudent);
    localStorage.setItem("vrunda_students", JSON.stringify(students));
    
    // Clear and hide form
    document.getElementById("adminAddStudentForm").reset();
    document.getElementById("add-student-form-container").classList.add("hide");
    
    // Rerender
    renderAdminDashboard();
    alert(`Account created successfully for ${name}. Code key: ${passcode}`);
};

window.updateStudentPasscode = (id, passcode) => {
    const students = JSON.parse(localStorage.getItem("vrunda_students")) || [];
    const idx = students.findIndex(s => s.id === id);
    if (idx !== -1) {
        students[idx].passcode = passcode.trim();
        localStorage.setItem("vrunda_students", JSON.stringify(students));
        
        // Refresh dashboard
        const session = JSON.parse(localStorage.getItem("vrunda_session"));
        if (session) {
            renderDashboard(session);
        } else {
            renderAdminDashboard();
        }
    }
};

window.deleteStudent = (id) => {
    if (!confirm("Are you sure you want to permanently delete this student account?")) {
        return;
    }
    const students = JSON.parse(localStorage.getItem("vrunda_students")) || [];
    const filtered = students.filter(s => s.id !== id);
    localStorage.setItem("vrunda_students", JSON.stringify(filtered));
    
    // Refresh dashboard
    const session = JSON.parse(localStorage.getItem("vrunda_session"));
    if (session) {
        renderDashboard(session);
    } else {
        renderAdminDashboard();
    }
    alert("Student account deleted successfully.");
};

window.logAttendance = (studentId, status) => {
    const students = JSON.parse(localStorage.getItem("vrunda_students")) || [];
    const sIdx = students.findIndex(s => s.id === studentId);
    
    if (sIdx !== -1) {
        students[sIdx].totalDays += 1;
        if (status === "present") {
            students[sIdx].attendanceCount += 1;
        }
        localStorage.setItem("vrunda_students", JSON.stringify(students));
        renderAdminDashboard();
    }
};

window.toggleNoticeForm = () => {
    const form = document.getElementById("add-notice-container");
    form.classList.toggle("hide");
};

window.adminPostNotice = (e) => {
    e.preventDefault();
    const title = document.getElementById("not-title").value;
    const content = document.getElementById("not-content").value;
    const urgent = document.getElementById("not-urgent").checked;
    
    const notices = JSON.parse(localStorage.getItem("vrunda_notices")) || [];
    const newNotice = {
        id: Date.now(),
        title,
        content,
        date: new Date().toISOString().split("T")[0],
        sender: "Admin",
        urgent
    };
    
    notices.unshift(newNotice); // add to front
    localStorage.setItem("vrunda_notices", JSON.stringify(notices));
    
    document.getElementById("adminPostNoticeForm").reset();
    document.getElementById("add-notice-container").classList.add("hide");
    
    renderAdminDashboard();
    alert("Notice broadcasted successfully to all portal noticeboards.");
};



window.updateLeaveStatus = (id, newStatus) => {
    const leaves = JSON.parse(localStorage.getItem("vrunda_leaves")) || [];
    const lvIdx = leaves.findIndex(l => l.id === id);
    
    if (lvIdx !== -1) {
        leaves[lvIdx].status = newStatus;
        localStorage.setItem("vrunda_leaves", JSON.stringify(leaves));
        renderAdminDashboard();
    }
};


// ==========================================
// STAFF CONTROLLER SUB-ROUTINES (ONCLICK)
// ==========================================

window.staffRequestLeave = (e, staffName) => {
    e.preventDefault();
    const date = document.getElementById("lv-date").value;
    const reason = document.getElementById("lv-reason").value;
    
    const leaves = JSON.parse(localStorage.getItem("vrunda_leaves")) || [];
    const newRequest = {
        id: Date.now(),
        staffName,
        date,
        reason,
        status: "Pending"
    };
    
    leaves.push(newRequest);
    localStorage.setItem("vrunda_leaves", JSON.stringify(leaves));
    
    document.getElementById("staffRequestLeaveForm").reset();
    
    // Rerender
    const session = JSON.parse(localStorage.getItem("vrunda_session"));
    renderStaffDashboard(session);
    alert("Leave request submitted successfully. Awaiting administrator approval.");
};


// ==========================================
// STUDENT CONTROLLER SUB-ROUTINES (ONCLICK)
// ==========================================

window.submitAssignment = (e, studentId) => {
    e.preventDefault();
    const title = document.getElementById("ass-title").value;
    const link = document.getElementById("ass-link").value;
    const notes = document.getElementById("ass-notes").value;
    
    const students = JSON.parse(localStorage.getItem("vrunda_students")) || [];
    const sIdx = students.findIndex(s => s.id === studentId);
    
    if (sIdx !== -1) {
        // Add assignment
        const newAss = {
            title,
            status: "Submitted",
            score: "Pending Review"
        };
        
        students[sIdx].assignmentsTotal += 1;
        students[sIdx].assignments.push(newAss);
        localStorage.setItem("vrunda_students", JSON.stringify(students));
        
        document.getElementById("studAssignmentForm").reset();
        
        // Update session
        const session = JSON.parse(localStorage.getItem("vrunda_session"));
        session.studentData = students[sIdx];
        localStorage.setItem("vrunda_session", JSON.stringify(session));
        
        renderStudentDashboard(session);
        alert("Assignment submitted successfully. Instructors will grade it shortly.");
    }
};

// Claim Appointment by Staff Member
window.claimAppointment = (id, artistName) => {
    const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
    const appIndex = appointments.findIndex(a => a.id === id);
    
    if (appIndex !== -1) {
        appointments[appIndex].artist = artistName;
        localStorage.setItem("vrunda_appointments", JSON.stringify(appointments));
        
        // Refresh Staff Dashboard
        const session = JSON.parse(localStorage.getItem("vrunda_session"));
        if (session) {
            renderStaffDashboard(session);
        }
        alert("Booking claimed successfully! It has been moved to your active assignments table.");
    }
};

// Cancel Appointment by Staff Member (with reason and admin notification)
window.cancelAppointmentByStaff = (id) => {
    const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
    const appIndex = appointments.findIndex(a => a.id === id);
    
    if (appIndex !== -1) {
        const app = appointments[appIndex];
        const reason = prompt(`Please enter the reason for cancelling this booking (client: ${app.clientName}):`);
        
        if (!reason || !reason.trim()) {
            return; // Cancel cancelled
        }
        
        const session = JSON.parse(localStorage.getItem("vrunda_session")) || { name: "Staff Member" };
        
        // Update booking state
        app.status = "Cancelled";
        app.cancelReason = reason.trim();
        app.cancelledBy = `Staff (${session.name})`;
        
        // Write to appointments database
        localStorage.setItem("vrunda_appointments", JSON.stringify(appointments));
        
        // Automatically publish an urgent System Notice to trigger real-time & persistent admin notification
        const notices = JSON.parse(localStorage.getItem("vrunda_notices")) || [];
        const newNotice = {
            id: Date.now(),
            title: `⚠️ Booking Cancelled by ${session.name}`,
            content: `Booking #${app.id.toString().slice(-4)} for client "${app.clientName}" was cancelled by staff member "${session.name}". Reason: "${reason.trim()}".`,
            date: getLocalDateString(),
            sender: "System Alert",
            urgent: true
        };
        notices.unshift(newNotice);
        localStorage.setItem("vrunda_notices", JSON.stringify(notices));
        
        // Refresh Staff Dashboard UI
        renderStaffDashboard(session);
        
        alert("Booking cancelled successfully. The Admin has been notified.");
    }
};

// Real-Time Cross-Tab synchronization
window.addEventListener("storage", (e) => {
    if (e.key === "vrunda_site_content") {
        renderDynamicSiteContent();
    }
    if (e.key === "vrunda_appointments" || e.key === "vrunda_session") {
        const session = JSON.parse(localStorage.getItem("vrunda_session"));
        if (session) {
            // Re-render active dashboard
            const hash = window.location.hash || "#home";
            if (hash === "#portal") {
                renderDashboard(session);
            }
        }
    }
});

// Customizer Saving Handlers (CMS Editor)
window.saveHeroCustomization = (e) => {
    e.preventDefault();
    const content = JSON.parse(localStorage.getItem("vrunda_site_content"));
    content.hero.subtitle = document.getElementById("cust-hero-subtitle").value;
    content.hero.title = document.getElementById("cust-hero-title").value;
    content.hero.description = document.getElementById("cust-hero-description").value;
    content.hero.bgImage = document.getElementById("cust-hero-bg").value;
    
    localStorage.setItem("vrunda_site_content", JSON.stringify(content));
    renderDynamicSiteContent();
    alert("Hero Cover settings saved successfully! Live website updated.");
};

window.saveWelcomeCustomization = (e) => {
    e.preventDefault();
    const content = JSON.parse(localStorage.getItem("vrunda_site_content"));
    content.welcome.subtitle = document.getElementById("cust-welcome-subtitle").value;
    content.welcome.title = document.getElementById("cust-welcome-title").value;
    content.welcome.leadText = document.getElementById("cust-welcome-lead").value;
    content.welcome.bodyText = document.getElementById("cust-welcome-body").value;
    content.welcome.image = document.getElementById("cust-welcome-image").value;
    content.welcome.experienceYears = document.getElementById("cust-welcome-exp-years").value;
    
    localStorage.setItem("vrunda_site_content", JSON.stringify(content));
    renderDynamicSiteContent();
    alert("Welcome Founder Profile settings saved successfully! Live website updated.");
};

window.saveMasterpiecesCustomization = () => {
    const content = JSON.parse(localStorage.getItem("vrunda_site_content"));
    content.masterpieces[0].title = document.getElementById("cust-card1-title").value;
    content.masterpieces[0].description = document.getElementById("cust-card1-desc").value;
    content.masterpieces[0].image = document.getElementById("cust-card1-image").value;
    
    content.masterpieces[1].title = document.getElementById("cust-card2-title").value;
    content.masterpieces[1].description = document.getElementById("cust-card2-desc").value;
    content.masterpieces[1].image = document.getElementById("cust-card2-image").value;
    
    content.masterpieces[2].title = document.getElementById("cust-card3-title").value;
    content.masterpieces[2].description = document.getElementById("cust-card3-desc").value;
    content.masterpieces[2].image = document.getElementById("cust-card3-image").value;
    
    localStorage.setItem("vrunda_site_content", JSON.stringify(content));
    renderDynamicSiteContent();
    alert("Masterpieces cards configuration saved successfully! Live website updated.");
};

// Auto-refresh checker for active portals (checks every 3 seconds)
window.lastAppsStr = localStorage.getItem("vrunda_appointments");
window.lastInqsStr = localStorage.getItem("vrunda_inquiries");

window.playLuxuryChime = () => {
    try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        if (!AudioContext) return;
        const ctx = new AudioContext();
        
        // Tone 1: High crisp gold chime (E6)
        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = "sine";
        osc1.frequency.setValueAtTime(1318.51, ctx.currentTime);
        gain1.gain.setValueAtTime(0.15, ctx.currentTime);
        gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.2);
        osc1.connect(gain1);
        gain1.connect(ctx.destination);
        osc1.start();
        osc1.stop(ctx.currentTime + 1.2);

        // Tone 2: Harmonious resonance (A6) 150ms later
        setTimeout(() => {
            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.type = "sine";
            osc2.frequency.setValueAtTime(1760.00, ctx.currentTime);
            gain2.gain.setValueAtTime(0.12, ctx.currentTime);
            gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.5);
            osc2.connect(gain2);
            gain2.connect(ctx.destination);
            osc2.start();
            osc2.stop(ctx.currentTime + 1.5);
        }, 150);
    } catch (e) {}
};

window.showPortalNotification = (title, message) => {
    window.playLuxuryChime();
    
    const container = document.createElement("div");
    container.className = "portal-notification";
    container.innerHTML = `
        <div style="background:var(--gold-dark); width:40px; height:40px; border-radius:50%; display:flex; align-items:center; justify-content:center; color:#fff; flex-shrink:0;">
            <i class="fa-regular fa-bell" style="font-size:1.1rem;"></i>
        </div>
        <div>
            <h4 style="font-family:'Playfair Display', serif; font-size:1rem; margin:0 0 3px 0; color:var(--burgundy-dark); font-weight:700;">${title}</h4>
            <p style="font-size:0.82rem; margin:0; opacity:0.9; line-height:1.3;">${message}</p>
        </div>
    `;
    
    document.body.appendChild(container);
    
    setTimeout(() => {
        container.classList.add("portal-notification-exit");
        setTimeout(() => {
            container.remove();
        }, 500);
    }, 5500);
};

const isEmpty = (data) => {
    if (!data) return true;
    if (Array.isArray(data)) return data.length === 0;
    if (typeof data === "object") return Object.keys(data).length === 0;
    return false;
};

setInterval(() => {
    const hash = window.location.hash || "#home";
    const session = JSON.parse(localStorage.getItem("vrunda_session"));
    
    // Only poll when inside the active portal dashboard
    if (hash !== "#portal" || !session) return;
    
    if (!window.isFirebaseActive) {
        // Poll from REST cloud store to sync across devices/portals
        syncKeys.forEach(key => {
            window.pullFromCloud(key, (cloudData) => {
                if (cloudData && Array.isArray(cloudData)) {
                    let dataToSave = cloudData;
                    
                    // Automatically clean up past appointments
                    if (key === "vrunda_appointments") {
                        const todayStr = getLocalDateString();
                        const filtered = cloudData.filter(app => !app.date || app.date >= todayStr);
                        if (filtered.length !== cloudData.length) {
                            dataToSave = filtered;
                            window.pushToCloud(key, filtered);
                        }
                    }
                    
                    const localDataStr = localStorage.getItem(key);
                    const cloudDataStr = JSON.stringify(dataToSave);
                    if (localDataStr !== cloudDataStr) {
                        // Check if we are logged in and new items were added to trigger a chime & notification
                        try {
                            const localData = JSON.parse(localDataStr) || [];
                            if (Array.isArray(localData) && Array.isArray(dataToSave) && dataToSave.length > localData.length) {
                                const newItems = dataToSave.slice(localData.length);
                                newItems.forEach(item => {
                                    if (key === "vrunda_inquiries") {
                                        window.showPortalNotification("New Course Inquiry", `${item.name} inquired for ${item.course}`);
                                    } else if (key === "vrunda_appointments") {
                                        window.showPortalNotification("New Appointment Booking", `${item.clientName} booked ${item.package}`);
                                    }
                                });
                            }
                        } catch(e) {}

                        window.isCloudSyncing = true;
                        localStorage.setItem(key, cloudDataStr);
                        window.isCloudSyncing = false;
                        
                        window.lastAppsStr = localStorage.getItem("vrunda_appointments");
                        window.lastInqsStr = localStorage.getItem("vrunda_inquiries");
                        renderDashboard(session);
                    }
                }
            });
        });
    } else {
        // Standard local checker for Firebase's real-time events on same tab
        const currentAppsStr = localStorage.getItem("vrunda_appointments");
        const currentInqsStr = localStorage.getItem("vrunda_inquiries");
        if (window.lastAppsStr !== currentAppsStr || window.lastInqsStr !== currentInqsStr) {
            window.lastAppsStr = currentAppsStr;
            window.lastInqsStr = currentInqsStr;
            renderDashboard(session);
        }
    }
}, 20000);

// Unified student enrollment from appointment booking handler
window.enrollFromBooking = (id) => {
    const appointments = JSON.parse(localStorage.getItem("vrunda_appointments")) || [];
    const students = JSON.parse(localStorage.getItem("vrunda_students")) || [];
    const appIndex = appointments.findIndex(a => a.id === id);
    
    if (appIndex !== -1) {
        const app = appointments[appIndex];
        const newStudent = {
            id: Date.now(),
            name: app.clientName,
            email: app.email || (app.clientPhone.replace(/\s+/g, '') + "@vrunda.com"),
            course: app.package,
            batch: app.time,
            attendanceCount: 0,
            totalDays: 20,
            assignmentsCompleted: 0,
            assignmentsTotal: 3,
            homework: []
        };
        students.push(newStudent);
        localStorage.setItem("vrunda_students", JSON.stringify(students));
        
        // Update appointment status to Enrolled
        appointments[appIndex].status = "Enrolled";
        localStorage.setItem("vrunda_appointments", JSON.stringify(appointments));
        
        renderAdminDashboard();
        alert(`Student ${app.clientName} has been enrolled successfully! A student account has been generated.`);
    }
};

// Firebase configuration save handler
window.saveFirebaseConfig = (e) => {
    e.preventDefault();
    const config = {
        apiKey: document.getElementById("fb-api-key").value.trim(),
        authDomain: document.getElementById("fb-auth-domain").value.trim(),
        firestoreDatabaseId: document.getElementById("fb-firestore-db-id").value.trim(),
        projectId: document.getElementById("fb-project-id").value.trim(),
        storageBucket: document.getElementById("fb-storage-bucket").value.trim(),
        appId: document.getElementById("fb-app-id").value.trim()
    };
    
    localStorage.setItem("vrunda_firebase_config", JSON.stringify(config));
    alert("Firebase configurations saved successfully! The page will now reload to apply credentials.");
    window.location.reload();
};

// Image file upload handler using Firebase Storage
window.handleImageUpload = (event, targetInputId) => {
    const file = event.target.files[0];
    if (!file) return;
    
    if (!window.isFirebaseActive) {
        alert("Please configure and connect Firebase settings first to enable direct image uploads!");
        return;
    }
    
    const targetInput = document.getElementById(targetInputId);
    const uploadBtn = event.target.nextElementSibling;
    const originalText = uploadBtn ? uploadBtn.innerHTML : "Upload";
    
    if (uploadBtn) {
        uploadBtn.disabled = true;
        uploadBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Uploading...';
    }
    
    // Upload image file to Firebase Storage
    const storageRef = firebase.storage().ref();
    const fileRef = storageRef.child(`vrunda_studio_images/${Date.now()}_${file.name}`);
    
    fileRef.put(file).then(snapshot => {
        return snapshot.ref.getDownloadURL();
    }).then(downloadURL => {
        targetInput.value = downloadURL;
        alert("Image uploaded successfully to Firebase Storage!");
        if (uploadBtn) {
            uploadBtn.disabled = false;
            uploadBtn.innerHTML = '<i class="fa-solid fa-check"></i> Done';
            setTimeout(() => { uploadBtn.innerHTML = originalText; }, 2000);
        }
    }).catch(error => {
        console.error("Firebase Storage Upload Error:", error);
        alert("Error uploading image: " + error.message);
        if (uploadBtn) {
            uploadBtn.disabled = false;
            uploadBtn.innerHTML = originalText;
        }
    });
};
