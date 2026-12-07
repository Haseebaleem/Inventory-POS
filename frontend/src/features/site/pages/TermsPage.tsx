import { CONTACT_EMAIL } from "@/config/env";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { ProsePage } from "../components/Prose";

export default function TermsPage() {
  useDocumentTitle("Terms of use");
  return (
    <ProsePage eyebrow="Legal" title="Terms of use" updated="7 December 2026" intro="Plain terms for using Inventory-POS and its public demo.">
      <section>
        <h2>The service</h2>
        <p>
          Inventory-POS is a portfolio project that shows a point-of-sale and stock system. It is provided as it is, without a guarantee that it is
          free of errors or always available.
        </p>
      </section>
      <section>
        <h2>The demo</h2>
        <ul>
          <li>The demo accounts are shared by every visitor and the demo shop is reset every night.</li>
          <li>Do not enter real customer data, real payment details or anything private.</li>
          <li>Demo account passwords cannot be changed and the demo cashiers cannot be removed, so the next visitor can sign in too.</li>
        </ul>
      </section>
      <section>
        <h2>Fair use</h2>
        <ul>
          <li>Do not try to break, overload or get around the security of the app or its servers.</li>
          <li>Do not use the contact form to send spam or anything unlawful.</li>
          <li>Sign-in and the contact form are rate-limited; repeated abuse is blocked.</li>
        </ul>
      </section>
      <section>
        <h2>Money and tax</h2>
        <p>The figures the app shows are calculated from what is entered into it. They are not accounting or tax advice; check them with your accountant.</p>
      </section>
      <section>
        <h2>Liability</h2>
        <p>To the extent the law allows, we are not liable for any loss that comes from using the app or the demo.</p>
      </section>
      <section>
        <h2>Contact</h2>
        <p>
          Questions about these terms:{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} className="text-primary hover:underline">
            {CONTACT_EMAIL}
          </a>
          .
        </p>
      </section>
    </ProsePage>
  );
}
