import { sql } from "drizzle-orm";
import { pgTable, serial, varchar, timestamp, jsonb, index, uuid } from "drizzle-orm/pg-core";

export const healthCheck = pgTable("health_check", {
  id: serial().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow(),
});

// 用户作品表 — 每个用户可存档多个陶瓷作品
export const works = pgTable(
  "works",
  {
    id: varchar("id", { length: 36 }).primaryKey().default(sql`gen_random_uuid()`),
    user_id: uuid("user_id").notNull().default(sql`auth.uid()`),
    title: varchar("title", { length: 100 }).notNull(),
    shape_name: varchar("shape_name", { length: 50 }).notNull(),
    // 陶器轮廓数据 (profile 采样点数组)
    profile: jsonb("profile").notNull(),
    // 每个 profile 点的 Y 轴偏移量
    height_offsets: jsonb("height_offsets"),
    // 6 层 Band 状态
    bands: jsonb("bands"),
    // 窑变结果
    result: jsonb("result"),
    // 缩略图 URL (base64 或对象存储路径)
    thumbnail: varchar("thumbnail", { length: 2000 }),
    // 稀有度
    rarity: varchar("rarity", { length: 10 }),
    created_at: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true }),
  },
  (table) => [
    index("works_user_id_idx").on(table.user_id),
    index("works_created_at_idx").on(table.created_at),
  ]
);
