export interface DiscoveryEvent {
  id: string;
  slug: string;
  name: string;
  event_type: 'tournament' | 'league' | 'open_play';
  starts_on: string;
  ends_on: string | null;
  registration_deadline: string | null;
  /** TODAY's price: the regular fee, or an earlier step while it applies (038). */
  entry_fee_cents: number | null;
  fee_basis: 'per_player' | 'per_team';
  /** The regular price, after every earlier step has ended. */
  regular_fee_cents?: number | null;
  /** The price schedule, earliest first. Empty for most events. */
  price_tiers?: import('./price-tiers').PriceTier[];
  /** Label and last day of today's earlier price; null at the regular price. */
  fee_tier_label?: string | null;
  fee_tier_ends_on?: string | null;
  payout_text: string | null;
  event_page_url: string | null;
  flyer_url: string | null;
  notes: string | null;
  status: string;
  featured: boolean;
  featured_rank: number | null;
  featured_until: string | null;
  sport_slug: string;
  sport_name: string;
  surface_slugs: string[];
  surface_names: string[];
  organizer_name: string | null;
  organizer_email: string | null;
  venue_name: string | null;
  address_line: string | null;
  city: string | null;
  state: string | null;
  postal_code: string | null;
  latitude: number | null;
  longitude: number | null;
  geo_precision: string | null;
  format_slugs: string[];
  format_names: string[];
  /** Format plus sub-format, e.g. "Coed Quads – Solo Blind Draw". Falls back to format_names. */
  format_labels: string[];
  genders: string[];
  division_slugs: string[];
  division_names: string[];
  /** Weekly tip-off for a league; the start for anything else. "19:00:00". */
  start_time: string | null;
  /** League only (015, surfaced by 023). 0 = Sunday. */
  league_days: number[] | null;
  league_weeks: number | null;
  playoffs: boolean;
  /** The dates a league actually plays, skipped nights left out. */
  league_nights: string[];
  distance_miles: number | null;
}

export interface FacetOption {
  slug: string;
  name: string;
  count: number;
  /**
   * Plain-English gloss for a skill tier — "BB" is meaningless to anyone
   * who has not already played in this scene, and a player who cannot
   * tell which tier they belong in does not enter at all. Only the
   * division facet carries one.
   */
  descriptor?: string | null;
}

export interface Facets {
  /** Tournament / league / open play. Added 10 Nov with leagues in search. */
  types: FacetOption[];
  surfaces: FacetOption[];
  formats: FacetOption[];
  genders: FacetOption[];
  divisions: FacetOption[];
}

export interface SearchFilters {
  sport: string;
  /**
   * Free text over event, organizer and venue name.
   *
   * Added 21 Oct 2026. Until then discovery had no text field at all, so a
   * player who heard "Anti-Turkey Trot" from a teammate and searched it
   * found nothing and concluded COMPETE did not have it.
   */
  q: string | null;
  /**
   * Set when a text search found nothing upcoming and we are looking back
   * instead. Drops the start-date floor and orders newest first, so the
   * answer is "that happened in November" rather than an empty page.
   */
  includePast: boolean;
  from: string | null;
  to: string | null;
  /** event_type values: tournament, league, open_play. */
  types: string[];
  surfaces: string[];
  formats: string[];
  genders: string[];
  divisions: string[];
  near: string | null;
  radius: number;
  /** Two-letter USPS code, set by the Communities map. */
  state: string | null;
  lat: number | null;
  lng: number | null;
  sort: 'date' | 'distance' | 'price';
  page: number;
}

export interface SearchResult {
  events: DiscoveryEvent[];
  total: number;
  facets: Facets;
  page: number;
  pageSize: number;
  origin: { label: string; lat: number; lng: number } | null;
}

export const GENDER_LABELS: Record<string, string> = {
  mens: "Men's",
  womens: "Women's",
  coed: 'Coed',
  // Its own value, not a flavour of coed. Reverse co-ed inverts which
  // positions each gender may play, so a player who filtered for Co-ed
  // and got this would have been given a wrong answer. 32 events in the
  // 2022-24 history run it.
  reverse_coed: 'Reverse Coed',
  open: 'Open / Mixed',
};
