import { MessageSquare } from 'lucide-react';
import Reveal from '../common/Reveal';

const Testimonials = () => {
  return (
    <section className="py-12 sm:py-16 lg:py-20 bg-gray-50/80">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal as="div" className="text-center mb-10 sm:mb-14">
          <span className="text-sm font-semibold text-primary-600 uppercase tracking-wider">
            Testimonials
          </span>
          <h2 className="font-heading text-2xl sm:text-3xl lg:text-4xl font-bold text-gray-900 mt-2">
            What Our Community Says
          </h2>
          <p className="mt-3 text-gray-500 max-w-xl mx-auto text-base sm:text-lg">
            Hear from customers, vendors, and riders who love Hunar.pk
          </p>
        </Reveal>

        <Reveal className="flex flex-col items-center justify-center py-16 bg-white rounded-2xl border border-gray-100 shadow-sm">
          <MessageSquare size={48} className="text-gray-300 mb-4" />
          <h3 className="font-heading text-xl font-bold text-gray-900 mb-2">
            Reviews Coming Soon
          </h3>
          <p className="text-gray-500 text-sm max-w-md text-center">
            Customer testimonials and reviews will appear here once our
            community starts growing.
          </p>
        </Reveal>
      </div>
    </section>
  );
};

export default Testimonials;
