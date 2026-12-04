import { createFileRoute } from "@tanstack/react-router";
import { LegalLayout, LegalSection, LEGAL_CONTACT } from "@/loom/LegalLayout";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service | loom." },
      { name: "description", content: "The rules for using Loom: eligibility, match decisions, photos, chat, safety, account deletion, and dispute resolution." },
      { property: "og:title", content: "Terms of Service | loom." },
      { property: "og:description", content: "The rules for using Loom: eligibility, match decisions, photos, chat, safety, account deletion, and dispute resolution." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Terms,
});

function Terms() {
  return (
    <LegalLayout title="Terms of Service">
      <p className="text-foreground">Please read these Terms carefully. Section 12 contains binding individual arbitration and a class action waiver, with a 30-day opt-out option.</p>

      <LegalSection title="1. Acceptance and scope">
        <p>By creating an account or using Loom, you agree to these Terms of Service. Our Privacy Policy explains how we handle personal information. If you do not agree to these Terms, do not use the Service. References to "Loom," "we," "us," and "our" mean the independent service and its operators.</p>
      </LegalSection>

      <LegalSection title="2. Independent service and university non-affiliation">
        <p>Loom is an independent student-built service. It is not affiliated with, sponsored by, endorsed by, licensed by, or operated by the University of Washington, its Board of Regents, or any other college, university, or academic institution.</p>
        <p>Campus names and .edu domains identify the community served. They do not imply university approval. Your university does not operate our matching or chats and is not responsible for interactions arranged through Loom.</p>
      </LegalSection>

      <LegalSection title="3. Eligibility and accounts">
        <p>You must be at least 18 years old, be a student at a supported institution, and use a valid university email address issued to you personally. By joining, you represent that your age and account information are accurate, that you are not required to register as a sex offender, and that you are not legally barred from using the Service.</p>
        <p>Email verification confirms access to an email address. It does not independently verify identity, age, current enrollment, or personal conduct. Keep your credentials private, maintain only one account, and contact us if you suspect unauthorized access. Do not impersonate another person or falsify your eligibility.</p>
      </LegalSection>

      <LegalSection title="4. Matches and Focus Mode">
        <p><span className="text-foreground">The 8pm drop.</span> Eligible users may receive up to two matches at 8:00 PM Pacific. Answering the current daily prompt is required to enter that drop. Campus participation, mutual eligibility, compatibility thresholds, and availability can result in one match or no matches. We do not guarantee a daily match, mutual interest, a date, or a relationship.</p>
        <p><span className="text-foreground">Your choice.</span> You can view your offered profiles and return to the queue without passing. An explicit Pass applies to that match. You may send one final Green Light per drop; doing so closes your other pending matches for that drop. Ending a later connection does not restore that choice.</p>
        <p><span className="text-foreground">Decision window.</span> Offered matches have a limited window, generally 24 hours. Unresolved matches expire at rollover. Check the timing shown in the app.</p>
        <p><span className="text-foreground">Focus Mode.</span> Mutual Green Lights open a private 1:1 chat and pause upcoming drops for both participants. Either person may end the connection. Connections with no chat activity for 48 hours close automatically. Closing a connection ends access to the active chat; it is not a promise that stored messages are immediately erased.</p>
        <p>We may change schedules, supported campuses, eligibility requirements, or features. Matching estimates are not a scientific assessment of your personality or a guarantee of compatibility.</p>
      </LegalSection>

      <LegalSection title="5. Safety and interactions">
        <p>Loom does not conduct criminal background checks or sex offender registry checks, and does not verify the statements users make. A university email or match score is not a safety guarantee.</p>
        <p>Use your judgment in online and offline interactions. Meet in a public place, tell someone you trust where you are going, arrange your own transportation, and do not share passwords, financial details, or your home or room number with someone you do not trust. You remain responsible for your choices and interactions, subject to rights that applicable law does not allow you to waive.</p>
        <p>Loom is not an emergency service or a university Title IX reporting channel. Ending a connection or sending feedback does not automatically notify your school, campus police, or law enforcement. If you are in immediate danger, call 911 or local emergency services.</p>
      </LegalSection>

      <LegalSection title="6. Conduct and reporting">
        <p>Do not harass, stalk, threaten, discriminate against, impersonate, scam, or coerce anyone. Hate speech, sexual violence, trafficking, sexual exploitation, non-consensual intimate imagery, and sexual content involving anyone under 18 are prohibited. Do not upload sexually explicit profile photos or send unwanted sexual content.</p>
        <p>Do not solicit money, spam, advertise, scrape profiles, create unauthorized accounts, or interfere with security or matching. Do not share another person's private photos, profile information, or messages to harass, shame, or expose them. This does not prevent preserving evidence or making a lawful safety report.</p>
        <p>Report safety concerns or suspected underage accounts to {LEGAL_CONTACT}. Do not send illegal imagery by email. We may restrict access, investigate reports, or remove content or accounts. We comply with applicable reporting and preservation obligations, including obligations concerning apparent child sexual exploitation. We cannot guarantee that all harmful content or conduct will be detected.</p>
      </LegalSection>

      <LegalSection title="7. User content and photos">
        <p>You retain ownership of your profile text, answers, photos, and messages. You grant Loom a non-exclusive, royalty-free, worldwide license to store, process, and display that content as needed to provide the Service, generate matching embeddings, and address safety, security, and legal obligations, consistent with our Privacy Policy.</p>
        <p>Only upload photos you have the right to use and that accurately represent you. Do not upload another person's private images without permission or content that infringes someone's rights.</p>
        <p>Profile photos are stored privately and made available to authorized matches, not a public profile directory. People who can view your content may still save or screenshot it; access controls cannot prevent that. The Privacy Policy explains photo processing, access, and deletion.</p>
        <p>To the extent applicable, Loom is an interactive computer service under 47 U.S.C. section 230. Nothing in these Terms removes duties or liability that applicable law does not permit us to exclude.</p>
      </LegalSection>

      <LegalSection title="8. Account closure and deletion">
        <p>You may stop using Loom, end a connection, or request account deletion at any time. Use the account deletion option in the app or email {LEGAL_CONTACT} from your account email. Ending a connection and deleting an account are different actions; uninstalling or closing the app does not delete your account.</p>
        <p>We may suspend or terminate access for violations, safety concerns, fraud, or legal requirements. You may contact {LEGAL_CONTACT} if you believe a restriction was made in error. Data handling after closure is described in our Privacy Policy.</p>
      </LegalSection>

      <LegalSection title="9. Intellectual property">
        <p>Loom's branding, design, code, and matching system belong to their respective owners. You receive a personal, non-exclusive, non-transferable, revocable permission to use the Service for its intended, non-commercial purpose. No ownership of the Service is transferred to you.</p>
      </LegalSection>

      <LegalSection title="10. Disclaimer of warranties">
        <p>To the maximum extent permitted by law, the Service is provided "as is" and "as available," without warranties of merchantability, fitness for a particular purpose, title, or non-infringement. We do not guarantee matches, accurate AI estimates, uninterrupted availability, or a completely secure or error-free service. Your statutory rights remain unaffected where these exclusions are not permitted.</p>
      </LegalSection>

      <LegalSection title="11. Limitation of liability">
        <p>To the maximum extent permitted by law, Loom and its operators will not be liable for indirect, incidental, special, consequential, exemplary, or punitive damages, including lost profits, goodwill, or data, arising from the Service or interactions with other users. Our aggregate liability will not exceed the greater of $50 USD or the amount you paid us in the 12 months before the claim.</p>
        <p>These limitations do not exclude liability or remedies that cannot lawfully be excluded or limited. Some jurisdictions do not allow these limitations, so they may not apply to you.</p>
      </LegalSection>

      <LegalSection title="12. Dispute resolution and governing law">
        <p><span className="text-foreground">Informal resolution.</span> Contact {LEGAL_CONTACT} with a description of your dispute so we can try in good faith to resolve it for 30 days. This does not prevent urgent relief or steps needed to preserve a claim within a legal deadline.</p>
        <p><span className="text-foreground">Individual arbitration.</span> To the extent permitted by law, unresolved disputes arising from these Terms or the Service will be resolved by binding individual arbitration administered by the American Arbitration Association under its Consumer Arbitration Rules. The Federal Arbitration Act governs this agreement. Either party may bring an eligible individual claim in small claims court instead. Arbitration fees are governed by the applicable AAA rules and law.</p>
        <p><span className="text-foreground">Class action waiver.</span> You and Loom agree to bring claims individually, not as a plaintiff or class member in a class or representative proceeding, to the extent permitted by law.</p>
        <p><span className="text-foreground">30-day opt-out.</span> You may opt out of arbitration by emailing {LEGAL_CONTACT} within 30 days of creating your account with your name, account email, and a statement that you opt out. Opting out does not otherwise affect your use of Loom.</p>
        <p><span className="text-foreground">Washington law.</span> These Terms are governed by Washington law, without regard to conflict-of-law rules, subject to applicable mandatory consumer protections. Matters not subject to arbitration will be brought in the state or federal courts in King County, Washington, unless applicable law requires another forum.</p>
      </LegalSection>

      <LegalSection title="13. Indemnification">
        <p>To the extent permitted by law, you agree to indemnify and hold harmless Loom and its operators from third-party claims and reasonable costs resulting from your unlawful content, infringement of another person's rights, or violation of these Terms. This does not require indemnification for Loom's own unlawful conduct.</p>
      </LegalSection>

      <LegalSection title="14. Changes and contact">
        <p>We may update these Terms and will post the revised date on this page. Where required by law, we will provide additional notice or seek agreement to material changes. Continued use after an effective update constitutes acceptance to the extent permitted by law.</p>
        <p>If a provision is unenforceable, the remaining provisions continue to apply to the extent permitted by law. A failure to enforce a provision is not a waiver. Provisions concerning accrued obligations, user content as needed for lawful retention, intellectual property, warranties, liability, disputes, and indemnification survive account closure as applicable.</p>
        <p>Questions, safety reports, and legal notices: <a href={`mailto:${LEGAL_CONTACT}`} className="text-foreground underline underline-offset-4">{LEGAL_CONTACT}</a>.</p>
      </LegalSection>
    </LegalLayout>
  );
}
