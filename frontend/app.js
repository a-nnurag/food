var BACKEND = window.location.protocol + '//' + window.location.hostname + ':8080';

let mealPlan = [];
let dayIndex = 0;

// ── Page navigation ───────────────────────────────────
document.getElementById('btn-start').addEventListener('click', function() {
    document.getElementById('page-landing').style.display = 'none';
    document.getElementById('page-app').style.display = 'block';
});

document.getElementById('btn-back').addEventListener('click', function() {
    document.getElementById('page-app').style.display = 'none';
    document.getElementById('page-landing').style.display = 'block';
});

// ── Chat helpers ──────────────────────────────────────
function addMsg(role, html) {
    var wrap = document.getElementById('chat-msgs');
    var d = document.createElement('div');
    d.className = 'msg ' + role;
    d.innerHTML = '<div class="bubble">' + html + '</div>';
    wrap.appendChild(d);
    wrap.scrollTop = wrap.scrollHeight;
}

function showTyping() {
    var wrap = document.getElementById('chat-msgs');
    var d = document.createElement('div');
    d.id = 'typing';
    d.className = 'msg ai';
    d.innerHTML = '<div class="typing-dots"><span></span><span></span><span></span></div>';
    wrap.appendChild(d);
    wrap.scrollTop = wrap.scrollHeight;
}

function hideTyping() {
    var el = document.getElementById('typing');
    if (el) el.remove();
}

// ── Parse AI response ─────────────────────────────────
function parsePlan(raw) {
    var text = raw.replace(/\*{1,3}/g, '').replace(/_{1,2}/g, '');
    var days = [];
    var chunks = text.split(/(?=Day\s+\d+\s*:)/i);
    chunks.forEach(function(chunk) {
        var m = chunk.match(/Day\s+(\d+)\s*:/i);
        if (!m) return;
        days.push({
            num:       parseInt(m[1]),
            breakfast: getField(chunk, 'Breakfast'),
            lunch:     getField(chunk, 'Lunch'),
            dinner:    getField(chunk, 'Dinner'),
            calories:  getField(chunk, '(?:Total\\s*)?Calories'),
            reason:    getField(chunk, 'Reason')
        });
    });
    days.sort(function(a, b) { return a.num - b.num; });
    return days;
}

function getField(text, name) {
    var r = new RegExp(name + '\\s*[:\\-]\\s*([^\\n]+)', 'i');
    var m = text.match(r);
    return m ? m[1].trim() : '—';
}

// ── Render one day ────────────────────────────────────
function renderDay(idx) {
    var day = mealPlan[idx];
    if (!day) return;

    document.getElementById('day-title').textContent = 'Day ' + day.num;
    document.getElementById('day-count').textContent  = (idx + 1) + ' / ' + mealPlan.length;
    document.getElementById('btn-prev').disabled = (idx === 0);
    document.getElementById('btn-next').disabled = (idx === mealPlan.length - 1);

    // Dots
    var dots = document.querySelectorAll('.dot');
    dots.forEach(function(dot, i) {
        dot.classList.toggle('active', i === idx);
        var allDone = ['breakfast','lunch','dinner'].every(function(m) {
            return localStorage.getItem('d' + mealPlan[i].num + '_' + m) === '1';
        });
        dot.classList.toggle('done', allDone && i !== idx);
    });

    // Meal cards
    var meals = [
        { type: 'breakfast', icon: '🌅', text: day.breakfast },
        { type: 'lunch',     icon: '☀️', text: day.lunch     },
        { type: 'dinner',    icon: '🌙', text: day.dinner    }
    ];

    var container = document.getElementById('meal-cards');
    container.innerHTML = '';

    meals.forEach(function(m) {
        var key     = 'd' + day.num + '_' + m.type;
        var checked = localStorage.getItem(key) === '1';
        var item    = document.createElement('div');
        item.className = 'meal-item' + (checked ? ' done' : '');
        item.innerHTML =
            '<div class="meal-row">' +
                '<input type="checkbox" id="chk-' + key + '" ' + (checked ? 'checked' : '') + '>' +
                '<span class="meal-icon">' + m.icon + '</span>' +
                '<span class="meal-lbl">' + m.type + '</span>' +
            '</div>' +
            '<div class="meal-txt">' + m.text + '</div>';
        container.appendChild(item);

        document.getElementById('chk-' + key).addEventListener('change', function(e) {
            localStorage.setItem(key, e.target.checked ? '1' : '0');
            item.classList.toggle('done', e.target.checked);
            updateProgress(day.num);
        });
    });

    // Summary
    document.getElementById('day-summary').innerHTML =
        '<div><strong>' + day.calories + ' kcal</strong></div>' +
        '<div>💡 ' + day.reason + '</div>';

    updateProgress(day.num);
}

function updateProgress(dayNum) {
    var done = ['breakfast','lunch','dinner'].filter(function(m) {
        return localStorage.getItem('d' + dayNum + '_' + m) === '1';
    }).length;
    var pct = Math.round((done / 3) * 100);
    document.getElementById('prog-bar').style.width  = pct + '%';
    document.getElementById('prog-pct').textContent  = pct + '%';
    document.getElementById('prog-text').textContent =
        done === 3 ? '🎉 Day Complete!' : done + ' / 3 meals done';
}

function buildDots() {
    var wrap = document.getElementById('dots-row');
    wrap.innerHTML = '';
    mealPlan.forEach(function(_, i) {
        var dot = document.createElement('div');
        dot.className = 'dot' + (i === 0 ? ' active' : '');
        dot.title = 'Day ' + (i + 1);
        (function(idx) {
            dot.addEventListener('click', function() { dayIndex = idx; renderDay(idx); });
        })(i);
        wrap.appendChild(dot);
    });
}

// ── Navigation buttons ────────────────────────────────
document.getElementById('btn-prev').addEventListener('click', function() {
    if (dayIndex > 0) { dayIndex--; renderDay(dayIndex); }
});
document.getElementById('btn-next').addEventListener('click', function() {
    if (dayIndex < mealPlan.length - 1) { dayIndex++; renderDay(dayIndex); }
});
document.getElementById('btn-regen').addEventListener('click', function() {
    document.getElementById('meal-form').dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
});

// ── Form submit ───────────────────────────────────────
document.getElementById('meal-form').addEventListener('submit', function(e) {
    e.preventDefault();

    var weight   = document.getElementById('weight').value.trim();
    var height   = document.getElementById('height').value.trim();
    var goal     = document.getElementById('goal').value;
    var location = document.getElementById('location').value.trim();
    var foodType = document.getElementById('foodType').value;

    if (!weight || !height || !location) {
        addMsg('ai', '⚠️ Please fill in Weight, Height and Location.');
        return;
    }

    var btn = document.getElementById('gen-btn');
    btn.disabled    = true;
    btn.textContent = '⏳ Generating...';

    addMsg('user', goal + ' plan · ' + weight + 'kg / ' + height + 'cm · ' + location + ' · ' + foodType);
    showTyping();

    fetch(BACKEND + '/api/meal-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ weight: weight, height: height, goal: goal, location: location, foodType: foodType })
    })
    .then(function(res) {
        if (!res.ok) {
            return res.json().then(function(err) { throw new Error(err.error || 'HTTP ' + res.status); });
        }
        return res.json();
    })
    .then(function(data) {
        hideTyping();
        mealPlan = parsePlan(data.response);
        dayIndex = 0;

        if (mealPlan.length === 0) {
            addMsg('ai', '⚠️ Could not parse the plan. Please try again.');
            return;
        }

        addMsg('ai', '✅ Your <strong>7-day meal plan</strong> is ready!');
        document.getElementById('plan-card').style.display = 'block';
        buildDots();
        renderDay(0);
        setTimeout(function() {
            document.getElementById('plan-card').scrollIntoView({ behavior: 'smooth' });
        }, 200);
    })
    .catch(function(err) {
        hideTyping();
        addMsg('ai', '❌ ' + err.message);
    })
    .finally(function() {
        btn.disabled    = false;
        btn.textContent = '✨ Generate My Plan';
    });
});
