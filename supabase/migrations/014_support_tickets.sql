-- JobConnect256 Migration 014: Support Tickets & Admin Replies
-- Allows visitors, job seekers, and employers to submit support inquiries
-- and enables administrators to answer, update status, and manage threads.

create table if not exists public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_reference text not null unique,
  user_id uuid references auth.users(id) on delete set null,
  name text not null,
  email text not null,
  topic text not null default 'Job Seeker Support',
  message text not null,
  status text not null default 'open' check (status in ('open', 'answered', 'closed')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.support_ticket_replies (
  id uuid primary key default gen_random_uuid(),
  ticket_id uuid not null references public.support_tickets(id) on delete cascade,
  sender_role text not null check (sender_role in ('user', 'admin')),
  sender_name text not null,
  sender_email text,
  message text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_support_tickets_status on public.support_tickets (status, updated_at desc);
create index if not exists idx_support_tickets_user on public.support_tickets (user_id);
create index if not exists idx_support_tickets_email on public.support_tickets (lower(email));
create index if not exists idx_support_replies_ticket on public.support_ticket_replies (ticket_id, created_at asc);

alter table public.support_tickets enable row level security;
alter table public.support_ticket_replies enable row level security;

-- Anyone (authenticated or guest) can submit a new support ticket
drop policy if exists "support_tickets_insert_any" on public.support_tickets;
create policy "support_tickets_insert_any"
  on public.support_tickets
  for insert
  with check (true);

-- Ticket owners or admins can view tickets
drop policy if exists "support_tickets_select_owner_or_admin" on public.support_tickets;
create policy "support_tickets_select_owner_or_admin"
  on public.support_tickets
  for select
  using (
    public.is_admin()
    or (auth.uid() is not null and user_id = auth.uid())
    or (auth.jwt() ->> 'email' is not null and lower(email) = lower(auth.jwt() ->> 'email'))
  );

-- Only admins can update ticket status or delete tickets
drop policy if exists "support_tickets_update_admin" on public.support_tickets;
create policy "support_tickets_update_admin"
  on public.support_tickets
  for update
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "support_tickets_delete_admin" on public.support_tickets;
create policy "support_tickets_delete_admin"
  on public.support_tickets
  for delete
  using (public.is_admin());

-- Ticket owners or admins can read replies
drop policy if exists "support_replies_select_owner_or_admin" on public.support_ticket_replies;
create policy "support_replies_select_owner_or_admin"
  on public.support_ticket_replies
  for select
  using (
    public.is_admin()
    or exists (
      select 1 from public.support_tickets t
      where t.id = ticket_id
        and (
          (auth.uid() is not null and t.user_id = auth.uid())
          or (auth.jwt() ->> 'email' is not null and lower(t.email) = lower(auth.jwt() ->> 'email'))
        )
    )
  );

-- Admins can post admin replies; ticket owners can post user follow-ups
drop policy if exists "support_replies_insert_owner_or_admin" on public.support_ticket_replies;
create policy "support_replies_insert_owner_or_admin"
  on public.support_ticket_replies
  for insert
  with check (
    (sender_role = 'admin' and public.is_admin())
    or (
      sender_role = 'user'
      and exists (
        select 1 from public.support_tickets t
        where t.id = ticket_id
          and (
            (auth.uid() is not null and t.user_id = auth.uid())
            or (auth.jwt() ->> 'email' is not null and lower(t.email) = lower(auth.jwt() ->> 'email'))
          )
      )
    )
  );

notify pgrst, 'reload schema';
