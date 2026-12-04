import { sql } from "drizzle-orm";
import {
    boolean,
    check,
    index,
    integer,
    jsonb,
    numeric,
    pgEnum,
    pgTable,
    real,
    smallint,
    timestamp,
    unique,
    uniqueIndex,
    uuid,
    varchar,
} from "drizzle-orm/pg-core";

export const ACCOUNT_SUSPENSION_REASON = pgEnum("account_suspension_reason", ["PASSWORD", "ROCKSTAR_ID", "IP",])

export const accounts = pgTable("accounts", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    username: varchar({ length: 255 }).notNull().unique(),
    email: varchar({ length: 255 }).notNull().unique(),
    emailVerified: boolean("email_verified").default(false).notNull(),
    passwordHash: varchar("password_hash", { length: 255 }).notNull(),

    rockstartId: varchar({ length: 255 }).notNull().unique(),
    createdAtIp: varchar({ length: 255 }).notNull(),

    failedLoginAttempts: smallint("failed_login_attempts").default(0).notNull(),

    suspended: boolean().default(false).notNull(),
    suspensionReason: ACCOUNT_SUSPENSION_REASON(),
    suspendedUntil: timestamp("suspended_until", { withTimezone: true }),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
});


export const accountSuspensions = pgTable(
    "account_suspensions",
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity(),
        accountId: uuid("account_id")
            .notNull()
            .references(() => accounts.id, { onDelete: "cascade" }),
        reason: ACCOUNT_SUSPENSION_REASON("reason").notNull(),
        startsAt: timestamp("starts_at", { withTimezone: true }).defaultNow().notNull(),
        expiresAt: timestamp("expires_at", { withTimezone: true }), // null = permanent
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [index("account_suspensions_account_reason_idx").on(t.accountId, t.reason)],
);


export type CharacterPosition = { x: number; y: number; z: number; heading: number };

export const characters = pgTable(
    "characters",
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity(),
        accountId: uuid("account_id")
            .notNull()
            .references(() => accounts.id, { onDelete: "cascade" }),

        slot: smallint("slot").notNull(),

        position: jsonb("position")
            .$type<CharacterPosition>()
            .notNull()
            .default({ x: 0, y: 0, z: 0, heading: 0 }),

        health: integer("character_healt").default(100).notNull(),
        armour: integer("character_armour").default(0).notNull(),


        level: integer("level").notNull().default(1),
        cashBalance: numeric("cash_balance", { precision: 14, scale: 2 }).notNull().default("0"),
        bankBalance: numeric("bank_balance", { precision: 14, scale: 2 }).notNull().default("0"),

        latOnline: timestamp("last_online", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
        updatedAt: timestamp("updated_at", { withTimezone: true })
            .defaultNow()
            .$onUpdate(() => new Date())
            .notNull(),
    },
    (t) => [
        unique("characters_account_slot_unique").on(t.accountId, t.slot),
        check(
            "characters_slot_range",
            sql`${t.slot} >= 0 AND ${t.slot} < ${sql.raw(String(3))}`,
        ),
    ],
);

export const sexEnum = pgEnum("sex", ["male", "female"]);

export const characterAppearance = pgTable("character_appearance", {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    characterId: integer("character_id")
        .notNull()
        .references(() => characters.id, { onDelete: "cascade" })
        .unique(),

    name: varchar("name", { length: 20 }).notNull(),
    surname: varchar("surname", { length: 20 }).notNull(),
    age: integer("age").notNull(),
    sex: sexEnum("sex").notNull(),

    // --- Dna ---
    shapeFirstId: integer("shape_first_id").notNull().default(0),   // 0..45
    shapeSecondId: integer("shape_second_id").notNull().default(0), // 0..45
    skinFirstId: integer("skin_first_id").notNull().default(0),     // 0..45
    skinSecondId: integer("skin_second_id").notNull().default(0),   // 0..45
    shapeMix: real("shape_mix").notNull().default(0),               // -1..1
    skinMix: real("skin_mix").notNull().default(0),                 // -1..1

    // --- Hair ---
    hairStyle: integer("hair_style").notNull().default(1),
    hairColor: integer("hair_color").notNull().default(0),
    browsStyle: integer("brows_style").notNull().default(0),
    browsColor: integer("brows_color").notNull().default(0),
    facialHair: integer("facial_hair").notNull().default(-1),
    facialColor: integer("facial_color").notNull().default(0),

    // --- Face (all -1..1) ---
    noseWidth: real("nose_width").notNull().default(0),
    noseHeight: real("nose_height").notNull().default(0),
    noseLength: real("nose_length").notNull().default(0),
    noseBridge: real("nose_bridge").notNull().default(0),
    noseTip: real("nose_tip").notNull().default(0),
    noseBridgeShift: real("nose_bridge_shift").notNull().default(0),
    browHeight: real("brow_height").notNull().default(0),
    browWidth: real("brow_width").notNull().default(0),
    jawWidth: real("jaw_width").notNull().default(0),
    jawHeight: real("jaw_height").notNull().default(0),
    chinLength: real("chin_length").notNull().default(0),
    chinPosition: real("chin_position").notNull().default(0),
    chinWidth: real("chin_width").notNull().default(0),
    chinShape: real("chin_shape").notNull().default(0),
    lips: real("lips").notNull().default(0),
    cheeksWidth: real("cheeks_width").notNull().default(0),
    cheekboneHeight: real("cheekbone_height").notNull().default(0),
    cheekboneWidth: real("cheekbone_width").notNull().default(0),
    eyes: real("eyes").notNull().default(0),

    // --- Body (value -1 = none, plus saturation) ---
    ageingValue: integer("ageing_value").notNull().default(-1),              // -1..14
    ageingSaturation: real("ageing_saturation").notNull().default(1),
    blemishesValue: integer("blemishes_value").notNull().default(-1),        // -1..23
    blemishesSaturation: real("blemishes_saturation").notNull().default(1),
    bodyBlemishesValue: integer("body_blemishes_value").notNull().default(-1), // -1..11
    bodyBlemishesSaturation: real("body_blemishes_saturation").notNull().default(1),
    sunDamageValue: integer("sun_damage_value").notNull().default(-1),       // -1..10
    sunDamageSaturation: real("sun_damage_saturation").notNull().default(1),
    molesValue: integer("moles_value").notNull().default(-1),                // -1..17
    molesSaturation: real("moles_saturation").notNull().default(1),

    top: integer("top").notNull(),
    torso: integer("torso").notNull(),
    legs: integer("legs").notNull(),
    shoes: integer("shoes").notNull(),

    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
        .defaultNow()
        .$onUpdate(() => new Date())
        .notNull(),
},
    (t) => [
        uniqueIndex("character_appearance_fullname_unique").on(
            sql`lower(${t.name})`,
            sql`lower(${t.surname})`,
        ),
    ],
);


export const emailVerificationCodes = pgTable(
    "email_verification_codes",
    {
        id: integer().primaryKey().generatedAlwaysAsIdentity(),
        accountId: uuid("account_id")
            .notNull()
            .references(() => accounts.id, { onDelete: "cascade" }),
        codeHash: varchar("code_hash", { length: 64 }).notNull(),
        expiresAt: timestamp("expires_at").notNull(),
        attempts: smallint("attempts").default(0).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [unique("email_verification_codes_account_unique").on(t.accountId)],
);

export const sessions = pgTable(
    "sessions",
    {
        id: uuid().defaultRandom().primaryKey().notNull(),
        accountId: uuid("account_id")
            .notNull()
            .references(() => accounts.id, { onDelete: "cascade" }),
        tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
        serial: varchar("serial", { length: 255 }).notNull(), // player.serial (device binding)
        ip: varchar("ip", { length: 45 }).notNull(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        lastUsedAt: timestamp("last_used_at", { withTimezone: true }).defaultNow().notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [
        index("sessions_account_idx").on(t.accountId),
        index("sessions_expires_idx").on(t.expiresAt),
    ],
);

export const accessTokens = pgTable(
    "access_tokens",
    {
        id: uuid().defaultRandom().primaryKey().notNull(),
        accountId: uuid("account_id")
            .notNull()
            .references(() => accounts.id, { onDelete: "cascade" }),
        tokenHash: varchar("token_hash", { length: 64 }).notNull().unique(),
        expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
        createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    },
    (t) => [
        index("access_tokens_account_idx").on(t.accountId),
        index("access_tokens_expires_idx").on(t.expiresAt),
    ],
);


export type AccessToken = typeof accessTokens.$inferSelect;
export type Session = typeof sessions.$inferSelect;
export type Character = typeof characters.$inferSelect;
export type NewCharacter = typeof characters.$inferInsert;
export type Account = typeof accounts.$inferSelect;
export type NewAccount = typeof accounts.$inferInsert;
export type AccountSuspension = typeof accountSuspensions.$inferSelect;
export type NewAccountSuspension = typeof accountSuspensions.$inferInsert;
export type CharacterAppearance = typeof characterAppearance.$inferSelect;
export type CharacterWithAppearance = Character & { appearance: CharacterAppearance };