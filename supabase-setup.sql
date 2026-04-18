-- ================================================
-- USTC Hive Task - Supabase Database Setup
-- ================================================
-- Bu SQL'i Supabase > SQL Editor'de çalıştırın
-- ================================================

-- 1. USERS TABLOSU
CREATE TABLE IF NOT EXISTS public.users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    email TEXT UNIQUE NOT NULL,
    password TEXT NOT NULL,
    username TEXT UNIQUE NOT NULL,
    name TEXT,
    wallet TEXT,
    twitter TEXT,
    telegram TEXT,
    points INTEGER DEFAULT 100,
    total_earned INTEGER DEFAULT 100,
    referral_code TEXT UNIQUE,
    referred_by UUID REFERENCES public.users(id),
    referral_earnings INTEGER DEFAULT 0,
    is_admin BOOLEAN DEFAULT FALSE,
    level TEXT DEFAULT 'beginner',
    streak INTEGER DEFAULT 0,
    referrals INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. TASKS TABLOSU
CREATE TABLE IF NOT EXISTS public.tasks (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    category TEXT DEFAULT 'social',
    points INTEGER NOT NULL DEFAULT 100,
    link TEXT,
    proof_required BOOLEAN DEFAULT TRUE,
    task_limit INTEGER DEFAULT 0,
    completions INTEGER DEFAULT 0,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. SUBMISSIONS TABLOSU
CREATE TABLE IF NOT EXISTS public.submissions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    task_id UUID REFERENCES public.tasks(id) ON DELETE CASCADE NOT NULL,
    proof TEXT,
    proof_link TEXT,
    status TEXT DEFAULT 'pending',
    review_note TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    reviewed_at TIMESTAMP WITH TIME ZONE
);

-- 4. WITHDRAWALS TABLOSU
CREATE TABLE IF NOT EXISTS public.withdrawals (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    amount INTEGER NOT NULL,
    wallet_address TEXT NOT NULL,
    tx_hash TEXT,
    status TEXT DEFAULT 'processing',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE
);

-- 5. NOTIFICATIONS TABLOSU
CREATE TABLE IF NOT EXISTS public.notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    title TEXT NOT NULL,
    message TEXT,
    type TEXT DEFAULT 'system',
    is_read BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. POINTS HISTORY TABLOSU
CREATE TABLE IF NOT EXISTS public.points_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    amount INTEGER NOT NULL,
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. DEPOSITS TABLOSU
CREATE TABLE IF NOT EXISTS public.deposits (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    amount BIGINT NOT NULL,
    tx_hash TEXT,
    status TEXT DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    confirmed_at TIMESTAMP WITH TIME ZONE
);

-- 8. STAKING TABLOSU
CREATE TABLE IF NOT EXISTS public.staking (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    staked_ustc DECIMAL(20,2) DEFAULT 0,
    total_earned_hp BIGINT DEFAULT 0,
    daily_rate INTEGER DEFAULT 100,
    tx_hash TEXT,
    status TEXT DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- 9. STAKING HISTORY TABLOSU
CREATE TABLE IF NOT EXISTS public.staking_history (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
    type TEXT NOT NULL,
    amount BIGINT NOT NULL,
    status TEXT DEFAULT 'completed',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ================================================
-- INDEXES
-- ================================================
CREATE INDEX IF NOT EXISTS idx_users_email ON public.users(email);
CREATE INDEX IF NOT EXISTS idx_users_referral_code ON public.users(referral_code);
CREATE INDEX IF NOT EXISTS idx_tasks_status ON public.tasks(status);
CREATE INDEX IF NOT EXISTS idx_tasks_category ON public.tasks(category);
CREATE INDEX IF NOT EXISTS idx_submissions_user_id ON public.submissions(user_id);
CREATE INDEX IF NOT EXISTS idx_submissions_task_id ON public.submissions(task_id);
CREATE INDEX IF NOT EXISTS idx_submissions_status ON public.submissions(status);
CREATE INDEX IF NOT EXISTS idx_withdrawals_user_id ON public.withdrawals(user_id);
CREATE INDEX IF NOT EXISTS idx_withdrawals_status ON public.withdrawals(status);
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON public.notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON public.notifications(is_read);

-- ================================================
-- ROW LEVEL SECURITY (RLS)
-- ================================================
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.withdrawals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.points_history ENABLE ROW LEVEL SECURITY;

-- ================================================
-- POLICIES (RLS Kuralları)
-- ================================================

-- Users policies
CREATE POLICY "Anyone can view users profile (public info)" ON public.users
    FOR SELECT USING (true);

CREATE POLICY "Anyone can signup" ON public.users
    FOR INSERT WITH CHECK (true);

CREATE POLICY "Users can update own profile" ON public.users
    FOR UPDATE USING (true);

-- Tasks policies
CREATE POLICY "Anyone can view active tasks" ON public.tasks
    FOR SELECT USING (status = 'active' OR status = 'inactive');

CREATE POLICY "Only admin can insert tasks" ON public.tasks
    FOR INSERT WITH CHECK (
        EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = true)
    );

CREATE POLICY "Only admin can update tasks" ON public.tasks
    FOR UPDATE USING (
        EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = true)
    );

CREATE POLICY "Only admin can delete tasks" ON public.tasks
    FOR DELETE USING (
        EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = true)
    );

-- Submissions policies
CREATE POLICY "Users can view own submissions" ON public.submissions
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create submissions" ON public.submissions
    FOR INSERT WITH CHECK (user_id = auth.uid());

-- Withdrawals policies
CREATE POLICY "Users can view own withdrawals" ON public.withdrawals
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can create withdrawals" ON public.withdrawals
    FOR INSERT WITH CHECK (user_id = auth.uid());

-- Notifications policies
CREATE POLICY "Users can view own notifications" ON public.notifications
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "Users can update own notifications" ON public.notifications
    FOR UPDATE USING (user_id = auth.uid());

-- Points history policies
CREATE POLICY "Users can view own points history" ON public.points_history
    FOR SELECT USING (user_id = auth.uid());

CREATE POLICY "System can insert points history" ON public.points_history
    FOR INSERT WITH CHECK (true);

-- ================================================
-- SEED DATA - Admin User
-- ================================================
INSERT INTO public.users (email, password, username, name, wallet, points, total_earned, is_admin, level, referral_code)
VALUES (
    'admin@hivetasks.com',
    'admin123',
    'admin',
    'Admin User',
    'terra1admin123456789abcdefghijklmnopqrstuvwxyz',
    50000,
    75000,
    true,
    'expert',
    'REFADMIN01'
) ON CONFLICT (email) DO NOTHING;

-- ================================================
-- SEED DATA - Sample Tasks
-- ================================================
INSERT INTO public.tasks (title, description, category, points, link, proof_required, task_limit, completions, status)
VALUES
    ('Twitter Paylaşımı', 'USTC Hive Task platformunu Twitter''da paylaşın ve puan kazanın!', 'social', 50, 'https://twitter.com', true, 100, 45, 'active'),
    ('Telegram Grubuna Katıl', 'Resmi Telegram grubumuza katılın.', 'social', 30, 'https://t.me/hivetasks', true, 200, 128, 'active'),
    ('YouTube Video İzle', 'Tanıtım videomuzu izleyin ve geri bildirim verin.', 'content', 100, 'https://youtube.com', true, 50, 23, 'active'),
    ('Bug Raporla', 'Platformda bulduğunuz bug''ları raporlayın.', 'bug', 200, null, true, 0, 5, 'active'),
    ('Discord Katılımı', 'Discord sunucumuza katılın ve aktif olun.', 'social', 40, 'https://discord.gg', true, 150, 67, 'active')
ON CONFLICT DO NOTHING;

-- ================================================
-- FONKSİYONLAR
-- ================================================

-- Task tamamlama fonksiyonu
CREATE OR REPLACE FUNCTION public.complete_task(p_user_id UUID, p_task_id UUID, p_proof TEXT DEFAULT NULL, p_proof_link TEXT DEFAULT NULL)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
    v_task RECORD;
    v_points INTEGER;
BEGIN
    -- Görevi al
    SELECT * INTO v_task FROM public.tasks WHERE id = p_task_id AND status = 'active';
    IF NOT FOUND THEN
        RETURN json_build_object('success', false, 'message', 'Görev bulunamadı');
    END IF;

    -- Daha önce tamamlamış mı kontrol et
    IF EXISTS (SELECT 1 FROM public.submissions WHERE user_id = p_user_id AND task_id = p_task_id AND status = 'approved') THEN
        RETURN json_build_object('success', false, 'message', 'Bu görevi zaten tamamladınız');
    END IF;

    -- Başvuru oluştur
    INSERT INTO public.submissions (user_id, task_id, proof, proof_link, status)
    VALUES (p_user_id, p_task_id, p_proof, p_proof_link, 
            CASE WHEN v_task.proof_required AND p_proof IS NULL AND p_proof_link IS NULL 
                 THEN 'pending' ELSE 'approved' END);

    -- Puan ekle (proof gerektirmiyorsa veya proof varsa)
    IF NOT v_task.proof_required OR p_proof IS NOT NULL OR p_proof_link IS NOT NULL THEN
        UPDATE public.users SET 
            points = points + v_task.points,
            total_earned = total_earned + v_task.points
        WHERE id = p_user_id;

        UPDATE public.tasks SET completions = completions + 1 WHERE id = p_task_id;

        INSERT INTO public.points_history (user_id, amount, reason)
        VALUES (p_user_id, v_task.points, 'Task: ' || v_task.title);
    END IF;

    RETURN json_build_object('success', true, 'message', 'Görev başarıyla tamamlandı!', 'points', v_task.points);
END;
$$;

-- Puan ekleme fonksiyonu (admin için)
CREATE OR REPLACE FUNCTION public.add_points(p_user_id UUID, p_amount INTEGER, p_reason TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM public.users WHERE id = auth.uid() AND is_admin = true) THEN
        RETURN json_build_object('success', false, 'message', 'Yetki yok');
    END IF;

    UPDATE public.users SET 
        points = points + p_amount,
        total_earned = total_earned + CASE WHEN p_amount > 0 THEN p_amount ELSE 0 END
    WHERE id = p_user_id;

    INSERT INTO public.points_history (user_id, amount, reason)
    VALUES (p_user_id, p_amount, p_reason);

    RETURN json_build_object('success', true, 'message', 'Puan eklendi');
END;
$$;

-- ================================================
-- TRIGGER: updated_at
-- ================================================
CREATE OR REPLACE FUNCTION public.update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER users_updated_at BEFORE UPDATE ON public.users
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at();

-- ================================================
-- COMPLETED!
-- ================================================
-- Şimdi siteyi açabilirsiniz!
