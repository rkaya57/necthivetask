/**
 * Nectar Hive Task - Production Ready Application
 * ================================
 * 
 * Configuration:
 * 1. Update js/config.js with your Supabase settings.
 * 2. In production mode, Supabase is used instead of localStorage.
 * 3. In demo mode, the app continues to run with localStorage.
 * 
 */

const HiveTask = {
    config: {
        appName: 'Nectar Hive Task',
        version: '3.0.0',
        referralBonus: 10, // %
        adminEmail: 'admin@hivetasks.com',
        tokenSymbol: 'NECT',
        defaultClaimSplit: { liquidBps: 3000, lockedBps: 7000 },
        dailyLoginRewards: [10, 20, 30, 50, 75, 100, 150], // Streak days 1-7
        maxSubmissionsPerDay: 10, // Rate limiting
        wheelCooldown: 7 // days
    },

    // Demo mode check
    isDemoMode: false, // Now using Supabase
    supabaseAvailable: true,
    
    db: null, // Initialize db as null
    currentUser: null,
    isAdmin: false,

    async init() {
        console.log('Nectar Hive initializing...');
        console.log('Supabase connected (production mode)');
        
        this.loadFromStorage();
        this.initAuth();
        this.checkAuth();
        this.initMobileMenu();
        this.initDashboardMobileMore();
        this.updateUI();
        
        console.log('Nectar Hive ready');
    },

    getDashboardMobileLinks() {
        return {
            primary: [
                { href: 'dashboard.html', label: 'Home', icon: 'fa-home' },
                { href: 'tasks.html', label: 'Tasks', icon: 'fa-tasks' },
                { href: 'rewards.html', label: 'Rewards', icon: 'fa-gift' },
                { href: 'staking.html', label: 'Lock', icon: 'fa-lock' },
                { href: 'profile.html', label: 'Profile', icon: 'fa-user' }
            ],
            more: [
                { href: 'completed.html', label: 'Completed', icon: 'fa-check-circle' },
                { href: 'deposit.html', label: 'Wallet Setup', icon: 'fa-wallet' },
                { href: 'burn.html', label: 'Token Utility', icon: 'fa-gem' },
                { href: 'referral.html', label: 'Referrals', icon: 'fa-users' },
                { href: 'leaderboard.html', label: 'Leaderboard', icon: 'fa-trophy' },
                { href: 'badges.html', label: 'Badges', icon: 'fa-medal' },
                { href: 'notifications.html', label: 'Notifications', icon: 'fa-bell' },
                { href: 'games.html', label: 'Games', icon: 'fa-gamepad' },
                { href: 'contest.html', label: 'Contest', icon: 'fa-award' }
            ]
        };
    },

    initDashboardMobileMore() {
        const path = window.location.pathname.replace(/\\/g, '/');
        if (!path.includes('/dashboard/')) return;
        if (document.getElementById('mobileMorePanel')) return;

        const currentPage = path.split('/').pop() || 'dashboard.html';
        const links = this.getDashboardMobileLinks();
        let nav = document.querySelector('.mobile-nav');

        if (!nav) {
            nav = document.createElement('nav');
            nav.className = 'mobile-nav';
            nav.innerHTML = `
                <div class="mobile-nav-list">
                    ${links.primary.map((item) => `
                        <a href="${item.href}" class="mobile-nav-item ${item.href === currentPage ? 'active' : ''}">
                            <i class="fas ${item.icon}"></i><span>${item.label}</span>
                        </a>
                    `).join('')}
                </div>
            `;
            document.body.appendChild(nav);
        }

        const list = nav.querySelector('.mobile-nav-list');
        if (!list || list.querySelector('[data-mobile-more-toggle]')) return;

        const moreActive = links.more.some(item => item.href === currentPage);
        const toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = `mobile-nav-item mobile-more-toggle ${moreActive ? 'is-current' : ''}`;
        toggle.setAttribute('data-mobile-more-toggle', 'true');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-controls', 'mobileMorePanel');
        toggle.innerHTML = '<i class="fas fa-ellipsis"></i><span>More</span>';
        list.appendChild(toggle);

        const panel = document.createElement('div');
        panel.id = 'mobileMorePanel';
        panel.className = 'mobile-more-panel';
        panel.setAttribute('aria-hidden', 'true');
        panel.innerHTML = `
            <div class="mobile-more-card">
                <div class="mobile-more-header">
                    <strong>More Pages</strong>
                    <button type="button" class="mobile-more-close" aria-label="Close menu"><i class="fas fa-times"></i></button>
                </div>
                <div class="mobile-more-grid">
                    ${links.more.map((item) => `
                        <a href="${item.href}" class="mobile-more-link ${item.href === currentPage ? 'active' : ''}">
                            <i class="fas ${item.icon}"></i><span>${item.label}</span>
                        </a>
                    `).join('')}
                    <button type="button" class="mobile-more-link danger" data-mobile-logout>
                        <i class="fas fa-sign-out-alt"></i><span>Logout</span>
                    </button>
                </div>
            </div>
        `;
        document.body.appendChild(panel);

        const setOpen = (open) => {
            panel.classList.toggle('active', open);
            panel.setAttribute('aria-hidden', String(!open));
            toggle.setAttribute('aria-expanded', String(open));
        };

        toggle.addEventListener('click', () => setOpen(!panel.classList.contains('active')));
        panel.querySelector('.mobile-more-close')?.addEventListener('click', () => setOpen(false));
        panel.querySelector('[data-mobile-logout]')?.addEventListener('click', () => this.logout());
        panel.addEventListener('click', (event) => {
            if (event.target === panel) setOpen(false);
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape') setOpen(false);
        });
    },

    // Supabase Auth - Email Authentication
    initAuth() {
        this.supabaseAuth = {
            signUp: async (email, password, metadata = {}) => {
                try {
                    const response = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
                        method: 'POST',
                        headers: {
                            'apikey': SUPABASE_ANON_KEY,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({
                            email,
                            password,
                            data: metadata
                        })
                    });
                    const data = await response.json();
                    if (!response.ok) throw new Error(data.msg || data.error?.message);
                    return { success: true, data };
                } catch (error) {
                    return { success: false, message: error.message };
                }
            },
            
            signIn: async (email, password) => {
                try {
                    const response = await fetch(`${SUPABASE_URL}/auth/v1/token?grant_type=password`, {
                        method: 'POST',
                        headers: {
                            'apikey': SUPABASE_ANON_KEY,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ email, password })
                    });
                    const data = await response.json();
                    if (!response.ok) throw new Error(data.msg || data.error?.message);
                    
                    localStorage.setItem('supabase_token', data.access_token);
                    localStorage.setItem('supabase_refresh', data.refresh_token);
                    
                    return { success: true, data };
                } catch (error) {
                    return { success: false, message: error.message };
                }
            },
            
            signOut: async () => {
                try {
                    const token = localStorage.getItem('supabase_token');
                    await fetch(`${SUPABASE_URL}/auth/v1/logout`, {
                        method: 'POST',
                        headers: {
                            'apikey': SUPABASE_ANON_KEY,
                            'Authorization': `Bearer ${token}`
                        }
                    });
                    localStorage.removeItem('supabase_token');
                    localStorage.removeItem('supabase_refresh');
                    return { success: true };
                } catch (error) {
                    return { success: false, message: error.message };
                }
            },
            
            resetPassword: async (email) => {
                try {
                    const response = await fetch(`${SUPABASE_URL}/auth/v1/recover`, {
                        method: 'POST',
                        headers: {
                            'apikey': SUPABASE_ANON_KEY,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ email })
                    });
                    if (!response.ok) {
                        const data = await response.json();
                        throw new Error(data.msg || data.error?.message);
                    }
                    return { success: true };
                } catch (error) {
                    return { success: false, message: error.message };
                }
            },
            
            updatePassword: async (newPassword) => {
                try {
                    const token = localStorage.getItem('supabase_token');
                    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
                        method: 'PUT',
                        headers: {
                            'apikey': SUPABASE_ANON_KEY,
                            'Authorization': `Bearer ${token}`,
                            'Content-Type': 'application/json'
                        },
                        body: JSON.stringify({ password: newPassword })
                    });
                    const data = await response.json();
                    if (!response.ok) throw new Error(data.msg || data.error?.message);
                    return { success: true, data };
                } catch (error) {
                    return { success: false, message: error.message };
                }
            },
            
            getSession: async () => {
                const token = localStorage.getItem('supabase_token');
                if (!token) return null;
                try {
                    const response = await fetch(`${SUPABASE_URL}/auth/v1/user`, {
                        headers: {
                            'apikey': SUPABASE_ANON_KEY,
                            'Authorization': `Bearer ${token}`
                        }
                    });
                    if (!response.ok) return null;
                    return await response.json();
                } catch {
                    return null;
                }
            }
        };
    },

    // Send password reset email
    async sendPasswordResetEmail(email) {
        if (!this.supabaseAuth) {
            return { success: false, message: 'Auth not initialized' };
        }
        return await this.supabaseAuth.resetPassword(email);
    },

    // Update password
    async updateUserPassword(newPassword) {
        if (!this.supabaseAuth) {
            return { success: false, message: 'Auth not initialized' };
        }
        return await this.supabaseAuth.updatePassword(newPassword);
    },

    // Send verification email
    async sendVerificationEmail() {
        const user = this.currentUser;
        if (!user) return { success: false, message: 'Please sign in first.' };
        
        try {
            const response = await fetch(`${SUPABASE_URL}/auth/v1/resend`, {
                method: 'POST',
                headers: {
                    'apikey': SUPABASE_ANON_KEY,
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    type: 'signup',
                    email: user.email
                })
            });
            
            if (!response.ok) {
                const data = await response.json();
                throw new Error(data.msg || data.error?.message);
            }
            return { success: true };
        } catch (error) {
            return { success: false, message: error.message };
        }
    },

    // Supabase Initialization
    async initSupabase() {
        console.log('Supabase configured');
    },

    // Fetch user data from Supabase
    async fetchUserData() {
        if (!this.currentUser || !this.currentUser.id) return;
        
        const data = await window.supabaseFetch('users?id=eq.' + this.currentUser.id, { method: 'GET' });
        if (data && data[0]) {
            this.currentUser = data[0];
            sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        }
    },

    // Load from localStorage (demo mode)
    loadFromStorage() {
        if (this.isDemoMode) {
            const stored = localStorage.getItem('hiveTaskDB');
            if (stored) {
                this.db = JSON.parse(stored);
            }
        }
    },

    saveToStorage() {
        if (this.isDemoMode) {
            localStorage.setItem('hiveTaskDB', JSON.stringify(this.db));
        }
    },

    isEmpty() {
        if (!this.db || !this.db.users) return true;
        return this.db.users.length === 0;
    },

    // ===================== AUTH =====================

    async login(email, password) {
        if (this.isDemoMode) {
            // Demo mode - localStorage auth
            const user = this.db.users.find(u => u.email === email && u.password === password);
            if (user) {
                this.currentUser = user;
                this.isAdmin = user.isAdmin;
                sessionStorage.setItem('currentUser', JSON.stringify(user));
                return { success: true, user };
            }
            return { success: false, message: 'Invalid email or password.' };
        }

        // Production mode - Direct table query (skip Supabase Auth)
        try {
            const userData = await window.supabaseFetch('users?email=eq.' + encodeURIComponent(email) + '&password=eq.' + encodeURIComponent(password) + '&select=*', { method: 'GET' });
            
            console.log('User data from DB:', userData);
            
            if (!userData || userData.length === 0) {
                return { success: false, message: 'Invalid email or password.' };
            }
            
            this.currentUser = userData[0];
            this.isAdmin = userData[0].is_admin === true || userData[0].is_admin === 'true' || 
                          userData[0].isAdmin === true || userData[0].isAdmin === 'true' ||
                          userData[0].is_admin === 1;
            console.log('Admin check:', this.isAdmin);
            sessionStorage.setItem('currentUser', JSON.stringify(userData[0]));
            return { success: true, user: userData[0] };
        } catch (error) {
            console.error('Login error:', error);
            return { success: false, message: 'A login error occurred: ' + error.message };
        }
    },

    async register(userData) {
        if (this.isDemoMode) {
            // Demo mode
            if (this.db.users.find(u => u.email === userData.email)) {
                return { success: false, message: 'This email is already registered.' };
            }
            if (this.db.users.find(u => u.username === userData.username)) {
                return { success: false, message: 'This username is already taken.' };
            }

            const newUser = {
                id: this.db.users.length + 1,
                ...userData,
                points: 100, // Welcome bonus
                totalEarned: 100,
                referralCode: this.generateReferralCode(),
                referredBy: userData.referredBy || null,
                referralEarnings: 0,
                isAdmin: false,
                isPremium: false,
                level: 'beginner',
                streak: 0,
                referrals: 0,
                createdAt: new Date().toISOString().slice(0, 10)
            };

            this.db.users.push(newUser);
            this.saveToStorage();

            // Referral bonus
            if (userData.referredBy) {
                const referrer = this.db.users.find(u => u.referralCode === userData.referredBy);
                if (referrer) {
                    referrer.referralEarnings += 10;
                    referrer.referrals += 1;
                    this.saveToStorage();
                }
            }

            return { success: true, user: newUser };
        }

        // Production mode - Direct table insert
        try {
            // Check if email exists
            const existing = await window.supabaseFetch('users?email=eq.' + encodeURIComponent(userData.email), { method: 'GET' });
            if (existing && existing.length > 0) {
                return { success: false, message: 'This email is already registered.' };
            }
            
            // Create user
            const newUser = {
                email: userData.email,
                password: userData.password,
                username: userData.username,
                name: userData.name,
                wallet: userData.wallet,
                twitter: userData.twitter || '',
                telegram: userData.telegram || '',
                points: 100,
                total_earned: 100,
                referral_code: this.generateReferralCode(),
                is_admin: false,
                level: 'beginner',
                streak: 0,
                referrals: 0,
                referral_earnings: 0
            };
            
            const data = await window.supabaseFetch('users', {
                method: 'POST',
                headers: { 'Prefer': 'return=representation' },
                body: JSON.stringify(newUser)
            });
            
            if (!data || data.length === 0) {
                throw new Error('Registration failed.');
            }
            
            return { success: true, user: data[0] };
        } catch (error) {
            console.error('Register error:', error);
            return { success: false, message: error.message || 'An error occurred during registration.' };
        }
    },

    logout() {
        sessionStorage.removeItem('currentUser');
        sessionStorage.removeItem('adminLoggedIn');
        this.currentUser = null;
        this.isAdmin = false;
    },

    checkAuth() {
        const stored = sessionStorage.getItem('currentUser');
        if (stored) {
            this.currentUser = JSON.parse(stored);
            this.isAdmin = this.currentUser.is_admin || this.currentUser.isAdmin || false;
        }
    },

    // ===================== TASKS =====================

    getTasks(filters = {}) {
        // Production: Supabase query
        return this.db?.tasks?.filter(t => t.status === 'active') || [];
    },

    async getTasksAsync(filters = {}) {
        try {
            let query = 'tasks?status=eq.active&select=*';
            if (filters.category) {
                query += '&category=eq.' + filters.category;
            }
            const tasks = await window.supabaseFetch(query, { method: 'GET' });
            return tasks || [];
        } catch (e) {
            console.error('Error fetching tasks:', e);
            return [];
        }
    },

    async getActiveTasks() {
        try {
            const tasks = await window.supabaseFetch('tasks?status=eq.active&select=*', { method: 'GET' });
            return tasks || [];
        } catch (e) {
            console.error('Error fetching active tasks:', e);
            return [];
        }
    },

    async getTaskById(taskId) {
        try {
            const tasks = await window.supabaseFetch('tasks?id=eq.' + taskId + '&select=*', { method: 'GET' });
            return tasks && tasks[0] ? tasks[0] : null;
        } catch (e) {
            console.error('Error fetching task:', e);
            return null;
        }
    },

    async submitTask(taskId, proofText = null, proofLink = null) {
        const task = await this.getTaskById(taskId);
        if (!task) return { success: false, message: 'Task not found.' };

        try {
            const newSubmission = {
                user_id: this.currentUser.id,
                task_id: taskId,
                proof: proofText || null,
                proof_link: proofLink || null,
                status: 'pending',
                created_at: new Date().toISOString()
            };
            
            const data = await window.supabaseFetch('submissions', {
                method: 'POST',
                headers: { 'Prefer': 'return=representation' },
                body: JSON.stringify(newSubmission)
            });
            
            if (typeof showConfetti === 'function') {
                showConfetti(window.innerWidth / 2, window.innerHeight / 2);
            }
            
            return { success: true, message: 'Task submitted successfully. Your HP will be added after approval.' };
        } catch (error) {
            console.error('Submit task error:', error);
            return { success: false, message: error.message || 'Task submission failed.' };
        }
    },

    // Image upload to Supabase Storage
    async uploadProofImage(file, userId) {
        if (!file) return null;
        
        try {
            const fileName = `${userId}/${Date.now()}_${file.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
            const token = localStorage.getItem('supabase_token');
            
            console.log('Uploading image:', fileName);
            console.log('Token exists:', !!token);
            
            const response = await fetch(`${SUPABASE_URL}/storage/v1/object/task-proofs/${fileName}`, {
                method: 'POST',
                headers: {
                    'Authorization': `Bearer ${token || SUPABASE_ANON_KEY}`,
                    'Content-Type': file.type,
                    'x-upsert': 'true'
                },
                body: file
            });
            
            console.log('Upload response:', response.status);
            
            if (!response.ok) {
                const error = await response.text();
                console.error('Upload error:', error);
                throw new Error(error);
            }
            
            // Return public URL
            return `${SUPABASE_URL}/storage/v1/object/public/task-proofs/${fileName}`;
        } catch (error) {
            console.error('Image upload error:', error);
            return null;
        }
    },

    // Submit task with image proof
    async submitTaskWithProof(taskId, proofText = null, proofLink = null, proofImage = null) {
        const task = await this.getTaskById(taskId);
        if (!task) return { success: false, message: 'Task not found' };

        try {
            let proofImageUrl = null;
            
            // Upload image if provided
            if (proofImage && proofImage instanceof File) {
                console.log('Uploading proof image...', proofImage.name, proofImage.size);
                proofImageUrl = await this.uploadProofImage(proofImage, this.currentUser.id);
                console.log('Proof image URL:', proofImageUrl);
            }

            const newSubmission = {
                user_id: this.currentUser.id,
                task_id: taskId,
                proof: proofText || null,
                proof_link: proofLink || null,
                proof_image: proofImageUrl,
                status: 'pending',
                created_at: new Date().toISOString()
            };
            
            console.log('Submitting with data:', newSubmission);
            
            const data = await window.supabaseFetch('submissions', {
                method: 'POST',
                headers: { 'Prefer': 'return=representation' },
                body: JSON.stringify(newSubmission)
            });
            
            console.log('Submission result:', data);
            
            if (typeof showConfetti === 'function') {
                showConfetti(window.innerWidth / 2, window.innerHeight / 2);
            }
            
            return { success: true, message: 'Task submitted successfully! Your points will be added after admin approval.' };
        } catch (error) {
            console.error('Submit task error:', error);
            return { success: false, message: error.message || 'Failed to submit task' };
        }
    },

    async getCompletedTasks() {
        if (!this.currentUser) return [];
        try {
            const submissions = await window.supabaseFetch(
                'submissions?user_id=eq.' + this.currentUser.id + '&select=*&order=created_at.desc', 
                { method: 'GET' }
            );
            return submissions || [];
        } catch (e) {
            console.error('Error fetching submissions:', e);
            return [];
        }
    },

    async getUserSubmissions() {
        if (!this.currentUser) return [];
        try {
            const submissions = await window.supabaseFetch(
                'submissions?user_id=eq.' + this.currentUser.id + '&select=*&order=created_at.desc', 
                { method: 'GET' }
            );
            return submissions || [];
        } catch (e) {
            console.error('Error fetching submissions:', e);
            return [];
        }
    },

    async getPendingSubmissions() {
        try {
            const submissions = await window.supabaseFetch('submissions?status=eq.pending&select=*', { method: 'GET' });
            return submissions || [];
        } catch (e) {
            console.error('Error fetching pending submissions:', e);
            return [];
        }
    },

    // ===================== NECT CLAIMS =====================

    async syncProfileMirror(sourceUser = this.currentUser) {
        if (!sourceUser || !window.supabaseFetch) return null;

        const walletAddress = sourceUser.wallet_address || sourceUser.wallet || sourceUser.walletAddress || null;
        const username = sourceUser.username || sourceUser.name || (sourceUser.email ? sourceUser.email.split('@')[0] : null) || ('user-' + sourceUser.id);
        const payload = {
            auth_user_id: sourceUser.auth_user_id || sourceUser.id,
            username,
            display_name: sourceUser.name || sourceUser.display_name || username,
            email: sourceUser.email || null,
            wallet_address: walletAddress,
            role: sourceUser.is_admin ? 'admin' : (sourceUser.role || 'user'),
            status: sourceUser.status === 'banned' ? 'suspended' : (sourceUser.status || 'active')
        };

        try {
            const existing = await window.supabaseFetch('profiles?auth_user_id=eq.' + (sourceUser.auth_user_id || sourceUser.id) + '&select=id', { method: 'GET' });
            if (existing && existing.length > 0) {
                return await window.supabaseFetch('profiles?id=eq.' + existing[0].id, {
                    method: 'PATCH',
                    headers: { 'Prefer': 'return=representation' },
                    body: JSON.stringify(payload)
                });
            }

            return await window.supabaseFetch('profiles', {
                method: 'POST',
                headers: { 'Prefer': 'return=representation' },
                body: JSON.stringify(payload)
            });
        } catch (error) {
            console.warn('Profile mirror sync skipped:', error.message);
            return null;
        }
    },

    getCurrentWalletAddress() {
        if (!this.currentUser) return null;

        return this.currentUser.wallet_address || this.currentUser.wallet || this.currentUser.walletAddress || null;
    },

    getClaimApiUrl(path = '/claim-allocation') {
        const base = (window.CLAIM_API_BASE || '/api').replace(/\/$/, '');
        const normalizedPath = path.startsWith('/') ? path : `/${path}`;
        return `${base}${normalizedPath}`;
    },

    async fetchNectClaimState() {
        const walletAddress = this.getCurrentWalletAddress();
        if (!walletAddress) {
            return {
                ok: false,
                error: 'Profilinizde Terra wallet address bulunamadi.'
            };
        }

        try {
            const response = await fetch(this.getClaimApiUrl('/claim-allocation'), {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    walletAddress
                })
            });

            const data = await response.json();
            if (!response.ok) {
                throw new Error(data.error || 'Claim allocation fetch failed');
            }

            return data;
        } catch (error) {
            console.error('NECT claim state error:', error);
            return {
                ok: false,
                error: error.message
            };
        }
    },

    async ensureWalletConnected(expectedWalletAddress = null) {
        if (typeof window.walletConnector === 'undefined') {
            throw new Error('Wallet connector not loaded');
        }

        if (!window.walletConnector.isConnected()) {
            await window.walletConnector.connect();
        }

        const connectedAddress = window.walletConnector.getAddress();
        const expectedAddress = expectedWalletAddress || this.getCurrentWalletAddress();

        if (
            expectedAddress &&
            connectedAddress &&
            connectedAddress.toLowerCase() !== expectedAddress.toLowerCase()
        ) {
            throw new Error('The connected wallet does not match the wallet saved in your profile.');
        }

        return connectedAddress;
    },

    async executeNectClaim(claimState) {
        if (!claimState || !claimState.execute || !claimState.execute.executeMsg) {
            throw new Error('No eligible epoch was found for claim.');
        }

        const walletAddress = claimState?.profile?.walletAddress || this.getCurrentWalletAddress();
        await this.ensureWalletConnected(walletAddress);

        const contractAddress = claimState.execute.contractAddress;
        if (!contractAddress) {
            throw new Error('Rewards escrow contract address is missing.');
        }

        const result = await window.walletConnector.executeContract(
            contractAddress,
            claimState.execute.executeMsg,
            [],
            'NECT claim'
        );

        const txHash = result?.txhash || result?.txHash || result?.result?.txhash || null;
        const epochIds = Array.isArray(claimState.claimableEpochs)
            ? claimState.claimableEpochs
                .map(item => Number(item.epochNumber))
                .filter(Number.isFinite)
            : [];

        if (txHash) {
            try {
                await fetch(this.getClaimApiUrl('/claim-report'), {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify({
                        walletAddress,
                        txHash,
                        epochIds
                    })
                });
            } catch (error) {
                console.warn('Claim report failed:', error);
            }
        }

        return {
            success: true,
            raw: result,
            txHash
        };
    },

    async smartContractQuery(contractAddress, queryMsg) {
        if (!contractAddress) {
            throw new Error('Contract address is missing.');
        }

        const encoded = btoa(JSON.stringify(queryMsg));
        const response = await fetch(
            `${window.TERRA_LCD_URL}/cosmwasm/wasm/v1/contract/${contractAddress}/smart/${encoded}`
        );

        const payload = await response.json();
        if (!response.ok) {
            throw new Error(payload?.message || payload?.error || `Contract query failed (${response.status})`);
        }

        return payload.data || null;
    },

    async fetchWalletNectBalance(walletAddress = null) {
        const address = walletAddress || this.getCurrentWalletAddress();
        if (!address) {
            return 0;
        }

        try {
            const balance = await this.smartContractQuery(window.NECT_TOKEN_ADDRESS, {
                balance: { address }
            });

            return Number(balance?.balance || 0) / 1000000;
        } catch (error) {
            console.error('NECT balance query failed:', error);
            return 0;
        }
    },

    async fetchLockerPositions(walletAddress = null) {
        const owner = walletAddress || this.getCurrentWalletAddress();
        if (!owner) {
            return [];
        }

        try {
            const data = await this.smartContractQuery(window.NECT_LOCKER_ADDRESS, {
                positions_by_owner: {
                    owner,
                    limit: 50
                }
            });

            return Array.isArray(data?.positions) ? data.positions : [];
        } catch (error) {
            console.error('Locker positions query failed:', error);
            return [];
        }
    },

    async fetchLockPower(walletAddress = null) {
        const owner = walletAddress || this.getCurrentWalletAddress();
        if (!owner) {
            return {
                totalLockedAmount: 0,
                totalLockPower: 0,
                activePositions: 0
            };
        }

        try {
            const data = await this.smartContractQuery(window.NECT_LOCKER_ADDRESS, {
                lock_power: { owner }
            });

            return {
                totalLockedAmount: Number(data?.total_locked_amount || 0) / 1000000,
                totalLockPower: Number(data?.total_lock_power || 0) / 1000000,
                activePositions: Number(data?.active_positions || 0)
            };
        } catch (error) {
            console.error('Lock power query failed:', error);
            return {
                totalLockedAmount: 0,
                totalLockPower: 0,
                activePositions: 0
            };
        }
    },

    async fetchClaimHistory(limit = 6) {
        const walletAddress = this.getCurrentWalletAddress();
        if (!walletAddress || !window.supabaseFetch) {
            return [];
        }

        try {
            const rows = await window.supabaseFetch(
                `epoch_allocations?wallet_address=eq.${encodeURIComponent(walletAddress)}&select=id,epoch_id,total_nect_amount,liquid_nect_amount,locked_nect_amount,onchain_status,claim_tx_hash,claimed_at,created_at,epochs(epoch_number,status,ends_at)&order=created_at.desc&limit=${Number(limit) || 6}`,
                { method: 'GET' }
            );

            return Array.isArray(rows) ? rows : [];
        } catch (error) {
            console.error('Claim history fetch failed:', error);
            return [];
        }
    },

    async fetchEpochOverview(limit = 4) {
        if (!window.supabaseFetch) {
            return [];
        }

        try {
            const rows = await window.supabaseFetch(
                `epochs?select=id,epoch_number,status,starts_at,ends_at,nect_budget_total,liquid_bps,locked_bps,created_at&order=epoch_number.desc&limit=${Number(limit) || 4}`,
                { method: 'GET' }
            );

            return Array.isArray(rows) ? rows : [];
        } catch (error) {
            console.error('Epoch overview fetch failed:', error);
            return [];
        }
    },

    async createNectLock({ amountNect, durationSeconds }) {
        const walletAddress = this.getCurrentWalletAddress();
        if (!walletAddress) {
            throw new Error('Profilinizde Terra wallet address bulunamadi.');
        }

        await this.ensureWalletConnected(walletAddress);

        const amountMicro = Math.floor(Number(amountNect) * 1000000);
        if (!Number.isFinite(amountMicro) || amountMicro <= 0) {
            throw new Error('Gecerli bir NECT miktari girin.');
        }

        const executeMsg = {
            send: {
                contract: window.NECT_LOCKER_ADDRESS,
                amount: String(amountMicro),
                msg: btoa(
                    JSON.stringify({
                        create_lock: {
                            duration_seconds: Number(durationSeconds),
                            source: 'manual'
                        }
                    })
                )
            }
        };

        const result = await window.walletConnector.executeContract(
            window.NECT_TOKEN_ADDRESS,
            executeMsg,
            [],
            'NECT manual lock'
        );

        return {
            success: true,
            raw: result,
            txHash: result?.txhash || result?.txHash || result?.result?.txhash || null
        };
    },

    async extendNectLock(positionId, newDurationSeconds) {
        const walletAddress = this.getCurrentWalletAddress();
        await this.ensureWalletConnected(walletAddress);

        const result = await window.walletConnector.executeContract(
            window.NECT_LOCKER_ADDRESS,
            {
                extend_lock: {
                    position_id: Number(positionId),
                    new_duration_seconds: Number(newDurationSeconds)
                }
            },
            [],
            'NECT lock extension'
        );

        return {
            success: true,
            raw: result,
            txHash: result?.txhash || result?.txHash || result?.result?.txhash || null
        };
    },

    async unlockNectLock(positionId) {
        const walletAddress = this.getCurrentWalletAddress();
        await this.ensureWalletConnected(walletAddress);

        const result = await window.walletConnector.executeContract(
            window.NECT_LOCKER_ADDRESS,
            {
                unlock: {
                    position_id: Number(positionId)
                }
            },
            [],
            'NECT lock unlock'
        );

        return {
            success: true,
            raw: result,
            txHash: result?.txhash || result?.txHash || result?.result?.txhash || null
        };
    },

    // ===================== REFERRALS =====================

    generateReferralCode() {
        return 'REF' + Math.random().toString(36).substr(2, 8).toUpperCase();
    },

    getReferrals() {
        if (!this.currentUser) return [];
        
        if (this.isDemoMode) {
            return this.db.users.filter(u => u.referredBy === this.currentUser.referralCode);
        }
        return [];
    },

    // ===================== LEADERBOARD =====================

    async getLeaderboard(limit = 50) {
        try {
            const users = await window.supabaseFetch('users?select=id,name,username,points&order=points.desc&limit=' + limit, { method: 'GET' });
            return users || [];
        } catch (e) {
            console.error('Error fetching leaderboard:', e);
            return [];
        }
    },

    async getUserRank(userId) {
        try {
            const users = await this.getLeaderboard(1000);
            return users.findIndex(u => u.id === userId) + 1;
        } catch (e) {
            console.error('Error getting user rank:', e);
            return null;
        }
    },

    // ===================== STATS =====================

    getStats() {
        if (this.isDemoMode) {
            return {
                totalUsers: this.db.users.length,
                totalTasks: this.db.tasks.length,
                activeTasks: this.db.tasks.filter(t => t.status === 'active').length,
                totalSubmissions: this.db.submissions.length,
                pendingSubmissions: this.db.submissions.filter(s => s.status === 'pending').length,
                totalPointsDistributed: this.db.users.reduce((sum, u) => sum + (u.totalEarned || 0), 0)
            };
        }
        return {
            totalUsers: 0,
            totalTasks: 0,
            activeTasks: 0,
            totalSubmissions: 0,
            pendingSubmissions: 0,
            totalPointsDistributed: 0,
            approvedSubmissions: 0
        };
    },

    // ===================== UI HELPERS =====================

    updateUI() {
        this.initDropdowns();
        this.initTabs();
        this.initAccordions();
        
        // Update navigation
        if (this.currentUser) {
            const balanceEl = document.getElementById('userBalance');
            if (balanceEl) {
                balanceEl.textContent = this.currentUser.points.toLocaleString();
            }
        }
    },

    initMobileMenu() {
        const toggle = document.getElementById('navToggle');
        const menu = document.getElementById('navMenu');
        
        if (toggle && menu) {
            toggle.addEventListener('click', () => {
                menu.classList.toggle('active');
            });
        }
    },

    initDropdowns() {
        document.querySelectorAll('.dropdown').forEach(dropdown => {
            const trigger = dropdown.querySelector('.dropdown-trigger');
            const content = dropdown.querySelector('.dropdown-content');
            
            if (trigger && content) {
                trigger.addEventListener('click', (e) => {
                    e.stopPropagation();
                    content.classList.toggle('show');
                });
            }
        });
    },

    initTabs() {
        document.querySelectorAll('.tab-btn').forEach(btn => {
            btn.addEventListener('click', () => {
                const tabId = btn.dataset.tab;
                
                btn.parentElement.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                
                document.querySelectorAll('.tab-content').forEach(content => {
                    content.classList.remove('active');
                });
                document.getElementById(tabId)?.classList.add('active');
            });
        });
    },

    initAccordions() {
        document.querySelectorAll('.accordion-header').forEach(header => {
            header.addEventListener('click', () => {
                const content = header.nextElementSibling;
                header.classList.toggle('active');
                content?.classList.toggle('show');
            });
        });
    },

    updateCurrentUser() {
        const user = this.db.users.find(u => u.id === this.currentUser.id);
        if (user) {
            this.currentUser = user;
            sessionStorage.setItem('currentUser', JSON.stringify(user));
        }
    },

    // Toast notification
    showToast(type, title, message) {
        const container = document.querySelector('.toast-container') || this.createToastContainer();
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="fas ${type === 'success' ? 'fa-check-circle' : type === 'error' ? 'fa-times-circle' : type === 'warning' ? 'fa-exclamation-triangle' : 'fa-info-circle'}"></i>
            </div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 300);
        }, 4000);
    },

    createToastContainer() {
        const container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
        return container;
    },

    // ===================== LEVEL SYSTEM =====================
    getLevelInfo(points) {
        const levels = [
            { name: 'Bronze', min: 0, max: 999, color: '#cd7f32', icon: 'fa-medal' },
            { name: 'Silver', min: 1000, max: 4999, color: '#c0c0c0', icon: 'fa-medal' },
            { name: 'Gold', min: 5000, max: 14999, color: '#ffd700', icon: 'fa-crown' },
            { name: 'Platinum', min: 15000, max: 49999, color: '#e5e4e2', icon: 'fa-gem' },
            { name: 'Diamond', min: 50000, max: Infinity, color: '#b9f2ff', icon: 'fa-diamond' }
        ];
        
        const level = levels.find(l => points >= l.min && points <= l.max) || levels[0];
        const currentIndex = levels.indexOf(level);
        const nextLevel = levels[currentIndex + 1];
        
        return {
            current: level,
            next: nextLevel,
            progress: nextLevel ? ((points - level.min) / (nextLevel.min - level.min)) * 100 : 100,
            pointsToNext: nextLevel ? nextLevel.min - points : 0
        };
    },

    async updateUserLevel() {
        if (!this.currentUser) return;
        
        const levelInfo = this.getLevelInfo(this.currentUser.points);
        if (levelInfo.current.name.toLowerCase() !== this.currentUser.level) {
            await this.updateUserField('level', levelInfo.current.name.toLowerCase());
        }
    },

    // ===================== STREAK SYSTEM =====================
    checkDailyLogin() {
        if (!this.currentUser) return null;
        
        const lastLogin = this.currentUser.last_login_date;
        const today = new Date().toISOString().split('T')[0];
        
        if (lastLogin === today) {
            return { claimed: true, streak: this.currentUser.streak };
        }
        
        const yesterday = new Date();
        yesterday.setDate(yesterday.getDate() - 1);
        const yesterdayStr = yesterday.toISOString().split('T')[0];
        
        let newStreak = 1;
        if (lastLogin === yesterdayStr) {
            newStreak = (this.currentUser.streak || 0) + 1;
        }
        
        const reward = this.config.dailyLoginRewards[Math.min(newStreak - 1, 6)];
        
        return {
            claimed: false,
            streak: newStreak,
            reward: reward,
            canClaim: true
        };
    },

    async claimDailyReward() {
        if (!this.currentUser) return { success: false, message: 'Please sign in first.' };
        
        const loginInfo = this.checkDailyLogin();
        if (!loginInfo.canClaim) {
            return { success: false, message: 'You already claimed the daily reward.' };
        }
        
        const today = new Date().toISOString().split('T')[0];
        
        await this.updateUserField('streak', loginInfo.streak);
        await this.updateUserField('last_login_date', today);
        await this.addPoints(loginInfo.reward, 'Daily login reward');
        
        return {
            success: true,
            message: `You earned ${loginInfo.reward} HP!`,
            streak: loginInfo.streak,
            reward: loginInfo.reward
        };
    },

    // ===================== RATE LIMITING =====================
    checkSubmissionLimit() {
        if (!this.currentUser) return { canSubmit: false, remaining: 0 };
        
        const today = new Date().toISOString().split('T')[0];
        const lastDate = this.currentUser.last_submission_date;
        
        if (lastDate !== today) {
            return { canSubmit: true, remaining: this.config.maxSubmissionsPerDay, reset: true };
        }
        
        const todayCount = this.currentUser.today_submissions || 0;
        const remaining = this.config.maxSubmissionsPerDay - todayCount;
        
        return {
            canSubmit: remaining > 0,
            remaining: remaining,
            reset: false
        };
    },

    async incrementSubmissionCount() {
        const today = new Date().toISOString().split('T')[0];
        const limit = this.checkSubmissionLimit();
        
        if (limit.reset) {
            await this.updateUserField('today_submissions', 1);
            await this.updateUserField('last_submission_date', today);
        } else {
            await this.updateUserField('today_submissions', (this.currentUser.today_submissions || 0) + 1);
        }
    },

    // ===================== POINTS MANAGEMENT =====================
    async addPoints(amount, reason = '') {
        if (!this.currentUser) return;
        
        const newPoints = (this.currentUser.points || 0) + amount;
        const newTotal = (this.currentUser.total_earned || 0) + amount;
        
        await window.supabaseFetch(`users?id=eq.${this.currentUser.id}`, {
            method: 'PATCH',
            headers: { 'Prefer': 'return=representation' },
            body: JSON.stringify({
                points: newPoints,
                total_earned: newTotal
            })
        });
        
        this.currentUser.points = newPoints;
        this.currentUser.total_earned = newTotal;
        sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
        
        this.updateUserLevel();
        
        if (typeof showConfetti === 'function' && amount >= 50) {
            showConfetti(window.innerWidth / 2, window.innerHeight / 2);
        }
    },

    async updateUserField(field, value) {
        if (!this.currentUser) return;
        
        await window.supabaseFetch(`users?id=eq.${this.currentUser.id}`, {
            method: 'PATCH',
            body: JSON.stringify({ [field]: value })
        });
        
        this.currentUser[field] = value;
        sessionStorage.setItem('currentUser', JSON.stringify(this.currentUser));
    },

    // ===================== WHEEL SYSTEM =====================
    getWheelInfo() {
        if (!this.currentUser) return { canSpin: false };
        
        const lastSpin = this.currentUser.last_wheel_spin;
        const lastSpinDate = lastSpin ? new Date(lastSpin) : null;
        const now = new Date();
        
        if (!lastSpinDate) {
            return { canSpin: true, nextSpin: null };
        }
        
        const daysSince = Math.floor((now - lastSpinDate) / (1000 * 60 * 60 * 24));
        
        if (daysSince >= this.config.wheelCooldown) {
            return { canSpin: true, nextSpin: null };
        }
        
        const nextSpinDate = new Date(lastSpinDate);
        nextSpinDate.setDate(nextSpinDate.getDate() + this.config.wheelCooldown);
        
        return {
            canSpin: false,
            nextSpin: nextSpinDate.toISOString(),
            daysLeft: this.config.wheelCooldown - daysSince
        };
    },

    async spinWheel() {
        const wheelInfo = this.getWheelInfo();
        if (!wheelInfo.canSpin) {
            return { success: false, message: 'You need to wait ' + wheelInfo.daysLeft + ' day(s) before spinning again.' };
        }
        
        const prizes = [
            { amount: 10, chance: 30, label: '10 HP' },
            { amount: 25, chance: 25, label: '25 HP' },
            { amount: 50, chance: 20, label: '50 HP' },
            { amount: 100, chance: 15, label: '100 HP' },
            { amount: 200, chance: 7, label: '200 HP' },
            { amount: 500, chance: 3, label: '500 HP' }
        ];
        
        let random = Math.random() * 100;
        let cumulative = 0;
        let wonPrize = prizes[0];
        
        for (const prize of prizes) {
            cumulative += prize.chance;
            if (random <= cumulative) {
                wonPrize = prize;
                break;
            }
        }
        
        await this.updateUserField('last_wheel_spin', new Date().toISOString());
        await this.addPoints(wonPrize.amount, 'Lucky wheel reward');
        
        return {
            success: true,
            prize: wonPrize,
            message: `Congrats! You won ${wonPrize.label}!`
        };
    },

    // ===================== SEED DATA =====================

    seedData() {
        if (!this.isDemoMode) return; // Only seed in demo mode

        this.db = {
            users: [
                {
                    id: 1,
                    name: 'Admin',
                    username: 'admin',
                    email: 'admin@hivetasks.com',
                    password: 'admin123',
                    twitter: '@admin_hive',
                    telegram: '@admin_hive',
                    wallet: 'terra1admin123456789abcdefghijklmnopqrstuvwxyz',
                    isAdmin: true,
                    isPremium: true,
                    points: 50000,
                    totalEarned: 75000,
                    streak: 45,
                    referrals: 150,
                    referralEarnings: 7500,
                    referralCode: 'REFADMIN01',
                    createdAt: '2025-01-01'
                },
                {
                    id: 2,
                    name: 'Max Crypto',
                    username: 'cryptomax',
                    email: 'max@example.com',
                    password: 'user123',
                    twitter: '@cryptomax',
                    telegram: '@cryptomax',
                    wallet: 'terra1max123456789abcdefghijklmnopqrstuvwxyz',
                    isAdmin: false,
                    isPremium: true,
                    points: 12500,
                    totalEarned: 18000,
                    streak: 30,
                    referrals: 25,
                    referralEarnings: 1250,
                    referralCode: 'REFMAX1234',
                    createdAt: '2025-02-15'
                }
            ],
            tasks: [
                {
                    id: 1,
                    title: 'Share on X',
                    description: 'Share Nectar Hive on X and earn 50 HP.',
                    category: 'social',
                    points: 50,
                    link: 'https://twitter.com',
                    proofRequired: true,
                    taskLimit: 100,
                    completions: 45,
                    status: 'active',
                    createdAt: '2025-01-01'
                },
                {
                    id: 2,
                    title: 'Join Telegram',
                    description: 'Join the official Telegram group and earn 30 HP.',
                    category: 'social',
                    points: 30,
                    link: 'https://t.me/hivetasks',
                    proofRequired: true,
                    taskLimit: 200,
                    completions: 128,
                    status: 'active',
                    createdAt: '2025-01-01'
                },
                {
                    id: 3,
                    title: 'Watch the Intro Video',
                    description: 'Watch the platform intro video and submit feedback.',
                    category: 'content',
                    points: 100,
                    proofRequired: true,
                    taskLimit: 50,
                    completions: 23,
                    status: 'active',
                    createdAt: '2025-01-15'
                },
                {
                    id: 4,
                    title: 'Bug Raporla',
                    description: 'Report a bug you found on the platform and earn 200 HP.',
                    category: 'bug',
                    points: 200,
                    proofRequired: true,
                    taskLimit: 0,
                    completions: 5,
                    status: 'active',
                    createdAt: '2025-02-01'
                },
                {
                    id: 5,
                    title: 'Translate an Article',
                    description: 'Translate platform documentation into Turkish.',
                    category: 'translation',
                    points: 500,
                    proofRequired: true,
                    taskLimit: 10,
                    completions: 3,
                    status: 'active',
                    createdAt: '2025-02-15'
                }
            ],
            submissions: [],
            notifications: []
        };

        this.saveToStorage();
        console.log('Demo data seeded');
    }
};

// Make available immediately
window.HiveTask = HiveTask;
window.showToast = (type, title, msg) => HiveTask.showToast(type, title, msg);

// ===================== UI COMPONENTS =====================

const UI = {
    // Toast Notifications
    toast(type, title, message) {
        const container = document.querySelector('.toast-container') || this.createToastContainer();
        
        const icons = {
            success: 'fa-check-circle',
            error: 'fa-times-circle',
            warning: 'fa-exclamation-triangle',
            info: 'fa-info-circle'
        };
        
        const toast = document.createElement('div');
        toast.className = `toast toast-${type} animate-slide-in-up`;
        toast.innerHTML = `
            <div class="toast-icon">
                <i class="fas ${icons[type] || icons.info}"></i>
            </div>
            <div class="toast-content">
                <div class="toast-title">${title}</div>
                <div class="toast-message">${message}</div>
            </div>
            <button class="toast-close" onclick="this.parentElement.remove()">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        container.appendChild(toast);
        
        setTimeout(() => toast.classList.add('show'), 10);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 400);
        }, 5000);
    },
    
    createToastContainer() {
        const container = document.createElement('div');
        container.className = 'toast-container';
        document.body.appendChild(container);
        return container;
    },
    
    // Tooltips
    initTooltips() {
        const tooltips = document.querySelectorAll('[data-tooltip]');
        tooltips.forEach(el => {
            el.addEventListener('mouseenter', (e) => {
                const text = el.getAttribute('data-tooltip');
                const tooltip = document.createElement('div');
                tooltip.className = 'tooltip';
                tooltip.textContent = text;
                tooltip.id = 'tooltip-' + Date.now();
                document.body.appendChild(tooltip);
                
                const rect = el.getBoundingClientRect();
                tooltip.style.left = rect.left + rect.width / 2 - tooltip.offsetWidth / 2 + 'px';
                tooltip.style.top = rect.top - tooltip.offsetHeight - 10 + 'px';
                
                el._tooltip = tooltip;
            });
            
            el.addEventListener('mouseleave', () => {
                if (el._tooltip) {
                    el._tooltip.remove();
                    el._tooltip = null;
                }
            });
        });
    },
    
    // Progress Bar
    progressBar(containerId, options = {}) {
        const {
            value = 0,
            max = 100,
            label = '',
            showValue = true,
            color = 'purple',
            animated = true
        } = options;
        
        const percentage = Math.min((value / max) * 100, 100);
        
        const container = document.getElementById(containerId);
        if (!container) return;
        
        container.innerHTML = `
            ${label || showValue ? `
                <div class="progress-label">
                    <span class="label">${label}</span>
                    <span class="value">${showValue ? Math.round(percentage) + '%' : ''}</span>
                </div>
            ` : ''}
            <div class="progress-container" style="height: ${options.height || 10}px">
                <div class="progress-bar progress-${color} ${animated ? 'animated' : ''}" 
                     style="width: 0%" 
                     data-target="${percentage}">
                </div>
            </div>
        `;
        
        if (animated) {
            setTimeout(() => {
                const bar = container.querySelector('.progress-bar');
                if (bar) bar.style.width = percentage + '%';
            }, 50);
        }
        
        return { setValue: (val) => this.updateProgressBar(containerId, val, max) };
    },
    
    updateProgressBar(containerId, value, max = 100) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        const percentage = Math.min((value / max) * 100, 100);
        const bar = container.querySelector('.progress-bar');
        const valueEl = container.querySelector('.progress-label .value');
        
        if (bar) bar.style.width = percentage + '%';
        if (valueEl) valueEl.textContent = Math.round(percentage) + '%';
    },
    
    // Circular Progress
    circularProgress(containerId, value, max = 100, label = '') {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        const percentage = Math.min((value / max) * 100, 100);
        const circumference = 2 * Math.PI * 50;
        const offset = circumference - (percentage / 100) * circumference;
        
        container.innerHTML = `
            <div class="progress-circle">
                <svg viewBox="0 0 120 120">
                    <circle class="progress-bg" cx="60" cy="60" r="50"/>
                    <circle class="progress-fill" cx="60" cy="60" r="50" 
                            stroke-dasharray="${circumference}" 
                            stroke-dashoffset="${circumference}"/>
                </svg>
                <div class="progress-value">${Math.round(percentage)}%</div>
                <div class="progress-label-text">${label}</div>
            </div>
        `;
        
        setTimeout(() => {
            const fill = container.querySelector('.progress-fill');
            if (fill) fill.style.strokeDashoffset = offset;
        }, 50);
    },
    
    // Skeleton Loaders
    showSkeleton(type, count = 1) {
        const skeletons = {
            card: () => `
                <div class="skeleton skeleton-card">
                    <div style="display: flex; gap: 16px; margin-bottom: 16px;">
                        <div class="skeleton skeleton-avatar"></div>
                        <div style="flex: 1;">
                            <div class="skeleton skeleton-text" style="width: 60%; margin-bottom: 8px;"></div>
                            <div class="skeleton skeleton-text-sm"></div>
                        </div>
                    </div>
                    <div class="skeleton skeleton-text"></div>
                    <div class="skeleton skeleton-text" style="width: 80%;"></div>
                </div>
            `,
            task: () => `
                <div class="skeleton skeleton-task">
                    <div style="display: flex; justify-content: space-between; margin-bottom: 12px;">
                        <div class="skeleton skeleton-text" style="width: 50%; height: 20px;"></div>
                        <div class="skeleton skeleton-text" style="width: 80px; height: 28px; border-radius: 20px;"></div>
                    </div>
                    <div class="skeleton skeleton-text"></div>
                    <div class="skeleton skeleton-text" style="width: 70%; margin-bottom: 16px;"></div>
                    <div class="skeleton skeleton-btn" style="width: 100%;"></div>
                </div>
            `,
            table: () => `
                <div class="skeleton skeleton-table-row">
                    <div style="display: flex; align-items: center; gap: 16px;">
                        <div class="skeleton skeleton-avatar"></div>
                        <div class="skeleton skeleton-text" style="width: 30%;"></div>
                        <div class="skeleton skeleton-text" style="width: 20%;"></div>
                        <div class="skeleton skeleton-text" style="width: 15%;"></div>
                    </div>
                </div>
            `,
            user: () => `
                <div style="display: flex; align-items: center; gap: 16px; padding: 16px;">
                    <div class="skeleton skeleton-avatar"></div>
                    <div style="flex: 1;">
                        <div class="skeleton skeleton-text" style="width: 40%; margin-bottom: 8px;"></div>
                        <div class="skeleton skeleton-text-sm"></div>
                    </div>
                </div>
            `
        };
        
        return skeletons[type] ? skeletons[type]() : '';
    },
    
    // Show multiple skeletons
    showSkeletons(containerId, type, count = 3) {
        const container = document.getElementById(containerId);
        if (!container) return;
        
        container.innerHTML = Array(count).fill(0).map(() => this.showSkeleton(type)).join('');
    },
    
    // Particle Background
    initParticles(options = {}) {
        const {
            count = 30,
            colors = ['purple', 'cyan', 'gold'],
            container = document.body
        } = options;
        
        const existing = container.querySelector('.particle-bg');
        if (existing) existing.remove();
        
        const particleContainer = document.createElement('div');
        particleContainer.className = 'particle-bg';
        
        for (let i = 0; i < count; i++) {
            const particle = document.createElement('div');
            const color = colors[Math.floor(Math.random() * colors.length)];
            const size = Math.random() * 6 + 2;
            const x = Math.random() * 100;
            const y = Math.random() * 100;
            const delay = Math.random() * 5;
            const duration = Math.random() * 10 + 10;
            
            particle.className = `particle particle-${color}`;
            particle.style.cssText = `
                width: ${size}px;
                height: ${size}px;
                left: ${x}%;
                top: ${y}%;
                animation-delay: ${delay}s;
                animation-duration: ${duration}s;
            `;
            
            particleContainer.appendChild(particle);
        }
        
        container.insertBefore(particleContainer, container.firstChild);
        return particleContainer;
    },
    
    // Modal
    showModal(options = {}) {
        const {
            title = '',
            content = '',
            buttons = [],
            onClose = () => {}
        } = options;
        
        const overlay = document.createElement('div');
        overlay.className = 'modal-overlay';
        
        const btnHtml = buttons.map((btn, i) => 
            `<button class="btn ${btn.primary ? 'btn-primary' : 'btn-secondary'}" 
                     data-modal-btn="${i}">${btn.text}</button>`
        ).join('');
        
        overlay.innerHTML = `
            <div class="modal">
                <div class="modal-header">
                    <h3 class="modal-title">${title}</h3>
                    <button class="modal-close" data-modal-close>&times;</button>
                </div>
                <div class="modal-content">${content}</div>
                ${buttons.length ? `<div class="modal-buttons" style="display: flex; gap: 12px; margin-top: 24px; justify-content: flex-end;">${btnHtml}</div>` : ''}
            </div>
        `;
        
        document.body.appendChild(overlay);
        document.body.style.overflow = 'hidden';
        
        setTimeout(() => overlay.classList.add('show'), 10);
        
        const closeModal = () => {
            overlay.classList.remove('show');
            setTimeout(() => {
                overlay.remove();
                document.body.style.overflow = '';
                onClose();
            }, 300);
        };
        
        overlay.querySelector('[data-modal-close]').addEventListener('click', closeModal);
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) closeModal();
        });
        
        buttons.forEach((btn, i) => {
            overlay.querySelector(`[data-modal-btn="${i}"]`).addEventListener('click', () => btn.onClick(closeModal));
        });
        
        return { close: closeModal };
    },
    
    // Loading Spinner
    spinner(size = 'md') {
        const sizes = { sm: 20, md: 40, lg: 60 };
        return `<div class="loading-spinner" style="width: ${sizes[size]}px; height: ${sizes[size]}px;"></div>`;
    },
    
    // Loading Dots
    loadingDots() {
        return `<div class="loading-dots"><span></span><span></span><span></span></div>`;
    },
    
    // Empty State
    emptyState(icon = 'fa-inbox', title = 'No data yet', message = 'There is no content to display right now.') {
        return `
            <div class="empty-state">
                <div class="empty-state-icon"><i class="fas ${icon}"></i></div>
                <h3 class="empty-state-title">${title}</h3>
                <p class="empty-state-message">${message}</p>
            </div>
        `;
    },
    
    // Badge
    badge(text, type = 'purple') {
        return `<span class="badge badge-${type}">${text}</span>`;
    },
    
    // Fade in elements on scroll
    initFadeIn() {
        const elements = document.querySelectorAll('.fade-in-element');
        if (!elements.length) return;
        
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('visible');
                }
            });
        }, { threshold: 0.1 });
        
        elements.forEach(el => observer.observe(el));
    }
};

window.UI = UI;
window.showToast = (type, title, msg) => UI.toast(type, title, msg);

// ===================== COUNTER ANIMATION =====================
function animateCounter(element, target, duration = 1500, prefix = '', suffix = '') {
    if (!element) return;
    
    const start = 0;
    const startTime = performance.now();
    
    function update(currentTime) {
        const elapsed = currentTime - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const easeOut = 1 - Math.pow(1 - progress, 3);
        const current = Math.floor(start + (target - start) * easeOut);
        
        element.textContent = prefix + current.toLocaleString() + suffix;
        
        if (progress < 1) {
            requestAnimationFrame(update);
        } else {
            element.textContent = prefix + target.toLocaleString() + suffix;
            element.classList.add('counter-animated', 'bump');
            setTimeout(() => element.classList.remove('bump'), 300);
        }
    }
    
    requestAnimationFrame(update);
}

function animateAllCounters() {
    document.querySelectorAll('[data-counter]').forEach(el => {
        const target = parseInt(el.dataset.counter, 10);
        const prefix = el.dataset.prefix || '';
        const suffix = el.dataset.suffix || '';
        animateCounter(el, target, 1500, prefix, suffix);
    });
}

window.animateCounter = animateCounter;
window.animateAllCounters = animateAllCounters;

// ===================== SKELETON LOADER =====================
function showSkeleton(elementId, type = 'card') {
    const container = document.getElementById(elementId);
    if (!container) return;
    
    const skeletons = {
        card: '<div class="skeleton skeleton-card"></div>',
        stat: '<div class="skeleton skeleton-stat-card"></div>',
        row: '<div class="skeleton skeleton-user-row"></div>'
    };
    
    container.innerHTML = `<div class="grid grid-cols-3 gap-4">${skeletons[type].repeat(3)}</div>`;
}

window.showSkeleton = showSkeleton;

// Initialize
const initApp = async () => {
    await HiveTask.init();
    // Add global helper functions
    window.getCurrentUser = () => HiveTask.currentUser;
    window.saveUsers = () => HiveTask.saveToStorage();
    window.getUsers = () => HiveTask.db?.users || [];
    window.formatDate = (dateStr) => {
        if (!dateStr) return '';
        const d = new Date(dateStr);
        return d.toLocaleDateString('tr-TR');
    };
    window.showToast = (msg, type) => HiveTask.showToast(type || 'info', type === 'error' ? 'Hata' : 'Bilgi', msg);
    
    // Initialize lazy loading
    initLazyLoading();
    
    // Initialize PWA
    initPWA();
    
    // Mobile menu toggle
    const mobileMenuBtn = document.querySelector('.mobile-menu-btn');
    const nav = document.querySelector('.nav');
    
    if (mobileMenuBtn && nav) {
        const ensureMobileActions = () => {
            if (nav.querySelector('.nav-mobile-actions')) return;

            const actionLinks = Array.from(document.querySelectorAll('.header-actions a.btn'))
                .filter(link => !link.classList.contains('btn-admin'));

            if (!actionLinks.length) return;

            const mobileActions = document.createElement('div');
            mobileActions.className = 'nav-mobile-actions';
            mobileActions.innerHTML = actionLinks.map(link => {
                const label = link.textContent.trim();
                return `<a href="${link.getAttribute('href')}" class="nav-mobile-action ${link.classList.contains('btn-primary') ? 'primary' : ''}">${label}</a>`;
            }).join('');
            nav.appendChild(mobileActions);
        };

        ensureMobileActions();

        mobileMenuBtn.addEventListener('click', () => {
            mobileMenuBtn.classList.toggle('active');
            nav.classList.toggle('active');
        });
        
        // Close menu when clicking a link
        nav.querySelectorAll('.nav-link, .nav-mobile-action').forEach(link => {
            link.addEventListener('click', () => {
                mobileMenuBtn.classList.remove('active');
                nav.classList.remove('active');
            });
        });
    }
    
    // Initialize tooltips
    UI.initTooltips();
};

// Lazy Loading with Intersection Observer
function initLazyLoading() {
    if ('IntersectionObserver' in window) {
        const lazyImages = document.querySelectorAll('img[data-src]');
        
        const imageObserver = new IntersectionObserver((entries, observer) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const img = entry.target;
                    img.src = img.dataset.src;
                    img.classList.add('loaded');
                    observer.unobserve(img);
                }
            });
        }, {
            rootMargin: '50px 0px',
            threshold: 0.01
        });
        
        lazyImages.forEach(img => imageObserver.observe(img));
    }
}

// PWA Registration
function initPWA() {
    if ('serviceWorker' in navigator) {
        window.addEventListener('load', () => {
            navigator.serviceWorker.register('/sw.js')
                .then(reg => console.log('SW registered:', reg.scope))
                .catch(err => console.log('SW registration failed:', err));
        });
    }
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
} else {
    initApp();
}

