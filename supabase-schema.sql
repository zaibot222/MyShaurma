-- ============================================================
-- Скрипт для создания таблиц в Supabase SQL Editor
-- Инструкция:
--   1. Зайдите на https://supabase.com → New project
--   2. Выберите бесплатный тариф (Free Tier)
--   3. После создания проекта откройте SQL Editor
--   4. Вставьте этот скрипт и нажмите RUN
-- ============================================================

-- 1. Таблица профилей пользователей
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Назначить первого пользователя админом (замени my@email.com на свой email)
-- UPDATE profiles SET is_admin = true WHERE id = (SELECT id FROM auth.users WHERE email = 'my@email.com');

-- 2. Таблица точек шаурмы
CREATE TABLE spots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  latitude FLOAT8 NOT NULL,
  longitude FLOAT8 NOT NULL,
  created_by UUID REFERENCES profiles(id) ON DELETE SET NULL,
  rating_avg FLOAT4 DEFAULT 0,
  photo_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. Таблица отзывов
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spot_id UUID REFERENCES spots(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Один отзыв на человека на точку
ALTER TABLE reviews ADD CONSTRAINT reviews_unique_user_spot UNIQUE (spot_id, user_id);

-- Индексы для быстрых запросов
CREATE INDEX IF NOT EXISTS idx_spots_location ON spots (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_reviews_spot ON reviews (spot_id);

-- ============================================================
-- RLS (Row Level Security) политики
-- ============================================================

-- Включаем RLS на всех таблицах
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE spots ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

-- Profiles: читать могут все, создавать/редактировать — только свой профиль
CREATE POLICY "Profiles are public for reading"
  ON profiles FOR SELECT USING (true);

CREATE POLICY "Users can insert their own profile"
  ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE USING (auth.uid() = id);

-- Spots: читают все, вставляют авторизованные или из seed
CREATE POLICY "Spots are public for reading"
  ON spots FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert spots"
  ON spots FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Creators can update their spots"
  ON spots FOR UPDATE USING (auth.uid() = created_by);

-- Reviews: читают все, вставляют только авторизованные
CREATE POLICY "Reviews are public for reading"
  ON reviews FOR SELECT USING (true);

CREATE POLICY "Authenticated users can insert reviews"
  ON reviews FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- 4. Таблица заявок на новые точки (модерация)
CREATE TABLE suggestions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT DEFAULT '',
  latitude FLOAT8 NOT NULL,
  longitude FLOAT8 NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  photo_url TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE suggestions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can read approved suggestions"
  ON suggestions FOR SELECT USING (status = 'approved' OR auth.uid() = user_id OR auth.uid() IN (SELECT id FROM profiles WHERE is_admin = true));

CREATE POLICY "Authenticated users can insert suggestions"
  ON suggestions FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Only admin can update suggestions"
  ON suggestions FOR UPDATE USING (auth.uid() IN (SELECT id FROM profiles WHERE is_admin = true));

-- ============================================================
-- Storage для фото (выполнить после создания проекта)
-- ============================================================
-- INSERT INTO storage.buckets (id, name, public) VALUES ('spot-photos', 'spot-photos', true) ON CONFLICT (id) DO NOTHING;
-- CREATE POLICY "Photos public read" ON storage.objects FOR SELECT USING (bucket_id = 'spot-photos');
-- CREATE POLICY "Photos auth upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'spot-photos' AND auth.role() = 'authenticated');
