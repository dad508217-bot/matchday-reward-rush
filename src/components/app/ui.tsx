const logoCache: Record<string, string | null> = {};

const nameMap: Record<string, string> = {
  "Man Utd": "Manchester United",
  "Man City": "Manchester City",
  "Atletico": "Atletico Madrid",
  "Inter": "Inter Milan",
  "PSG": "Paris Saint-Germain",
  "Bayern": "Bayern Munich",
  "Dortmund": "Borussia Dortmund",
  "Saint George": "Saint George SA",
  "Ethiopia Bunna": "Ethiopian Coffee",
};

/** Fetches real club logo by club name with fallback to vector crest. */
export function Crest({ id, size = 36, link = true }: { id: string; size?: number; link?: boolean }) {
  const t = team(id);
  const searchName = nameMap[t.name] || t.name;
  const [logo, setLogo] = useState<string | null>(logoCache[searchName] ?? null);

  useEffect(() => {
    if (logoCache[searchName] !== undefined) {
      setLogo(logoCache[searchName]);
      return;
    }
    let active = true;
    const query = encodeURIComponent(searchName);
        const apiBase = "https://thesportsdb.com" + "/api/v1/json/3/searchteams.php?t=";
    fetch(apiBase + query)

      .then((r) => r.json())
      .then((d) => {
        const badge = d?.teams?.[0]?.strBadge || d?.teams?.[0]?.strTeamBadge || null;
        logoCache[searchName] = badge;
        if (active) setLogo(badge);
      })
      .catch(() => {
        logoCache[searchName] = null;
      });
    return () => { active = false; };
  }, [searchName]);

  const kind = (id.charCodeAt(0) + id.charCodeAt(id.length - 1)) % 4;
  const clip = `crest-${id}`;
  const light = lum(t.c1) > 0.6;

  const visual = logo ? (
    <img
      src={logo}
      alt={`${t.name} logo`}
      width={size}
      height={size}
      onError={() => setLogo(null)}
      style={{ width: size, height: size }}
      className="shrink-0 object-contain drop-shadow"
    />
  ) : (
    <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label={`${t.name} crest`} className="shrink-0 drop-shadow">
      <defs><clipPath id={clip}><path d={SHIELD} /></clipPath></defs>
      <path d={SHIELD} fill={t.c1} />
      <g clipPath={`url(#${clip})`}>
        {kind === 0 && <path d="M10 0h5v40h-5zM25 0h5v40h-5z" fill={t.c2} opacity=".8" />}
        {kind === 1 && <path d="M0 25h40v6H0z" fill={t.c2} opacity=".9" />}
        {kind === 2 && <path d="M-4 31 31-4l6 6L2 37z" fill={t.c2} opacity=".8" />}
        {kind === 3 && <path d="M20 0h20v40H20z" fill={t.c2} opacity=".85" />}
        <path d="M0 0h40v12H0z" fill="#fff" opacity=".14" />
      </g>
      <path d={SHIELD} fill="none" stroke={t.c2} strokeWidth="2.5" />
      <path d={SHIELD} fill="none" stroke="#000" strokeOpacity=".4" strokeWidth=".7" />
      <text x="20" y="21.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill={light ? "#111" : "#fff"} stroke={light ? "#fff" : "#000"}
        strokeWidth="2.4" strokeOpacity=".6" paintOrder="stroke" fontFamily="Roboto, sans-serif">{t.short}</text>
    </svg>
  );

  if (!link) return visual;
  return (
    <Link to="/club/$id" params={{ id }} aria-label={`${t.name} club history`} className="tap shrink-0 rounded-full p-1 -m-1">
      {visual}
    </Link>
  );
}
