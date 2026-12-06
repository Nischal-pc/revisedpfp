import "./load-env";
import { db } from "../lib/db/index";
import { user, account } from "../auth-schema";
import { eq } from "drizzle-orm";
import { randomUUID } from "crypto";

const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;
if (!email || !password || password.length < 12) {
  console.error("Set ADMIN_EMAIL and ADMIN_PASSWORD (12+ chars) in the environment.");
  process.exit(1);
}
const ADMIN_USERS = [{ email, password, name: "Admin" }];

async function createAdmins() {
  console.log("🔐 Initializing Authorized Admin Users...\n");

  try {
    const { hashPassword } = await import("better-auth/crypto");

    for (const adminData of ADMIN_USERS) {
      const { email, password, name } = adminData;

      const hashedPassword = await hashPassword(password);

      // Check if user exists
      const existing = await db.select().from(user).where(eq(user.email, email));

      if (existing.length > 0) {
        // Ensure existing user has admin role
        if (existing[0].role !== "admin") {
          await db
            .update(user)
            .set({ role: "admin" })
            .where(eq(user.email, email));
          console.log(`✅ Granted admin role to existing user: ${email}`);
        } else {
          console.log(`✅ Admin user already exists: ${email}`);
        }
        
        // Update password for existing user
        // accountId must equal the user id: better-auth 1.7+ ignores a credential account otherwise.
        await db.update(account).set({ password: hashedPassword, accountId: existing[0].id }).where(eq(account.userId, existing[0].id));
        console.log(`✅ Updated password for existing user: ${email}`);

        continue;
      }

      // (hashedPassword was moved above)

      // Create user with admin role
      const userId = randomUUID();
      await db.insert(user).values({
        id: userId,
        email,
        name,
        role: "admin",
        emailVerified: true,
        image: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      // Create password account
      await db.insert(account).values({
        id: randomUUID(),
        accountId: userId, // must equal the user id: better-auth 1.7+ ignores the password otherwise
        providerId: "credential",
        userId,
        password: hashedPassword,
        accessToken: null,
        refreshToken: null,
        idToken: null,
        accessTokenExpiresAt: null,
        refreshTokenExpiresAt: null,
        scope: null,
        createdAt: new Date(),
        updatedAt: new Date(),
      });

      console.log(`✅ Admin user created successfully: ${email}`);
    }

    console.log("\n" + "━".repeat(50));
    console.log("Authorized Admin Credentials:");
    console.log("━".repeat(50));
    ADMIN_USERS.forEach((u) => console.log(`Admin: ${u.email}`));
    console.log("━".repeat(50));
    console.log("\nGo to: http://localhost:3000/portal/admin/signin");
  } catch (error) {
    console.error("❌ Error creating admin users:");
    console.error(error);
    process.exit(1);
  }

  process.exit(0);
}

createAdmins();
