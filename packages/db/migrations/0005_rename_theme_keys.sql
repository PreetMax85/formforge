ALTER TABLE "forms" ALTER COLUMN "theme" SET DEFAULT 'minimal';--> statement-breakpoint
-- Run only after the code that understands the new keys is live.
UPDATE "forms" SET "theme" = CASE "theme"
  WHEN 'default' THEN 'minimal'
  WHEN 'ghost-of-tsushima' THEN 'blossom'
  WHEN 'karan-aujla-concert' THEN 'stage'
  WHEN 'jujutsu-kaisen' THEN 'aura'
  WHEN 'matrix' THEN 'terminal'
  WHEN 'synthwave' THEN 'retro'
  WHEN 'cyberpunk' THEN 'neon'
  ELSE "theme"
END
WHERE "theme" IN ('default', 'ghost-of-tsushima', 'karan-aujla-concert', 'jujutsu-kaisen', 'matrix', 'synthwave', 'cyberpunk');
--> statement-breakpoint
UPDATE "form_drafts" SET "content" = jsonb_set("content", '{theme}', to_jsonb(CASE "content"->>'theme'
  WHEN 'default' THEN 'minimal'
  WHEN 'ghost-of-tsushima' THEN 'blossom'
  WHEN 'karan-aujla-concert' THEN 'stage'
  WHEN 'jujutsu-kaisen' THEN 'aura'
  WHEN 'matrix' THEN 'terminal'
  WHEN 'synthwave' THEN 'retro'
  WHEN 'cyberpunk' THEN 'neon'
END))
WHERE "content"->>'theme' IN ('default', 'ghost-of-tsushima', 'karan-aujla-concert', 'jujutsu-kaisen', 'matrix', 'synthwave', 'cyberpunk');
