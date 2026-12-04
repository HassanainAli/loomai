import { createFileRoute } from "@tanstack/react-router";
import { LegalLayout, LegalSection, LEGAL_CONTACT } from "@/loom/LegalLayout";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy | loom." },
      { name: "description", content: "How Loom handles account details, profile photos, prompt answers, AI matching, private chats, visitor analytics, and deletion requests." },
      { property: "og:title", content: "Privacy Policy | loom." },
      { property: "og:description", content: "How Loom handles account details, profile photos, prompt answers, AI matching, private chats, visitor analytics, and deletion requests." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Privacy,
});

function Privacy() {
  return (
    <LegalLayout title="Privacy Policy">
      <p className="text-foreground">Loom uses your account details, profile, and answers to offer matches and private chats. We do not sell or rent your personal information or share it for targeted advertising. This policy explains what we collect, who receives it, and your choices.</p>

      <LegalSection title="1. Who we are">
        <p>Loom is an independent student-built service, not affiliated with, sponsored by, or operated by the University of Washington or any academic institution. Campus references describe the community served; your school does not receive your Loom data merely because you use a university email.</p>
        <p>This policy covers Loom's website and app. Contact us about privacy at <a href={`mailto:${LEGAL_CONTACT}`} className="text-foreground underline underline-offset-4">{LEGAL_CONTACT}</a>.</p>
      </LegalSection>

      <LegalSection title="2. Information you provide">
        <p><span className="text-foreground">Account details.</span> Your university email, name, date of birth, campus, account settings, and authentication records. Password-based sign-in uses password hashing; passwords are not stored as readable plaintext.</p>
        <p><span className="text-foreground">Profile and preferences.</span> Your photos, gender, who you want to match with, relationship intention, energy preference, onboarding answers, and any optional major, class standing, or interests you add. Gender and dating preferences may reveal sensitive information such as sexual orientation.</p>
        <p><span className="text-foreground">Prompts and interactions.</span> Your daily answers, match offers, decisions, connections, chat messages, and the reasons or optional notes you provide when ending a connection or recalibrating. We also receive information you send when contacting us or reporting a concern.</p>
        <p>Avoid putting health details, financial information, precise addresses, or other unnecessary sensitive information in your profile, answers, or messages. Do not provide another person's private information without permission.</p>
      </LegalSection>

      <LegalSection title="3. Technical and service information">
        <p>Authentication, hosting, and security services may process IP addresses, browser or device information, timestamps, session records, and diagnostic logs to deliver the Service and prevent abuse. These operational records are separate from the cookie-free visitor analytics described below.</p>
        <p>Our sign-in service stores session information in browser storage to keep you signed in. Password recovery uses browser storage for a temporary email value and resend cooldown. Guest exploration and demo changes remain local to the browser session rather than being saved as a live student account.</p>
        <p>Our pages load fonts from Google Fonts. Your browser connects to Google to request the font files, which exposes ordinary request information such as your IP address and browser information to Google. <a href="https://policies.google.com/privacy" className="text-foreground underline underline-offset-4">Google's privacy policy</a> explains its handling of that information.</p>
      </LegalSection>

      <LegalSection title="4. How matching uses your information">
        <p>We use your campus, mutual dating eligibility, relationship intention, written onboarding and daily answers, energy preference, past match history, and feedback to select matches. Blocks, an active Focus Mode connection, campus participation, and other eligibility rules can prevent a pairing. Energy preference is a soft scoring preference, not a guarantee that every match has your selected pacing.</p>
        <p>Answering the current daily prompt is required to enter that drop. Matching applies a quality threshold, so participation does not guarantee a match. Scores estimate fit; they do not establish someone's character, safety, or suitability.</p>
        <p>Optional major, class standing, and interest tags are profile display fields, not matching inputs. Profile photos are displayed to authorized viewers and are not used for facial recognition or compatibility scoring. Campus is shared community context, not GPS tracking.</p>
      </LegalSection>

      <LegalSection title="5. AI processing">
        <p>Your written onboarding and daily answers are sent server-side to OpenAI, directly or through Lovable's AI gateway, to create text embeddings. These are lists of numbers representing aspects of the text's meaning. We store and compare them to help select matches. They remain linked to your account and are treated as personal information, not anonymous data.</p>
        <p>Loom does not use your personal information to train public AI models. AI providers receive the text needed for processing and handle it under their applicable service terms and privacy practices. We do not promise zero provider retention or make a blanket claim about every provider's training practices. <a href="https://openai.com/policies/privacy-policy/" className="text-foreground underline underline-offset-4">OpenAI's privacy policy</a> and <a href="https://lovable.dev/privacy" className="text-foreground underline underline-offset-4">Lovable's privacy policy</a> provide further information.</p>
        <p>The text embeddings used for matching are not facial templates or voiceprints. The Service does not perform biometric identification.</p>
      </LegalSection>

      <LegalSection title="6. Profile photos">
        <p>You may add up to three profile photos. Uploads are processed into compressed WebP images, with a maximum stored size of 2 MB per image. The processing step does not preserve the source photo's EXIF metadata. We do not use photo metadata to locate you.</p>
        <p>Photos are stored in private storage, not a publicly browsable photo collection. The owner and current authorized, unblocked matches may obtain temporary viewing links, which expire after five minutes. Access eligibility can change when a match expires, is blocked, or ends.</p>
        <p>A viewer may save or screenshot a photo, and a temporary viewing link may remain usable until it expires. Removing a photo or blocking someone cannot erase copies already saved by another person. Account deletion removes your stored photo files before deleting the account owner.</p>
      </LegalSection>

      <LegalSection title="7. Why we process information">
        <p>We process information to create and authenticate accounts, operate matching and Focus Mode, display profiles to authorized matches, deliver account and connection emails, respond to support and safety reports, apply feedback to improve matching, prevent fraud and abuse, and comply with legal obligations.</p>
        <p>Where applicable law requires a legal basis, processing may rely on providing the service you request, legitimate operational and safety interests, legal obligations, or consent where required. Our Terms do not replace any separate consent required for sensitive information. You may contact us about withdrawing consent; some features may then be unavailable.</p>
      </LegalSection>

      <LegalSection title="8. Who can access or receive it">
        <p><span className="text-foreground">Authorized matches.</span> They may see your first name, age, campus, photos, relationship intention, profile answers, daily answer, pacing information, and optional major, class standing, and interests. Your account email, password, and date of birth are not displayed on your match profile.</p>
        <p><span className="text-foreground">Chat participants.</span> Focus Mode messages are available to the two participants while the connection is active. Ending a connection restricts active chat access; stored messages are not automatically erased solely because the connection ends.</p>
        <p><span className="text-foreground">Operators and service providers.</span> Authorized operators may access information for support, safety, security, and operation of the Service. Providers of Lovable Cloud hosting, authentication, storage, managed email delivery, and AI processing receive the data needed for those functions. Private chats are access-controlled, not end-to-end encrypted, and are not a promise that operators can never access them.</p>
        <p><span className="text-foreground">Legal needs and transfers.</span> We may disclose information as required by law or when reasonably necessary to address fraud, threats, or protect rights. If the Service is acquired or reorganized, information may transfer subject to applicable law and this policy.</p>
        <p>Live student profiles are not public pages or intended to be indexed by search engines. Fictional guest profiles shown in the demo are not live student records.</p>
      </LegalSection>

      <LegalSection title="9. Visitor analytics">
        <p>Lovable provides cookie-free visitor analytics for our published site. It uses no cookies, stores nothing on the visitor's device, does not keep IP addresses, and does not identify visitors. Lovable collects this data for us. <a href="https://lovable.dev/privacy" className="text-foreground underline underline-offset-4">Lovable's privacy policy</a> explains how it handles it.</p>
        <p>It records pages visited, where visitors came from, country, browser, operating system, device type, time on page, page load speed, errors, and clicks on buttons and links. Detailed data is kept for 90 days and daily summaries for a year.</p>
        <p>We record clicks and other actions for every visitor, unless your browser sends a Global Privacy Control signal. We count basic visit statistics for every visitor: pages visited, time on page, page speed and errors. This uses no cookies and does not identify you.</p>
      </LegalSection>

      <LegalSection title="10. Cookies and browser storage">
        <p>Our hosting provider sets one strictly necessary cookie. It makes sure every page you load comes from the same version of the site. It holds no information about you and expires within 7 days.</p>
        <p>Account authentication and recovery use browser storage as described above. Clearing that storage can sign you out or reset recovery state. We do not use advertising cookies or sell information collected through browser storage. Cookie-free visitor analytics does not mean the rest of the Service stores no information.</p>
      </LegalSection>

      <LegalSection title="11. Retention and deletion">
        <p>We retain account, profile, answer, embedding, match, feedback, and chat records while needed to provide the Service. Chat records can remain stored after a connection is ended or automatically closes after 48 hours of inactivity. Ending a connection is not account deletion.</p>
        <p>You can request account deletion through the account controls or by emailing {LEGAL_CONTACT} from your account email. The in-app process removes stored profile photos before deleting the account. Associated account records are removed through the deletion process; messages associated with deleted records may also disappear for the other participant. We may verify your identity before fulfilling a request.</p>
        <p>For email requests, we aim to respond within 30 days, subject to applicable legal deadlines and permitted extensions. We may retain information where necessary for legal obligations, safety investigations, security, or disputes. Deletion from active systems does not necessarily immediately erase backup copies or service-provider logs; those are subject to their applicable retention schedules. We do not promise a specific backup erasure deadline that has not been verified.</p>
      </LegalSection>

      <LegalSection title="12. Your choices and rights">
        <p>You can edit profile fields, remove photos, decline matches, end connections, and request account deletion. Depending on applicable law, you may also have rights to access, correct, delete, or obtain a copy of personal information, withdraw consent, or object to certain processing. Send requests to {LEGAL_CONTACT}. We will not discriminate against you for exercising applicable privacy rights.</p>
        <p>Privacy rights and obligations depend on where you live and whether a law applies to the Service. This policy does not claim that every provision of California's CCPA/CPRA or Washington's My Health My Data Act applies to Loom. If processing falls under a law requiring additional disclosures or consent, those requirements still apply.</p>
      </LegalSection>

      <LegalSection title="13. Security and processing locations">
        <p>We use HTTPS, password hashing, private photo storage, and access rules for account, match, and chat information. No internet service is completely secure. We will handle security incidents and notifications as required by applicable law.</p>
        <p>Our service providers may process information in the United States and other countries. Protections can differ by location. We do not promise that all hosting, email, AI, support, and backup processing stays exclusively within the United States.</p>
      </LegalSection>

      <LegalSection title="14. Under 18">
        <p>Loom is intended only for adults aged 18 and older. We do not knowingly allow underage accounts. Contact {LEGAL_CONTACT} if you believe a minor is using the Service. We will investigate and take appropriate removal, preservation, or reporting steps as required by law.</p>
      </LegalSection>

      <LegalSection title="15. Changes and contact">
        <p>We may update this policy as the Service changes. We will post the updated date here and provide any additional notice or consent required by applicable law. Privacy questions and requests: <a href={`mailto:${LEGAL_CONTACT}`} className="text-foreground underline underline-offset-4">{LEGAL_CONTACT}</a>.</p>
      </LegalSection>
    </LegalLayout>
  );
}
