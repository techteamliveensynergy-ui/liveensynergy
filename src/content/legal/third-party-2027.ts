// From the client's "Technology Supplier Register (Version 1.1).docx" (Drive,
// Dec 2026), in the same markdown shape scripts/legal-docx-to-ts.py produces.
// The wording is the client's. Two mechanical edits only: the internal
// verification notes are left out ("(To Confirm)" after each supplier's links
// heading, and "(with Internal Verification Notes)" in the status line), since
// the document is otherwise marked as the public register.
const md = String.raw`# TECHNOLOGY SUPPLIER REGISTER

**Document Status:** Public Register

**Last Updated:** 01 January 2027

**Version:** 1.1

**Controller / Register Owner:** Live En Synergy Ltd (Company No. 17379119)
**Registered Office:** 71–75 Shelton Street, Covent Garden, London, WC2H 9JQ, United Kingdom
**Privacy Contact:** [privacy@liveensynergy.com](mailto:privacy@liveensynergy.com)

### 1. Purpose and Scope

This Technology Supplier Register identifies third-party technology providers that Live En Synergy Ltd ("Live En Synergy") may use in connection with operating the Platform, administering campaigns, delivering incentives, generating research outputs, processing payments, and maintaining security.

Not every supplier listed in this Register is active for every Campaign, account, or platform feature. Whether a supplier processes personal data, and in what legal capacity - depends on the specific feature or workflow in use. Where a supplier processes personal data on Live En Synergy's behalf, Live En Synergy puts appropriate contractual terms and technical/organisational safeguards in place. Where personal data is transferred outside the United Kingdom, Live En Synergy relies on applicable UK GDPR transfer mechanisms and safeguards.

### 2. Registered Technology Suppliers

#### 2.1 Supabase

**Services Provided:** Database hosting, user authentication, and storage for platform, account, survey, and campaign records.

**Categories of Data Potentially Processed:** Account and authentication records, survey responses, participation and incentive records, and operational logs.

**Data Protection Role & Safeguards:** Acts as a processor or sub-processor for data hosted on Live En Synergy's behalf, subject to applicable data processing terms, access controls, and security safeguards.

**Official Documentation Links:**

- Terms of Service: [https://supabase.com/terms](https://supabase.com/terms)
- Privacy Policy: [https://supabase.com/privacy](https://supabase.com/privacy)
- Data Processing Addendum: [https://supabase.com/legal/customer-resources/data-processing-addendum](https://supabase.com/legal/customer-resources/data-processing-addendum)

#### 2.2 Vercel

**Services Provided:** Website and web application hosting, deployment, and edge delivery infrastructure.

**Categories of Data Potentially Processed:** Web requests, technical and diagnostic logs, session/request metadata, and application data transmitted through hosted services.

**Data Protection Role & Safeguards:** Acts as a processor or sub-processor for hosted web application infrastructure, subject to applicable service terms, data processing commitments, and security controls.

**Official Documentation Links:**

- Terms of Service: [https://vercel.com/legal/terms](https://vercel.com/legal/terms)
- Privacy Policy: [https://vercel.com/legal/privacy-notice](https://vercel.com/legal/privacy-notice)
- Data Processing Addendum: [https://vercel.com/legal/dpa](https://vercel.com/legal/dpa)

#### 2.3 Resend

**Services Provided:** Outbound transactional and service-related email delivery.

**Categories of Data Potentially Processed:** Recipient email addresses, message metadata and content, and delivery/bounce logs.

**Data Protection Role & Safeguards:** Acts as a processor or sub-processor for outbound transactional communications under applicable data processing terms, and may act as an independent controller for certain service or account-level records under its own published notice.

**Official Documentation Links:**

- Terms of Service: [https://resend.com/legal/terms-of-service](https://resend.com/legal/terms-of-service)
- Privacy Policy: [https://resend.com/legal/privacy-policy](https://resend.com/legal/privacy-policy)
- Data Processing Addendum: [https://resend.com/legal/dpa](https://resend.com/legal/dpa)

#### 2.4 OpenAI (OpenAI API)

**Services Provided:** AI-assisted research analysis, summarisation, theme identification, and report generation where enabled for a Campaign.

**Categories of Data Potentially Processed:** Survey response datasets, response categories, statistical summaries, or draft report inputs where authorised for campaign reporting.

**Data Protection Role & Safeguards:** Used for authorised research and reporting support under contractual safeguards and configured without authorising unrelated AI model training on customer survey data, subject to applicable terms and data protection controls.

**Official Documentation Links:**

- Terms of Service / API Terms: [https://openai.com/policies/services-agreement/](https://openai.com/policies/services-agreement/)
- Service Agreement: [https://openai.com/policies/service-terms/](https://openai.com/policies/service-terms/)
- Privacy Policy: [https://openai.com/policies/row-privacy-policy/](https://openai.com/policies/row-privacy-policy/)
- Data Processing Addendum: [https://openai.com/policies/data-processing-addendum/](https://openai.com/policies/data-processing-addendum/)

#### 2.5 Cloudflare, Inc. (Turnstile)

**Services Provided:** Bot detection, automated-submission protection, spam prevention, and network/request security verification.

**Categories of Data Potentially Processed:** Client IP addresses, browser and device characteristics, security challenge signals, and anti-bot verification records.

**Data Protection Role & Safeguards:** Supports platform protection and anti-abuse controls, with roles and processing governed by Cloudflare's published security and Turnstile privacy documentation alongside applicable contractual terms.

**Official Documentation Links:**

- Terms of Service: [https://www.cloudflare.com/en-gb/website-terms/](https://www.cloudflare.com/en-gb/website-terms/)
- Privacy Policy: [https://www.cloudflare.com/en-gb/turnstile-privacy-policy/](https://www.cloudflare.com/en-gb/turnstile-privacy-policy/)
- Turnstile Privacy Addendum: [https://www.cloudflare.com/en-gb/cloudflare-customer-dpa/](https://www.cloudflare.com/en-gb/cloudflare-customer-dpa/)

#### 2.6 Stripe

**Services Provided:** Commercial payment processing and transaction handling.

**Categories of Data Potentially Processed:** Business billing details, payment status, invoice/transaction references, and payment-processing records.

**Data Protection Role & Safeguards:** Generally operates as a payment processor or independent payment controller for transaction processing under its own terms and privacy documentation, rather than as a general campaign research sub-processor.

**Official Documentation Links:**

- Terms of Service: [https://stripe.com/gb/legal/ssa](https://stripe.com/gb/legal/ssa)
- Privacy Policy: [https://stripe.com/gb/privacy](https://stripe.com/gb/privacy)
- Data Processing Agreement (DPA): [https://stripe.com/gb/legal/dpa](https://stripe.com/gb/legal/dpa)

### 3. Maintenance, Updates and Contact

**Periodic Review:** Live En Synergy reviews and updates this Register periodically - at least annually and whenever a material change occurs to our technology stack, sub-processors, or published supplier documentation.

**Sub-Processor Changes:** Where contractual arrangements provide for advance notice of new or replacement sub-processors, updates will be reflected in this Register and/or communicated in accordance with the applicable agreement.

**Enquiries:** If you have questions about our technology suppliers, international data transfers, or data protection rights, please contact [privacy@liveensynergy.com](mailto:privacy@liveensynergy.com).
`;
export default md;
