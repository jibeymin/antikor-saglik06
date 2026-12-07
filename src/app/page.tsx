import StatsOverview from "../components/StatsOverview";
import FacilityDirectory from "../components/FacilityDirectory";

export default function HomePage() {
  return (
    <main id="main-content" className="app-container" tabIndex={-1}>
      <section className="hero">
        <div className="hero-content">
          <span className="hero-badge">ANTİKOR SAĞLIK 06</span>

          <h1>Ankara Sağlık Tesisleri</h1>

          <p>
            Ankara genelindeki sağlık tesislerini keşfedin. Hastanelere, sağlık
            merkezlerine ve iletişim bilgilerine tek noktadan ulaşın.
          </p>

          <a
            className="hero-source"
            href="https://ankaraism.saglik.gov.tr/TR-80707/saglik-tesislerimiz.html"
            target="_blank"
            rel="noopener noreferrer"
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <ellipse cx="12" cy="5" rx="8" ry="3" />
              <path d="M4 5v14a8 3 0 0 0 16 0V5" />
              <path d="M4 12a8 3 0 0 0 16 0" />
            </svg>
            Kaynak: Ankara İl Sağlık Müdürlüğü
          </a>
        </div>
      </section>

      <StatsOverview />
      <FacilityDirectory />
    </main>
  );
}
