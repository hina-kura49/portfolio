// Settings for the dashboard (/admin/dashboard/).
// The page signs in to Google in the browser and reads Google Analytics directly, so no secret is stored here:
// the client ID of an OAuth client (type "Web application", with https://hkurashina.dev as an authorized
// JavaScript origin) is public by design. Leave either value empty and the page shows the setup steps instead.
export const analytics = {
  /** GA4 property ID (a number, from Admin → Property details). Measurement ID: G-9LRR33GY6T */
  propertyId: '571063278',
  /** OAuth 2.0 client ID (Google Cloud project hkurashina-dev, personal account). Its secret is not used. */
  clientId: '552009730777-iqjaq19s17v1fq5b82o7ro2ma57ickoq.apps.googleusercontent.com',
}
