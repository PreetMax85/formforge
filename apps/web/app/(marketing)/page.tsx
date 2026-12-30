import HeroSection       from './_components/HeroSection';
import FeaturesSection   from './_components/FeaturesSection';
import ThemesSection     from './_components/ThemesSection';
import HowItWorksSection from './_components/HowItWorksSection';
import CtaSection        from './_components/CtaSection';

export const metadata = {
  title:       'FormForge: forms people enjoy finishing',
  description: 'One question at a time, in a theme of your choice. Try one without an account.',
};

export default function LandingPage() {
  return (
    <>
      <main
        style={{
          background: '#0e0e0e',
          color:      '#d4d4d4',
          paddingTop: '56px', // navbar offset
          overflowX:  'clip',
          fontFamily: 'var(--font-sans), sans-serif',
        }}
      >
        <HeroSection />
        <FeaturesSection />
        <ThemesSection />
        <HowItWorksSection />
        <CtaSection />
      </main>
    </>
  );
}
