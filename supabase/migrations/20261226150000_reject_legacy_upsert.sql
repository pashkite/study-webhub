-- Compatibility fence for PostgREST INSERT ... ON CONFLICT DO UPDATE.
-- Current clients use POST for initial creation and conditional PATCH for updates.
-- This does not validate PATCH filters. Keep the owner policies in place.
create policy study_reject_rest_upsert on public.user_study_states
  as restrictive for update to authenticated
  using (coalesce(current_setting('request.method', true), '') not in ('POST', 'PUT'))
  with check (coalesce(current_setting('request.method', true), '') not in ('POST', 'PUT'));
