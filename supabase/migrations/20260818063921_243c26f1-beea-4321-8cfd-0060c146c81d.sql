-- ============ helper: updated_at ============
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;

-- ============ profiles ============
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  phone TEXT,
  role TEXT NOT NULL DEFAULT 'worker' CHECK (role IN ('owner','manager','worker','viewer')),
  avatar_url TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.current_role_name()
RETURNS TEXT LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT role FROM public.profiles WHERE id = auth.uid() AND active
$$;

CREATE OR REPLACE FUNCTION public.has_min_role(_roles TEXT[])
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public AS $$
  SELECT EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND active AND role = ANY(_roles))
$$;

-- new auth user -> profile
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, role)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email), 'worker')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END; $$;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- block self role escalation
CREATE OR REPLACE FUNCTION public.guard_profile_role()
RETURNS TRIGGER LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role AND NOT public.has_min_role(ARRAY['owner']) THEN
    RAISE EXCEPTION 'Only owners can change roles';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER guard_profile_role_trg BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.guard_profile_role();

CREATE POLICY "profiles readable by authenticated" ON public.profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "update own profile" ON public.profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid());
CREATE POLICY "owner manages profiles" ON public.profiles FOR ALL TO authenticated
  USING (public.has_min_role(ARRAY['owner'])) WITH CHECK (public.has_min_role(ARRAY['owner']));
CREATE TRIGGER set_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ farms ============
CREATE TABLE public.farms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  code TEXT UNIQUE NOT NULL,
  description TEXT,
  location TEXT,
  latitude NUMERIC,
  longitude NUMERIC,
  total_area NUMERIC CHECK (total_area IS NULL OR total_area >= 0),
  area_unit TEXT DEFAULT 'm2',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.blocks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  area NUMERIC CHECK (area IS NULL OR area >= 0),
  area_unit TEXT DEFAULT 'm2',
  description TEXT,
  latitude NUMERIC,
  longitude NUMERIC,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (farm_id, code)
);

CREATE TABLE public.plant_species (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  scientific_name TEXT,
  category TEXT,
  growth_type TEXT CHECK (growth_type IS NULL OR growth_type IN ('tree','shrub','herb','crop','vine','other')),
  description TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.plant_varieties (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  species_id UUID NOT NULL REFERENCES public.plant_species(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  description TEXT,
  source TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (species_id, name)
);

CREATE TABLE public.cultivation_units (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  block_id UUID NOT NULL REFERENCES public.blocks(id) ON DELETE CASCADE,
  code TEXT NOT NULL,
  name TEXT NOT NULL,
  unit_type TEXT NOT NULL CHECK (unit_type IN ('individual','crop_plot')),
  species_id UUID NOT NULL REFERENCES public.plant_species(id),
  variety_id UUID REFERENCES public.plant_varieties(id),
  quantity NUMERIC NOT NULL DEFAULT 1 CHECK (quantity >= 0),
  quantity_unit TEXT DEFAULT 'plant',
  area NUMERIC CHECK (area IS NULL OR area >= 0),
  area_unit TEXT DEFAULT 'm2',
  planting_date DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','completed')),
  health_status TEXT NOT NULL DEFAULT 'healthy' CHECK (health_status IN ('healthy','attention','problem')),
  latitude NUMERIC,
  longitude NUMERIC,
  description TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (block_id, code)
);

CREATE TABLE public.plants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cultivation_unit_id UUID UNIQUE NOT NULL REFERENCES public.cultivation_units(id) ON DELETE CASCADE,
  plant_code TEXT UNIQUE NOT NULL,
  origin TEXT,
  planting_date DATE,
  height NUMERIC CHECK (height IS NULL OR height >= 0),
  height_unit TEXT DEFAULT 'm',
  trunk_circumference NUMERIC CHECK (trunk_circumference IS NULL OR trunk_circumference >= 0),
  trunk_unit TEXT DEFAULT 'cm',
  productive_status TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.crop_batches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  cultivation_unit_id UUID NOT NULL REFERENCES public.cultivation_units(id) ON DELETE CASCADE,
  batch_code TEXT NOT NULL,
  planting_date DATE,
  initial_quantity NUMERIC CHECK (initial_quantity IS NULL OR initial_quantity >= 0),
  current_quantity NUMERIC CHECK (current_quantity IS NULL OR current_quantity >= 0),
  quantity_unit TEXT DEFAULT 'plant',
  estimated_harvest_date DATE,
  actual_harvest_date DATE,
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('planned','active','harvested','completed','cancelled')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (cultivation_unit_id, batch_code)
);

CREATE TABLE public.activity_types (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  category TEXT,
  description TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.activities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  block_id UUID REFERENCES public.blocks(id) ON DELETE CASCADE,
  cultivation_unit_id UUID REFERENCES public.cultivation_units(id) ON DELETE CASCADE,
  activity_type_id UUID NOT NULL REFERENCES public.activity_types(id),
  performed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  activity_date TIMESTAMPTZ NOT NULL DEFAULT now(),
  notes TEXT,
  status TEXT NOT NULL DEFAULT 'completed' CHECK (status IN ('planned','completed','cancelled')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.activity_inputs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  activity_id UUID NOT NULL REFERENCES public.activities(id) ON DELETE CASCADE,
  material_name TEXT NOT NULL,
  quantity NUMERIC CHECK (quantity IS NULL OR quantity >= 0),
  unit TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.observations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  block_id UUID REFERENCES public.blocks(id) ON DELETE CASCADE,
  cultivation_unit_id UUID REFERENCES public.cultivation_units(id) ON DELETE CASCADE,
  observed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  observed_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  health_status TEXT CHECK (health_status IS NULL OR health_status IN ('healthy','attention','problem')),
  symptom TEXT,
  severity TEXT CHECK (severity IS NULL OR severity IN ('low','medium','high','critical')),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID NOT NULL REFERENCES public.farms(id) ON DELETE CASCADE,
  block_id UUID REFERENCES public.blocks(id) ON DELETE CASCADE,
  cultivation_unit_id UUID REFERENCES public.cultivation_units(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  due_date DATE,
  priority TEXT NOT NULL DEFAULT 'normal' CHECK (priority IN ('low','normal','high','urgent')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','in_progress','completed','cancelled')),
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  farm_id UUID REFERENCES public.farms(id) ON DELETE CASCADE,
  block_id UUID REFERENCES public.blocks(id) ON DELETE CASCADE,
  cultivation_unit_id UUID REFERENCES public.cultivation_units(id) ON DELETE CASCADE,
  activity_id UUID REFERENCES public.activities(id) ON DELETE SET NULL,
  observation_id UUID REFERENCES public.observations(id) ON DELETE SET NULL,
  task_id UUID REFERENCES public.tasks(id) ON DELETE SET NULL,
  file_path TEXT NOT NULL,
  caption TEXT,
  taken_at TIMESTAMPTZ,
  uploaded_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ============ unit_type integrity ============
CREATE OR REPLACE FUNCTION public.check_plant_unit_type()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.cultivation_units WHERE id = NEW.cultivation_unit_id AND unit_type = 'individual') THEN
    RAISE EXCEPTION 'plants can only be attached to an individual cultivation unit';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER check_plant_unit_type_trg BEFORE INSERT OR UPDATE ON public.plants
FOR EACH ROW EXECUTE FUNCTION public.check_plant_unit_type();

CREATE OR REPLACE FUNCTION public.check_batch_unit_type()
RETURNS TRIGGER LANGUAGE plpgsql SET search_path = public AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.cultivation_units WHERE id = NEW.cultivation_unit_id AND unit_type = 'crop_plot') THEN
    RAISE EXCEPTION 'crop batches can only be attached to a crop_plot cultivation unit';
  END IF;
  RETURN NEW;
END; $$;
CREATE TRIGGER check_batch_unit_type_trg BEFORE INSERT OR UPDATE ON public.crop_batches
FOR EACH ROW EXECUTE FUNCTION public.check_batch_unit_type();

-- ============ indexes ============
CREATE INDEX idx_blocks_farm_id ON public.blocks(farm_id);
CREATE INDEX idx_cu_block_id ON public.cultivation_units(block_id);
CREATE INDEX idx_cu_species_id ON public.cultivation_units(species_id);
CREATE INDEX idx_cu_variety_id ON public.cultivation_units(variety_id);
CREATE INDEX idx_plants_cu ON public.plants(cultivation_unit_id);
CREATE INDEX idx_batches_cu ON public.crop_batches(cultivation_unit_id);
CREATE INDEX idx_activities_farm ON public.activities(farm_id);
CREATE INDEX idx_activities_block ON public.activities(block_id);
CREATE INDEX idx_activities_cu ON public.activities(cultivation_unit_id);
CREATE INDEX idx_activities_type ON public.activities(activity_type_id);
CREATE INDEX idx_activity_inputs_activity ON public.activity_inputs(activity_id);
CREATE INDEX idx_observations_cu ON public.observations(cultivation_unit_id);
CREATE INDEX idx_tasks_assigned_to ON public.tasks(assigned_to);
CREATE INDEX idx_tasks_status ON public.tasks(status);
CREATE INDEX idx_photos_cu ON public.photos(cultivation_unit_id);
CREATE INDEX idx_profiles_role ON public.profiles(role);

-- ============ updated_at triggers ============
CREATE TRIGGER t1 BEFORE UPDATE ON public.farms FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t2 BEFORE UPDATE ON public.blocks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t3 BEFORE UPDATE ON public.cultivation_units FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t4 BEFORE UPDATE ON public.plants FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t5 BEFORE UPDATE ON public.crop_batches FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t6 BEFORE UPDATE ON public.activities FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
CREATE TRIGGER t7 BEFORE UPDATE ON public.tasks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ grants + RLS ============
DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['farms','blocks','plant_species','plant_varieties','cultivation_units','plants','crop_batches','activity_types','activities','activity_inputs','observations','tasks','photos']
  LOOP
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
    EXECUTE format('GRANT ALL ON public.%I TO service_role', t);
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    EXECUTE format('CREATE POLICY "read for authenticated" ON public.%I FOR SELECT TO authenticated USING (public.current_role_name() IS NOT NULL)', t);
  END LOOP;

  -- structural master data: owner + manager only
  FOREACH t IN ARRAY ARRAY['farms','blocks','plant_species','plant_varieties','cultivation_units','plants','crop_batches','activity_types']
  LOOP
    EXECUTE format('CREATE POLICY "manage by owner/manager" ON public.%I FOR INSERT TO authenticated WITH CHECK (public.has_min_role(ARRAY[''owner'',''manager'']))', t);
    EXECUTE format('CREATE POLICY "update by owner/manager" ON public.%I FOR UPDATE TO authenticated USING (public.has_min_role(ARRAY[''owner'',''manager''])) WITH CHECK (public.has_min_role(ARRAY[''owner'',''manager'']))', t);
    EXECUTE format('CREATE POLICY "delete by owner" ON public.%I FOR DELETE TO authenticated USING (public.has_min_role(ARRAY[''owner'']))', t);
  END LOOP;
END $$;

-- operational records: owner/manager/worker can create
CREATE POLICY "create activities" ON public.activities FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(ARRAY['owner','manager','worker']));
CREATE POLICY "update activities" ON public.activities FOR UPDATE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager']) OR performed_by = auth.uid())
  WITH CHECK (public.has_min_role(ARRAY['owner','manager']) OR performed_by = auth.uid());
CREATE POLICY "delete activities" ON public.activities FOR DELETE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager']));

CREATE POLICY "create activity inputs" ON public.activity_inputs FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(ARRAY['owner','manager','worker']));
CREATE POLICY "update activity inputs" ON public.activity_inputs FOR UPDATE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager','worker'])) WITH CHECK (public.has_min_role(ARRAY['owner','manager','worker']));
CREATE POLICY "delete activity inputs" ON public.activity_inputs FOR DELETE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager']));

CREATE POLICY "create observations" ON public.observations FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(ARRAY['owner','manager','worker']));
CREATE POLICY "update observations" ON public.observations FOR UPDATE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager']) OR observed_by = auth.uid())
  WITH CHECK (public.has_min_role(ARRAY['owner','manager']) OR observed_by = auth.uid());
CREATE POLICY "delete observations" ON public.observations FOR DELETE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager']));

CREATE POLICY "create tasks" ON public.tasks FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(ARRAY['owner','manager']));
CREATE POLICY "update tasks" ON public.tasks FOR UPDATE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager']) OR assigned_to = auth.uid())
  WITH CHECK (public.has_min_role(ARRAY['owner','manager']) OR assigned_to = auth.uid());
CREATE POLICY "delete tasks" ON public.tasks FOR DELETE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager']));

CREATE POLICY "create photos" ON public.photos FOR INSERT TO authenticated
  WITH CHECK (public.has_min_role(ARRAY['owner','manager','worker']));
CREATE POLICY "update photos" ON public.photos FOR UPDATE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager']) OR uploaded_by = auth.uid())
  WITH CHECK (public.has_min_role(ARRAY['owner','manager']) OR uploaded_by = auth.uid());
CREATE POLICY "delete photos" ON public.photos FOR DELETE TO authenticated
  USING (public.has_min_role(ARRAY['owner','manager']) OR uploaded_by = auth.uid());