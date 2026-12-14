-- 블로그 글 조회수 (날짜별). 여러 번 실행해도 안전하다.
CREATE TABLE IF NOT EXISTS "blog_post_views" (
    "postId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "count" INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT "blog_post_views_pkey" PRIMARY KEY ("postId", "day")
);

DO $$ BEGIN
  ALTER TABLE "blog_post_views" ADD CONSTRAINT "blog_post_views_postId_fkey" FOREIGN KEY ("postId") REFERENCES "blog_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;
