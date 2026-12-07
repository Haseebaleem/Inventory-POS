import "dotenv/config";

/** Tests run only against DATABASE_URL_TEST, a throw-away database they wipe. */
export function resolveTestDatabaseUrl() {
  const url = process.env.DATABASE_URL_TEST;
  if (!url) throw new Error("Set DATABASE_URL_TEST to a throw-away Postgres database (it is wiped by the tests)");
  if (url === process.env.DATABASE_URL_MAIN) throw new Error("DATABASE_URL_TEST must not be the main database");
  return url;
}
