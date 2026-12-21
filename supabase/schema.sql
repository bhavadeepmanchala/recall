-- Recall database schema. Run once in the Supabase SQL editor.
-- Every table is protected by row-level security: users only see their own rows.

create table if not exists public.user_problems (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  title         text not null,
  url           text,
  platform      text not null default 'other'
                check (platform in ('leetcode','codeforces','codechef','geeksforgeeks','hackerrank','other')),
  topic         text not null default 'general',
  difficulty    text not null default 'medium'
                check (difficulty in ('easy','medium','hard')),
  notes         text,
  sheet_slug    text,            -- e.g. 'blind75' when the problem comes from a sheet
  sheet_item_key text,           -- stable key of the item inside that sheet
  solved_on     date not null default current_date,
  reps          integer not null default 0,
  interval_days integer not null default 1,
  ease          numeric(5,2) not null default 2.50,
  due_on        date not null default (current_date + 1),
  last_rating   smallint check (last_rating between 1 and 4),
  created_at    timestamptz not null default now()
);

create index if not exists user_problems_due_idx on public.user_problems (user_id, due_on);
create unique index if not exists user_problems_url_uniq
  on public.user_problems (user_id, url) where url is not null;

create table if not exists public.review_logs (
  id               uuid primary key default gen_random_uuid(),
  user_id          uuid not null references auth.users(id) on delete cascade,
  user_problem_id  uuid not null references public.user_problems(id) on delete cascade,
  rating           smallint not null check (rating between 1 and 4),
  interval_after   integer not null,
  reviewed_at      timestamptz not null default now()
);

create index if not exists review_logs_user_idx on public.review_logs (user_id, reviewed_at);

alter table public.user_problems enable row level security;
alter table public.review_logs  enable row level security;

create policy "own problems: select" on public.user_problems for select using (auth.uid() = user_id);
create policy "own problems: insert" on public.user_problems for insert with check (auth.uid() = user_id);
create policy "own problems: update" on public.user_problems for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own problems: delete" on public.user_problems for delete using (auth.uid() = user_id);

create policy "own reviews: select" on public.review_logs for select using (auth.uid() = user_id);
create policy "own reviews: insert" on public.review_logs for insert with check (
  auth.uid() = user_id
  and exists (
    select 1 from public.user_problems p
    where p.id = user_problem_id and p.user_id = auth.uid()
  )
);
create policy "own reviews: update" on public.review_logs for update
  using (auth.uid() = user_id)
  with check (
    auth.uid() = user_id
    and exists (
      select 1 from public.user_problems p
      where p.id = user_problem_id and p.user_id = auth.uid()
    )
  );
create policy "own reviews: delete" on public.review_logs for delete using (auth.uid() = user_id);
