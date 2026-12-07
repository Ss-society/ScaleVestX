import { Hero } from "../components/home/Hero";
import { About } from "../components/home/About";
import { Features } from "../components/home/Features";
import { HowItWorks } from "../components/home/HowItWorks";
import { Advisors } from "../components/home/Advisors";
import { Testimonials } from "../components/home/Testimonials";
import { Helmet } from "react-helmet-async";
import { CTA } from "../components/home/CTA";

export default function HomePage() {
  return (
    <>
      <Helmet>
        {/* BRAND TITLE */}
        <title>ScaleVestX</title>

        {/* PRIMARY SEO */}
        <meta
          name="description"
          content="ScaleVestX is an AI-driven decision intelligence platform transforming startup and investor data into transparent, explainable, and data-backed investment decisions."
        />
        <meta name="robots" content="index, follow" />
        <link rel="canonical" href="https://scalevestx.com/" />

        {/* BRAND FORCE (Google'da domain yerine isim gösterir) */}
        <meta property="og:site_name" content="ScaleVestX" />

        {/* OPEN GRAPH */}
        <meta property="og:title" content="ScaleVestX Decision Intelligence Platform" />
        <meta
          property="og:description"
          content="AI-powered, explainable investment decision platform for smarter capital allocation."
        />
        <meta property="og:url" content="https://scalevestx.com/" />
        <meta property="og:type" content="website" />
        <meta property="og:image" content="https://scalevestx.com/og.png" />

        {/* TWITTER */}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="ScaleVestX" />
        <meta
          name="twitter:description"
          content="Explainable AI-powered investment decision intelligence platform."
        />
        <meta name="twitter:image" content="https://scalevestx.com/og.png" />
      </Helmet>

      <Hero />
      <About />
      <Features />
      <HowItWorks />
      <Advisors />
      <Testimonials />
      <CTA />
    </>
  );
}
