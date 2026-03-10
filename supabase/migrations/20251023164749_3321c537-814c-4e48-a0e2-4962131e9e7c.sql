-- Fix critical security issues in reviews table

-- 1. Drop the conflicting "Users can view own reviews" SELECT policy
-- This conflicts with the "Public can view all reviews" policy
DROP POLICY IF EXISTS "Users can view own reviews" ON public.reviews;

-- 2. Remove the user_email column as it exposes PII publicly
-- We already have user_id for tracking, no need for email in public reviews
ALTER TABLE public.reviews 
DROP COLUMN IF EXISTS user_email;