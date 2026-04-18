// ===================== THEME TOGGLE =====================
const Theme = {
    init() {
        const savedTheme = localStorage.getItem('theme') || 'dark';
        this.setTheme(savedTheme);
    },
    
    setTheme(theme) {
        document.documentElement.setAttribute('data-theme', theme);
        localStorage.setItem('theme', theme);
        
        const icon = document.querySelector('.theme-toggle .theme-icon');
        if (icon) {
            icon.className = theme === 'dark' ? 'fas fa-moon theme-icon' : 'fas fa-sun theme-icon';
        }
    },
    
    toggle() {
        const current = document.documentElement.getAttribute('data-theme') || 'dark';
        this.setTheme(current === 'dark' ? 'light' : 'dark');
    }
};

window.Theme = Theme;

// ===================== ACHIEVEMENT POPUP =====================
const Achievement = {
    show(icon, title, description, reward) {
        const popup = document.createElement('div');
        popup.className = 'achievement-popup';
        popup.innerHTML = `
            <div class="achievement-icon">${icon}</div>
            <div class="achievement-title">${title}</div>
            <div class="achievement-desc">${description}</div>
            <div class="achievement-reward">+${reward} HP</div>
        `;
        
        document.body.appendChild(popup);
        
        setTimeout(() => popup.classList.add('show'), 100);
        
        setTimeout(() => {
            popup.classList.remove('show');
            setTimeout(() => popup.remove(), 400);
        }, 4000);
    },
    
    checkAndShow(badge, user) {
        const achievements = {
            first_task: { icon: '🎯', title: 'İlk Adım', desc: 'İlk görevini tamamladın!', reward: 50 },
            task_10: { icon: '⭐', title: 'Görev Ustası', desc: '10 görev tamamladın!', reward: 100 },
            task_50: { icon: '👑', title: 'Görev Kralı', desc: '50 görev tamamladın!', reward: 250 },
            task_100: { icon: '🏆', title: 'Efsanevi', desc: '100 görev tamamladın!', reward: 500 },
            streak_7: { icon: '🔥', title: 'Azimli', desc: '7 gün streak!', reward: 150 },
            referral_5: { icon: '👥', title: 'Takım Lideri', desc: '5 kişi davet ettin!', reward: 200 }
        };
        
        const ach = achievements[badge];
        if (ach) {
            this.show(ach.icon, ach.title, ach.desc, ach.reward);
        }
    }
};

window.Achievement = Achievement;

// ===================== SEARCH & FILTER =====================
const Filter = {
    init(containerId, itemsSelector = '.task-card') {
        this.container = document.getElementById(containerId);
        this.itemsSelector = itemsSelector;
        this.items = [];
    },
    
    search(query) {
        query = query.toLowerCase();
        this.items.forEach(item => {
            const text = item.textContent.toLowerCase();
            item.style.display = text.includes(query) ? '' : 'none';
        });
    },
    
    filterByCategory(category) {
        this.items.forEach(item => {
            if (category === 'all') {
                item.style.display = '';
            } else {
                const itemCategory = item.dataset.platform || item.dataset.category;
                item.style.display = itemCategory === category ? '' : 'none';
            }
        });
    },
    
    sortBy(sortBy) {
        const items = Array.from(this.container.querySelectorAll(this.itemsSelector));
        
        items.sort((a, b) => {
            if (sortBy === 'points-desc') {
                const pointsA = parseInt(a.querySelector('.task-reward-value, .points-badge')?.textContent?.replace(/\D/g, '') || 0);
                const pointsB = parseInt(b.querySelector('.task-reward-value, .points-badge')?.textContent?.replace(/\D/g, '') || 0);
                return pointsB - pointsA;
            }
            if (sortBy === 'points-asc') {
                const pointsA = parseInt(a.querySelector('.task-reward-value, .points-badge')?.textContent?.replace(/\D/g, '') || 0);
                const pointsB = parseInt(b.querySelector('.task-reward-value, .points-badge')?.textContent?.replace(/\D/g, '') || 0);
                return pointsA - pointsB;
            }
            return 0;
        });
        
        items.forEach(item => this.container.appendChild(item));
    },
    
    refresh() {
        this.items = Array.from(this.container.querySelectorAll(this.itemsSelector));
    }
};

window.Filter = Filter;

// ===================== LOADING SKELETON =====================
const Loading = {
    show(id) {
        const container = document.getElementById(id);
        if (!container) return;
        
        container.innerHTML = `
            <div class="skeleton-container">
                ${Array(6).fill().map(() => `
                    <div class="skeleton-task-card">
                        <div class="skeleton-task-header">
                            <div class="skeleton skeleton-avatar"></div>
                            <div class="skeleton skeleton-badge"></div>
                        </div>
                        <div class="skeleton-task-body">
                            <div class="skeleton skeleton-text"></div>
                            <div class="skeleton skeleton-text medium"></div>
                        </div>
                        <div class="skeleton-task-footer">
                            <div class="skeleton skeleton-text short"></div>
                            <div class="skeleton skeleton-btn"></div>
                        </div>
                    </div>
                `).join('')}
            </div>
        `;
    },
    
    hide(id) {
        const container = document.getElementById(id);
        if (container) container.innerHTML = '';
    }
};

window.Loading = Loading;

// ===================== WEEKLY LEADERBOARD =====================
const WeeklyLeaderboard = {
    async getWeeklyUsers() {
        try {
            const users = await window.supabaseFetch('users?order=points.desc&limit=50&select=*', { method: 'GET' });
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            
            return (users || [])
                .filter(u => u.created_at && new Date(u.created_at) >= weekAgo)
                .sort((a, b) => b.points - a.points)
                .slice(0, 10);
        } catch (e) {
            console.error('Error fetching weekly leaderboard:', e);
            return [];
        }
    }
};

window.WeeklyLeaderboard = WeeklyLeaderboard;

// ===================== DELETE ACCOUNT =====================
const DeleteAccount = {
    async delete(userId) {
        if (!confirm('Hesabınızı silmek istediğinize emin misiniz? Bu işlem geri alınamaz!')) return;
        if (!confirm('Tüm verileriniz kalıcı olarak silinecek. Devam etmek istediğinize emin misiniz?')) return;
        
        try {
            await window.supabaseFetch('users?id=eq.' + userId, { method: 'DELETE' });
            sessionStorage.removeItem('currentUser');
            localStorage.removeItem('theme');
            window.location.href = '../index.html';
        } catch (e) {
            console.error('Error deleting account:', e);
            alert('Hesap silinirken hata oluştu.');
        }
    }
};

window.DeleteAccount = DeleteAccount;

// Initialize theme on load
document.addEventListener('DOMContentLoaded', () => {
    Theme.init();
});
