// Wait for the DOM and PandaBridge to be ready
document.addEventListener('DOMContentLoaded', () => {
    PandaBridge.init(() => {
        console.log("PandaSuite Bridge Initialized successfully.");
        
        // Signal to PandaSuite that the component is fully loaded
        PandaBridge.send(PandaBridge.INITIALIZED);

        // Put any initialization functions here if they need to wait for the bridge
        // setupSettingsUI(); 
        // updateAuthUI(); 
        // etc...
    });
});
const el = (id) => document.getElementById(id);
let allSurahs = [], todayPrayers = null, userLat = null, userLon = null, salahPieChart = null;
let currentCalDate = new Date();

// ------------------------
// Theme & Settings
// ------------------------
function applyTheme(theme) {
    // Add a smooth fade transition for theme and background changes
    document.body.style.transition = "background-color 0.4s ease, color 0.4s ease, background-image 0.6s ease-in-out";
    
    const root = document.documentElement;
    root.className = (theme === "system") ? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "") : (theme === "dark" ? "dark" : "");
    const customBg = localStorage.getItem("customBg");
    document.body.style.backgroundImage = (customBg && customBg.trim() !== "") ? `url('${customBg}')` : "none";
}

const calculationMethods = {
    "MWL": 3, "ISNA": 2, "Egypt": 5, "Makkah": 4, "Karachi": 1,
    "Tehran": 7, "Jafari": 8, "Singapore": 11, "Turkey": 13, 
    "Russia": 14, "Moonsighting": 15, "Dubai": 16, "Malaysia": 17, 
    "Indonesia": 20, "Morocco": 21, "Custom (Set Angles)": 99
};

function toggleCustomSettings() {
    if(el("custom-angle-settings") && el("calc-method")) {
        // Use opacity for a smoother reveal instead of instant block/none if desired, but display is fine for now
        el("custom-angle-settings").style.display = el("calc-method").value === "99" ? "block" : "none";
    }
}

// ------------------------
// Adkhar Data
// ------------------------
const adkharData = {
    morning: [
        { id: 101, type:'morning', ar: "أَصْبَحْنَا وَأَصْبَحَ المُلْكُ للهِ", trans: "Asbahna wa-asbahal-mulku lillah", en: "We have reached the morning and unto Allah belongs all sovereignty." },
        { id: 102, type:'morning', ar: "اللَّهُمَّ بِكَ أَصْبَحْنَا، وَبِكَ أَمْسَيْنَا", trans: "Allahumma bika asbahna wa bika amsayna", en: "O Allah, by You we enter the morning and by You we enter the evening." }
    ],
    evening: [
        { id: 201, type:'evening', ar: "أَمْسَيْنَا وَأَمْسَى المُلْكُ للهِ وَالْحَمْدُ لِلَّهِ", trans: "Amsayna wa-amsayal-mulku lillah", en: "We have reached the evening and unto Allah belongs all sovereignty." },
        { id: 202, type:'evening', ar: "يَا حَيُّ يَا قَيُّومُ بِرَحْمَتِكَ أَسْتَغِيثُ", trans: "Ya Hayyu Ya Qayyum...", en: "O Ever Living, O Self-Subsisting, by Your mercy I seek help." }
    ],
    after: [
        { id: 301, type:'after', ar: "أَسْتَغْفِرُ الله (ثَلَاثاً)", trans: "Astaghfirullah (x3)", en: "I seek Allah's forgiveness (3 times)." },
        { id: 302, type:'after', ar: "اللَّهُمَّ أَنْتَ السَّلَامُ وَمِنْكَ السَّلَامُ", trans: "Allahumma Antas-Salam...", en: "O Allah, You are Peace and from You comes Peace." }
    ],
    sleep: [
        { id: 401, type:'sleep', ar: "بِاسْمِكَ اللّهُمَّ أَمُوتُ وَأَحْيَا", trans: "Bismika Allahumma amutu wa ahya", en: "In Your name, O Allah, I die and I live." }
    ]
};

// ------------------------
// General Bookmark Toggle
// ------------------------
let bookmarks = JSON.parse(localStorage.getItem("bookmarks")) || [];

function toggleBookmark(type, id, ar, en, meta = null) {
    const existingIndex = bookmarks.findIndex(b => b.type === type && b.id === id);
    if(existingIndex > -1) {
        bookmarks.splice(existingIndex, 1);
        // Smooth alert alternative could be added here in the future
        alert(`${type.charAt(0).toUpperCase() + type.slice(1)} removed from bookmarks.`);
    } else {
        bookmarks.push({ type, id, ar, en, meta, savedAt: Date.now() });
        alert(`${type.charAt(0).toUpperCase() + type.slice(1)} saved to bookmarks!`);
    }
    localStorage.setItem("bookmarks", JSON.stringify(bookmarks));
    renderBookmarks(); 
}

window.delBm = function(index) {
    bookmarks.splice(index, 1);
    localStorage.setItem("bookmarks", JSON.stringify(bookmarks));
    renderBookmarks();
}

function renderBookmarks() {
    if(!el("bookmarks-list")) return;
    el("bookmarks-list").innerHTML = bookmarks.length ? bookmarks.map((b, i) => {
        const safeType = b.type ? b.type : 'bookmark'; 
        
        let titleLine = `<b style="color:var(--accent)">${safeType.charAt(0).toUpperCase() + safeType.slice(1)}</b>`;
        let contentAr = `<p class="ar" style="font-size:1.6rem; margin:5px 0; direction: rtl; font-family: serif;">${b.ar || ''}</p>`;
        
        if (safeType === 'ayah') { titleLine = `<b style="color:var(--accent)">Quran Ayah: ${b.meta?.sName} (${b.meta?.aNum})</b>`; }
        if (safeType === 'post') { titleLine = `<b style="color:var(--accent)">Community Post: ${b.meta?.pTitle}</b>`; contentAr = ""; }
        if (safeType === 'asma') { titleLine = `<b style="color:var(--accent)">Name of Allah</b>`; }
        
        return `
            <div style="background:var(--card); padding:15px; border-radius:10px; margin-bottom:15px; border:1px solid var(--border)">
                ${titleLine}
                ${contentAr}
                <p style="font-size:0.95rem; margin-top:5px; color:var(--text);">${b.en || ''}</p>
                <button class="accent-btn" style="background:red; padding:6px 12px; margin-top:10px; width:auto; font-size:0.8rem;" onclick="delBm(${i})">Remove</button>
            </div>
        `;
    }).join("") : "<p style='color:var(--muted)'>No bookmarks yet. Click the 🔖 icon on content to save it here.</p>";
}

// ------------------------
// Community & Authentication (CLOUD POWERED)
// ------------------------
let currentUser = JSON.parse(localStorage.getItem("currentUser")) || null;
let communityPosts = []; 

// Your exact Firebase Config
const firebaseConfig = {
    apiKey: "AIzaSyAMuG4gGo_nfGrQP4v7FMmXFMdkcdqq-eA",
    authDomain: "islamic-app-85d6f.firebaseapp.com",
    projectId: "islamic-app-85d6f",
    storageBucket: "islamic-app-85d6f.firebasestorage.app",
    messagingSenderId: "610866151745",
    appId: "1:610866151745:web:50591832c3db33a07c21c0",
    measurementId: "G-HX43NDRVH0"
};

// Initialize Cloud Database Safely
let db;
try {
    if (!firebase.apps.length) {
        firebase.initializeApp(firebaseConfig);
    }
    db = firebase.firestore();
} catch (err) {
    console.error("Firebase Initialization Error:", err);
}

// Format the date like: Post 09/12/2023 19:23 GMT+1
function formatPostDate(timestamp) {
    if (!timestamp) return "";
    const d = new Date(timestamp);
    const day = d.getDate().toString().padStart(2, '0');
    const month = (d.getMonth() + 1).toString().padStart(2, '0');
    const year = d.getFullYear();
    const hours = d.getHours().toString().padStart(2, '0');
    const mins = d.getMinutes().toString().padStart(2, '0');
    
    const offset = -d.getTimezoneOffset() / 60;
    const gmt = "GMT" + (offset >= 0 ? "+" : "") + offset;
    
    return `Post ${day}/${month}/${year} ${hours}:${mins} ${gmt}`;
}

// Fetch posts from the cloud
async function fetchCommunityPosts() {
    if(!db) return;
    try {
        const snapshot = await db.collection("posts").orderBy("createdAt", "desc").get();
        communityPosts = snapshot.docs.map(doc => ({ firebaseId: doc.id, ...doc.data() }));
        renderCommunity();
    } catch(err) {
        console.error("Cloud fetch failed:", err);
        if(el("community-feed")) {
            el("community-feed").innerHTML = "<p style='color:red;'>Could not load posts. Check your internet connection or Firebase rules.</p>";
        }
    }
}
fetchCommunityPosts(); 

function loginUser() {
    const name = el("auth-username").value.trim();
    if(!name) return alert("Enter a username!");
    currentUser = { name, avatar: "" };
    localStorage.setItem("currentUser", JSON.stringify(currentUser));
    updateAuthUI();
}

function logoutUser() {
    currentUser = null;
    localStorage.removeItem("currentUser");
    updateAuthUI();
}

function uploadAvatar(e) {
    const file = e.target.files[0];
    if(!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement("canvas"); 
            const ctx = canvas.getContext("2d");
            const MAX = 150; 
            let width = img.width, height = img.height;
            if (width > height) { if (width > MAX) { height *= MAX / width; width = MAX; } } 
            else { if (height > MAX) { width *= MAX / height; height = MAX; } }
            canvas.width = width; canvas.height = height; ctx.drawImage(img, 0, 0, width, height);
            try { 
                currentUser.avatar = canvas.toDataURL("image/jpeg", 0.7); 
                localStorage.setItem("currentUser", JSON.stringify(currentUser)); 
                updateAuthUI(); 
                renderCommunity();
            } catch(error) { alert("Error: Image still too large."); }
        }; 
        img.src = ev.target.result;
    }; 
    reader.readAsDataURL(file);
}

function updateAuthUI() {
    if(!el("auth-view") || !el("profile-view")) return;
    if(currentUser) {
        el("auth-view").classList.add("hidden"); 
        el("profile-view").classList.remove("hidden");
        el("profile-name").textContent = currentUser.name;
        el("auth-status-text").textContent = `Logged in: @${currentUser.name}`;
        el("auth-status-text").style.color = "var(--accent)";
        if(el("profile-img")) {
            el("profile-img").src = currentUser.avatar || "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><circle cx='50' cy='50' r='50' fill='%235b4cff'/><text x='50' y='65' fill='white' font-size='40' text-anchor='middle'>👤</text></svg>";
        }
    } else {
        el("auth-view").classList.remove("hidden"); 
        el("profile-view").classList.add("hidden");
        el("auth-status-text").textContent = "Logged out";
        el("auth-status-text").style.color = "var(--muted)";
    }
}

function toggleAccountTab(id) {
    if(el("stats-view")) el("stats-view").style.display = id === 'stats-view' ? 'block' : 'none';
    if(el("bookmarks-view")) el("bookmarks-view").style.display = id === 'bookmarks-view' ? 'block' : 'none';
    if(id === 'bookmarks-view') renderBookmarks();
    if(id === 'stats-view') fetchAndAnalyzePunctuality();
}

// ------------------------
// Render Community Feed
// ------------------------
function renderCommunity() {
    if(!el("community-feed")) return;
    
    el("community-feed").innerHTML = `<ul style="list-style-type: none; padding: 0; margin: 0;">` + 
    communityPosts.map((p, i) => {
        let hasLiked = currentUser && p.likes && p.likes.includes(currentUser.name);
        
        let dateObj = new Date(p.createdAt);
        let dateString = isNaN(dateObj) ? "Unknown Date" : dateObj.toLocaleDateString() + " " + dateObj.toLocaleTimeString();

        // --- SMART ATTACHMENT LOGIC ---
        let fileAttachment = "";
        if (p.file) {
            let fileName = p.file.split('/').filter(Boolean).pop();
            try { fileName = decodeURIComponent(fileName); } catch(e){}
            
            if (fileName.length > 30 && !fileName.includes('.')) {
                fileName = "Attached File";
            }

            let isImage = /\.(jpg|jpeg|png|gif|webp)$/i.test(p.file);

            if (isImage) {
                fileAttachment = `
                <div style="margin: 10px 0;">
                    <a href="${p.file}" target="_blank" download="${fileName}" title="Click to download">
                        <img src="${p.file}" alt="${fileName}" style="max-width: 100%; max-height: 250px; border-radius: 8px; border: 1px solid var(--border); object-fit: contain; background: var(--card);">
                    </a>
                </div>`;
            } else {
                fileAttachment = `
                <div style="margin: 10px 0;">
                    <a href="${p.file}" target="_blank" download="${fileName}" style="display: inline-flex; align-items: center; gap: 8px; padding: 8px 12px; font-size: 0.9rem; color: var(--accent); background: var(--card); border: 1px solid var(--border); border-radius: 5px; text-decoration: none; word-break: break-word;">
                        📄 <b>${fileName}</b>
                    </a>
                </div>`;
            }
        }

        return `
        <li style="border-bottom: 1px solid var(--border); padding: 15px 0; position: relative;">
            <div style="padding-right: 40px;">
                <b style="font-size: 1.1rem; color: var(--accent);">${p.title}</b>
                <p style="margin: 5px 0; font-size: 1rem; color: var(--text);">${p.content}</p>
                
                ${fileAttachment}

                <small style="color: var(--muted); font-size: 0.85rem;">
                    @${p.author} • ${dateString}
                </small>
            </div>
            
            <div style="margin-top: 10px; font-size: 0.9rem;">
                <span style="cursor:pointer; margin-right: 15px;" onclick="likePost(${i})">${hasLiked ? "❤️" : "🤍"} ${p.likes ? p.likes.length : 0} Likes</span>
                <span style="cursor:pointer;" onclick="document.getElementById('reply-box-${i}').style.display='block'">💬 ${p.replies ? p.replies.length : 0} Replies</span>
            </div>

            <div id="reply-box-${i}" style="display:none; margin-top:10px;">
                <input type="text" id="reply-input-${i}" placeholder="Write a reply..." style="padding: 6px; border-radius: 5px; border: 1px solid var(--border); width: 70%;" class="search-bar">
                <button onclick="addReply(${i})" style="padding: 6px 12px; border-radius: 5px;" class="accent-btn">Reply</button>
            </div>

            <ul style="list-style-type: none; padding-left: 15px; margin-top: 10px; border-left: 2px solid var(--border);">
                ${(p.replies || []).map(r => `
                <li style="margin-top: 5px; font-size: 0.9rem;">
                    <b style="color:var(--text)">@${r.author}:</b> <span style="color:var(--muted)">${r.text}</span>
                </li>`).join("")}
            </ul>

            <button class="bm-btn-generic" style="position: absolute; right: 0; top: 12px; font-size: 1.2rem; background: transparent; border: none; cursor: pointer;" 
                onclick="toggleBookmark('post', '${p.firebaseId}', \`\`, \`${p.content.substring(0, 100)}...\`, {pTitle: \`${p.title}\`})">
                🔖
            </button>
        </li>
        `;
    }).join("") + `</ul>`;
}

// UPLOAD POST TO CLOUD
window.sendPost = async function() {
    const fileInput = document.querySelector("#post-file");
    const fileUrl = fileInput ? fileInput.value : null;

    if(!currentUser) return alert("You must log in to post!");
    if(!db) return alert("Database not connected. Check your internet connection.");
    
    const t = el("post-title").value.trim();
    const c = el("post-content").value.trim();
    
    if(t && c) {
       const newPost = {
            author: currentUser.name,
            avatar: currentUser.avatar || "",
            title: t,
            content: c,
            file: fileUrl || null,
            likes: [],
            replies: [],
            createdAt: Date.now()
        };
        
        try {
            const docRef = await db.collection("posts").add(newPost);
            newPost.firebaseId = docRef.id;
            communityPosts.unshift(newPost); // Add immediately to top of list
            
            // Clear inputs
            el("post-title").value = ""; 
            el("post-content").value = ""; 
            
            // Clear the Uploadcare widget
            if (typeof uploadcare !== 'undefined') {
                const widget = uploadcare.Widget('#post-file');
                if (widget) widget.value(null);
            }

            renderCommunity();
            
        } catch (e) { 
            console.error("Firebase Post Error:", e);
            alert("Failed to post! Firebase rejected the write. Please check your Firestore Rules."); 
        }
    } else {
        alert("Please enter a title and content!");
    }
}

// UPDATE CLOUD LIKES
window.likePost = async function(i) { 
    if(!currentUser) return alert("Log in to like posts!"); 
    if(!db) return;
    const post = communityPosts[i]; 
    if (!post.likes) post.likes = [];
    const index = post.likes.indexOf(currentUser.name); 
    
    (index === -1) ? post.likes.push(currentUser.name) : post.likes.splice(index, 1); 
    renderCommunity(); 
    
    try {
        await db.collection("posts").doc(post.firebaseId).update({ likes: post.likes });
    } catch(e) { console.error("Error updating likes", e); }
}

// UPDATE CLOUD REPLIES
window.addReply = async function(i) {
    if(!currentUser) return alert("Log in to reply!");
    if(!db) return;
    const text = el(`reply-input-${i}`).value.trim();
    if(text) {
        if (!communityPosts[i].replies) communityPosts[i].replies = [];
        communityPosts[i].replies.push({ author: currentUser.name, avatar: currentUser.avatar, text });
        el(`reply-input-${i}`).value = "";
        renderCommunity(); 
        
        try {
            await db.collection("posts").doc(communityPosts[i].firebaseId).update({ replies: communityPosts[i].replies });
        } catch(e) { console.error("Error updating replies", e); }
    }
}

// ------------------------
// Dashboard Core & Live Timers
// ------------------------
function updateClockAndCountdown() {
    const now = new Date();
    if(el("local-time")) el("local-time").textContent = now.toLocaleTimeString([], { hour12: false });
    
    if (userLat && userLon && typeof SunCalc !== 'undefined') {
        const sunPos = SunCalc.getPosition(now, userLat, userLon);
        const moonPos = SunCalc.getMoonPosition(now, userLat, userLon);
        const moonIllum = SunCalc.getMoonIllumination(now);
        
        const sunDir = Math.round(sunPos.azimuth * (180/Math.PI) + 180);
        const moonDir = Math.round(moonPos.azimuth * (180/Math.PI) + 180);

        if(el("sun-live")) el("sun-live").textContent = `Alt: ${Math.round(sunPos.altitude * (180/Math.PI))}° | Dir: ${sunDir}°`;
        if(el("moon-live")) el("moon-live").textContent = `Alt: ${Math.round(moonPos.altitude * (180/Math.PI))}° | Dir: ${moonDir}°`;
        if(el("moon-illum")) el("moon-illum").textContent = `${Math.round(moonIllum.fraction * 100)}%`;
        
        let frame = Math.round(252 + (moonIllum.phase * 708.73)); if (frame > 8784) frame = frame - 8784 + 1;
        const newSrc = `https://svs.gsfc.nasa.gov/vis/a000000/a005100/a005187/frames/730x730_1x1_30p/moon.${frame.toString().padStart(4, '0')}.jpg`;
        if (el("moon-image") && el("moon-image").src !== newSrc) el("moon-image").src = newSrc;
    }
    
    if (!todayPrayers) return;

    let nextPrayerName = "Fajr", nextPrayerTimeStr = todayPrayers.Fajr, found = false;
    const prayerOrder = [
        { name: "Sahoor", key: "Imsak", idx: 0 }, { name: "Fajr", key: "Fajr", idx: 1 }, { name: "Sunrise", key: "Sunrise", idx: null },
        { name: "Dhuhr", key: "Dhuhr", idx: 2 }, { name: "Asr", key: "Asr", idx: 3 }, { name: "Iftar", key: "Maghrib", idx: 4 }, { name: "Isha", key: "Isha", idx: 5 }
    ];

    prayerOrder.forEach(p => {
        if (p.idx === null) return;
        const [h, m] = todayPrayers[p.key].split(":");
        const pTime = new Date(); pTime.setHours(h, m, 0, 0);
        
        const checkItem = el(`chk-${p.idx}`);
        if(!checkItem) return;
        const input = checkItem.querySelector('input');
        
        if (now >= pTime) {
            checkItem.classList.remove("locked"); 
            input.disabled = false;
        } else {
            checkItem.classList.add("locked"); 
            input.disabled = true;
            input.checked = false;
        }
    });

    for (const p of prayerOrder) { 
        const [hr, min] = todayPrayers[p.key].split(":"); 
        const pTime = new Date(); pTime.setHours(hr, min, 0, 0);
        if (pTime > now) { nextPrayerName = p.name; nextPrayerTimeStr = todayPrayers[p.key]; found = true; break; } 
    }
    
    const [nHr, nMin] = nextPrayerTimeStr.split(":"); 
    let target = new Date(); target.setHours(nHr, nMin, 0, 0); 
    if (!found) target.setDate(target.getDate() + 1);
    
    const diffMs = target - now;
    if(el("next-prayer-name")) el("next-prayer-name").textContent = nextPrayerName;
    if(el("next-prayer-countdown")) el("next-prayer-countdown").textContent = `${Math.floor((diffMs % 86400000) / 3600000).toString().padStart(2, '0')}:${Math.floor((diffMs % 3600000) / 60000).toString().padStart(2, '0')}:${Math.floor((diffMs % 60000) / 1000).toString().padStart(2, '0')}`;
}

async function fetchAPI(lat, lon) {
    userLat = lat; userLon = lon; 
    const method = localStorage.getItem("calcMethod") || "2"; 
    let url = `https://api.aladhan.com/v1/timings?latitude=${lat}&longitude=${lon}&method=${method}`;
    
    if(method === "99") { 
        url += `&methodSettings=${localStorage.getItem("customFajr") || 18},null,${localStorage.getItem("customIsha") || 15}`; 
    }
    
    try { 
        const res = await fetch(url); const data = await res.json(); todayPrayers = data.data.timings;
        if(el("prayer-grid-container")) {
            el("prayer-grid-container").innerHTML = [ 
                { n: "Sahoor", t: todayPrayers.Imsak }, { n: "Fajr", t: todayPrayers.Fajr }, { n: "Sunrise", t: todayPrayers.Sunrise }, 
                { n: "Dhuhr", t: todayPrayers.Dhuhr }, { n: "Asr", t: todayPrayers.Asr }, { n: "Iftar", t: todayPrayers.Maghrib }, { n: "Isha", t: todayPrayers.Isha }
            ].map(b => `<div class="prayer-bubble"><div>${b.n}</div><div class="p-time">${b.t}</div></div>`).join("");
        }
        
        initChecklist();
        fetchAndAnalyzePunctuality();
    } catch(e) { console.error("Error fetching prayer times."); }

    try { 
        const wRes = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true`); 
        const wData = await wRes.json();
        if(el("w-temp")) el("w-temp").textContent = `${wData.current_weather.temperature}°C`; 
        if(el("w-wind")) el("w-wind").textContent = `${wData.current_weather.windspeed} km/h`; 
        if(el("w-dir")) el("w-dir").textContent = `${wData.current_weather.winddirection}°`;
        if(el("w-desc")) el("w-desc").textContent = "Live Conditions";
    } catch(e){}
    
    if(typeof SunCalc !== 'undefined') {
        const sun = SunCalc.getTimes(new Date(), lat, lon);
        const moon = SunCalc.getMoonTimes(new Date(), lat, lon);
        
        if(el("sunrise")) el("sunrise").textContent = sun.sunrise ? sun.sunrise.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12:false}) : '--:--';
        if(el("sunset")) el("sunset").textContent = sun.sunset ? sun.sunset.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12:false}) : '--:--';
        if(el("sunbest")) el("sunbest").textContent = sun.solarNoon ? sun.solarNoon.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12:false}) : '--:--';
        
        if(el("moonrise")) el("moonrise").textContent = moon.rise ? moon.rise.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12:false}) : "No Rise";
        if(el("moonset")) el("moonset").textContent = moon.set ? moon.set.toLocaleTimeString([], {hour:'2-digit', minute:'2-digit', hour12:false}) : "No Set";
    }
}

// ------------------------
// Calendar Logic
// ------------------------
function renderCalendar() {
    if(!el("calendar-grid")) return;
    const year = currentCalDate.getFullYear();
    const month = currentCalDate.getMonth();
    
    if(el("calendar-month-year")) el("calendar-month-year").textContent = currentCalDate.toLocaleDateString('default', { month: 'long', year: 'numeric' });
    
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    
    const grid = el("calendar-grid");
    grid.innerHTML = "";
    
    for (let i = 0; i < firstDay; i++) {
        grid.innerHTML += `<div class="cal-cell" style="visibility:hidden;"></div>`;
    }
    
    const today = new Date();
    const hijriFormatter = new Intl.DateTimeFormat('en-u-ca-islamic-uma-nu-latn', {day:'numeric', month:'short'});
    
    for (let day = 1; day <= daysInMonth; day++) {
        const dateObj = new Date(year, month, day);
        const isToday = (day === today.getDate() && month === today.getMonth() && year === today.getFullYear());
        const hijriStr = hijriFormatter.format(dateObj);
        
        grid.innerHTML += `
            <div class="cal-cell ${isToday ? 'today' : ''}">
                <div class="greg-date">${day}</div>
                <div class="hijri-date">${hijriStr}</div>
            </div>
        `;
    }
}

// ------------------------
// Checklist & Analytics
// ------------------------
function initChecklist() {
    if(!el("checklist-date")) return;
    const today = new Date().toDateString(); 
    el("checklist-date").textContent = today;
    
    if (localStorage.getItem("checklistDate") !== today) { 
        localStorage.setItem("checklistDate", today); 
        localStorage.removeItem("salahData"); 
    }
    
    const savedTickTimestamps = JSON.parse(localStorage.getItem("salahData")) || {};
    const items = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha", "Read Quran", "Charity"];
    
    if(el("salah-checklist")) {
        el("salah-checklist").innerHTML = items.map((p, i) => `
            <label class="check-item locked" id="chk-${i}">
                <span style="font-size:1.1rem;">${p} ${i<5 ? `<span style='color:var(--muted); font-size:0.9rem;'>(${todayPrayers ? todayPrayers[p] : '--:--'})</span>` : ''}</span>
                <input type="checkbox" data-index="${i}" ${savedTickTimestamps[i] ? 'checked' : ''} disabled>
            </label>
        `).join("");
    }
    
    [5,6].forEach(idx => { 
        const c = el(`chk-${idx}`); 
        if(c) { c.classList.remove("locked"); c.querySelector('input').disabled = false; }
    });

    document.querySelectorAll(".check-item input").forEach(chk => {
        chk.onchange = (e) => {
            const idx = e.target.dataset.index;
            if(e.target.checked) {
                savedTickTimestamps[idx] = Date.now();
            } else {
                delete savedTickTimestamps[idx];
            }
            localStorage.setItem("salahData", JSON.stringify(savedTickTimestamps));
            fetchAndAnalyzePunctuality();
        };
    });
}

function fetchAndAnalyzePunctuality() {
    let allTimeStats = JSON.parse(localStorage.getItem("allTimeStatsDetailed")) || { ontime: 0, late: 0, missed: 0 };
    if(!todayPrayers) return;

    const now = new Date();
    const tickTimestamps = JSON.parse(localStorage.getItem("salahData")) || {};
    const prayerMap = [ {key: "Fajr", idx: 1}, {key: "Dhuhr", idx: 2}, {key: "Asr", idx: 3}, {key: "Maghrib", idx: 4}, {key: "Isha", idx: 5} ]; 
    
    let currentDayOntime = 0, currentDayLate = 0, currentDayMissed = 0;

    prayerMap.forEach(p => {
        const [h, m] = todayPrayers[p.key].split(":");
        const pTime = new Date(); pTime.setHours(h, m, 0, 0);
        const deadline = new Date(pTime.getTime() + 45 * 60000); 

        if (tickTimestamps[p.idx]) {
            if (tickTimestamps[p.idx] <= deadline.getTime()) currentDayOntime++;
            else currentDayLate++;
        } else if (now > deadline) {
            currentDayMissed++;
            const checkLabel = el(`chk-${p.idx}`);
            if(checkLabel) {
                checkLabel.style.opacity = '0.5';
                checkLabel.style.border = '1px solid red';
                checkLabel.querySelector('input').disabled = true;
            }
        }
    });

    const displayOntime = allTimeStats.ontime + currentDayOntime;
    const displayLate = allTimeStats.late + currentDayLate;
    const displayMissed = allTimeStats.missed + currentDayMissed;
    const displayTotal = displayOntime + displayLate + displayMissed;

    if(el("stat-ontime")) el("stat-ontime").textContent = displayOntime; 
    if(el("stat-late")) el("stat-late").textContent = displayLate; 
    if(el("stat-missed")) el("stat-missed").textContent = displayMissed;
    
    if(el("w-stat-ontime")) {
        el("w-stat-ontime").textContent = displayOntime; 
        el("w-stat-late").textContent = displayLate; 
        el("w-stat-missed").textContent = displayMissed;
        el("w-stat-total").textContent = displayTotal;
    }

    updatePieChart({ ontime: displayOntime, late: displayLate, missed: displayMissed });
}

function updatePieChart(counts) {
    if(!el("salah-pie-chart") || typeof Chart === 'undefined') return;
    const total = counts.ontime + counts.late + counts.missed;
    
    const dataVals = total === 0 ? [1] : [counts.ontime, counts.late, counts.missed];
    const bgColors = total === 0 ? ['#e5e7eb'] : ['#22c55e', '#f59e0b', '#ef4444'];
    const labels = total === 0 ? ['No Data Yet'] : ['On Time', 'Late', 'Missed'];

    if (salahPieChart) salahPieChart.destroy();
    salahPieChart = new Chart(el("salah-pie-chart"), {
        type: 'doughnut',
        data: {
            labels: labels,
            datasets: [{
                data: dataVals,
                backgroundColor: bgColors,
                borderWidth: 0,
                cutout: '70%'
            }]
        },
        options: { 
            responsive: true, 
            maintainAspectRatio: false, 
            plugins: { 
                legend: { position: 'bottom', labels: { font: { family: 'Comic Sans MS', size: 14 } } } 
            } 
        }
    });
}

// ------------------------
// Asma & Quran
// ------------------------
async function loadAsma() {
    try {
        const res = await fetch("https://api.aladhan.com/v1/asmaAlHusna");
        const data = await res.json();
        if(el("asma-grid")) {
            el("asma-grid").innerHTML = data.data.map(n => `
                <div class="asma-card"> 
                    <button class="bm-btn-generic" style="position:absolute; right:10px; top:10px; font-size:1.2rem;" onclick="toggleBookmark('asma', ${n.number}, \`${n.name}\`, \`${n.transliteration} - ${n.en.meaning}\`)">🔖</button> 
                    <div class="asma-ar">${n.name}</div>
                    <div class="asma-en">${n.transliteration}</div>
                    <div class="asma-mean">${n.en.meaning}</div>
                </div>`).join("");
        }
    } catch(e) { if(el("asma-grid")) el("asma-grid").innerHTML = "Error loading data."; }
}

async function initQuran() {
    try {
        const res = await fetch("https://api.alquran.cloud/v1/surah");
        const data = await res.json(); allSurahs = data.data;
        const renderQList = (list) => {
            if(el("surah-buttons")) el("surah-buttons").innerHTML = list.map(s => `<button class="surah-list-item" onclick="loadSurah(${s.number}, '${s.englishName}')">${s.number}. ${s.englishName}</button>`).join("");
        };
        renderQList(allSurahs);
        if(el("surah-search")) el("surah-search").oninput = (e) => renderQList(allSurahs.filter(s => s.englishName.toLowerCase().includes(e.target.value.toLowerCase())));
    } catch(e) { console.error("Quran api err", e); }
}

window.loadSurah = async function(num, name) {
    if(el("surah-placeholder")) el("surah-placeholder").style.display = "none"; 
    if(el("surah-content-area")) {
        el("surah-content-area").style.display = "block"; 
        el("surah-content-area").classList.remove("hidden");
    }
    
    if(el("quran-audio")) el("quran-audio").src = `https://server8.mp3quran.net/afs/${num.toString().padStart(3, '0')}.mp3`;
    if(el("surah-text")) el("surah-text").innerHTML = "<h3 style='text-align:center;'>Loading Holy Quran...</h3>";
    
    const [arRes, enRes] = await Promise.all([ fetch(`https://api.alquran.cloud/v1/surah/${num}`), fetch(`https://api.alquran.cloud/v1/surah/${num}/en.sahih`) ]);
    const arData = await arRes.json(), enData = await enRes.json();
    
    if(el("surah-title")) el("surah-title").textContent = arData.data.englishName;
    if(el("surah-text")) {
        el("surah-text").innerHTML = arData.data.ayahs.map((a, i) => `
            <div class="ayah">
                <button class="bm-btn-generic" style="position:absolute; left:0; top:0; font-size:1.5rem;" onclick="toggleBookmark('ayah', \`${num}_${a.numberInSurah}\`, \`${a.text}\`, \`${enData.data.ayahs[i].text}\`, {sName: \`${name}\`, aNum: ${a.numberInSurah}})">🔖</button>
                <p class="ar">${a.text} ﴿${a.numberInSurah}﴾</p>
                <p class="en">${enData.data.ayahs[i].text}</p>
            </div>
        `).join("");
    }
    if(el("surah-view-container")) el("surah-view-container").scrollTop = 0;
}

// ------------------------
// Initialize App & Settings
// ------------------------
function setupSettingsUI() {
    const methodSelect = el("calc-method");
    if(!methodSelect) return;
    for (const [name, val] of Object.entries(calculationMethods)) {
        const opt = document.createElement("option"); opt.value = val; opt.textContent = name;
        methodSelect.appendChild(opt);
    }
    if(el("theme-select")) el("theme-select").value = localStorage.getItem("theme") || "system";
    methodSelect.value = localStorage.getItem("calcMethod") || 2;
    if(el("custom-fajr")) el("custom-fajr").value = localStorage.getItem("customFajr") || 18;
    if(el("custom-isha")) el("custom-isha").value = localStorage.getItem("customIsha") || 15;
    if(el("custom-bg")) el("custom-bg").value = localStorage.getItem("customBg") || "";
    
    toggleCustomSettings();
    applyTheme(el("theme-select") ? el("theme-select").value : "system");

    if(el("save-settings")) {
        el("save-settings").onclick = async () => {
            const btn = el("save-settings");
            const originalText = btn.innerHTML;
            
            // --- SMOOTH UI FEEDBACK ---
            btn.innerHTML = "⏳ Saving...";
            btn.disabled = true;

            // Save variables locally
            if(el("theme-select")) localStorage.setItem("theme", el("theme-select").value);
            localStorage.setItem("calcMethod", methodSelect.value);
            if(el("custom-fajr")) localStorage.setItem("customFajr", el("custom-fajr").value);
            if(el("custom-isha")) localStorage.setItem("customIsha", el("custom-isha").value);
            if(el("custom-bg")) localStorage.setItem("customBg", el("custom-bg").value);
            
            // Apply visual theme changes instantly
            applyTheme(el("theme-select") ? el("theme-select").value : "system");
            
            // Re-fetch API info seamlessly in background if location exists
            if (userLat && userLon) {
                await fetchAPI(userLat, userLon);
            }

            // Restore button beautifully
            btn.innerHTML = "✅ Settings Saved!";
            btn.style.backgroundColor = "green"; // Optional success color
            
            setTimeout(() => {
                btn.innerHTML = originalText;
                btn.style.backgroundColor = ""; // Reset to your CSS class color
                btn.disabled = false;
            }, 2500);
        };
    }
}

function init() {
    document.querySelectorAll(".tab").forEach(btn => btn.onclick = () => {
        document.querySelectorAll(".tab").forEach(b => b.classList.remove("active"));
        document.querySelectorAll(".panel").forEach(p => { p.classList.add("hidden"); p.style.display = ""; });
        btn.classList.add("active"); 
        
        const targetPanel = el(btn.dataset.tab); 
        if(targetPanel) {
            targetPanel.classList.remove("hidden");
            if(btn.dataset.tab === "dashboard") targetPanel.style.display = "flex";
        }
        
        if(btn.dataset.tab === "asma" && el("asma-grid") && el("asma-grid").innerHTML.includes("Loading")) loadAsma();
        if(btn.dataset.tab === "track") fetchAndAnalyzePunctuality();
    });

    const renderAdkhar = cat => {
        if(!el("adkhar-list") || !adkharData[cat]) return;
        el("adkhar-list").innerHTML = adkharData[cat].map(i => `
            <div class="adkhar-card"> 
                <button class="bm-btn-generic" style="position:absolute; right:15px; top:15px; font-size:1.5rem;" onclick="toggleBookmark('adkhar', ${i.id}, \`${i.ar}\`, \`${i.en}\`)">🔖</button> 
                <p class="ar">${i.ar}</p>
                <p class="trans">${i.trans}</p>
                <p class="en">${i.en}</p>
            </div>`).join("");
    };
    
    document.querySelectorAll(".adkhar-btn").forEach(btn => btn.onclick = () => { 
        document.querySelectorAll(".adkhar-btn").forEach(b => b.classList.remove("active")); 
        btn.classList.add("active"); 
        renderAdkhar(btn.dataset.cat); 
    });
    renderAdkhar("morning");

    if(el("prev-month")) el("prev-month").onclick = () => { currentCalDate.setMonth(currentCalDate.getMonth() - 1); renderCalendar(); };
    if(el("next-month")) el("next-month").onclick = () => { currentCalDate.setMonth(currentCalDate.getMonth() + 1); renderCalendar(); };

    setupSettingsUI(); 
    updateAuthUI(); 
    initChecklist(); 
    initQuran();
    renderBookmarks();
    renderCalendar();

    const locSuccess = (pos) => { fetchAPI(pos.coords.latitude, pos.coords.longitude); };
    const locFail = async () => {
        console.warn("GPS block/fail. Fetching IP location...");
        try {
            const res = await fetch("https://get.geojs.io/v1/ip/geo.json");
            const data = await res.json();
            fetchAPI(parseFloat(data.latitude), parseFloat(data.longitude));
        } catch(e) {
            console.error("IP fallback failed. Defaulting to Makkah.");
            fetchAPI(21.4225, 39.8262);
        }
    };

    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(locSuccess, locFail, {timeout: 5000});
    } else {
        locFail();
    }
    
    setInterval(updateClockAndCountdown, 1000);
}

document.addEventListener("DOMContentLoaded", init);