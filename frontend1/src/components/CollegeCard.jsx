import { useNavigate } from "react-router-dom";

function LocationIcon({ className = "h-4 w-4" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
    </svg>
  );
}

function ArrowRightIcon({ className = "h-4 w-4" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5 21 12m0 0-7.5 7.5M21 12H3" />
    </svg>
  );
}

function ExternalLinkIcon({ className = "h-3.5 w-3.5" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 0 0 3 8.25v10.5A2.25 2.25 0 0 0 5.25 21h10.5A2.25 2.25 0 0 0 18 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
    </svg>
  );
}

function CollegeCard({ college, index = 0 }) {
  const navigate = useNavigate();
  const { _id, name, type, image, established, city, state, seniorCount = 0, abbreviation, website, tier } = college;

  const websiteUrl = website
    ? (website.startsWith("http://") || website.startsWith("https://") ? website : `https://${website}`)
    : "";

  // Render type badges with tailored color palettes
  const getTypeBadgeStyles = (t) => {
    switch (t?.toLowerCase()) {
      case "government":
        return "bg-success/10 text-success border-success/20";
      case "private":
        return "bg-primary/10 text-primary border-primary/20";
      case "new-gen":
      case "new gen":
        return "bg-accent/10 text-accent border-accent/20";
      default:
        return "bg-surface2 text-muted border-border";
    }
  };

  const targetId = _id || college.slug || encodeURIComponent(name);

  return (
    <div
      role="button"
      tabIndex={0}
      aria-label={`View college details for ${name}`}
      onClick={() => navigate(`/college/${targetId}`)}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          navigate(`/college/${targetId}`);
        }
      }}
      className="bg-surface border border-border/80 rounded-[28px] overflow-hidden transition-all duration-300 hover:-translate-y-1.5 hover:shadow-card hover:border-primary/25 group cursor-pointer flex flex-col h-full animate-fade-up animated-border"
      style={{ animationDelay: `${index * 50}ms` }}
    >
      {/* Premium College Banner */}
      <div className="relative overflow-hidden aspect-[16/10] bg-surface2">
        <img
          src={image}
          alt={name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          loading="lazy"
          decoding="async"
          onError={(e) => {
            e.target.src = "https://images.unsplash.com/photo-1541339907198-e08756dedf3f?q=80&w=800&auto=format&fit=crop";
          }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />

        {/* Floating Metadata Overlays */}
        <div className="absolute top-4 left-4 flex items-center gap-1.5">
          {established && (
            <span className="bg-black/45 text-white backdrop-blur-md px-3 py-1.5 rounded-full text-[11px] font-black tracking-wide border border-white/10 uppercase">
              Est. {established}
            </span>
          )}
          {tier === "Tier-1" && (
            <span className="bg-amber-500/90 text-white backdrop-blur-md px-3 py-1.5 rounded-full text-[10px] font-black tracking-wider border border-amber-300/30 uppercase shadow-xs">
              Tier-1
            </span>
          )}
        </div>
        <span className={`absolute top-4 right-4 backdrop-blur-md px-3.5 py-1.5 rounded-full text-[11px] font-black tracking-wide border uppercase ${getTypeBadgeStyles(type)}`}>
          {type}
        </span>
      </div>

      {/* College Info Body */}
      <div className="p-6 flex flex-col flex-grow">
        <div className="flex items-start justify-between gap-2">
          <h3 className="text-lg font-black text-fg group-hover:text-primary transition-colors line-clamp-2 leading-snug">
            {name}
          </h3>
          {abbreviation && (
            <span className="shrink-0 px-2 py-0.5 rounded-lg bg-surface2 border border-border text-[10px] font-black text-muted uppercase tracking-wider mt-0.5">
              {abbreviation}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-muted text-sm font-bold mt-2.5">
          <LocationIcon className="h-4 w-4 text-primary" />
          <span>{city}, {state}</span>
        </div>

        {/* Footer showing senior count & website button */}
        <div className="mt-6 pt-4 flex items-center justify-between gap-2 border-t border-border/40">
          <div className="flex items-center gap-2 min-w-0">
            <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${seniorCount > 0 ? "bg-success animate-pulse" : "bg-muted/40"}`} />
            <span className={`text-xs font-black uppercase tracking-wider truncate ${seniorCount > 0 ? "text-fg" : "text-muted"}`}>
              {seniorCount > 0 ? `${seniorCount} Verified Seniors` : "No Seniors Yet"}
            </span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {websiteUrl && (
              <a
                href={websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={(e) => e.stopPropagation()}
                aria-label={`Visit official website of ${name}`}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-surface2 hover:bg-primary/10 border border-border hover:border-primary/30 text-[11px] font-black text-fg hover:text-primary transition-all"
              >
                <span>Website</span>
                <ExternalLinkIcon className="h-3 w-3" />
              </a>
            )}
            <span className="h-9 w-9 rounded-full bg-surface2 group-hover:bg-blue-600 dark:group-hover:bg-blue-500 group-hover:text-white flex items-center justify-center text-muted transition-all duration-300 border border-border group-hover:border-blue-600 dark:group-hover:border-blue-500">
              <ArrowRightIcon className="h-4 w-4" />
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CollegeCard;
