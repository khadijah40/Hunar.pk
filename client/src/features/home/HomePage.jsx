import HeroSlider from '../../components/home/HeroSlider';
import CategoryShowcase from '../../components/home/CategoryShowcase';
import FeaturedProducts from '../../components/home/FeaturedProducts';
import TopVendors from '../../components/home/TopVendors';
import HowItWorks from '../../components/home/HowItWorks';
import Testimonials from '../../components/home/Testimonials';
import CTASection from '../../components/home/CTASection';

const HomePage = () => {
  return (
    <div className="overflow-hidden">
      <HeroSlider />
      <CategoryShowcase />
      <FeaturedProducts />
      <TopVendors />
      <HowItWorks />
      <Testimonials />
      <CTASection />
    </div>
  );
};

export default HomePage;
