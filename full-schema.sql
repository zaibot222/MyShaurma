CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  username TEXT NOT NULL,
  is_admin BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS spots (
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

CREATE TABLE IF NOT EXISTS reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  spot_id UUID REFERENCES spots(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES profiles(id) ON DELETE SET NULL,
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  comment TEXT DEFAULT '',
  created_at TIMESTAMPTZ DEFAULT now()
);

DELETE FROM reviews a USING reviews b WHERE a.id < b.id AND a.spot_id = b.spot_id AND a.user_id = b.user_id;
ALTER TABLE reviews ADD CONSTRAINT reviews_unique_user_spot UNIQUE (spot_id, user_id);

CREATE INDEX IF NOT EXISTS idx_spots_location ON spots (latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_reviews_spot ON reviews (spot_id);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE spots ENABLE ROW LEVEL SECURITY;
ALTER TABLE reviews ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Profiles are public for reading') THEN
    CREATE POLICY "Profiles are public for reading" ON profiles FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Users can insert their own profile') THEN
    CREATE POLICY "Users can insert their own profile" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='profiles' AND policyname='Users can update their own profile') THEN
    CREATE POLICY "Users can update their own profile" ON profiles FOR UPDATE USING (auth.uid() = id);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='spots' AND policyname='Spots are public for reading') THEN
    CREATE POLICY "Spots are public for reading" ON spots FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='spots' AND policyname='Authenticated users can insert spots') THEN
    CREATE POLICY "Authenticated users can insert spots" ON spots FOR INSERT WITH CHECK (auth.role() = 'authenticated');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='spots' AND policyname='Creators can update their spots') THEN
    CREATE POLICY "Creators can update their spots" ON spots FOR UPDATE USING (auth.uid() = created_by);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='reviews' AND policyname='Reviews are public for reading') THEN
    CREATE POLICY "Reviews are public for reading" ON reviews FOR SELECT USING (true);
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='reviews' AND policyname='Authenticated users can insert reviews') THEN
    CREATE POLICY "Authenticated users can insert reviews" ON reviews FOR INSERT WITH CHECK (auth.role() = 'authenticated');
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS suggestions (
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

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='suggestions' AND policyname='Anyone can read approved suggestions') THEN
    CREATE POLICY "Anyone can read approved suggestions" ON suggestions FOR SELECT USING (status = 'approved' OR auth.uid() = user_id OR auth.uid() IN (SELECT id FROM profiles WHERE is_admin = true));
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='suggestions' AND policyname='Authenticated users can insert suggestions') THEN
    CREATE POLICY "Authenticated users can insert suggestions" ON suggestions FOR INSERT WITH CHECK (auth.role() = 'authenticated');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='public' AND tablename='suggestions' AND policyname='Only admin can update suggestions') THEN
    CREATE POLICY "Only admin can update suggestions" ON suggestions FOR UPDATE USING (auth.uid() IN (SELECT id FROM profiles WHERE is_admin = true));
  END IF;
END $$;

INSERT INTO storage.buckets (id, name, public) VALUES ('spot-photos', 'spot-photos', true) ON CONFLICT (id) DO NOTHING;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Photos public read') THEN
    CREATE POLICY "Photos public read" ON storage.objects FOR SELECT USING (bucket_id = 'spot-photos');
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname='storage' AND tablename='objects' AND policyname='Photos auth upload') THEN
    CREATE POLICY "Photos auth upload" ON storage.objects FOR INSERT WITH CHECK (bucket_id = 'spot-photos' AND auth.role() = 'authenticated');
  END IF;
END $$;

UPDATE profiles SET is_admin = true WHERE id = (SELECT id FROM auth.users WHERE email = 'sonfunpay@gmail.com');
