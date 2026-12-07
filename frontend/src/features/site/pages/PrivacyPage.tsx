import { CONTACT_EMAIL } from "@/config/env";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { ProsePage } from "../components/Prose";

export default function PrivacyPage() {
  useDocumentTitle("Privacy policy");
  return (
    <ProsePage eyebrow="Legal" title="Privacy policy" updated="7 December 2026" intro="What this app stores, why, and for how long. In short: only what it needs to run a shop, no tracking, no advertising.">
      <section>
        <h2>What we store</h2>
        <ul>
          <li>Accounts: name, email address, a one-way hash of the password (never the password itself), role and the time of the last sign-in.</li>
          <li>Shop records: products, prices, stock movements, sales and receipts, and the shop's name, address, phone and logo.</li>
          <li>The audit log: who did what and when, with the IP address of the request, so the owner can check changes.</li>
          <li>Contact form messages: the name, email, optional company and the message you send.</li>
        </ul>
      </section>
      <section>
        <h2>In your browser</h2>
        <p>
          The app keeps your sign-in token, your light or dark choice and which page tours you have seen in your browser's local storage. There are
          no advertising or analytics cookies and no third-party trackers.
        </p>
      </section>
      <section>
        <h2>Why</h2>
        <p>Only to run the app: to sign you in, to record sales and stock, to show reports to the shop owner, to keep a record of changes, and to answer messages.</p>
      </section>
      <section>
        <h2>Where it is kept</h2>
        <p>
          The database (PostgreSQL), the cache (Redis) and uploaded images are held by our hosting providers in the cloud. Connections are encrypted.
          Nothing is sold or shared for marketing.
        </p>
      </section>
      <section>
        <h2>The demo</h2>
        <p>
          The public demo shop is reset every night: sales, products and cashiers you add there are removed. Do not enter real personal data in the
          demo.
        </p>
      </section>
      <section>
        <h2>How long</h2>
        <p>Shop records stay while the shop uses the app. Contact messages are deleted by the owner when no longer needed. Sign-in tokens expire after a few days.</p>
      </section>
      <section>
        <h2>Your rights</h2>
        <p>
          You may ask to see, correct or delete the data held about you. Write to{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </ProsePage>
  );
}
