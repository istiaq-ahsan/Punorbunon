import { Link } from "react-router-dom";
import StorefrontError from "../../components/shared/StorefrontError.jsx";
import LoadingSkeleton from "../../components/shared/LoadingSkeleton.jsx";
import SafeImage from "../../components/shared/SafeImage.jsx";
import Button from "../../components/ui/Button.jsx";
import EmptyState from "../../components/ui/EmptyState.jsx";
import { t } from "../../lib/i18n.js";
import { usePublicInfo } from "../../hooks/usePublicInfo.js";

const BENGALI_RANGE = /[\u0980-\u09FF]/;

/** Uppercase + letter-spacing only make sense for Latin scripts; they distort Bengali conjuncts. */
function latinOnlyEyebrow(text) {
  return BENGALI_RANGE.test(text) ? "" : "uppercase tracking-wide";
}

function getPhotoUrl(photoPath) {
  if (!photoPath) return "";
  const base = import.meta.env.BASE_URL || "/";
  return `${base.replace(/\/+$/, "")}/${String(photoPath).replace(/^\/+/, "")}`;
}

function getInitials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("");
}

function SectionHeading({ id, children }) {
  return (
    <div className="mb-6 flex items-center gap-4">
      <h2
        className="font-display text-2xl font-semibold text-ink sm:text-3xl"
        id={id}
      >
        {children}
      </h2>
      <span aria-hidden="true" className="h-px flex-1 bg-primary-100" />
    </div>
  );
}

function StoryCard({ index, title, children }) {
  return (
    <article className="relative overflow-hidden rounded-2xl border border-primary-100 bg-white p-6 shadow-sm sm:p-8">
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-2 -top-6 select-none font-display text-8xl font-bold text-primary-50"
      >
        {index}
      </span>
      <div className="relative">
        <h3 className="font-display text-xl font-semibold text-ink">{title}</h3>
        <p className="mt-3 leading-8 text-ink-muted">{children}</p>
      </div>
    </article>
  );
}

function TeamCard({ member }) {
  const photo = getPhotoUrl(member.photoPath);

  return (
    <article className="group h-full overflow-hidden rounded-2xl border border-primary-100 bg-white shadow-sm">
      <div className="aspect-[4/3] overflow-hidden bg-primary-50">
        {photo ? (
          <SafeImage
            alt={member.name}
            className="h-full w-full object-cover object-top motion-safe:transition motion-safe:duration-500 motion-safe:group-hover:scale-105"
            src={photo}
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center bg-primary-100 font-display text-5xl font-semibold text-primary-700"
          >
            {getInitials(member.name)}
          </div>
        )}
      </div>
      <div className="p-5">
        <h3 className="line-clamp-2 font-display text-lg font-semibold text-ink">
          {member.name}
        </h3>
        <p className="mt-0.5 text-sm text-ink-muted">{t(member.roleKey)}</p>
      </div>
    </article>
  );
}

function TeamSection({ query }) {
  let content;

  if (query.isPending) {
    content = <LoadingSkeleton className="min-h-72" />;
  } else if (query.isError) {
    content = <StorefrontError onRetry={query.refetch} />;
  } else if (query.data.team.length === 0) {
    content = <EmptyState message={t("about.teamEmpty")} />;
  } else {
    content = (
      <ul className="flex flex-wrap justify-center gap-5">
        {query.data.team.map((member) => (
          <li
            key={member.id}
            className="w-full sm:basis-[calc(50%_-_0.625rem)] lg:basis-[calc((100%_-_2.5rem)/3)]"
          >
            <TeamCard member={member} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <section aria-labelledby="about-team-title">
      <SectionHeading id="about-team-title">
        {t("about.teamTitle")}
      </SectionHeading>
      {content}
    </section>
  );
}

export default function AboutPage() {
  const infoQuery = usePublicInfo();
  const tagline = t("about.tagline");

  return (
    <div className="space-y-16 pb-8 sm:space-y-20">
      {/* Hero */}
      <header className="rounded-2xl bg-primary-50 p-6 sm:p-10">
        <p
          className={`text-sm font-semibold text-primary-800 ${latinOnlyEyebrow(tagline)}`}
        >
          {tagline}
        </p>
        <h1 className="mt-3 font-display text-3xl font-semibold leading-tight text-primary-900 sm:text-4xl">
          {t("about.title")}
        </h1>
        <p className="mt-4 max-w-3xl text-lg leading-8 text-ink-muted">
          {t("about.story")}
        </p>
        <div className="mt-6">
          <Button as={Link} to="/donate" className="w-full sm:w-auto">
            {t("about.donateCta")}
          </Button>
        </div>
      </header>

      {/* Problem / Approach */}
      <section
        aria-label={t("about.title")}
        className="grid gap-5 md:grid-cols-2"
      >
        <StoryCard index="01" title={t("about.problemTitle")}>
          {t("about.problem")}
        </StoryCard>
        <StoryCard index="02" title={t("about.approachTitle")}>
          {t("about.approach")}
        </StoryCard>
      </section>

      {/* Team: loads independently so the rest of the page never depends on it */}
      <TeamSection query={infoQuery} />

      {/* Join CTA */}
      <section
        aria-labelledby="about-join-title"
        className="rounded-2xl bg-primary-800 px-6 py-12 text-center sm:px-12 sm:py-16"
      >
        <h2
          className="font-display text-3xl font-semibold leading-tight text-white sm:text-4xl"
          id="about-join-title"
        >
          {t("about.joinTitle")}
        </h2>

        <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-primary-100">
          {t("about.joinDescription")}
        </p>

        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button
            as={Link}
            to="/donate"
            className="w-full !border-[#E8C58A] !bg-[#E8C58A] !text-[#263D32] hover:!border-[#F0D6A8] hover:!bg-[#F0D6A8] sm:w-auto"
          >
            {t("about.donateCta")}
          </Button>

          <Button
            as={Link}
            to="/contact?topic=maker"
            variant="secondary"
            className="w-full border-white/40 bg-transparent text-white hover:bg-white/10 sm:w-auto"
          >
            {t("about.makerCta")}
          </Button>

          <Button
            as={Link}
            to="/contact?topic=partner"
            variant="secondary"
            className="w-full border-white/40 bg-transparent text-white hover:bg-white/10 sm:w-auto"
          >
            {t("about.partnerCta")}
          </Button>
        </div>
      </section>
    </div>
  );
}
