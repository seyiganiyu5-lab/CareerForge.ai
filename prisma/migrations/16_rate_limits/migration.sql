-- Attempt counters shared by every server (Vercel runs many copies of the site)
CREATE TABLE "RateLimit" (
    "key" TEXT NOT NULL,
    "hits" INTEGER NOT NULL,
    "reset_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "RateLimit_pkey" PRIMARY KEY ("key")
);

-- Same as the other tables: no direct access through the Supabase Data API
ALTER TABLE "RateLimit" ENABLE ROW LEVEL SECURITY;
