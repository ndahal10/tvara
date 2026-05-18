import Link from 'next/link';
import ThemeToggle from '@/components/ThemeToggle';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white dark:bg-gray-900">
      {/* Navigation */}
      <nav className="flex items-center justify-between px-4 md:px-8 py-5 md:py-6 max-w-7xl mx-auto">
        <div className="text-xl md:text-2xl font-bold text-black dark:text-white">PaceWise</div>
        <div className="flex items-center gap-3 md:gap-4">
          <a href="#" className="text-gray-700 dark:text-gray-300 hover:text-black dark:hover:text-white text-sm md:text-base hidden sm:block">HOME</a>
          <ThemeToggle />
          <Link
            href="/login"
            className="bg-blue-600 text-white px-4 md:px-6 py-2 rounded-md hover:bg-blue-700 text-sm md:text-base whitespace-nowrap"
          >
            GET STARTED
          </Link>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-16">
        <h1 className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold text-black dark:text-white mb-10 md:mb-16">
          TRAIN SMART. <span className="text-blue-600">RUN BETTER.</span>
        </h1>

        <div className="grid md:grid-cols-2 gap-6 md:gap-8 mb-10 md:mb-16">
          <div className="bg-gray-200 dark:bg-gray-700 h-56 sm:h-72 md:h-96">
            <img src="/pic1.jpeg" alt="Runner" className="w-full h-full object-cover" />
          </div>
          <div className="flex flex-col justify-center">
            <h2 className="text-2xl md:text-3xl font-bold text-black dark:text-white mb-4">FOR THE COMMITTED</h2>
            <p className="text-gray-600 dark:text-gray-300">
              Data-driven running training web app that adapts to your body, not a generic plan.
            </p>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-16">
        <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-6 md:gap-8">
          <div className="border-t-2 border-black dark:border-white pt-6">
            <h3 className="text-xl md:text-2xl font-bold text-black dark:text-white mb-4">ADAPTIVE</h3>
            <p className="text-gray-600 dark:text-gray-300 text-sm">
              By analyzing heart rate, pace, cadence, and training history from your runs,
              we generate personalized weekly guidance that evolves as your fitness changes.
            </p>
          </div>

          <div className="border-t-2 border-black dark:border-white pt-6">
            <h3 className="text-xl md:text-2xl font-bold text-black dark:text-white mb-4">SAFER, SUSTAINABLE</h3>
            <p className="text-gray-600 dark:text-gray-300 text-sm">
              Instead of forcing everyone into the same starting mileage, we meet you where you are
              — helping you build endurance safely, reduce injury risk, and train smarter over time.
            </p>
          </div>

          <div className="bg-gray-200 dark:bg-gray-700 h-56 sm:col-span-2 md:col-span-1">
            <img src="/pic3.jpeg" alt="Race" className="w-full h-full object-cover" />
          </div>
        </div>
      </section>

      {/* Community Section */}
      <section className="max-w-7xl mx-auto px-4 md:px-8 py-10 md:py-16">
        <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-black dark:text-white mb-8 md:mb-12">
          JOIN THE <span className="text-blue-600">COMMUNITY</span>
        </h2>

        <div className="grid md:grid-cols-2 gap-6 md:gap-8">
          <div>
            <h3 className="text-xl md:text-2xl font-bold text-black dark:text-white mb-6 md:mb-8">DISCOVER YOUR POTENTIAL</h3>
            <div className="space-y-4 md:space-y-6">
              <div className="border-t border-gray-300 dark:border-gray-600 pt-4">
                <p className="font-semibold text-sm md:text-base text-black dark:text-white">MEET YOUR STARTING POINT 💪</p>
              </div>
              <div className="border-t border-gray-300 dark:border-gray-600 pt-4">
                <p className="font-semibold text-sm md:text-base text-black dark:text-white">PROGRESSION WITHOUT GUESSWORK</p>
              </div>
              <div className="border-t border-gray-300 dark:border-gray-600 pt-4">
                <p className="font-semibold text-sm md:text-base text-black dark:text-white">ADAPTIVE WEEKLY RECOMMENDATIONS</p>
              </div>
            </div>
          </div>

          <div className="relative bg-red-900 h-72 md:h-96 overflow-hidden">
            <img src="/pic2.jpeg" alt="Track" className="w-full h-full object-cover" />
            <div className="absolute bottom-0 w-full text-white text-center py-4 text-xl md:text-2xl font-semibold bg-gradient-to-t from-black/40 to-transparent">
              You got this.
            </div>
          </div>
        </div>
      </section>

      {/* Final CTA */}
      <section className="bg-blue-600 py-16 md:py-24">
        <div className="max-w-7xl mx-auto px-4 md:px-8 text-center">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-black mb-6 md:mb-8">
            JOIN PACEWISE TODAY
          </h2>
          <Link
            href="/login"
            className="bg-white text-black px-8 py-3 rounded-md font-semibold hover:bg-gray-100 inline-block"
          >
            GET STARTED
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-8 text-center" />
      </footer>
    </div>
  );
}
