import { Helmet } from "react-helmet-async";
export default function ContactPage() {
  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white p-8">
      <Helmet>
      <title>Contact ScaleVestX</title>
      <meta
        name="description"
        content="Contact ScaleVestX for partnerships, investor access, or platform inquiries."
      />
      <meta name="robots" content="index, follow" />
      <link rel="canonical" href="https://scalevestx.com/contact" />

      <meta property="og:title" content="Contact ScaleVestX" />
      <meta property="og:description" content="Reach out for partnerships, access, or platform inquiries." />
      <meta property="og:url" content="https://scalevestx.com/contact" />
      <meta property="og:type" content="website" />
    </Helmet>
      <h1 className="text-4xl font-bold">Contact</h1>
      <p className="mt-4 text-white/70">Coming soon.</p>
    </div>
  );
}
