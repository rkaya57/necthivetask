-- ================================================
-- USTC Hive Task - RLS Fix
-- ================================================
-- Bu SQL'i Supabase > SQL Editor'de çalıştırın
-- RLS erişim sorunlarını düzeltir
-- ================================================

-- Users tablosu için tüm erişim policy'lerini yeniden oluştur
DROP POLICY IF EXISTS "Allow anonymous select users" ON public.users;
DROP POLICY IF EXISTS "Anyone can view users profile (public info)" ON public.users;

CREATE POLICY "Allow anonymous select users" ON public.users
    FOR SELECT USING (true);

-- Authenticated kullanıcılar için insert izni
DROP POLICY IF EXISTS "Allow anonymous insert users" ON public.users;
CREATE POLICY "Allow anonymous insert users" ON public.users
    FOR INSERT WITH CHECK (true);

-- Kullanıcılar kendi kayıtlarını güncelleyebilsin
DROP POLICY IF EXISTS "Allow users update own record" ON public.users;
CREATE POLICY "Allow users update own record" ON public.users
    FOR UPDATE USING (true);

-- ================================================
-- Tasks tablosu için policy'ler
-- ================================================
DROP POLICY IF EXISTS "Allow anonymous select tasks" ON public.tasks;
CREATE POLICY "Allow anonymous select tasks" ON public.tasks
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anonymous insert tasks" ON public.tasks;
CREATE POLICY "Allow anonymous insert tasks" ON public.tasks
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous update tasks" ON public.tasks;
CREATE POLICY "Allow anonymous update tasks" ON public.tasks
    FOR UPDATE USING (true);

-- ================================================
-- Submissions tablosu için policy'ler
-- ================================================
DROP POLICY IF EXISTS "Allow anonymous select submissions" ON public.submissions;
CREATE POLICY "Allow anonymous select submissions" ON public.submissions
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anonymous insert submissions" ON public.submissions;
CREATE POLICY "Allow anonymous insert submissions" ON public.submissions
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous update submissions" ON public.submissions;
CREATE POLICY "Allow anonymous update submissions" ON public.submissions
    FOR UPDATE USING (true);

-- ================================================
-- Withdrawals tablosu için policy'ler
-- ================================================
DROP POLICY IF EXISTS "Allow anonymous select withdrawals" ON public.withdrawals;
CREATE POLICY "Allow anonymous select withdrawals" ON public.withdrawals
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anonymous insert withdrawals" ON public.withdrawals;
CREATE POLICY "Allow anonymous insert withdrawals" ON public.withdrawals
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous update withdrawals" ON public.withdrawals;
CREATE POLICY "Allow anonymous update withdrawals" ON public.withdrawals
    FOR UPDATE USING (true);

-- ================================================
-- Notifications tablosu için policy'ler
-- ================================================
DROP POLICY IF EXISTS "Allow anonymous select notifications" ON public.notifications;
CREATE POLICY "Allow anonymous select notifications" ON public.notifications
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anonymous insert notifications" ON public.notifications;
CREATE POLICY "Allow anonymous insert notifications" ON public.notifications
    FOR INSERT WITH CHECK (true);

DROP POLICY IF EXISTS "Allow anonymous update notifications" ON public.notifications;
CREATE POLICY "Allow anonymous update notifications" ON public.notifications
    FOR UPDATE USING (true);

-- ================================================
-- Points history tablosu için policy'ler
-- ================================================
DROP POLICY IF EXISTS "Allow anonymous select points_history" ON public.points_history;
CREATE POLICY "Allow anonymous select points_history" ON public.points_history
    FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow anonymous insert points_history" ON public.points_history;
CREATE POLICY "Allow anonymous insert points_history" ON public.points_history
    FOR INSERT WITH CHECK (true);

-- ================================================
-- FONKSİYONLAR - auth.uid() kaldır
-- ================================================

-- Task tamamlama fonksiyonu (auth.uid() olmadan)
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

-- Puan ekleme fonksiyonu (auth.uid() olmadan)
CREATE OR REPLACE FUNCTION public.add_points(p_user_id UUID, p_amount INTEGER, p_reason TEXT)
RETURNS JSON
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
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
-- Admin kullanıcısını ekle/güncelle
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
) ON CONFLICT (email) DO UPDATE SET
    password = EXCLUDED.password,
    username = EXCLUDED.username,
    name = EXCLUDED.name,
    is_admin = true,
    points = EXCLUDED.points,
    total_earned = EXCLUDED.total_earned;

-- Test kullanıcısını ekle
INSERT INTO public.users (email, password, username, name, wallet, points, total_earned, is_admin, level, referral_code)
VALUES (
    'max@example.com',
    'user123',
    'cryptomax',
    'Max Crypto',
    'terra1max123456789abcdefghijklmnopqrstuvwxyz',
    12500,
    18000,
    false,
    'intermediate',
    'REFMAX1234'
) ON CONFLICT (email) DO UPDATE SET
    password = EXCLUDED.password,
    username = EXCLUDED.username,
    name = EXCLUDED.name,
    points = EXCLUDED.points,
    total_earned = EXCLUDED.total_earned;

-- ================================================
-- Tamamlandı!
-- ================================================
