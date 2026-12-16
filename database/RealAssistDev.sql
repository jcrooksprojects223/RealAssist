--
-- PostgreSQL database dump
--

\restrict QLyU5eVjdznvyFCMK9hgU2YajmCYgI477oVobCcksroxMnrSqRVpySuSzdnygJY

-- Dumped from database version 17.12 (Homebrew)
-- Dumped by pg_dump version 17.12 (Homebrew)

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
-- Name: pgcrypto; Type: EXTENSION; Schema: -; Owner: -
--

CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA public;


--
-- Name: EXTENSION pgcrypto; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON EXTENSION pgcrypto IS 'cryptographic functions';


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: clients; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.clients (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    phone text,
    email text,
    lender text,
    status text DEFAULT 'New Lead'::text NOT NULL,
    next_follow_up date,
    notes text[] DEFAULT '{}'::text[] NOT NULL,
    tasks text[] DEFAULT '{}'::text[] NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT clients_status_check CHECK ((status = ANY (ARRAY['New Lead'::text, 'Pre-Approved'::text, 'Viewing Houses'::text, 'Under Contract'::text, 'Closing Scheduled'::text, 'Closed'::text, 'Paused'::text, 'Archived'::text])))
);


--
-- Name: upcomingShowings; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public."upcomingShowings" (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    client_id uuid NOT NULL,
    address text NOT NULL,
    showing_date date,
    showing_time time without time zone,
    notes text DEFAULT ''::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: clients clients_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.clients
    ADD CONSTRAINT clients_pkey PRIMARY KEY (id);


--
-- Name: upcomingShowings upcomingShowings_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."upcomingShowings"
    ADD CONSTRAINT "upcomingShowings_pkey" PRIMARY KEY (id);


--
-- Name: upcomingShowings upcomingShowings_client_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public."upcomingShowings"
    ADD CONSTRAINT "upcomingShowings_client_id_fkey" FOREIGN KEY (client_id) REFERENCES public.clients(id) ON DELETE CASCADE;


--
-- PostgreSQL database dump complete
--

\unrestrict QLyU5eVjdznvyFCMK9hgU2YajmCYgI477oVobCcksroxMnrSqRVpySuSzdnygJY

