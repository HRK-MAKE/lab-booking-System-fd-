// ========================================
// LAB BOOKING SYSTEM - VANILLA JS
// ========================================

// Configuration
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const PERIODS = ['P1', 'P2', 'P3', 'P4', 'P5', 'P6'];

// Storage Keys
const STORAGE_KEYS = {
    bookings: 'labBookings',
    userRole: 'userRole',
    username: 'username'
};

// Utility Functions
function getUserRole() {
    return localStorage.getItem(STORAGE_KEYS.userRole);
}

function getCurrentUser() {
    return localStorage.getItem(STORAGE_KEYS.username);
}

function getAllBookings() {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.bookings)) || {};
}

function saveBookings(bookings) {
    localStorage.setItem(STORAGE_KEYS.bookings, JSON.stringify(bookings));
}

function isSlotBooked(day, period) {
    const bookings = getAllBookings();
    const key = `${day}-${period}`;
    return bookings[key];
}

function bookSlot(day, period, labName, username) {
    const bookings = getAllBookings();
    const key = `${day}-${period}`;
    bookings[key] = {
        labName,
        username,
        timestamp: new Date().toISOString()
    };
    saveBookings(bookings);
}

function cancelSlot(day, period) {
    const bookings = getAllBookings();
    const key = `${day}-${period}`;
    if (bookings[key]) {
        delete bookings[key];
        saveBookings(bookings);
        return true;
    }
    return false;
}

function canUserCancel(day, period) {
    const booking = isSlotBooked(day, period);
    if (!booking) return false;
    return booking.username === getCurrentUser();
}

// UI Generation Functions
function generateTimetable() {
    const container = document.getElementById('timetable');
    if (!container) return;

    let tableHTML = `
        <table>
            <thead>
                <tr>
                    <th>Period</th>
    `;

    // Day headers
    DAYS.forEach(day => {
        tableHTML += `<th>${day}</th>`;
    });
    tableHTML += '</tr></thead><tbody>';

    // Period rows
    PERIODS.forEach(period => {
        tableHTML += `<tr>
            <td class="period-header">${period}</td>`;
        
        DAYS.forEach(day => {
            const isBooked = isSlotBooked(day, period);
            const slotClass = isBooked ? 'booked' : 'free';
            const displayText = isBooked ? `${isBooked.labName}<br><small>${isBooked.username}</small>` : 'FREE';
            
            tableHTML += `<td class="${slotClass}" data-day="${day}" data-period="${period}">
                ${displayText}
            </td>`;
        });
        
        tableHTML += '</tr>';
    });

    tableHTML += '</tbody></table>';
    container.innerHTML = tableHTML;
}

function updateUserDisplay() {
    const userElements = document.querySelectorAll('#currentUser');
    const username = getCurrentUser();
    userElements.forEach(el => {
        el.textContent = `Welcome, ${username}`;
    });

    // Logout functionality
    const logoutBtns = document.querySelectorAll('#logoutBtn');
    logoutBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            localStorage.removeItem(STORAGE_KEYS.userRole);
            localStorage.removeItem(STORAGE_KEYS.username);
            window.location.href = 'index.html';
        });
    });
}

// Modal Management
function initModals() {
    const modals = document.querySelectorAll('.modal');
    const closes = document.querySelectorAll('.close');
    
    // Close modals
    closes.forEach(close => {
        close.addEventListener('click', () => {
            close.closest('.modal').style.display = 'none';
        });
    });
    
    // Close on outside click
    modals.forEach(modal => {
        window.addEventListener('click', (e) => {
            if (e.target === modal) {
                modal.style.display = 'none';
            }
        });
    });
}

// Staff Dashboard Functions
function initStaffDashboard() {
    if (getUserRole() !== 'staff') {
        alert('Access denied. Redirecting to login...');
        window.location.href = 'index.html';
        return;
    }

    updateUserDisplay();
    generateTimetable();
    initModals();
    initStaffInteractions();
}

function initStaffInteractions() {
    const slots = document.querySelectorAll('td[data-day]');
    
    slots.forEach(slot => {
        slot.addEventListener('click', function() {
            const day = this.dataset.day;
            const period = this.dataset.period;
            
            if (isSlotBooked(day, period)) {
                // Check if user can cancel
                if (canUserCancel(day, period)) {
                    showCancelModal(day, period);
                }
            } else {
                // Show booking modal
                document.getElementById('selectedDay').value = day;
                document.getElementById('selectedPeriod').value = period;
                document.getElementById('bookingModal').style.display = 'block';
            }
        });
    });

    // Booking form
    document.getElementById('bookingForm').addEventListener('submit', function(e) {
        e.preventDefault();
        const day = document.getElementById('selectedDay').value;
        const period = document.getElementById('selectedPeriod').value;
        const labName = document.getElementById('labName').value;
        const username = getCurrentUser();
        
        bookSlot(day, period, labName, username);
        generateTimetable();
        document.getElementById('bookingModal').style.display = 'none';
        document.getElementById('labName').value = '';
    });

    // Cancel buttons
    document.querySelector('#bookingModal .cancel').addEventListener('click', () => {
        document.getElementById('bookingModal').style.display = 'none';
    });
}

function showCancelModal(day, period) {
    window.selectedDay = day;
    window.selectedPeriod = period;
    document.getElementById('cancelModal').style.display = 'block';
}

document.getElementById('confirmCancel')?.addEventListener('click', function() {
    if (window.selectedDay && window.selectedPeriod) {
        cancelSlot(window.selectedDay, window.selectedPeriod);
        generateTimetable();
        document.getElementById('cancelModal').style.display = 'none';
    }
});

document.querySelector('#cancelModal .cancel')?.addEventListener('click', () => {
    document.getElementById('cancelModal').style.display = 'none';
});

// Admin Panel Functions
function initAdminPanel() {
    if (getUserRole() !== 'admin') {
        alert('Access denied. Redirecting to login...');
        window.location.href = 'index.html';
        return;
    }

    updateUserDisplay();
    generateTimetable();
    initModals();
    initAdminControls();
}

function initAdminControls() {
    // Admin cannot book/cancel individual slots (view only)
    document.querySelectorAll('td[data-day]').forEach(slot => {
        slot.style.cursor = 'default';
        slot.style.pointerEvents = 'none';
    });

    // Reset all bookings
    document.getElementById('resetAllBtn').addEventListener('click', () => {
        document.getElementById('resetModal').style.display = 'block';
    });

    document.getElementById('confirmReset').addEventListener('click', () => {
        localStorage.removeItem(STORAGE_KEYS.bookings);
        generateTimetable();
        updateStats();
        document.getElementById('resetModal').style.display = 'none';
    });

    updateStats();
}

function updateStats() {
    const bookings = getAllBookings();
    const stats = {
        total: Object.keys(bookings).length,
        byDay: {}
    };

    DAYS.forEach(day => {
        stats.byDay[day] = 0;
    });

    Object.keys(bookings).forEach(key => {
        const [day] = key.split('-');
        if (DAYS.includes(day)) {
            stats.byDay[day]++;
        }
    });

    let statsHTML = `<div>Total Bookings: ${stats.total}</div>`;
    DAYS.forEach(day => {
        statsHTML += `<div>${day}: ${stats.byDay[day]} slots</div>`;
    });

    document.getElementById('bookingStats').innerHTML = statsHTML;
}

document.querySelector('#cancelModal .cancel')?.addEventListener('click', () => {
    document.getElementById('cancelModal').style.display = 'none';
});

