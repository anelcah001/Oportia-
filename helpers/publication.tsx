export type PublicationState = {
  verification_status?: string | null;
  publication_status?: string | null;
  status?: string | null;
};

/** True only when all three publication gates agree that a listing is public. */
export function isPubliclyVerifiedOpportunity(value: PublicationState | null | undefined): boolean {
  return value?.verification_status === "verified"
    && value?.publication_status === "published"
    && value?.status === "published";
}
