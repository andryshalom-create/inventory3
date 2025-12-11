CREATE EXTENSION IF NOT EXISTS "pg_graphql" WITH SCHEMA "graphql";
CREATE EXTENSION IF NOT EXISTS "pg_stat_statements" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "pgcrypto" WITH SCHEMA "extensions";
CREATE EXTENSION IF NOT EXISTS "plpgsql" WITH SCHEMA "pg_catalog";
CREATE EXTENSION IF NOT EXISTS "supabase_vault" WITH SCHEMA "vault";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp" WITH SCHEMA "extensions";
--
-- PostgreSQL database dump
--


-- Dumped from database version 17.6
-- Dumped by pg_dump version 18.1

SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--



--
-- Name: app_role; Type: TYPE; Schema: public; Owner: -
--

CREATE TYPE public.app_role AS ENUM (
    'superuser',
    'editor',
    'viewer'
);


--
-- Name: get_user_role(uuid); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.get_user_role(_user_id uuid) RETURNS public.app_role
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
  LIMIT 1
$$;


--
-- Name: handle_new_user(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.handle_new_user() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  user_count INTEGER;
BEGIN
  -- Insert profile
  INSERT INTO public.profiles (user_id, email, display_name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data ->> 'display_name', NEW.email));
  
  -- Check if this is the first user (make them superuser)
  SELECT COUNT(*) INTO user_count FROM public.user_roles;
  
  IF user_count = 0 THEN
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'superuser');
  ELSE
    INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'viewer');
  END IF;
  
  RETURN NEW;
END;
$$;


--
-- Name: has_role(uuid, public.app_role); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.has_role(_user_id uuid, _role public.app_role) RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;


--
-- Name: update_updated_at_column(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.update_updated_at_column() RETURNS trigger
    LANGUAGE plpgsql
    AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;


SET default_table_access_method = heap;

--
-- Name: google_sheets_config; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.google_sheets_config (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    sheet_url text NOT NULL,
    sheet_id text NOT NULL,
    service_account_key jsonb,
    is_active boolean DEFAULT true,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    email text NOT NULL,
    display_name text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: user_roles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.user_roles (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    user_id uuid NOT NULL,
    role public.app_role DEFAULT 'viewer'::public.app_role NOT NULL
);


--
-- Name: google_sheets_config google_sheets_config_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_sheets_config
    ADD CONSTRAINT google_sheets_config_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_user_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_user_id_key UNIQUE (user_id);


--
-- Name: user_roles user_roles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_pkey PRIMARY KEY (id);


--
-- Name: user_roles user_roles_user_id_role_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_role_key UNIQUE (user_id, role);


--
-- Name: google_sheets_config update_google_sheets_config_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_google_sheets_config_updated_at BEFORE UPDATE ON public.google_sheets_config FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: profiles update_profiles_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


--
-- Name: google_sheets_config google_sheets_config_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.google_sheets_config
    ADD CONSTRAINT google_sheets_config_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id);


--
-- Name: profiles profiles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: user_roles user_roles_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.user_roles
    ADD CONSTRAINT user_roles_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: google_sheets_config Authenticated users can view active sheets config; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users can view active sheets config" ON public.google_sheets_config FOR SELECT USING (((auth.uid() IS NOT NULL) AND (is_active = true)));


--
-- Name: google_sheets_config Superusers and editors can insert sheets config; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers and editors can insert sheets config" ON public.google_sheets_config FOR INSERT WITH CHECK ((public.has_role(auth.uid(), 'superuser'::public.app_role) OR public.has_role(auth.uid(), 'editor'::public.app_role)));


--
-- Name: profiles Superusers can delete profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can delete profiles" ON public.profiles FOR DELETE USING (public.has_role(auth.uid(), 'superuser'::public.app_role));


--
-- Name: user_roles Superusers can delete roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can delete roles" ON public.user_roles FOR DELETE USING (public.has_role(auth.uid(), 'superuser'::public.app_role));


--
-- Name: google_sheets_config Superusers can delete sheets config; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can delete sheets config" ON public.google_sheets_config FOR DELETE USING (public.has_role(auth.uid(), 'superuser'::public.app_role));


--
-- Name: profiles Superusers can insert profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can insert profiles" ON public.profiles FOR INSERT WITH CHECK ((public.has_role(auth.uid(), 'superuser'::public.app_role) OR (auth.uid() = user_id)));


--
-- Name: user_roles Superusers can insert roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can insert roles" ON public.user_roles FOR INSERT WITH CHECK (public.has_role(auth.uid(), 'superuser'::public.app_role));


--
-- Name: profiles Superusers can update all profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can update all profiles" ON public.profiles FOR UPDATE USING (public.has_role(auth.uid(), 'superuser'::public.app_role));


--
-- Name: user_roles Superusers can update roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can update roles" ON public.user_roles FOR UPDATE USING (public.has_role(auth.uid(), 'superuser'::public.app_role));


--
-- Name: google_sheets_config Superusers can update sheets config; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can update sheets config" ON public.google_sheets_config FOR UPDATE USING (public.has_role(auth.uid(), 'superuser'::public.app_role));


--
-- Name: profiles Superusers can view all profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can view all profiles" ON public.profiles FOR SELECT USING (public.has_role(auth.uid(), 'superuser'::public.app_role));


--
-- Name: user_roles Superusers can view all roles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Superusers can view all roles" ON public.user_roles FOR SELECT USING (public.has_role(auth.uid(), 'superuser'::public.app_role));


--
-- Name: profiles Users can update their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING ((auth.uid() = user_id));


--
-- Name: profiles Users can view their own profile; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own profile" ON public.profiles FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: user_roles Users can view their own role; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Users can view their own role" ON public.user_roles FOR SELECT USING ((auth.uid() = user_id));


--
-- Name: google_sheets_config; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.google_sheets_config ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: user_roles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--


