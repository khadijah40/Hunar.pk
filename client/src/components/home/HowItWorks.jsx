import { Search, ShoppingCart, Truck } from 'lucide-react';
import Reveal from '../common/Reveal';

const howItWorks = [
  {
    step: 1,
    title: 'Browse & Discover',
    description: 'Explore products from local home businesses in your area. Filter by category, price, or vendor.',
    icon: Search,
    color: 'bg-primary-100 text-primary-600',
  },
  {
    step: 2,
    title: 'Place Your Order',
    description: 'Add items from multiple vendors to your cart. Choose delivery or pickup at checkout.',
    icon: ShoppingCart,
    color: 'bg-secondary-100 text-secondary-600',
  },
  {
    step: 3,
    title: 'Enjoy Delivery',
    description: 'Your order is prepared, picked up by a rider, and delivered fresh to your doorstep.',
    icon: Truck,
    color: 'bg-emerald-100 text-emerald-600',
  },
];

const HowItWorks = () => {
  return (
    <section id="how-it-works" className="py-12 sm:py-16 lg:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal as="div" className="text-center mb-12 sm:mb-16">
          <span className="text-sm font-semibold text-primary-600 uppercase tracking-wider">
            How It Works
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mt-2">
            Fresh from home to you
          </h2>
          <p className="mt-3 text-gray-500 max-w-xl mx-auto text-base sm:text-lg">
            Getting started with Hunar.pk is simple
          </p>
        </Reveal>

        <div className="grid sm:grid-cols-3 gap-8 lg:gap-12 max-w-5xl mx-auto">
          {howItWorks.map((step, index) => (
            <Reveal
              key={step.step}
              delay={index * 120}
              className="relative text-center"
            >
              {index < howItWorks.length - 1 && (
                <div className="hidden sm:block absolute top-12 left-[60%] w-full h-0.5 bg-gray-200">
                  <div className="absolute right-0 top-1/2 -translate-y-1/2 w-3 h-3 bg-gray-200 rounded-full" />
                </div>
              )}
              <div className={`w-24 h-24 rounded-2xl mx-auto flex items-center justify-center ${step.color} shadow-sm mb-5 relative`}>
                <step.icon className="w-10 h-10" />
                <div className="absolute -top-2 -right-2 w-7 h-7 bg-primary-600 text-white text-xs font-bold rounded-full flex items-center justify-center shadow">
                  {step.step}
                </div>
              </div>
              <h3 className="font-heading text-lg sm:text-xl font-semibold text-gray-900 mb-2">{step.title}</h3>
              <p className="text-sm sm:text-base text-gray-500 leading-relaxed max-w-xs mx-auto">{step.description}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
