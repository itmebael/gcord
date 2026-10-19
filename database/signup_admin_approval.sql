-- Run after signup_demographics.sql in Supabase SQL Editor.
-- Only future self-service signups become pending; existing users are unchanged.
BEGIN;
CREATE OR REPLACE FUNCTION public.app_complete_verified_signup(p_details jsonb, p_password text)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog,public,extensions AS $$
DECLARE
  v_email text := public.app_verified_auth_email();
  v_id bigint;
  v_birthday date;
  v_address jsonb := p_details->'address';
BEGIN
  PERFORM public.app_validate_new_password(p_password);

  IF NULLIF(trim(p_details->>'first_name'), '') IS NULL
     OR NULLIF(trim(p_details->>'middle_name'), '') IS NULL
     OR NULLIF(trim(p_details->>'last_name'), '') IS NULL THEN
    RAISE EXCEPTION 'First name, middle name, and last name are required.';
  END IF;
  IF length(concat_ws(' ', trim(p_details->>'first_name'), NULLIF(trim(p_details->>'middle_name'), ''),
       trim(p_details->>'last_name'), NULLIF(trim(p_details->>'extension_name'), ''))) > 160 THEN
    RAISE EXCEPTION 'Combined name must be at most 160 characters.';
  END IF;
  IF COALESCE(p_details->>'birthday', '') !~ '^\d{4}-\d{2}-\d{2}$' THEN
    RAISE EXCEPTION 'A valid date of birth is required.';
  END IF;
  v_birthday := (p_details->>'birthday')::date;
  IF v_birthday > CURRENT_DATE THEN
    RAISE EXCEPTION 'Date of birth cannot be in the future.';
  END IF;
  IF COALESCE(p_details->>'sex', '') NOT IN ('Female', 'Male') THEN
    RAISE EXCEPTION 'Select a valid sex.';
  END IF;
  IF COALESCE(p_details->>'civil_status', '') NOT IN ('Single', 'Married', 'Widowed', 'Separated', 'Divorced') THEN
    RAISE EXCEPTION 'Select a valid civil status.';
  END IF;
  IF COALESCE(v_address->'region'->>'code', '') !~ '^\d{10}$'
     OR NULLIF(trim(v_address->'region'->>'name'), '') IS NULL
     OR COALESCE(v_address->'city'->>'code', '') !~ '^\d{10}$'
     OR NULLIF(trim(v_address->'city'->>'name'), '') IS NULL
     OR COALESCE(v_address->'barangay'->>'code', '') !~ '^\d{10}$'
     OR NULLIF(trim(v_address->'barangay'->>'name'), '') IS NULL THEN
    RAISE EXCEPTION 'Select a valid region, city/municipality, and barangay.';
  END IF;
  IF (v_address->'province' IS NOT NULL AND v_address->'province' <> 'null'::jsonb)
     AND (COALESCE(v_address->'province'->>'code', '') !~ '^\d{10}$'
       OR NULLIF(trim(v_address->'province'->>'name'), '') IS NULL) THEN
    RAISE EXCEPTION 'Select a valid province.';
  END IF;
  IF length(COALESCE(v_address->>'street', '')) > 160 THEN
    RAISE EXCEPTION 'Street, sitio, or purok must be at most 160 characters.';
  END IF;
  IF EXISTS (SELECT 1 FROM public.users WHERE lower(email) = v_email) THEN
    RAISE EXCEPTION 'Account already exists. Please sign in or reset your password.';
  END IF;

  INSERT INTO public.users(
    username,email,password_hash,first_name,last_name,middle_name,extension_name,
    birthday,sex,civil_status,address_region_code,address_region,address_province_code,
    address_province,address_city_code,address_city,address_barangay_code,address_barangay,
    address_street,phone,role,status,verification_status,verified_at
  ) VALUES (
    'staff_' || replace(gen_random_uuid()::text, '-', ''), v_email,
    crypt(p_password, gen_salt('bf', 12)), trim(p_details->>'first_name'),
    trim(p_details->>'last_name'), NULLIF(trim(p_details->>'middle_name'), ''),
    NULLIF(trim(p_details->>'extension_name'), ''), v_birthday,
    p_details->>'sex', p_details->>'civil_status',
    v_address->'region'->>'code', v_address->'region'->>'name',
    v_address->'province'->>'code', v_address->'province'->>'name',
    v_address->'city'->>'code', v_address->'city'->>'name',
    v_address->'barangay'->>'code', v_address->'barangay'->>'name',
    NULLIF(trim(v_address->>'street'), ''), p_details->>'phone',
    'staff', 'active', 'pending', NULL
  ) RETURNING id INTO v_id;

  INSERT INTO public.user_security_settings(user_id,login_alerts,duplicate_alerts,require_reauth)
  VALUES(v_id,true,true,false) ON CONFLICT(user_id) DO NOTHING;
  RETURN v_id;
END $$;

REVOKE ALL ON FUNCTION public.app_complete_verified_signup(jsonb,text) FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.app_complete_verified_signup(jsonb,text) TO authenticated;
NOTIFY pgrst, 'reload schema';
COMMIT;
